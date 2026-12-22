/**
 * Lightweight Web Audio synthesizer for crisp sci-fi SFX and a subtle ambient
 * space synth bed — zero external MP3 downloads required.
 * Includes a master compressor, per-cue cooldown throttling (prevents overlap
 * distortion during fast typing), and separate SFX / Music mute controls.
 */
class SpaceAudioEngine {
  private ctx: AudioContext | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private sfxGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private musicTimer: number | null = null;
  private musicStep = 0;

  private sfxEnabled = true;
  private musicEnabled = true;
  private musicRequested = false;
  private musicDucked = false;
  private appHidden = false;
  private cooldowns = new Map<string, number>();

  /**
   * Must be called synchronously inside a user gesture (click/tap) so iOS Safari
   * and Android Chrome unlock the hardware Web Audio pipeline immediately.
   */
  public unlock(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    try {
      const buffer = ctx.createBuffer(1, 1, 22050);
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.connect(ctx.destination);
      source.start(0);
    } catch {
      // Ignore unlock edge cases on restricted browsers
    }
  }

  /** Cleanly suspends audio when the browser tab becomes hidden and restores safely on return. */
  public setAppHidden(hidden: boolean): void {
    this.appHidden = hidden;
    if (hidden) {
      this.stopMusicLoop();
      if (this.musicGain && this.ctx) {
        this.musicGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.05);
      }
      if (this.ctx && this.ctx.state === 'running') {
        this.ctx.suspend().catch(() => {});
      }
      return;
    }

    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (this.musicEnabled && this.musicRequested) {
      if (this.musicGain && this.ctx) {
        this.musicGain.gain.setTargetAtTime(
          this.musicDucked ? 0.035 : 0.11,
          this.ctx.currentTime,
          0.2
        );
      }
      this.startMusicLoop();
    }
  }

  public setEnabled(enabled: boolean): void {
    this.sfxEnabled = enabled;
  }

  public isEnabled(): boolean {
    return this.sfxEnabled;
  }

  public setMusicEnabled(enabled: boolean): void {
    this.musicEnabled = enabled;
    if (this.musicGain && this.ctx) {
      this.musicGain.gain.setTargetAtTime(
        enabled && this.musicRequested ? 0.11 : 0,
        this.ctx.currentTime,
        0.18
      );
    }
    if (!enabled) {
      this.stopMusicLoop();
    } else if (this.musicRequested) {
      this.startMusicLoop();
    }
  }

  public isMusicEnabled(): boolean {
    return this.musicEnabled;
  }

  public setMusicActive(active: boolean): void {
    this.musicRequested = active;
    if (!active) {
      this.stopMusicLoop();
      if (this.musicGain && this.ctx) {
        this.musicGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.2);
      }
      return;
    }
    if (this.musicEnabled) {
      if (this.appHidden) return;
      this.ensureContext();
      if (this.musicGain && this.ctx) {
        this.musicGain.gain.setTargetAtTime(0.11, this.ctx.currentTime, 0.35);
      }
      this.startMusicLoop();
    }
  }

  public setMusicDuck(ducked: boolean): void {
    this.musicDucked = ducked;
    if (!this.musicGain || !this.ctx || !this.musicEnabled || !this.musicRequested || this.appHidden) {
      return;
    }
    this.musicGain.gain.setTargetAtTime(ducked ? 0.035 : 0.11, this.ctx.currentTime, 0.15);
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();

      this.compressor = this.ctx.createDynamicsCompressor();
      this.compressor.threshold.setValueAtTime(-16, this.ctx.currentTime);
      this.compressor.knee.setValueAtTime(18, this.ctx.currentTime);
      this.compressor.ratio.setValueAtTime(6, this.ctx.currentTime);
      this.compressor.connect(this.ctx.destination);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.setValueAtTime(0.95, this.ctx.currentTime);
      this.sfxGain.connect(this.compressor);

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.setValueAtTime(0, this.ctx.currentTime);
      this.musicGain.connect(this.compressor);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  /** Returns false if the same cue fired too recently (prevents audio clipping/mud). */
  private canPlay(key: string, minIntervalMs: number): boolean {
    const now = performance.now();
    const prev = this.cooldowns.get(key) ?? 0;
    if (now - prev < minIntervalMs) return false;
    this.cooldowns.set(key, now);
    return true;
  }

  private startMusicLoop(): void {
    if (
      typeof window === 'undefined' ||
      this.musicTimer !== null ||
      !this.musicEnabled ||
      this.appHidden
    ) {
      return;
    }
    // D-minor atmospheric sci-fi bass & shimmer pattern
    const bassNotes = [73.42, 73.42, 58.27, 65.41]; // D2, D2, Bb1, C2
    const arpNotes = [293.66, 349.23, 440.0, 523.25, 440.0, 349.23, 329.63, 293.66];

    const tick = () => {
      if (!this.musicEnabled || !this.musicRequested) return;
      const ctx = this.ctx;
      const out = this.musicGain;
      if (!ctx || !out || ctx.state !== 'running') return;

      const now = ctx.currentTime;
      const step = this.musicStep;
      this.musicStep += 1;

      // Soft warm bass pulse every 4 ticks
      if (step % 4 === 0) {
        const bassFreq = bassNotes[(step / 4) % bassNotes.length];
        const osc = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const g = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(bassFreq, now);
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(210, now);
        g.gain.setValueAtTime(0.001, now);
        g.gain.linearRampToValueAtTime(0.26, now + 0.08);
        g.gain.exponentialRampToValueAtTime(0.001, now + 1.55);
        osc.connect(filter);
        filter.connect(g);
        g.connect(out);
        osc.start(now);
        osc.stop(now + 1.6);
      }

      // Delicate crystalline arp shimmer
      const arpFreq = arpNotes[step % arpNotes.length];
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(arpFreq, now);
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.09, now + 0.025);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
      osc.connect(g);
      g.connect(out);
      osc.start(now);
      osc.stop(now + 0.44);
    };

    tick();
    this.musicTimer = window.setInterval(tick, 440);
  }

  private stopMusicLoop(): void {
    if (this.musicTimer !== null && typeof window !== 'undefined') {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  public playLaser(combo = 1): void {
    if (!this.sfxEnabled || !this.canPlay('laser', 36)) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const click = ctx.createOscillator();
    const gain = ctx.createGain();
    const pitchBoost = Math.min(280, combo * 10);

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(720 + pitchBoost, now);
    osc.frequency.exponentialRampToValueAtTime(160, now + 0.075);

    click.type = 'triangle';
    click.frequency.setValueAtTime(1650 + pitchBoost * 0.5, now);
    click.frequency.exponentialRampToValueAtTime(420, now + 0.028);

    gain.gain.setValueAtTime(0.055, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.082);

    osc.connect(gain);
    click.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    click.start(now);
    osc.stop(now + 0.086);
    click.stop(now + 0.032);
  }

  public playError(): void {
    if (!this.sfxEnabled || !this.canPlay('error', 90)) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'square';
    osc.frequency.setValueAtTime(155, now);
    osc.frequency.linearRampToValueAtTime(108, now + 0.11);

    gain.gain.setValueAtTime(0.05, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.125);
  }

  public playExplosion(isHeavy = false): void {
    if (!this.sfxEnabled || !this.canPlay(isHeavy ? 'expHeavy' : 'exp', isHeavy ? 110 : 75)) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;

    const now = ctx.currentTime;
    const duration = isHeavy ? 0.42 : 0.25;

    const bufferSize = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i += 1) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufferSize, 1.35);
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(isHeavy ? 980 : 1280, now);
    filter.frequency.exponentialRampToValueAtTime(110, now + duration);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(isHeavy ? 0.18 : 0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    noise.start(now);

    // Subtle punchy sub-thump on heavy kills
    if (isHeavy) {
      const sub = ctx.createOscillator();
      const sg = ctx.createGain();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(110, now);
      sub.frequency.exponentialRampToValueAtTime(34, now + 0.34);
      sg.gain.setValueAtTime(0.2, now);
      sg.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
      sub.connect(sg);
      sg.connect(this.sfxGain);
      sub.start(now);
      sub.stop(now + 0.37);
    }
  }

  public playShieldHit(): void {
    if (!this.sfxEnabled || !this.canPlay('shield', 180)) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(185, now);
    osc.frequency.exponentialRampToValueAtTime(48, now + 0.3);

    gain.gain.setValueAtTime(0.2, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.33);
  }

  public playBossWarning(): void {
    if (!this.sfxEnabled || !this.canPlay('bossWarn', 900)) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;

    const now = ctx.currentTime;
    [0, 0.36].forEach((offset) => {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      const t = now + offset;
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(125, t);
      osc.frequency.linearRampToValueAtTime(88, t + 0.28);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(420, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.14, t + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(t);
      osc.stop(t + 0.32);
    });
  }

  public playComboMilestone(): void {
    if (!this.sfxEnabled || !this.canPlay('milestone', 320)) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;

    const now = ctx.currentTime;
    [587.33, 739.99, 880, 1174.66].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      const t = now + i * 0.05;
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.055, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
      osc.connect(g);
      g.connect(this.sfxGain!);
      osc.start(t);
      osc.stop(t + 0.19);
    });
  }

  public playBossVictory(): void {
    if (!this.sfxEnabled || !this.canPlay('victory', 600)) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;

    const now = ctx.currentTime;
    [293.66, 369.99, 440, 587.33, 739.99].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      const t = now + i * 0.085;
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.08, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.48);
      osc.connect(g);
      g.connect(this.sfxGain!);
      osc.start(t);
      osc.stop(t + 0.5);
    });
  }

  public playWaveUp(): void {
    if (!this.sfxEnabled || !this.canPlay('wave', 350)) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;

    const now = ctx.currentTime;
    [440, 554.37, 659.25].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const start = now + idx * 0.065;

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.055, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.24);

      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(start);
      osc.stop(start + 0.25);
    });
  }
}

export const spaceAudio = new SpaceAudioEngine();
