// Lightweight Web Audio API engine for calm ambient playback and subtle UI chimes.

class NookAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private padGain: GainNode | null = null;
  private oscillators: OscillatorNode[] = [];
  private lfo: OscillatorNode | null = null;
  private currentVolume = 0.68;
  private padActive = false;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = Math.pow(this.currentVolume, 1.8) * 0.22;
      this.masterGain.connect(this.ctx.destination);
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public setVolume(normalized: number): void {
    this.currentVolume = Math.max(0, Math.min(1, normalized));
    if (this.ctx && this.masterGain) {
      const target = this.currentVolume <= 0.005 ? 0 : Math.pow(this.currentVolume, 1.8) * 0.22;
      this.masterGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.04);
    }
  }

  public startPad(chordHz: number[]): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    this.stopPad(true);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 540;
    filter.Q.value = 0.7;

    const padGain = ctx.createGain();
    padGain.gain.setValueAtTime(0.0001, ctx.currentTime);
    padGain.gain.exponentialRampToValueAtTime(0.45, ctx.currentTime + 0.9);

    filter.connect(padGain);
    padGain.connect(this.masterGain);

    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.type = 'sine';
    lfo.frequency.value = 0.14;
    lfoGain.gain.value = 180;
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);
    lfo.start();

    const oscs: OscillatorNode[] = [];
    chordHz.forEach((hz, idx) => {
      const osc = ctx.createOscillator();
      osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
      osc.frequency.value = hz;
      osc.detune.value = (idx - 1.5) * 4.5;

      const voiceGain = ctx.createGain();
      voiceGain.gain.value = idx === 0 ? 0.34 : 0.2;

      osc.connect(voiceGain);
      voiceGain.connect(filter);
      osc.start();
      oscs.push(osc);
    });

    this.padGain = padGain;
    this.oscillators = oscs;
    this.lfo = lfo;
    this.padActive = true;
  }

  public stopPad(immediate = false): void {
    if (!this.padActive && this.oscillators.length === 0) return;

    const oldOscs = this.oscillators;
    const oldLfo = this.lfo;
    const oldGain = this.padGain;

    this.oscillators = [];
    this.lfo = null;
    this.padGain = null;
    this.padActive = false;

    if (!this.ctx || !oldGain) {
      oldOscs.forEach((o) => {
        try { o.stop(); } catch {}
      });
      try { oldLfo?.stop(); } catch {}
      return;
    }

    const now = this.ctx.currentTime;
    const fadeSec = immediate ? 0.08 : 0.45;
    try {
      oldGain.gain.cancelScheduledValues(now);
      oldGain.gain.setValueAtTime(Math.max(0.0001, oldGain.gain.value), now);
      oldGain.gain.exponentialRampToValueAtTime(0.0001, now + fadeSec);
    } catch {}

    window.setTimeout(() => {
      oldOscs.forEach((o) => {
        try { o.stop(); o.disconnect(); } catch {}
      });
      try { oldLfo?.stop(); oldLfo?.disconnect(); } catch {}
      try { oldGain.disconnect(); } catch {}
    }, fadeSec * 1000 + 60);
  }

  public playChime(kind: 'charge' | 'timer' | 'connect' | 'tick'): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const out = ctx.createGain();
    out.connect(ctx.destination);

    if (kind === 'tick') {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(620, now);
      out.gain.setValueAtTime(0.025, now);
      out.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);
      osc.connect(out);
      osc.start(now);
      osc.stop(now + 0.06);
      return;
    }

    const notes =
      kind === 'charge'
        ? [523.25, 659.25]
        : kind === 'connect'
          ? [440, 587.33, 880]
          : [587.33, 739.99, 880];

    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const noteGain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.085);
      noteGain.gain.setValueAtTime(0.0001, now + i * 0.085);
      noteGain.gain.exponentialRampToValueAtTime(0.08, now + i * 0.085 + 0.025);
      noteGain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.085 + 0.55);
      osc.connect(noteGain);
      noteGain.connect(out);
      osc.start(now + i * 0.085);
      osc.stop(now + i * 0.085 + 0.6);
    });
  }
}

export const audioEngine = new NookAudioEngine();
