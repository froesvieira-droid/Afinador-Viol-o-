export type BeatAccent = 'accent' | 'normal' | 'mute';
export type MetronomeTimbre = 'woodblock' | 'digital' | 'percussion' | 'classic';
export type SubdivisionOption = 1 | 2 | 3 | 4;

export interface TimeSignatureSpec {
  id: string;
  label: string;
  beats: number;
  noteValue: number;
}

export const TIME_SIGNATURES: TimeSignatureSpec[] = [
  { id: '2/4', label: '2/4', beats: 2, noteValue: 4 },
  { id: '3/4', label: '3/4', beats: 3, noteValue: 4 },
  { id: '4/4', label: '4/4', beats: 4, noteValue: 4 },
  { id: '5/4', label: '5/4', beats: 5, noteValue: 4 },
  { id: '6/8', label: '6/8', beats: 6, noteValue: 8 },
  { id: '7/8', label: '7/8', beats: 7, noteValue: 8 },
  { id: '12/8', label: '12/8', beats: 12, noteValue: 8 },
];

export interface MetronomeConfig {
  bpm: number;
  beatsPerMeasure: number;
  noteValue: number;
  subdivision: SubdivisionOption;
  accents: BeatAccent[];
  timbre: MetronomeTimbre;
  volume: number;
}

export interface ScheduledTickEvent {
  beatIndex: number;
  subIndex: number;
  accent: BeatAccent;
  time: number;
}

export class PrecisionMetronome {
  private ctx: AudioContext | null = null;
  private timerId: number | null = null;
  private isRunning = false;

  private nextNoteTime = 0;
  private currentStep = 0;

  private config: MetronomeConfig;
  private onBeatCallback: ((beatIndex: number, subIndex: number, accent: BeatAccent) => void) | null = null;
  private scheduledUIQueue: ScheduledTickEvent[] = [];
  private rafId: number | null = null;

  private readonly lookaheadMs = 25;
  private readonly scheduleAheadTimeSec = 0.12;

  constructor(initialConfig: MetronomeConfig) {
    this.config = { ...initialConfig };
  }

  public setConfig(next: Partial<MetronomeConfig>): void {
    const prevBeats = this.config.beatsPerMeasure;
    this.config = { ...this.config, ...next };
    if (next.beatsPerMeasure !== undefined && next.beatsPerMeasure !== prevBeats) {
      this.currentStep = 0;
    }
  }

  public setOnBeat(cb: (beatIndex: number, subIndex: number, accent: BeatAccent) => void): void {
    this.onBeatCallback = cb;
  }

