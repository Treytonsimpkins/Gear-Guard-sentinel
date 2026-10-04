// Security PIN management service for Gear Guardian

class PinService {
  private readonly DEFAULT_PIN = '1234';

  public getPin(): string {
    if (typeof window === 'undefined') return this.DEFAULT_PIN;
    const stored = localStorage.getItem('gearguardian_security_pin');
    return stored && stored.length >= 4 ? stored : this.DEFAULT_PIN;
  }

  public setPin(newPin: string): boolean {
    if (typeof window === 'undefined') return false;
    const clean = newPin.trim();
    if (/^\d{4,8}$/.test(clean)) {
      localStorage.setItem('gearguardian_security_pin', clean);
      return true;
    }
    return false;
  }

  public verifyPin(inputPin: string): boolean {
    const current = this.getPin();
    return inputPin.trim() === current;
  }

  public isPinRequiredToDisarm(): boolean {
    if (typeof window === 'undefined') return true;
    const stored = localStorage.getItem('gearguardian_pin_required_disarm');
    return stored === null ? true : stored === 'true'; // default: true for security
  }

  public setPinRequiredToDisarm(enabled: boolean): void {
    if (typeof window === 'undefined') return;
    localStorage.setItem('gearguardian_pin_required_disarm', String(enabled));
  }

  public isPinRequiredToArm(): boolean {
    if (typeof window === 'undefined') return false;
    const stored = localStorage.getItem('gearguardian_pin_required_arm');
    return stored === 'true';
  }

  public setPinRequiredToArm(enabled: boolean): void {
    if (typeof window === 'undefined') return;
    localStorage.setItem('gearguardian_pin_required_arm', String(enabled));
  }
}

export const pinService = new PinService();
