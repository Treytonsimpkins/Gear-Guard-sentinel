// ntfy.sh push notification service for Gear Guardian

export interface PushResult {
  success: boolean;
  timestamp: number;
  message?: string;
  error?: string;
  throttled?: boolean;
}

class NtfyService {
  private lastAlertTimestamp: number = 0;
  private readonly THROTTLE_MS: number = 10000; // 10 seconds throttle rule

  public getStoredTopic(): string {
    if (typeof window === 'undefined') return 'gearguardian-demo';
    const stored = localStorage.getItem('gearguardian_ntfy_topic');
    if (stored && stored.trim().length > 0) {
      return stored.trim();
    }
    // Generate default random topic
    const randomSuffix = Math.random().toString(36).substring(2, 8);
    const newTopic = `gearguardian-${randomSuffix}`;
    localStorage.setItem('gearguardian_ntfy_topic', newTopic);
    return newTopic;
  }

  public setStoredTopic(topic: string): void {
    if (typeof window === 'undefined') return;
    const clean = topic.trim().toLowerCase().replace(/[^a-z0-9_-]/g, '');
    localStorage.setItem('gearguardian_ntfy_topic', clean || 'gearguardian-alert');
  }

  public getTopicUrl(topic: string): string {
    return `https://ntfy.sh/${topic.trim()}`;
  }

  public isThrottled(): boolean {
    const elapsed = Date.now() - this.lastAlertTimestamp;
    return elapsed < this.THROTTLE_MS;
  }

  public getRemainingThrottleSeconds(): number {
    const elapsed = Date.now() - this.lastAlertTimestamp;
    const remaining = this.THROTTLE_MS - elapsed;
    return remaining > 0 ? Math.ceil(remaining / 1000) : 0;
  }

  public async sendAlertPush(topic: string, description: string, force: boolean = false): Promise<PushResult> {
    const now = Date.now();

    // Check 10-second throttle constraint
    if (!force && this.isThrottled()) {
      return {
        success: false,
        timestamp: now,
        throttled: true,
        message: `Alert throttled (wait ${this.getRemainingThrottleSeconds()}s before next push)`,
      };
    }

    const cleanTopic = topic.trim();
    if (!cleanTopic) {
      return {
        success: false,
        timestamp: now,
        error: 'Topic cannot be empty',
      };
    }

    try {
      // Direct call to ntfy.sh
      const res = await fetch(`https://ntfy.sh/${cleanTopic}`, {
        method: 'POST',
        headers: {
          Title: 'Gear Guardian Alert',
          Priority: 'urgent',
          Tags: 'rotating_light',
        },
        body: description,
      });

      if (!res.ok) {
        throw new Error(`ntfy.sh responded with HTTP ${res.status}`);
      }

      this.lastAlertTimestamp = now;
      return {
        success: true,
        timestamp: now,
        message: 'Push notification sent to phone via ntfy.sh',
      };
    } catch (clientErr: any) {
      console.warn('Direct ntfy.sh fetch failed, attempting server proxy fallback...', clientErr);

      // Attempt fallback via backend proxy
      try {
        const proxyRes = await fetch('/api/push-notification', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            topic: cleanTopic,
            title: 'Gear Guardian Alert',
            priority: 'urgent',
            tags: 'rotating_light',
            body: description,
          }),
        });

        if (!proxyRes.ok) {
          const errData = await proxyRes.json();
          throw new Error(errData.error || 'Proxy push failed');
        }

        this.lastAlertTimestamp = now;
        return {
          success: true,
          timestamp: now,
          message: 'Push notification delivered via server fallback',
        };
      } catch (proxyErr: any) {
        return {
          success: false,
          timestamp: now,
          error: proxyErr?.message || clientErr?.message || 'Failed to dispatch push',
        };
      }
    }
  }
}

export const ntfyService = new NtfyService();
