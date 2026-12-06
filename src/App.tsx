import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Mic, MicOff, AlertCircle, RotateCcw } from 'lucide-react';
import {
  TUNING_PRESETS,
  TuningPreset,
  centsOffFromFreq,
  freqToMidiFloat,
  midiToFreq,
  midiToNoteInfo,
} from './data/tunings';
import { detectPitch } from './audio/pitchDetection';
import { GuitarReferenceSynth } from './audio/stringSynth';
import {
  BeatAccent,
  MetronomeTimbre,
  PrecisionMetronome,
  SubdivisionOption,
  TIME_SIGNATURES,
} from './audio/metronomeEngine';
import {
  RHYTHM_PRESETS,
  StrumStroke,
  cycleStrumStroke,
  strokesToAccents,
} from './data/rhythms';
import { TunerGauge, TunerReading } from './components/TunerGauge';
import { HeadstockDiagram } from './components/HeadstockDiagram';
import { TuningPanel } from './components/TuningPanel';
import { MetronomePanel } from './components/MetronomePanel';
import { ReferenceDrawer } from './components/ReferenceDrawer';

type MobileSection = 'tuner' | 'tunings' | 'metronome';

const IN_TUNE_THRESHOLD_CENTS = 4.5;
const IN_TUNE_HOLD_MS = 420;

