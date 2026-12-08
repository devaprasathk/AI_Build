export type AudioMood =
  | 'primordial'
  | 'ocean'
  | 'fuca'
  | 'luca'
  | 'diversify'
  | 'adapt'
  | 'microscopic'
  | 'menu'
  | 'game';

export class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private volume = 0.75;
  private masterGain: GainNode | null = null;
  private droneOsc: OscillatorNode | null = null;
  private droneSubOsc: OscillatorNode | null = null;
  private droneGain: GainNode | null = null;
  private droneFilter: BiquadFilterNode | null = null;

  public isMuted(): boolean {
    return this.muted;
  }

  public getVolume(): number {
    return this.volume;
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    this.applyMasterGain();
  }

  public toggleMute(): boolean {
    this.muted = !this.muted;
    this.applyMasterGain();
    return this.muted;
  }

  public setVolume(vol: number): void {
    this.volume = Math.max(0, Math.min(1, vol));
    this.applyMasterGain();
  }

  private applyMasterGain(): void {
    if (this.masterGain && this.ctx) {
      const target = this.muted ? 0 : this.volume;
      this.masterGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.08);
    }
  }

  public init(): void {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return;
    }
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    this.ctx = new AudioCtx();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = this.muted ? 0 : this.volume;
    this.masterGain.connect(this.ctx.destination);

    // Dual-oscillator evolving ambient drone
    this.droneOsc = this.ctx.createOscillator();
    this.droneSubOsc = this.ctx.createOscillator();
    this.droneGain = this.ctx.createGain();
    this.droneFilter = this.ctx.createBiquadFilter();

    this.droneFilter.type = 'lowpass';
    this.droneFilter.frequency.value = 180;

    this.droneOsc.type = 'sine';
    this.droneOsc.frequency.value = 58;
    this.droneSubOsc.type = 'triangle';
    this.droneSubOsc.frequency.value = 87;

    this.droneGain.gain.value = 0.06;

    this.droneOsc.connect(this.droneFilter);
    this.droneSubOsc.connect(this.droneFilter);
    this.droneFilter.connect(this.droneGain);
    this.droneGain.connect(this.masterGain);

    this.droneOsc.start();
    this.droneSubOsc.start();
  }

  public setSceneMood(mood: AudioMood): void {
    if (!this.ctx || !this.droneOsc || !this.droneSubOsc || !this.droneFilter || !this.droneGain) return;
    const now = this.ctx.currentTime;

    const presets: Record<AudioMood, { f1: number; f2: number; cutoff: number; gain: number }> = {
      primordial: { f1: 42, f2: 63, cutoff: 110, gain: 0.075 },
      ocean: { f1: 52, f2: 78, cutoff: 150, gain: 0.065 },
      fuca: { f1: 62, f2: 93, cutoff: 190, gain: 0.065 },
      luca: { f1: 74, f2: 111, cutoff: 260, gain: 0.08 },
      diversify: { f1: 82, f2: 123, cutoff: 280, gain: 0.075 },
      adapt: { f1: 68, f2: 102, cutoff: 230, gain: 0.065 },
      microscopic: { f1: 58, f2: 87, cutoff: 185, gain: 0.055 },
      menu: { f1: 55, f2: 82.5, cutoff: 175, gain: 0.055 },
      game: { f1: 58, f2: 87, cutoff: 180, gain: 0.05 },
    };

    const p = presets[mood];
    this.droneOsc.frequency.setTargetAtTime(p.f1, now, 0.8);
    this.droneSubOsc.frequency.setTargetAtTime(p.f2, now, 0.8);
    this.droneFilter.frequency.setTargetAtTime(p.cutoff, now, 0.8);
    this.droneGain.gain.setTargetAtTime(p.gain, now, 0.6);
  }

  public playTone(
    freq: number,
    endFreq: number,
    duration: number,
    type: OscillatorType = 'sine',
    volume = 0.12
  ): void {
    if (this.muted || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);

    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + duration);
  }

  public playLucaReveal(): void {
    this.playTone(146.8, 220, 1.4, 'sine', 0.11);
    setTimeout(() => this.playTone(220, 329.6, 1.4, 'sine', 0.09), 180);
    setTimeout(() => this.playTone(440, 523.25, 1.6, 'triangle', 0.06), 360);
  }

  public playTransition(): void {
    this.playTone(180, 270, 0.7, 'sine', 0.05);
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