  private ensureContext(): AudioContext {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  public start(): void {
    if (this.isRunning) return;
    const ctx = this.ensureContext();
    this.isRunning = true;
    this.currentStep = 0;
    this.scheduledUIQueue = [];
    this.nextNoteTime = ctx.currentTime + 0.04;

    this.timerId = window.setInterval(() => this.scheduler(), this.lookaheadMs);
    this.startUiLoop();
  }

  public stop(): void {
    this.isRunning = false;
    if (this.timerId !== null) {
      window.clearInterval(this.timerId);
      this.timerId = null;
    }
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.scheduledUIQueue = [];
  }

  private startUiLoop(): void {
    const tick = () => {
      if (!this.isRunning || !this.ctx) return;
      const now = this.ctx.currentTime;
      while (this.scheduledUIQueue.length > 0 && this.scheduledUIQueue[0].time <= now + 0.015) {
        const ev = this.scheduledUIQueue.shift()!;
        this.onBeatCallback?.(ev.beatIndex, ev.subIndex, ev.accent);
      }
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  private scheduler(): void {
    if (!this.ctx || !this.isRunning) return;
    while (this.nextNoteTime < this.ctx.currentTime + this.scheduleAheadTimeSec) {
      this.scheduleCurrentStep(this.nextNoteTime);
      this.advanceStep();
    }
  }

  private advanceStep(): void {
    // For compound meters (6/8, 7/8, 12/8), each beat represents an eighth note if noteValue === 8,
    // or quarter-based BPM. Keeping BPM aligned with beat click makes BPM intuitive across all meters.
    const secondsPerBeat = 60.0 / this.config.bpm;
    const stepDuration = secondsPerBeat / this.config.subdivision;
    this.nextNoteTime += stepDuration;

    const totalSteps = this.config.beatsPerMeasure * this.config.subdivision;
    this.currentStep = (this.currentStep + 1) % totalSteps;
  }

  private scheduleCurrentStep(time: number): void {
    if (!this.ctx) return;

    const subIndex = this.currentStep % this.config.subdivision;
    const beatIndex = Math.floor(this.currentStep / this.config.subdivision);
    const beatAccent = this.config.accents[beatIndex] ?? 'normal';

    this.scheduledUIQueue.push({
      beatIndex,
      subIndex,
      accent: beatAccent,
      time,
    });

    if (beatAccent === 'mute') {
      return;
    }

    const isSubdivision = subIndex !== 0;
    const level = isSubdivision ? 'sub' : beatAccent;
    this.triggerSound(time, level);
  }

  private triggerSound(time: number, level: 'accent' | 'normal' | 'sub'): void {
    if (!this.ctx) return;
    const ctx = this.ctx;
    const masterVol = Math.max(0.001, this.config.volume);
    const gainScale = level === 'accent' ? 1.0 : level === 'normal' ? 0.65 : 0.34;
    const gainValue = masterVol * gainScale;

    if (this.config.timbre === 'woodblock') {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc.type = 'triangle';
      const baseFreq = level === 'accent' ? 1120 : level === 'normal' ? 840 : 620;
      osc.frequency.setValueAtTime(baseFreq, time);
      osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.72, time + 0.045);

      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(baseFreq * 1.1, time);
      filter.Q.setValueAtTime(4.5, time);

      gain.gain.setValueAtTime(0.001, time);
      gain.gain.linearRampToValueAtTime(gainValue, time + 0.002);
      gain.gain.exponentialRampToValueAtTime(0.001, time + 0.065);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);

      osc.start(time);
      osc.stop(time + 0.07);
    } else if (this.config.timbre === 'digital') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const freq = level === 'accent' ? 1560 : level === 'normal' ? 1040 : 780;
      osc.frequency.setValueAtTime(freq, time);

      gain.gain.setValueAtTime(0.001, time);
      gain.gain.linearRampToValueAtTime(gainValue * 0.75, time + 0.002);
      gain.gain.exponentialRampToValueAtTime(0.001, time + 0.045);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(time);
      osc.stop(time + 0.05);
    } else if (this.config.timbre === 'percussion') {
      // Crisp rimshot / hi-hat click
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'square';
      const freq = level === 'accent' ? 420 : level === 'normal' ? 310 : 240;
      osc.frequency.setValueAtTime(freq, time);
      osc.frequency.exponentialRampToValueAtTime(110, time + 0.03);

      const filter = ctx.createBiquadFilter();
      filter.type = 'highpass';
      filter.frequency.setValueAtTime(level === 'sub' ? 2200 : 900, time);

      gain.gain.setValueAtTime(0.001, time);
      gain.gain.linearRampToValueAtTime(gainValue * 0.5, time + 0.001);
      gain.gain.exponentialRampToValueAtTime(0.001, time + 0.04);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start(time);
      osc.stop(time + 0.045);
    } else {
      // Classic mechanical pendulum tick
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const freq = level === 'accent' ? 920 : level === 'normal' ? 660 : 500;
      osc.frequency.setValueAtTime(freq, time);
      osc.frequency.exponentialRampToValueAtTime(220, time + 0.025);

      gain.gain.setValueAtTime(0.001, time);
      gain.gain.linearRampToValueAtTime(gainValue * 0.9, time + 0.001);
      gain.gain.exponentialRampToValueAtTime(0.001, time + 0.032);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(time);
      osc.stop(time + 0.035);
    }
  }

  public dispose(): void {
    this.stop();
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}

export function getTempoItalianMarking(bpm: number): string {
  if (bpm < 45) return 'Grave';
  if (bpm < 60) return 'Largo';
  if (bpm < 68) return 'Adagio';
  if (bpm < 80) return 'Andante';
  if (bpm < 100) return 'Moderato';
  if (bpm < 120) return 'Allegretto';
  if (bpm < 148) return 'Allegro';
  if (bpm < 176) return 'Vivace';
  if (bpm < 208) return 'Presto';
  return 'Prestissimo';
}
