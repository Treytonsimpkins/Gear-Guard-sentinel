// Auto-Exposure and Low-Light Enhancement Service for Gear Guardian
// Analyzes real-time luminance (luma) and dynamically applies hardware & software exposure correction

export type LightingCondition = 'pitch_dark' | 'low_light' | 'dim' | 'optimal' | 'bright';

export interface LuminanceTelemetry {
  averageLuma: number; // 0 - 255
  targetLuma: number; // typically 110
  currentGain: number; // 1.0 - 3.5x
  currentContrast: number; // 1.0 - 1.4x
  lightingCondition: LightingCondition;
  isAutoExposureActive: boolean;
  isNightBoostActive: boolean;
  hardwareExposureSupported: boolean;
}

class AutoExposureService {
  private autoExposureEnabled = true;
  private nightBoostEnabled = false;
  private manualEvOffset = 0; // -1.0 to +2.0

  private smoothedGain = 1.0;
  private smoothedContrast = 1.0;
  private lastLuma = 110;
  private hardwareExposureSupported = false;

  private sampleCanvas: HTMLCanvasElement | null = null;
  private sampleCtx: CanvasRenderingContext2D | null = null;

  constructor() {
    if (typeof window !== 'undefined') {
      const savedAuto = localStorage.getItem('gearguardian_auto_exposure');
      if (savedAuto !== null) {
        this.autoExposureEnabled = savedAuto === 'true';
      }
      const savedNight = localStorage.getItem('gearguardian_night_boost');
      if (savedNight !== null) {
        this.nightBoostEnabled = savedNight === 'true';
      }
    }
  }

  public isAutoExposureEnabled(): boolean {
    return this.autoExposureEnabled;
  }

  public setAutoExposureEnabled(enabled: boolean) {
    this.autoExposureEnabled = enabled;
    if (typeof window !== 'undefined') {
      localStorage.setItem('gearguardian_auto_exposure', String(enabled));
    }
  }

  public isNightBoostEnabled(): boolean {
    return this.nightBoostEnabled;
  }

  public setNightBoostEnabled(enabled: boolean) {
    this.nightBoostEnabled = enabled;
    if (typeof window !== 'undefined') {
      localStorage.setItem('gearguardian_night_boost', String(enabled));
    }
  }

  public getManualEvOffset(): number {
    return this.manualEvOffset;
  }

  public setManualEvOffset(offset: number) {
    this.manualEvOffset = Math.max(-1.0, Math.min(2.5, offset));
  }

  // Attempt to negotiate native hardware auto-exposure on the video track
  public async negotiateHardwareExposure(track: MediaStreamTrack | null) {
    if (!track) return;
    try {
      const capabilities = track.getCapabilities ? track.getCapabilities() : ({} as any);
      if (capabilities && (capabilities.exposureMode || capabilities.exposureCompensation)) {
        this.hardwareExposureSupported = true;
        const advanced: any[] = [];
        if (capabilities.exposureMode?.includes('continuous')) {
          advanced.push({ exposureMode: 'continuous' });
        }
        if (capabilities.whiteBalanceMode?.includes('continuous')) {
          advanced.push({ whiteBalanceMode: 'continuous' });
        }
        if (advanced.length > 0) {
          await track.applyConstraints({ advanced });
        }
      }
    } catch (e) {
      console.warn('Hardware camera exposure negotiation skipped:', e);
    }
  }

  // Sample real-time luminance from video frame (downsampled to 48x27 for ultra-fast <0.4ms evaluation)
  public analyzeFrame(video: HTMLVideoElement | null): LuminanceTelemetry {
    if (!video || video.readyState < 2 || video.videoWidth === 0) {
      return this.getTelemetry();
    }

    if (!this.sampleCanvas) {
      this.sampleCanvas = document.createElement('canvas');
      this.sampleCanvas.width = 48;
      this.sampleCanvas.height = 27;
      this.sampleCtx = this.sampleCanvas.getContext('2d', { willReadFrequently: true });
    }

    if (!this.sampleCtx) {
      return this.getTelemetry();
    }

    // Draw downsampled frame
    this.sampleCtx.drawImage(video, 0, 0, 48, 27);
    const imgData = this.sampleCtx.getImageData(0, 0, 48, 27);
    const data = imgData.data;

    let totalLuma = 0;
    const pixelCount = data.length / 4;

    for (let i = 0; i < data.length; i += 4) {
      // Rec. 709 perceived luminance formula
      const luma = 0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2];
      totalLuma += luma;
    }

