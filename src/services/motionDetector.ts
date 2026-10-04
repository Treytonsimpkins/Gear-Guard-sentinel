import { MaskZone } from '../types';

// Lightweight local frame difference & motion detector
// Compares consecutive frames to prevent unnecessary API requests when the scene is completely still.

export class MotionDetector {
  private canvas: HTMLCanvasElement | null = null;
  private prevData: Uint8ClampedArray | null = null;
  private width = 48;
  private height = 27;

  constructor() {
    if (typeof document !== 'undefined') {
      this.canvas = document.createElement('canvas');
      this.canvas.width = this.width;
      this.canvas.height = this.height;
    }
  }

  // Calculate percentage difference between current frame and previous frame (0.0 to 100.0)
  // Ignoring pixels located in masked exclusion zones (e.g. hallway, door, window)
  public async getMotionScore(currentDataUrl: string, maskedZones: MaskZone[] = []): Promise<number> {
    if (!this.canvas || typeof window === 'undefined') return 100;

    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        if (!this.canvas) return resolve(100);
        const ctx = this.canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) return resolve(100);

        ctx.drawImage(img, 0, 0, this.width, this.height);
        const frame = ctx.getImageData(0, 0, this.width, this.height);
        const currentData = frame.data;

        if (!this.prevData) {
          this.prevData = new Uint8ClampedArray(currentData);
          return resolve(100); // First frame, treat as changed
        }

        let diffSum = 0;
        let monitoredPixels = 0;

        for (let i = 0; i < currentData.length; i += 4) {
          const pixelIndex = i / 4;
          const px = pixelIndex % this.width;
          const py = Math.floor(pixelIndex / this.width);

          const xPct = (px / this.width) * 100;
          const yPct = (py / this.height) * 100;

          // Check if pixel falls inside any masked exclusion zone
          const isMasked = maskedZones.some((zone) => {
            const minX = Math.min(zone.x, zone.x + zone.width);
            const maxX = Math.max(zone.x, zone.x + zone.width);
            const minY = Math.min(zone.y, zone.y + zone.height);
            const maxY = Math.max(zone.y, zone.y + zone.height);
            return xPct >= minX && xPct <= maxX && yPct >= minY && yPct <= maxY;
          });

          if (isMasked) {
            // Overwrite prevData so it stays synced without triggering diff
            this.prevData[i] = currentData[i];
            this.prevData[i + 1] = currentData[i + 1];
            this.prevData[i + 2] = currentData[i + 2];
            continue;
          }

          // Compare luminance / RGB deltas
          const rDiff = Math.abs(currentData[i] - this.prevData[i]);
          const gDiff = Math.abs(currentData[i + 1] - this.prevData[i + 1]);
          const bDiff = Math.abs(currentData[i + 2] - this.prevData[i + 2]);
          diffSum += (rDiff + gDiff + bDiff) / 3;
          monitoredPixels++;

          this.prevData[i] = currentData[i];
          this.prevData[i + 1] = currentData[i + 1];
          this.prevData[i + 2] = currentData[i + 2];
        }

        if (monitoredPixels === 0) {
          return resolve(0);
        }

        const avgPixelDiff = diffSum / monitoredPixels;
        // Normalize: typical camera noise is 0.5 - 2.0. Real motion is > 4.0.
        const score = Math.min(100, (avgPixelDiff / 255) * 100);
        resolve(score);
      };
      img.onerror = () => resolve(100);
      img.src = currentDataUrl;
    });
  }

  public reset(): void {
    this.prevData = null;
  }
}

export const motionDetector = new MotionDetector();
