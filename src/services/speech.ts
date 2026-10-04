// Web Speech API and Audio Synthesizer service for Gear Guardian

class SpeechService {
  private muted: boolean = false;
  private voice: SpeechSynthesisVoice | null = null;
  private audioCtx: AudioContext | null = null;
  private isSirenActive: boolean = false;
  private sirenOsc1: OscillatorNode | null = null;
  private sirenOsc2: OscillatorNode | null = null;
  private sirenLfo: OscillatorNode | null = null;
  private sirenGain: GainNode | null = null;
  private sirenTimer: NodeJS.Timeout | null = null;

  constructor() {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      // Load available voices
      const loadVoices = () => {
        const voices = window.speechSynthesis.getVoices();
        if (voices.length > 0) {
          // Prefer natural English voices if available
          const preferred = voices.find(
            (v) =>
              (v.lang.startsWith('en') && (v.name.includes('Google') || v.name.includes('Natural') || v.name.includes('Samantha') || v.name.includes('Daniel')))
          ) || voices.find((v) => v.lang.startsWith('en')) || voices[0];
          this.voice = preferred;
        }
      };

      loadVoices();
      if (window.speechSynthesis.onvoiceschanged !== undefined) {
        window.speechSynthesis.onvoiceschanged = loadVoices;
      }
    }
  }

  public setMuted(muted: boolean) {
    this.muted = muted;
    if (muted) {
      this.stopWarbleSiren();
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public startWarbleSiren(durationSeconds: number = 8) {
    if (this.muted) return;
    try {
      const ctx = this.getAudioContext();
      if (!ctx) return;
      this.stopWarbleSiren();

      this.isSirenActive = true;
      const now = ctx.currentTime;

      // Master siren gain
      this.sirenGain = ctx.createGain();
      this.sirenGain.gain.setValueAtTime(0.4, now);
      this.sirenGain.connect(ctx.destination);

      // Osc 1: Sawtooth primary carrier
      this.sirenOsc1 = ctx.createOscillator();
      this.sirenOsc1.type = 'sawtooth';
      this.sirenOsc1.frequency.setValueAtTime(950, now);

      // Osc 2: Square harmonic bite
      this.sirenOsc2 = ctx.createOscillator();
      this.sirenOsc2.type = 'square';
      this.sirenOsc2.frequency.setValueAtTime(955, now);

      // LFO for the frequency warble modulation (sweep between 800Hz and 1800Hz @ 3.5Hz)
      this.sirenLfo = ctx.createOscillator();
      this.sirenLfo.frequency.setValueAtTime(3.5, now);
      const lfoGain = ctx.createGain();
      lfoGain.gain.setValueAtTime(450, now);

      this.sirenLfo.connect(lfoGain);
      lfoGain.connect(this.sirenOsc1.frequency);
      lfoGain.connect(this.sirenOsc2.frequency);

      this.sirenOsc1.connect(this.sirenGain);
      this.sirenOsc2.connect(this.sirenGain);

      this.sirenOsc1.start(now);
      this.sirenOsc2.start(now);
      this.sirenLfo.start(now);

      if (this.sirenTimer) clearTimeout(this.sirenTimer);
      this.sirenTimer = setTimeout(() => {
        this.stopWarbleSiren();
      }, durationSeconds * 1000);
    } catch (e) {
      console.warn('Warble siren start failed:', e);
    }
  }

  public stopWarbleSiren() {
    try {
      if (this.sirenTimer) {
        clearTimeout(this.sirenTimer);
        this.sirenTimer = null;
      }
      if (this.sirenOsc1) {
        this.sirenOsc1.stop();
        this.sirenOsc1.disconnect();
        this.sirenOsc1 = null;
      }
      if (this.sirenOsc2) {
        this.sirenOsc2.stop();
        this.sirenOsc2.disconnect();
        this.sirenOsc2 = null;
      }
      if (this.sirenLfo) {
        this.sirenLfo.stop();
        this.sirenLfo.disconnect();
        this.sirenLfo = null;
      }
      if (this.sirenGain) {
        this.sirenGain.disconnect();
        this.sirenGain = null;
      }
      this.isSirenActive = false;
    } catch (e) {
      // Ignored
    }
  }

  public getVoices(): SpeechSynthesisVoice[] {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      return window.speechSynthesis.getVoices();
    }
    return [];
  }

  public setVoice(voice: SpeechSynthesisVoice | null) {
    this.voice = voice;
  }

  public getVoice(): SpeechSynthesisVoice | null {
    return this.voice;
  }

  private getAudioContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.audioCtx) {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioCtx) {
        this.audioCtx = new AudioCtx();
      }
    }
    if (this.audioCtx && this.audioCtx.state === 'suspended') {
      this.audioCtx.resume();
    }
    return this.audioCtx;
  }

  // Plays a short assertive chime or siren beep before or alongside speech
  public playTone(type: 'warn' | 'alert' | 'authorized') {
    if (this.muted) return;
    try {
      const ctx = this.getAudioContext();
      if (!ctx) return;

      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.connect(gain);
      gain.connect(ctx.destination);

      if (type === 'authorized') {
        // Pleasant ascending major third chime (C5 -> E5 -> G5)
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(523.25, now);
        osc.frequency.exponentialRampToValueAtTime(659.25, now + 0.12);
        osc.frequency.exponentialRampToValueAtTime(783.99, now + 0.24);
        gain.gain.setValueAtTime(0.3, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.45);
        osc.start(now);
        osc.stop(now + 0.45);
      } else if (type === 'warn') {
        // Double warning beep
        osc.type = 'sine';
        osc.frequency.setValueAtTime(600, now);
        osc.frequency.exponentialRampToValueAtTime(880, now + 0.12);
        gain.gain.setValueAtTime(0.25, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.3);
        osc.start(now);
        osc.stop(now + 0.35);
      } else {
        // High alert siren sweep
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(800, now);
        osc.frequency.linearRampToValueAtTime(1400, now + 0.15);
        osc.frequency.linearRampToValueAtTime(800, now + 0.3);
        gain.gain.setValueAtTime(0.35, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.45);
        osc.start(now);
        osc.stop(now + 0.45);
      }
    } catch (e) {
      console.warn('Audio tone synthesis error:', e);
    }
  }

  // Speak owner recognition greeting
  public speakOwnerWelcome(customText?: string) {
    if (this.muted) return;
    this.playTone('authorized');

    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();

    const text = customText || 'Welcome back! Owner verified.';
    const utterance = new SpeechSynthesisUtterance(text);
    if (this.voice) utterance.voice = this.voice;
    utterance.rate = 1.0;
    utterance.pitch = 1.1; // Friendly tone
    utterance.volume = 1.0;
    window.speechSynthesis.speak(utterance);
  }

  // Speak warning: "Hey — please step away from the bag."
  public speakWarning(customText?: string) {
    if (this.muted) return;
    this.playTone('warn');

    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();

    const text = customText || 'Hey — please step away from the bag.';
    const utterance = new SpeechSynthesisUtterance(text);
    if (this.voice) utterance.voice = this.voice;
    utterance.rate = 1.0;
    utterance.pitch = 1.0;
    utterance.volume = 1.0;
    window.speechSynthesis.speak(utterance);
  }

  // Speak alert: "Security alert. Step away now." and sound warble siren
  public speakAlert(customText?: string) {
    if (this.muted) return;
    this.startWarbleSiren(6);

    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();

    const text = customText || 'Security alert. Step away now.';
    const utterance = new SpeechSynthesisUtterance(text);
    if (this.voice) utterance.voice = this.voice;
    utterance.rate = 1.05;
    utterance.pitch = 0.95; // Stern, authoritative tone
    utterance.volume = 1.0;
    window.speechSynthesis.speak(utterance);
  }

  public speakTest(text: string = 'Gear Guardian audio active. System armed and watching.') {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    this.playTone('warn');
    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    if (this.voice) utterance.voice = this.voice;
    utterance.rate = 1.0;
    utterance.volume = 1.0;
    window.speechSynthesis.speak(utterance);
  }
}

export const speechService = new SpeechService();
