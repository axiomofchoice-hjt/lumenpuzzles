type SoundName = 'plus' | 'minus' | 'error' | 'undo' | 'hint' | 'win' | 'click';

class SoundEngine {
  private context: AudioContext | null = null;
  private enabled = true;
  private unlocked = false;

  setEnabled(enabled: boolean) {
    this.enabled = enabled;
  }

  private getContext(): AudioContext | null {
    if (!this.enabled) return null;
    if (typeof window === 'undefined') return null;
    if (!this.context) {
      const Constructor =
        window.AudioContext ??
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Constructor) return null;
      this.context = new Constructor();
    }
    if (this.context.state === 'suspended') void this.context.resume();
    return this.context;
  }

  /** Force the audio device to initialise before the first real sound. */
  unlock() {
    if (!this.enabled) return;
    const context = this.getContext();
    if (!context || this.unlocked) return;
    this.unlocked = true;
    // A silent one-sample buffer is enough to start the audio pipeline; doing
    // this on the first tile click instead can stall the UI for up to ~1s on
    // Windows while the output device spins up.
    const buffer = context.createBuffer(1, 1, context.sampleRate);
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.connect(context.destination);
    source.start(0);
  }

  private tone(
    frequency: number,
    duration: number,
    options: {
      type?: OscillatorType;
      volume?: number;
      delay?: number;
      slideTo?: number;
    } = {},
  ) {
    const context = this.getContext();
    if (!context) return;
    const { type = 'sine', volume = 0.08, delay = 0, slideTo } = options;
    const start = context.currentTime + delay;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, start);
    if (slideTo) {
      oscillator.frequency.exponentialRampToValueAtTime(slideTo, start + duration);
    }
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.start(start);
    oscillator.stop(start + duration + 0.02);
  }

  play(name: SoundName) {
    switch (name) {
      case 'plus':
        this.tone(523.25, 0.26, { type: 'sine', volume: 0.07 });
        this.tone(783.99, 0.28, { type: 'sine', volume: 0.035, delay: 0.025 });
        break;
      case 'minus':
        this.tone(293.66, 0.24, { type: 'triangle', volume: 0.055 });
        this.tone(220, 0.22, { type: 'sine', volume: 0.025, delay: 0.02 });
        break;
      case 'error':
        this.tone(150, 0.13, { type: 'triangle', volume: 0.055, slideTo: 110 });
        break;
      case 'undo':
        this.tone(330, 0.1, { type: 'sine', volume: 0.04, slideTo: 440 });
        break;
      case 'hint':
        this.tone(880, 0.18, { type: 'sine', volume: 0.045 });
        this.tone(1174.66, 0.22, { type: 'sine', volume: 0.03, delay: 0.06 });
        break;
      case 'click':
        this.tone(660, 0.07, { type: 'sine', volume: 0.035 });
        break;
      case 'win':
        [523.25, 659.25, 783.99, 1046.5, 1318.51].forEach((note, index) => {
          this.tone(note, 0.5, {
            type: 'sine',
            volume: 0.055 - index * 0.006,
            delay: index * 0.085,
          });
        });
        this.tone(261.63, 0.9, { type: 'triangle', volume: 0.025 });
        break;
    }
  }
}

export const sound = new SoundEngine();
