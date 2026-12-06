import type { StrumStroke } from '../data/rhythms';

export type BeatAccent = 'accent' | 'normal' | 'mute';
export type MetronomeTimbre = 'guitar' | 'woodblock' | 'digital' | 'percussion' | 'classic';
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
  strumPattern?: StrumStroke[] | null;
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
    const prevSub = this.config.subdivision;
    this.config = { ...this.config, ...next };
    if (
      (next.beatsPerMeasure !== undefined && next.beatsPerMeasure !== prevBeats) ||
      (next.subdivision !== undefined && next.subdivision !== prevSub)
    ) {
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
    const strumPattern = this.config.strumPattern;

    if (strumPattern && strumPattern.length > 0) {
      const stroke = strumPattern[this.currentStep % strumPattern.length] ?? 'rest';
      const mappedAccent: BeatAccent =
        stroke === 'down-roll' || stroke === 'down-bass'
          ? 'accent'
          : stroke === 'rest'
            ? 'mute'
            : 'normal';

      this.scheduledUIQueue.push({
        beatIndex,
        subIndex,
        accent: mappedAccent,
        time,
      });

      if (stroke === 'rest') {
        return;
      }

      if (this.config.timbre === 'guitar') {
        this.triggerGuitarStrum(time, stroke);
      } else {
        const level =
          stroke === 'down-roll' || stroke === 'down-bass'
            ? 'accent'
            : stroke === 'up'
              ? 'sub'
              : 'normal';
        this.triggerSound(time, level);
      }
      return;
    }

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

  private triggerGuitarStrum(time: number, stroke: StrumStroke): void {
    if (!this.ctx || this.config.volume <= 0.001) return;
    const ctx = this.ctx;
    const masterVol = this.config.volume;

    if (stroke === 'mute') {
      // Percussive string palm mute ("abafado")
      const bufferSize = Math.floor(ctx.sampleRate * 0.045);
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.25));
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;

      const bandpass = ctx.createBiquadFilter();
      bandpass.type = 'bandpass';
      bandpass.frequency.setValueAtTime(950, time);
      bandpass.Q.setValueAtTime(1.8, time);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(masterVol * 0.7, time);
      gain.gain.exponentialRampToValueAtTime(0.001, time + 0.045);

      noise.connect(bandpass);
      bandpass.connect(gain);
      gain.connect(ctx.destination);
      noise.start(time);
      return;
    }

    // Open-string / warm Em acoustic brush harmonics
    const upperStrings = [164.81, 196.0, 246.94, 329.63]; // E3, G3, B3, E4
    const fullChord = [82.41, 123.47, 164.81, 196.0, 246.94, 329.63]; // E2..E4

    const notes =
      stroke === 'down-roll'
        ? fullChord
        : stroke === 'down-bass'
          ? [82.41, ...upperStrings]
          : stroke === 'down'
            ? upperStrings
            : [...upperStrings].reverse();

    const stagger =
      stroke === 'down-roll'
        ? 0.025
        : stroke === 'down-bass'
          ? 0.011
          : 0.0085;
    const duration =
      stroke === 'down-roll'
        ? 0.46
        : stroke === 'down-bass'
          ? 0.34
          : stroke === 'down'
            ? 0.22
            : 0.17;
    const baseGain =
      stroke === 'down-roll'
        ? 0.24
        : stroke === 'down-bass'
          ? 0.25
          : stroke === 'down'
            ? 0.17
            : 0.14;

    notes.forEach((freq, idx) => {
      const startTime = time + idx * stagger;
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      const isBass = idx === 0 && (stroke === 'down-roll' || stroke === 'down-bass');
      osc.type = isBass ? 'triangle' : 'sawtooth';
      osc.frequency.setValueAtTime(freq, startTime);

      filter.type = 'lowpass';
      const brightness =
        stroke === 'up'
          ? 2400
          : stroke === 'down-roll'
            ? 1750
            : stroke === 'down-bass'
              ? 1600
              : 1950;
      filter.frequency.setValueAtTime(brightness, startTime);
      filter.frequency.exponentialRampToValueAtTime(Math.max(260, freq * 1.4), startTime + duration);

      const perStringGain = masterVol * baseGain * (isBass ? 1.55 : 0.65);

      gain.gain.setValueAtTime(0.001, startTime);
      gain.gain.linearRampToValueAtTime(perStringGain, startTime + 0.005);
      gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);

      osc.start(startTime);
      osc.stop(startTime + duration + 0.01);
    });
  }

  private triggerSound(time: number, level: 'accent' | 'normal' | 'sub'): void {
    if (!this.ctx || this.config.volume <= 0.001) return;
    const ctx = this.ctx;
    const masterVol = this.config.volume;
    const gainScale = level === 'accent' ? 1.0 : level === 'normal' ? 0.65 : 0.34;
    const gainValue = masterVol * gainScale;

    if (this.config.timbre === 'guitar') {
      this.triggerGuitarStrum(
        time,
        level === 'accent' ? 'down-bass' : level === 'normal' ? 'down' : 'up'
      );
      return;
    }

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