export function App() {
  // Tuning state
  const [activeTuningId, setActiveTuningId] = useState<string>('standard');
  const [customMidis, setCustomMidis] = useState<[number, number, number, number, number, number]>([
    40, 45, 50, 55, 59, 64,
  ]);
  const [capoFret, setCapoFret] = useState<number>(0);
  const [a4Hz, setA4Hz] = useState<number>(440);
  const [autoMode, setAutoMode] = useState<boolean>(true);
  const [selectedStringIndex, setSelectedStringIndex] = useState<number>(0); // 0 = 6th string
  const [tunedStrings, setTunedStrings] = useState<boolean[]>([
    false,
    false,
    false,
    false,
    false,
    false,
  ]);

  // Microphone & pitch detection state
  const [micActive, setMicActive] = useState<boolean>(false);
  const [micError, setMicError] = useState<string | null>(null);
  const [analyserNode, setAnalyserNode] = useState<AnalyserNode | null>(null);

  // Metronome state
  const [metroPlaying, setMetroPlaying] = useState<boolean>(false);
  const [bpm, setBpm] = useState<number>(100);
  const [timeSignatureId, setTimeSignatureId] = useState<string>('4/4');
  const [subdivision, setSubdivision] = useState<SubdivisionOption>(1);
  const [accents, setAccents] = useState<BeatAccent[]>(['accent', 'normal', 'normal', 'normal']);
  const [activeRhythmId, setActiveRhythmId] = useState<string>('livre');
  const [strumPattern, setStrumPattern] = useState<StrumStroke[]>([]);
  const [timbre, setTimbre] = useState<MetronomeTimbre>('woodblock');
  const [metroVolume, setMetroVolume] = useState<number>(0.75);
  const [currentBeat, setCurrentBeat] = useState<number>(0);
  const [currentSub, setCurrentSub] = useState<number>(0);

  // Navigation / Responsive layout state
  const [mobileSection, setMobileSection] = useState<MobileSection>('tuner');
  const [focusedSection, setFocusedSection] = useState<MobileSection>('tuner');
  const [referenceOpen, setReferenceOpen] = useState<boolean>(false);

  const tunerSectionRef = useRef<HTMLElement | null>(null);
  const tuningsSectionRef = useRef<HTMLElement | null>(null);
  const metronomeSectionRef = useRef<HTMLElement | null>(null);

  const handleNavigateSection = useCallback((section: MobileSection) => {
    setMobileSection(section);
    setFocusedSection(section);
    requestAnimationFrame(() => {
      const el =
        section === 'tuner'
          ? tunerSectionRef.current
          : section === 'tunings'
            ? tuningsSectionRef.current
            : metronomeSectionRef.current;
      el?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });
  }, []);

  const activePreset = useMemo(
    () => TUNING_PRESETS.find((p) => p.id === activeTuningId) ?? TUNING_PRESETS[0],
    [activeTuningId]
  );

  const activeMidis: [number, number, number, number, number, number] = useMemo(
    () => (activeTuningId === 'custom' ? customMidis : activePreset.midis),
    [activeTuningId, customMidis, activePreset]
  );

  // Live tuner reading
  const [reading, setReading] = useState<TunerReading>(() => {
    const targetMidi = activeMidis[0];
    const info = midiToNoteInfo(targetMidi);
    return {
      detectedFreq: null,
      cents: 0,
      rawCents: 0,
      clarity: 0,
      noteLabel: info.label,
      noteName: info.note,
      latinName: info.latinName,
      octave: info.octave,
      targetMidi,
      targetFreq: midiToFreq(targetMidi, 440),
      targetStringNumber: 6,
      status: 'idle',
    };
  });

  // Refs for real-time audio loop
  const activeMidisRef = useRef(activeMidis);
  const capoFretRef = useRef(capoFret);
  const a4HzRef = useRef(a4Hz);
  const autoModeRef = useRef(autoMode);
  const selectedStringRef = useRef(selectedStringIndex);

  useEffect(() => {
    activeMidisRef.current = activeMidis;
  }, [activeMidis]);
  useEffect(() => {
    capoFretRef.current = capoFret;
  }, [capoFret]);
  useEffect(() => {
    a4HzRef.current = a4Hz;
  }, [a4Hz]);
  useEffect(() => {
    autoModeRef.current = autoMode;
  }, [autoMode]);
  useEffect(() => {
    selectedStringRef.current = selectedStringIndex;
  }, [selectedStringIndex]);

  // Keep idle reading synchronized when tuning/capo/string changes
  useEffect(() => {
    if (!micActive) {
      const targetMidi = activeMidis[selectedStringIndex] + capoFret;
      const targetFreq = midiToFreq(targetMidi, a4Hz);
      const info = midiToNoteInfo(targetMidi);
      setReading({
        detectedFreq: null,
        cents: 0,
        rawCents: 0,
        clarity: 0,
        noteLabel: info.label,
        noteName: info.note,
        latinName: info.latinName,
        octave: info.octave,
        targetMidi,
        targetFreq,
        targetStringNumber: (6 - selectedStringIndex) as 6 | 5 | 4 | 3 | 2 | 1,
        status: 'idle',
      });
    }
  }, [micActive, activeMidis, selectedStringIndex, capoFret, a4Hz]);

  // Audio instances
  const synthRef = useRef<GuitarReferenceSynth | null>(null);
  const metronomeRef = useRef<PrecisionMetronome | null>(null);
  const micStreamRef = useRef<MediaStream | null>(null);
  const micCtxRef = useRef<AudioContext | null>(null);
  const rafPitchRef = useRef<number | null>(null);

  useEffect(() => {
    synthRef.current = new GuitarReferenceSynth();
    const metro = new PrecisionMetronome({
      bpm,
      beatsPerMeasure: 4,
      noteValue: 4,
      subdivision,
      accents,
      timbre,
      volume: metroVolume,
    });
    metro.setOnBeat((beatIdx, subIdx) => {
      setCurrentBeat(beatIdx);
      setCurrentSub(subIdx);
    });
    metronomeRef.current = metro;

    return () => {
      synthRef.current?.dispose();
      metro.dispose();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync metronome config dynamically
  useEffect(() => {
    const ts = TIME_SIGNATURES.find((t) => t.id === timeSignatureId) ?? TIME_SIGNATURES[2];
    metronomeRef.current?.setConfig({
      bpm,
      beatsPerMeasure: ts.beats,
      noteValue: ts.noteValue,
      subdivision,
      accents,
      strumPattern: strumPattern.length > 0 ? strumPattern : null,
      timbre,
      volume: metroVolume,
    });
  }, [bpm, timeSignatureId, subdivision, accents, strumPattern, timbre, metroVolume]);

  const stopMicrophone = useCallback(() => {
    if (rafPitchRef.current !== null) {
      cancelAnimationFrame(rafPitchRef.current);
      rafPitchRef.current = null;
    }
    if (micStreamRef.current) {
      micStreamRef.current.getTracks().forEach((track) => track.stop());
      micStreamRef.current = null;
    }
    if (micCtxRef.current) {
      void micCtxRef.current.close();
      micCtxRef.current = null;
    }
    setAnalyserNode(null);
    setMicActive(false);
  }, []);

  const startMicrophone = useCallback(async () => {
    setMicError(null);
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setMicError(
        'Seu navegador não oferece acesso ao microfone. Utilize os botões das tarraxas para ouvir as notas de referência.'
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: false,
          autoGainControl: false,
          noiseSuppression: false,
        },
      });

      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const audioCtx = new AudioCtx();
      if (audioCtx.state === 'suspended') {
        await audioCtx.resume();
      }

      const source = audioCtx.createMediaStreamSource(stream);
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 4096;
      analyser.smoothingTimeConstant = 0.0;
      source.connect(analyser);

      micStreamRef.current = stream;
      micCtxRef.current = audioCtx;
      setAnalyserNode(analyser);
      setMicActive(true);

      const sampleBuffer = new Float32Array(analyser.fftSize);
      let smoothedFreq: number | null = null;
      let lastSignalTime = 0;
      let inTuneSince: number | null = null;
      let lastInTuneString: number | null = null;

      const analyzeLoop = () => {
        analyser.getFloatTimeDomainData(sampleBuffer);
        const result = detectPitch(sampleBuffer, audioCtx.sampleRate, 0.0085);
        const now = performance.now();

        const currentMidis = activeMidisRef.current;
        const capo = capoFretRef.current;
        const a4 = a4HzRef.current;
        const isAuto = autoModeRef.current;
        const manualIdx = selectedStringRef.current;

        if (result && result.clarity > 0.72) {
          lastSignalTime = now;
          // Smooth jitter while rejecting sudden huge octave jumps unless sustained
          if (smoothedFreq === null) {
            smoothedFreq = result.frequency;
          } else {
            const ratio = result.frequency / smoothedFreq;
            if (ratio > 0.92 && ratio < 1.08) {
              smoothedFreq = smoothedFreq * 0.68 + result.frequency * 0.32;
            } else {
              smoothedFreq = result.frequency;
            }
          }

          // Determine target string
          let targetIdx = manualIdx;
          if (isAuto) {
            let bestIdx = 0;
            let smallestAbsCents = Infinity;
            for (let i = 0; i < 6; i++) {
              const candidateFreq = midiToFreq(currentMidis[i] + capo, a4);
              const diff = Math.abs(centsOffFromFreq(smoothedFreq, candidateFreq));
              if (diff < smallestAbsCents) {
                smallestAbsCents = diff;
                bestIdx = i;
              }
            }
            targetIdx = bestIdx;
          }

          const targetMidi = currentMidis[targetIdx] + capo;
          const targetFreq = midiToFreq(targetMidi, a4);
          const rawCents = centsOffFromFreq(smoothedFreq, targetFreq);

          // Detected chromatic note info
          const detectedMidi = Math.round(freqToMidiFloat(smoothedFreq, a4));
          const detectedInfo = midiToNoteInfo(detectedMidi);

          let status: TunerReading['status'] = 'in-tune';
          if (rawCents < -IN_TUNE_THRESHOLD_CENTS) status = 'flat';
          else if (rawCents > IN_TUNE_THRESHOLD_CENTS) status = 'sharp';

          // Track sustained in-tune verification
          if (status === 'in-tune') {
            if (lastInTuneString !== targetIdx || inTuneSince === null) {
              inTuneSince = now;
              lastInTuneString = targetIdx;
            } else if (now - inTuneSince >= IN_TUNE_HOLD_MS) {
              setTunedStrings((prev) => {
                if (prev[targetIdx]) return prev;
                const copy = [...prev];
                copy[targetIdx] = true;
                return copy;
              });
            }
          } else {
            inTuneSince = null;
          }

          setReading({
            detectedFreq: smoothedFreq,
            cents: Math.max(-50, Math.min(50, rawCents)),
            rawCents,
            clarity: result.clarity,
            noteLabel: detectedInfo.label,
            noteName: detectedInfo.note,
            latinName: detectedInfo.latinName,
            octave: detectedInfo.octave,
            targetMidi,
            targetFreq,
            targetStringNumber: (6 - targetIdx) as 6 | 5 | 4 | 3 | 2 | 1,
            status,
          });
        } else if (now - lastSignalTime > 1100) {
          smoothedFreq = null;
          inTuneSince = null;
          const targetMidi = currentMidis[manualIdx] + capo;
          const targetFreq = midiToFreq(targetMidi, a4);
          const info = midiToNoteInfo(targetMidi);

          setReading({
            detectedFreq: null,
            cents: 0,
            rawCents: 0,
            clarity: 0,
            noteLabel: info.label,
            noteName: info.note,
            latinName: info.latinName,
            octave: info.octave,
            targetMidi,
            targetFreq,
            targetStringNumber: (6 - manualIdx) as 6 | 5 | 4 | 3 | 2 | 1,
            status: 'idle',
          });
        }

        rafPitchRef.current = requestAnimationFrame(analyzeLoop);
      };

      rafPitchRef.current = requestAnimationFrame(analyzeLoop);
    } catch (err) {
      const message =
        err instanceof Error && err.name === 'NotAllowedError'
          ? 'Permissão de microfone negada. Libere o acesso no navegador ou use os sons de referência clicando nas tarraxas.'
          : 'Não foi possível iniciar o microfone neste dispositivo. Use o som de referência clicando em qualquer corda.';
      setMicError(message);
      stopMicrophone();
    }
  }, [stopMicrophone]);

  useEffect(() => {
    return () => {
      stopMicrophone();
    };
  }, [stopMicrophone]);

  const handleToggleMic = useCallback(() => {
    if (micActive) {
      stopMicrophone();
    } else {
      void startMicrophone();
    }
  }, [micActive, startMicrophone, stopMicrophone]);

  const handleSelectAndPlayString = useCallback(
    (idx: number) => {
      setSelectedStringIndex(idx);
      const effectiveMidi = activeMidis[idx] + capoFret;
      const freq = midiToFreq(effectiveMidi, a4Hz);
      synthRef.current?.pluckString(freq, 2.5, 0.55);
    },
    [activeMidis, capoFret, a4Hz]
  );

  const handlePlayCurrentTarget = useCallback(() => {
    const idx = autoMode ? 6 - reading.targetStringNumber : selectedStringIndex;
    const effectiveMidi = activeMidis[idx] + capoFret;
    const freq = midiToFreq(effectiveMidi, a4Hz);
    synthRef.current?.pluckString(freq, 2.5, 0.55);
  }, [autoMode, reading.targetStringNumber, selectedStringIndex, activeMidis, capoFret, a4Hz]);

  const handleSelectPreset = (preset: TuningPreset) => {
    setActiveTuningId(preset.id);
    setCustomMidis([...preset.midis]);
    setTunedStrings([false, false, false, false, false, false]);
  };

  const handleUpdateCustomMidi = (stringIndex: number, delta: number) => {
    setActiveTuningId('custom');
    if (delta !== 0) {
      setCustomMidis((prev) => {
        const next = [...prev] as [number, number, number, number, number, number];
        next[stringIndex] = Math.max(28, Math.min(76, next[stringIndex] + delta));
        return next;
      });
      setTunedStrings((prev) => {
        const copy = [...prev];
        copy[stringIndex] = false;
        return copy;
      });
    }
  };

  const handleResetCustom = () => {
    setCustomMidis([40, 45, 50, 55, 59, 64]);
    setTunedStrings([false, false, false, false, false, false]);
  };

  const handleToggleMetronome = useCallback(() => {
    if (metroPlaying) {
      metronomeRef.current?.stop();
      setMetroPlaying(false);
      setCurrentBeat(0);
      setCurrentSub(0);
    } else {
      metronomeRef.current?.start();
      setMetroPlaying(true);
    }
  }, [metroPlaying]);

  const handleChangeTimeSignature = (id: string) => {
    const ts = TIME_SIGNATURES.find((t) => t.id === id);
    if (!ts) return;
    setActiveRhythmId('livre');
    setStrumPattern([]);
    setTimeSignatureId(id);
    setAccents(Array.from({ length: ts.beats }, (_, i) => (i === 0 ? 'accent' : 'normal')));
    setCurrentBeat(0);
  };

  const handleChangeSubdivision = (sub: SubdivisionOption) => {
    setActiveRhythmId('livre');
    setStrumPattern([]);
    setSubdivision(sub);
    setCurrentSub(0);
  };

  const handleCycleBeatAccent = (beatIdx: number) => {
    setAccents((prev) =>
      prev.map((curr, idx) => {
        if (idx !== beatIdx) return curr;
        if (curr === 'accent') return 'normal';
        if (curr === 'normal') return 'mute';
        return 'accent';
      })
    );
  };

  const handleSelectRhythm = (rhythmId: string) => {
    const preset = RHYTHM_PRESETS.find((r) => r.id === rhythmId);
    if (!preset) return;

    setActiveRhythmId(preset.id);
    const ts = TIME_SIGNATURES.find((t) => t.id === preset.timeSignatureId) ?? TIME_SIGNATURES[2];
    setTimeSignatureId(preset.timeSignatureId);
    setSubdivision(preset.subdivision);
    setBpm(preset.defaultBpm);
    setStrumPattern([...preset.strokes]);
    setAccents(strokesToAccents(preset.strokes, ts.beats, preset.subdivision));
    setCurrentBeat(0);
    setCurrentSub(0);

    if (preset.id !== 'livre') {
      setTimbre('guitar');
    } else if (timbre === 'guitar') {
      setTimbre('woodblock');
    }
  };

  const handleCycleStrumStep = (stepIdx: number) => {
    setStrumPattern((prev) =>
      prev.map((stroke, idx) => (idx === stepIdx ? cycleStrumStroke(stroke) : stroke))
    );
  };

  // Keyboard shortcuts: Space (metronome), M (mic), 1-6 (strings 1st-6th)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (e.code === 'Space' && tag !== 'BUTTON') {
        e.preventDefault();
        handleToggleMetronome();
      } else if (e.key === 'm' || e.key === 'M') {
        handleToggleMic();
      } else if (/^[1-6]$/.test(e.key)) {
        const stringNum = Number(e.key); // 1 = 1st string (index 5), 6 = 6th string (index 0)
        const idx = 6 - stringNum;
        handleSelectAndPlayString(idx);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleToggleMetronome, handleToggleMic, handleSelectAndPlayString]);

  const tunedCount = tunedStrings.filter(Boolean).length;
  const detectedStringIndex = reading.detectedFreq ? 6 - reading.targetStringNumber : null;

  return (
    <div className="min-h-screen flex flex-col bg-[#0A0C10] text-slate-100">
      {/* Strictly Compliant 3-Zone Top Bar */}
      <header className="border-b border-[#1E2430] bg-[#0C0F14]">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <a
            href="#afinador"
            onClick={(e) => {
              e.preventDefault();
              handleNavigateSection('tuner');
            }}
            className="text-xl font-bold tracking-tight text-slate-50 whitespace-nowrap shrink-0"
          >
            Diapasão
          </a>

          {/* Zone 2: Clean Single-line Nav Links */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-400">
            <button
              type="button"
              onClick={() => handleNavigateSection('tuner')}
              className={`hover:text-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                focusedSection === 'tuner' ? 'text-amber-300' : ''
              }`}
            >
              Afinador
            </button>
            <button
              type="button"
              onClick={() => handleNavigateSection('tunings')}
              className={`hover:text-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                focusedSection === 'tunings' ? 'text-amber-300' : ''
              }`}
            >
              Afinações
            </button>
            <button
              type="button"
              onClick={() => handleNavigateSection('metronome')}
              className={`hover:text-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                focusedSection === 'metronome' ? 'text-amber-300' : ''
              }`}
            >
              Metrônomo
            </button>
            <button
              type="button"
              onClick={() => setReferenceOpen(true)}
              className="hover:text-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Referência
            </button>
          </nav>

          {/* Zone 3: 1 Primary Action */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={handleToggleMic}
              className={`px-4 py-2 rounded-md text-xs font-semibold flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                micActive
                  ? 'bg-emerald-500/15 border border-emerald-500/50 text-emerald-300 hover:bg-emerald-500/25'
                  : 'bg-amber-500 text-slate-950 hover:bg-amber-400'
              }`}
            >
              {micActive ? (
                <>
                  <MicOff className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Pausar Microfone</span>
                </>
              ) : (
                <>
                  <Mic className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Ativar Microfone</span>
                </>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile & Tablet Section Switcher */}
      <div className="xl:hidden border-b border-[#1E2430] bg-[#0E1117] px-4 py-2 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1">
          {(
            [
              { id: 'tuner', label: 'Afinador' },
              { id: 'tunings', label: 'Afinações' },
              { id: 'metronome', label: 'Metrônomo' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setMobileSection(tab.id)}
              className={`px-3 py-1.5 rounded text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                mobileSection === tab.id
                  ? 'bg-[#1D2432] text-amber-300'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => setReferenceOpen(true)}
          className="text-xs text-slate-400 hover:text-slate-200 whitespace-nowrap shrink-0 cursor-pointer"
        >
          Referência
        </button>
      </div>

      {/* Microphone Error Banner (if permission denied or unsupported) */}
      {micError && (
        <div className="bg-rose-950/40 border-b border-rose-500/30 px-4 py-2.5">
          <div className="max-w-[1440px] mx-auto flex items-center justify-between gap-4 text-xs text-rose-200">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" aria-hidden="true" />
              <span>{micError}</span>
            </div>
            <button
              type="button"
              onClick={() => setMicError(null)}
              className="text-rose-300 hover:text-rose-100 underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              Dispensar
            </button>
          </div>
        </div>
      )}

      {/* Active Session Context Bar */}
      <div className="border-b border-[#1A202B] bg-[#0B0E13]">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-400">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-slate-200 font-medium">
              {activeTuningId === 'custom' ? 'Afinação Personalizada' : activePreset.name}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono text-amber-300 tabular-nums">
              {activeMidis
                .map((m) => midiToNoteInfo(m + capoFret).note)
                .join(' ')}
            </span>
            {capoFret > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span>Capo {capoFret}ª casa</span>
              </>
            )}
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">A4 = {a4Hz} Hz</span>
          </div>

          <div className="flex items-center gap-4">
            <span className="font-mono tabular-nums">
              Cordas verificadas: <strong className="text-emerald-400">{tunedCount}/6</strong>
            </span>
            {tunedCount > 0 && (
              <button
                type="button"
                onClick={() => setTunedStrings([false, false, false, false, false, false])}
                className="flex items-center gap-1 text-slate-400 hover:text-slate-200 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" aria-hidden="true" />
                <span>Zerar marcas</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Main Asymmetric 3-Column Instrument Workbench */}
      <main className="flex-1 max-w-[1440px] w-full mx-auto grid grid-cols-1 xl:grid-cols-[340px_1fr_360px] divide-y xl:divide-y-0 xl:divide-x divide-[#1E2430]">
        {/* Left Column: Alternate Tunings & Calibration */}
        <section
          ref={tuningsSectionRef}
          aria-label="Afinações alternativas e calibração"
          onClick={() => setFocusedSection('tunings')}
          className={`p-5 bg-[#0D1016] transition-colors ${
            mobileSection === 'tunings' ? 'block' : 'hidden xl:block'
          }`}
        >
          <TuningPanel
            activeTuningId={activeTuningId}
            customMidis={customMidis}
            capoFret={capoFret}
            a4Hz={a4Hz}
            onSelectPreset={handleSelectPreset}
            onUpdateCustomMidi={handleUpdateCustomMidi}
            onResetCustom={handleResetCustom}
            onChangeCapo={(fret) => {
              setCapoFret(fret);
              setTunedStrings([false, false, false, false, false, false]);
            }}
            onChangeA4={setA4Hz}
          />
        </section>

        {/* Center Viewport: Precision Tuner Gauge + Interactive Headstock */}
        <section
          ref={tunerSectionRef}
          id="afinador"
          aria-label="Painel principal do afinador"
          onClick={() => setFocusedSection('tuner')}
          className={`p-5 sm:p-6 bg-[#0A0C10] flex flex-col justify-between ${
            mobileSection === 'tuner' ? 'block' : 'hidden xl:flex'
          }`}
        >
          <TunerGauge
            reading={reading}
            micActive={micActive}
            analyserNode={analyserNode}
            autoMode={autoMode}
            onToggleAutoMode={() => setAutoMode((v) => !v)}
            onPlayTargetTone={handlePlayCurrentTarget}
          />

          <HeadstockDiagram
            stringMidis={activeMidis}
            capoFret={capoFret}
            a4Hz={a4Hz}
            selectedStringIndex={selectedStringIndex}
            detectedStringIndex={detectedStringIndex}
            tunedStrings={tunedStrings}
            autoMode={autoMode}
            onSelectAndPlayString={handleSelectAndPlayString}
          />
        </section>

        {/* Right Column: Integrated Precision Metronome */}
        <section
          ref={metronomeSectionRef}
          aria-label="Metrônomo integrado"
          onClick={() => setFocusedSection('metronome')}
          className={`p-5 bg-[#0D1016] ${
            mobileSection === 'metronome' ? 'block' : 'hidden xl:block'
          }`}
        >
          <MetronomePanel
            isPlaying={metroPlaying}
            bpm={bpm}
            timeSignatureId={timeSignatureId}
            subdivision={subdivision}
            accents={accents}
            activeRhythmId={activeRhythmId}
            strumPattern={strumPattern}
            timbre={timbre}
            volume={metroVolume}
            currentBeat={currentBeat}
            currentSub={currentSub}
            onTogglePlay={handleToggleMetronome}
            onChangeBpm={setBpm}
            onChangeTimeSignature={handleChangeTimeSignature}
            onChangeSubdivision={handleChangeSubdivision}
            onCycleBeatAccent={handleCycleBeatAccent}
            onSelectRhythm={handleSelectRhythm}
            onCycleStrumStep={handleCycleStrumStep}
            onChangeTimbre={setTimbre}
            onChangeVolume={setMetroVolume}
          />
        </section>
      </main>

      <ReferenceDrawer
        open={referenceOpen}
        a4Hz={a4Hz}
        capoFret={capoFret}
        activeMidis={activeMidis}
        onClose={() => setReferenceOpen(false)}
      />
    </div>
  );
}

export default App;
