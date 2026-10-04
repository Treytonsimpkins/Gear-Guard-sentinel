// Hardware Sensor Amplifiers for Gear Guardian
// Taps into native laptop capabilities: AC Power Disconnect, Lid/Display Sleep, and Acoustic Sound Level

export interface HardwareSensorStatus {
  batterySupported: boolean;
  isCharging: boolean | null;
  batteryLevel: number | null;
  acTripwireArmed: boolean;
  lidTripwireArmed: boolean;
  acousticSensorArmed: boolean;
  motionTripwireArmed: boolean;
  currentDecibels: number;
}

export type HardwareTripwireCallback = (reason: string, details: string) => void;

class HardwareSensorService {
  private battery: any = null;
  private onTripwire: HardwareTripwireCallback | null = null;
  private isArmed = false;
  private acTripwireEnabled = true;
  private lidTripwireEnabled = true;
  private acousticTripwireEnabled = false;
  private motionTripwireEnabled = true;

  // Web Audio for acoustic tripwire
  private audioContext: AudioContext | null = null;
  private micStream: MediaStream | null = null;
  private analyser: AnalyserNode | null = null;
  private audioInterval: NodeJS.Timeout | null = null;
  private lastDecibels = 0;

  // Motion sensor states
  private initialBeta: number | null = null;
  private initialGamma: number | null = null;

  constructor() {
    this.initBattery();
    this.initVisibilityListener();
    this.initMotionListener();
  }

  public registerTripwire(callback: HardwareTripwireCallback) {
    this.onTripwire = callback;
  }

  public setArmed(armed: boolean) {
    this.isArmed = armed;
    if (!armed) {
      this.initialBeta = null;
      this.initialGamma = null;
    }
  }

  public setAcTripwireEnabled(enabled: boolean) {
    this.acTripwireEnabled = enabled;
  }

  public setLidTripwireEnabled(enabled: boolean) {
    this.lidTripwireEnabled = enabled;
  }

  public setMotionTripwireEnabled(enabled: boolean) {
    this.motionTripwireEnabled = enabled;
  }

  public async setAcousticTripwireEnabled(enabled: boolean) {
    this.acousticTripwireEnabled = enabled;
    if (enabled) {
      await this.startAcousticMonitoring();
    } else {
      this.stopAcousticMonitoring();
    }
  }

  public getStatus(): HardwareSensorStatus {
    return {
      batterySupported: Boolean(this.battery),
      isCharging: this.battery ? this.battery.charging : null,
      batteryLevel: this.battery ? Math.round(this.battery.level * 100) : null,
      acTripwireArmed: this.acTripwireEnabled,
      lidTripwireArmed: this.lidTripwireEnabled,
      acousticSensorArmed: this.acousticTripwireEnabled,
      motionTripwireArmed: this.motionTripwireEnabled,
      currentDecibels: this.lastDecibels,
    };
  }

  // 1. Power Cable / AC Adapter Tripwire
  private async initBattery() {
    if (typeof window === 'undefined') return;
    try {
      if ('getBattery' in navigator) {
        this.battery = await (navigator as any).getBattery();
        this.battery.addEventListener('chargingchange', () => {
          if (this.isArmed && this.acTripwireEnabled && !this.battery.charging) {
            this.triggerTripwire(
              'AC CHARGER UNPLUGGED',
              'The power cable was yanked or disconnected from the laptop while armed!'
            );
          }
        });
      }
    } catch (e) {
      console.warn('Battery Status API not supported on this browser/platform');
    }
  }

  // 2. Laptop Lid Shut / Display Sleep Tripwire
  private initVisibilityListener() {
    if (typeof document === 'undefined') return;

    document.addEventListener('visibilitychange', () => {
      if (this.isArmed && this.lidTripwireEnabled && document.visibilityState === 'hidden') {
        this.triggerTripwire(
          'LID CLOSED / SCREEN SLEEP',
          'The laptop lid was closed or display turned off while armed!'
        );
      }
    });

    window.addEventListener('beforeunload', (e) => {
      if (this.isArmed) {
        e.preventDefault();
        e.returnValue = 'Gear Guardian is actively ARMED. Closing this window will deactivate security.';
        return e.returnValue;
      }
    });
  }

