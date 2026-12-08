export class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private droneOsc: OscillatorNode | null = null;
  private droneGain: GainNode | null = null;

  public isMuted(): boolean {
    return this.muted;
  }

  public toggleMute(): boolean {
    this.muted = !this.muted;
    if (this.droneGain && this.ctx) {
      this.droneGain.gain.setTargetAtTime(this.muted ? 0 : 0.045, this.ctx.currentTime, 0.1);
    }
    return this.muted;
  }

  public init(): void {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return;
    }
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    this.ctx = new AudioCtx();

    // Subtle deep cellular ambient drone
    this.droneOsc = this.ctx.createOscillator();
    this.droneGain = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 180;

    this.droneOsc.type = 'sine';
    this.droneOsc.frequency.value = 58;
    this.droneGain.gain.value = this.muted ? 0 : 0.045;

    this.droneOsc.connect(filter);
    filter.connect(this.droneGain);
    this.droneGain.connect(this.ctx.destination);
    this.droneOsc.start();
  }

  public playTone(
    freq: number,
    endFreq: number,
    duration: number,
    type: OscillatorType = 'sine',
    volume = 0.12
  ): void {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);

    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  public playConsume(): void {
    this.playTone(420, 740, 0.14, 'sine', 0.09);
  }

  public playDash(): void {
    this.playTone(190, 95, 0.18, 'triangle', 0.11);
  }

  public playPulse(): void {
    this.playTone(320, 680, 0.35, 'sine', 0.11);
    setTimeout(() => this.playTone(540, 280, 0.28, 'sine', 0.07), 80);
  }

  public playPurge(): void {
    this.playTone(260, 520, 0.25, 'triangle', 0.1);
  }

  public playHurt(): void {
    this.playTone(145, 55, 0.22, 'sawtooth', 0.12);
  }

  public playLevelUp(): void {
    this.playTone(360, 540, 0.18, 'sine', 0.1);
    setTimeout(() => this.playTone(540, 720, 0.25, 'sine', 0.1), 110);
  }
}