    const avgLuma = Math.round(totalLuma / pixelCount);
    this.lastLuma = avgLuma;

    // Calculate target gain
    const targetLuma = 115;
    let targetGain = 1.0;
    let targetContrast = 1.0;

    if (this.autoExposureEnabled) {
      if (avgLuma < 85) {
        // Dark or dim scene: compute proportional compensation
        // If luma is very low (e.g. 20), gain pushes up to 2.8x
        const ratio = targetLuma / Math.max(avgLuma, 22);
        targetGain = Math.min(3.2, Math.max(1.0, ratio));
        // Add subtle contrast curve to prevent washed-out shadows
        targetContrast = Math.min(1.35, 1.0 + (targetGain - 1.0) * 0.18);
      } else if (avgLuma > 210) {
        // Bright/overexposed scene
        targetGain = Math.max(0.7, targetLuma / avgLuma);
        targetContrast = 0.95;
      }
    }

    // If Night Boost mode is activated, apply extra sensitivity gain
    if (this.nightBoostEnabled) {
      targetGain = Math.min(3.8, targetGain * 1.55);
      targetContrast = Math.min(1.45, targetContrast * 1.15);
    }

    // Incorporate manual EV offset
    if (this.manualEvOffset !== 0) {
      targetGain = Math.max(0.5, Math.min(4.0, targetGain + this.manualEvOffset));
    }

    // Exponential smoothing to prevent jarring brightness jumps (smooth optical transition)
    const smoothing = 0.25;
    this.smoothedGain = this.smoothedGain * (1 - smoothing) + targetGain * smoothing;
    this.smoothedContrast = this.smoothedContrast * (1 - smoothing) + targetContrast * smoothing;

    return this.getTelemetry();
  }

  // Returns current CSS filter string to apply to the video tag and the snapshot canvas
  public getFilterStyle(): string {
    if (!this.autoExposureEnabled && !this.nightBoostEnabled && this.manualEvOffset === 0) {
      return 'none';
    }
    const b = Number(this.smoothedGain.toFixed(2));
    const c = Number(this.smoothedContrast.toFixed(2));
    return `brightness(${b}) contrast(${c})`;
  }

  // Applies auto-exposure enhancement directly to a 2D canvas context before capturing frame
  public applyToCanvasContext(ctx: CanvasRenderingContext2D) {
    if (!this.autoExposureEnabled && !this.nightBoostEnabled && this.manualEvOffset === 0) {
      ctx.filter = 'none';
      return;
    }
    const b = Number(this.smoothedGain.toFixed(2));
    const c = Number(this.smoothedContrast.toFixed(2));
    ctx.filter = `brightness(${b}) contrast(${c})`;
  }

  public getTelemetry(): LuminanceTelemetry {
    let condition: LightingCondition = 'optimal';
    if (this.lastLuma < 25) {
      condition = 'pitch_dark';
    } else if (this.lastLuma < 55) {
      condition = 'low_light';
    } else if (this.lastLuma < 85) {
      condition = 'dim';
    } else if (this.lastLuma > 200) {
      condition = 'bright';
    }

    return {
      averageLuma: this.lastLuma,
      targetLuma: 115,
      currentGain: Number(this.smoothedGain.toFixed(2)),
      currentContrast: Number(this.smoothedContrast.toFixed(2)),
      lightingCondition: condition,
      isAutoExposureActive: this.autoExposureEnabled,
      isNightBoostActive: this.nightBoostEnabled,
      hardwareExposureSupported: this.hardwareExposureSupported,
    };
  }
}

export const autoExposure = new AutoExposureService();