  // 3. Laptop Accelerometer & Gyroscope Motion Tripwire (Lift / Tilt / Slide)
  private initMotionListener() {
    if (typeof window === 'undefined') return;

    window.addEventListener('deviceorientation', (e) => {
      if (!this.isArmed || !this.motionTripwireEnabled) {
        this.initialBeta = null;
        this.initialGamma = null;
        return;
      }
      if (e.beta === null || e.gamma === null) return;
      if (this.initialBeta === null || this.initialGamma === null) {
        this.initialBeta = e.beta;
        this.initialGamma = e.gamma;
        return;
      }
      const deltaBeta = Math.abs(e.beta - this.initialBeta);
      const deltaGamma = Math.abs(e.gamma - this.initialGamma);
      if (deltaBeta > 18 || deltaGamma > 18) {
        this.triggerTripwire(
          'LAPTOP TILTED / LIFTED',
          `Physical orientation shift: ${Math.round(deltaBeta)}° pitch / ${Math.round(deltaGamma)}° roll.`
        );
      }
    });

    window.addEventListener('devicemotion', (e) => {
      if (!this.isArmed || !this.motionTripwireEnabled) return;
      const acc = e.accelerationIncludingGravity;
      if (!acc) return;
      const mag = Math.sqrt((acc.x || 0) ** 2 + (acc.y || 0) ** 2 + (acc.z || 0) ** 2);
      // Normal 1G earth gravity is ~9.8 m/s^2. If picked up or shoved vigorously (> 16.5 m/s^2):
      if (mag > 16.5) {
        this.triggerTripwire(
          'PHYSICAL G-FORCE SHIFT',
          `Sudden physical displacement detected (${mag.toFixed(1)} m/s² G-force).`
        );
      }
    });
  }

  // 4. Acoustic Mic Sensor for Sudden Decibel Spikes (Thief grabbing bag, chair sliding)
  private async startAcousticMonitoring() {
    if (typeof window === 'undefined') return;
    try {
      if (!this.micStream) {
        this.micStream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
      }
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      this.audioContext = new AudioCtx();
      const source = this.audioContext.createMediaStreamSource(this.micStream);
      this.analyser = this.audioContext.createAnalyser();
      this.analyser.fftSize = 256;
      source.connect(this.analyser);

      const buffer = new Uint8Array(this.analyser.frequencyBinCount);

      this.audioInterval = setInterval(() => {
        if (!this.analyser) return;
        this.analyser.getByteFrequencyData(buffer);
        let sum = 0;
        for (let i = 0; i < buffer.length; i++) {
          sum += buffer[i];
        }
        const avg = sum / buffer.length;
        this.lastDecibels = Math.round(avg);

        // If sudden loud acoustic spike (e.g. chair scrape, zipper opening, table knock > threshold)
        if (this.isArmed && this.acousticTripwireEnabled && this.lastDecibels > 82) {
          this.triggerTripwire(
            'ACOUSTIC IMPACT DETECTED',
            `Sudden sound spike detected near belongings (${this.lastDecibels} dB intensity).`
          );
        }
      }, 200);
    } catch (err) {
      console.warn('Microphone acoustic monitoring unavailable:', err);
    }
  }

  private stopAcousticMonitoring() {
    if (this.audioInterval) {
      clearInterval(this.audioInterval);
      this.audioInterval = null;
    }
    if (this.micStream) {
      this.micStream.getTracks().forEach((t) => t.stop());
      this.micStream = null;
    }
    if (this.audioContext) {
      this.audioContext.close().catch(() => {});
      this.audioContext = null;
    }
  }

  private triggerTripwire(reason: string, details: string) {
    if (this.onTripwire) {
      this.onTripwire(reason, details);
    }
  }
}

export const hardwareSensors = new HardwareSensorService();
