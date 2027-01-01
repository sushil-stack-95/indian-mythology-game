/**
 * Zero-dependency Web Audio procedural soundscape for flight wind, flaps, rings,
 * Wing Gusts, Talon Strikes, and Katha Scrolls.
 */
export class AudioSynth {
  private ctx: AudioContext | null = null;
  private windGain: GainNode | null = null;
  private muted = false;

  public unlock(): void {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return;
    }
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    this.ctx = new AudioCtx();
    // Create filtered white-noise loop for air wind rush
    const bufferSize = this.ctx.sampleRate * 2;
    const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const source = this.ctx.createBufferSource();
    source.buffer = noiseBuffer;
    source.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 340;
    filter.Q.value = 0.8;

    this.windGain = this.ctx.createGain();
    this.windGain.gain.value = 0;

    source.connect(filter);
    filter.connect(this.windGain);
    this.windGain.connect(this.ctx.destination);
    source.start();
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (muted && this.windGain && this.ctx) {
      this.windGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.05);
    }
  }

  public updateWind(speed: number, active: boolean): void {
    if (!this.ctx || !this.windGain || this.muted) return;
    const target = active ? Math.min(0.11, Math.max(0.01, (speed - 8) * 0.0028)) : 0;
    this.windGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.1);
  }

  public playFlap(): void {
    this.playSweep(190, 85, 0.18, 'triangle', 0.12);
  }

  public playWingGust(): void {
    this.playSweep(520, 140, 0.3, 'sawtooth', 0.11);
  }

  public playTalonStrike(): void {
    this.playSweep(640, 110, 0.24, 'square', 0.13);
  }

  public playRingPass(): void {
    this.playTone(523.25, 0.16, 'sine', 0.11);
    setTimeout(() => this.playTone(659.25, 0.22, 'sine', 0.1), 70);
  }

  public playScrollCollect(): void {
    this.playTone(587.33, 0.18, 'triangle', 0.12);
    setTimeout(() => this.playTone(880.0, 0.28, 'triangle', 0.12), 90);
    setTimeout(() => this.playTone(1174.66, 0.38, 'sine', 0.1), 190);
  }

  public playHit(): void {
    this.playSweep(160, 55, 0.25, 'sawtooth', 0.16);
  }

  private playTone(freq: number, duration: number, type: OscillatorType, volume: number): void {
    if (!this.ctx || this.muted) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(volume, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + duration);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start();
    osc.stop(this.ctx.currentTime + duration);
  }

  private playSweep(startFreq: number, endFreq: number, duration: number, type: OscillatorType, volume: number): void {
    if (!this.ctx || this.muted) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(startFreq, this.ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), this.ctx.currentTime + duration);
    gain.gain.setValueAtTime(volume, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + duration);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start();
    osc.stop(this.ctx.currentTime + duration);
  }
}
