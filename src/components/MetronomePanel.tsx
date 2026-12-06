import React, { useRef } from 'react';
import { Play, Square, Minus, Plus, Volume2, ArrowDown, ArrowUp, X } from 'lucide-react';
import {
  BeatAccent,
  MetronomeTimbre,
  SubdivisionOption,
  TIME_SIGNATURES,
  getTempoItalianMarking,
} from '../audio/metronomeEngine';
import { RHYTHM_PRESETS, StrumStroke } from '../data/rhythms';

interface MetronomePanelProps {
  isPlaying: boolean;
  bpm: number;
  timeSignatureId: string;
  subdivision: SubdivisionOption;
  accents: BeatAccent[];
  activeRhythmId: string;
  strumPattern: StrumStroke[];
  timbre: MetronomeTimbre;
  volume: number;
  currentBeat: number;
  currentSub: number;
  onTogglePlay: () => void;
  onChangeBpm: (nextBpm: number) => void;
  onChangeTimeSignature: (id: string) => void;
  onChangeSubdivision: (sub: SubdivisionOption) => void;
  onCycleBeatAccent: (beatIdx: number) => void;
  onSelectRhythm: (rhythmId: string) => void;
  onCycleStrumStep: (stepIdx: number) => void;
  onChangeTimbre: (timbre: MetronomeTimbre) => void;
  onChangeVolume: (vol: number) => void;
}

const TIMBRES: { id: MetronomeTimbre; label: string }[] = [
  { id: 'guitar', label: 'Violão' },
  { id: 'woodblock', label: 'Madeira' },
  { id: 'digital', label: 'Digital' },
  { id: 'percussion', label: 'Bateria' },
  { id: 'classic', label: 'Clássico' },
];

const SUBDIVISIONS: { value: SubdivisionOption; label: string }[] = [
  { value: 1, label: '1× Semínima' },
  { value: 2, label: '2× Colcheia' },
  { value: 3, label: '3× Tercina' },
  { value: 4, label: '4× Semicolcheia' },
];

const STROKE_META: Record<StrumStroke, { label: string; short: string }> = {
  'down-roll': { label: 'ROM (Rasqueado descendo)', short: 'ROM' },
  'down-bass': { label: 'Desce (Baixo)', short: 'Baixo' },
  down: { label: 'Desce', short: 'Desce' },
  up: { label: 'Sobe', short: 'Sobe' },
  mute: { label: 'Abafado', short: 'Abafa' },
  rest: { label: 'Pausa', short: 'Pausa' },
};

const RomDashedArrowSvg: React.FC<{ className?: string }> = ({ className = 'w-7 h-10' }) => (
  <svg viewBox="0 0 32 48" className={className} fill="currentColor" aria-hidden="true">
    {/* Segmented dashed shaft matching the ROM drawing */}
    <rect x="11" y="2" width="10" height="3" rx="1.5" />
    <rect x="11" y="7" width="10" height="3" />
    <rect x="11" y="12" width="10" height="3" />
    <rect x="11" y="17" width="10" height="3" />
    <rect x="11" y="22" width="10" height="3" />
    <rect x="11" y="27" width="10" height="3" />
    {/* Wide downward arrowhead */}
    <polygon points="4,32 28,32 16,46" />
  </svg>
);

const SolidVerticalArrowSvg: React.FC<{ direction: 'up' | 'down'; className?: string }> = ({
  direction,
  className = 'w-5 h-9',
}) => (
  <svg viewBox="0 0 24 44" className={className} fill="currentColor" aria-hidden="true">
    {direction === 'up' ? (
      <>
        <polygon points="12,3 21,16 3,16" />
        <rect x="9.5" y="15" width="5" height="25" rx="2.5" />
      </>
    ) : (
      <>
        <rect x="9.5" y="4" width="5" height="25" rx="2.5" />
        <polygon points="3,28 21,28 12,41" />
      </>
    )}
  </svg>
);

export const MetronomePanel: React.FC<MetronomePanelProps> = ({
  isPlaying,
  bpm,
  timeSignatureId,
  subdivision,
  accents,
  activeRhythmId,
  strumPattern,
  timbre,
  volume,
  currentBeat,
  currentSub,
  onTogglePlay,
  onChangeBpm,
  onChangeTimeSignature,
  onChangeSubdivision,
  onCycleBeatAccent,
  onSelectRhythm,
  onCycleStrumStep,
  onChangeTimbre,
  onChangeVolume,
}) => {
  const tapTimesRef = useRef<number[]>([]);

  const handleTapTempo = () => {
    const now = performance.now();
    const history = tapTimesRef.current;

    if (history.length > 0 && now - history[history.length - 1] > 2200) {
      tapTimesRef.current = [now];
      return;
    }

    const updated = [...history, now].slice(-5);
    tapTimesRef.current = updated;

    if (updated.length >= 2) {
      let totalInterval = 0;
      for (let i = 1; i < updated.length; i++) {
        totalInterval += updated[i] - updated[i - 1];
      }
      const avgMs = totalInterval / (updated.length - 1);
      const computedBpm = Math.round(60000 / avgMs);
      onChangeBpm(Math.max(30, Math.min(260, computedBpm)));
    }
  };

  const italianMarking = getTempoItalianMarking(bpm);
  const activeRhythm = RHYTHM_PRESETS.find((r) => r.id === activeRhythmId);
  const currentGlobalStep = currentBeat * subdivision + currentSub;

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between pb-3 border-b border-[#1E2430]">
        <div>
          <h2 className="text-base font-semibold text-slate-100">Metrônomo e Ritmos</h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Atalho: <span className="font-mono text-slate-300">Espaço</span> para iniciar/pausar
          </p>
        </div>
        <span className="font-mono text-xs text-slate-400">{timeSignatureId}</span>
      </div>

      {/* Rhythm Presets Selector */}
      <div className="py-3.5 border-b border-[#1E2430]">
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-medium text-slate-300">Levada / Ritmo de Violão</span>
          {activeRhythm && activeRhythm.id !== 'livre' && (
            <span className="text-[11px] font-mono text-amber-400">{activeRhythm.name}</span>
          )}
        </div>
        <div className="flex flex-wrap gap-1.5">
          {RHYTHM_PRESETS.map((rhythm) => {
            const selected = activeRhythmId === rhythm.id;
            return (
              <button
                key={rhythm.id}
                type="button"
                onClick={() => onSelectRhythm(rhythm.id)}
                className={`px-2.5 py-1.5 rounded text-xs font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  selected
                    ? 'bg-amber-500/15 border-amber-500/60 text-amber-300'
                    : 'bg-[#0E1117] border-[#1E2430] text-slate-400 hover:text-slate-200'
                }`}
              >
                {rhythm.name}
              </button>
            );
          })}
        </div>
        {activeRhythm && activeRhythm.id !== 'livre' && (
          <p className="mt-2 text-[11px] text-slate-400 leading-relaxed">
            {activeRhythm.description}
          </p>
        )}
      </div>

      {/* BPM Hero & Transport */}
      <div className="py-4 border-b border-[#1E2430]">
        <div className="flex items-baseline justify-between">
          <div className="flex items-baseline gap-2">
            <span className="font-mono text-4xl font-bold text-slate-50 tabular-nums leading-none">
              {bpm}
            </span>
            <span className="font-mono text-xs text-slate-400 uppercase tracking-wider">BPM</span>
          </div>
          <span className="text-sm font-medium text-amber-400">{italianMarking}</span>
        </div>

        {/* BPM Slider */}
        <div className="mt-3.5">
          <input
            type="range"
            min={30}
            max={260}
            value={bpm}
            onChange={(e) => onChangeBpm(Number(e.target.value))}
            aria-label={`Andamento em batidas por minuto: ${bpm} BPM`}
            className="precision-slider w-full"
          />
          <div className="flex justify-between font-mono text-[10px] text-slate-500 mt-1 tabular-nums">
            <span>30</span>
            <span>90</span>
            <span>120</span>
            <span>180</span>
            <span>260</span>
          </div>
        </div>

        {/* Fine Steppers + Tap Tempo */}
        <div className="mt-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => onChangeBpm(Math.max(30, bpm - 5))}
              className="px-2.5 py-1.5 rounded bg-[#12161F] border border-[#222937] font-mono text-xs text-slate-300 hover:text-amber-300 hover:border-slate-500 transition-colors cursor-pointer"
              aria-label="Diminuir 5 BPM"
            >
              -5
            </button>
            <button
              type="button"
              onClick={() => onChangeBpm(Math.max(30, bpm - 1))}
              className="w-8 h-8 flex items-center justify-center rounded bg-[#12161F] border border-[#222937] text-slate-300 hover:text-amber-300 hover:border-slate-500 transition-colors cursor-pointer"
              aria-label="Diminuir 1 BPM"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onChangeBpm(Math.min(260, bpm + 1))}
              className="w-8 h-8 flex items-center justify-center rounded bg-[#12161F] border border-[#222937] text-slate-300 hover:text-amber-300 hover:border-slate-500 transition-colors cursor-pointer"
              aria-label="Aumentar 1 BPM"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onChangeBpm(Math.min(260, bpm + 5))}
              className="px-2.5 py-1.5 rounded bg-[#12161F] border border-[#222937] font-mono text-xs text-slate-300 hover:text-amber-300 hover:border-slate-500 transition-colors cursor-pointer"
              aria-label="Aumentar 5 BPM"
            >
              +5
            </button>
          </div>

          <button
            type="button"
            onClick={handleTapTempo}
            className="px-3 py-1.5 rounded bg-[#141821] border border-[#262E3D] text-xs font-medium text-slate-200 hover:border-amber-500/60 hover:text-amber-300 active:scale-[0.98] transition-all whitespace-nowrap shrink-0 cursor-pointer"
          >
            Tap Tempo
          </button>
        </div>

        {/* Primary Play / Stop */}
        <button
          type="button"
          onClick={onTogglePlay}
          className={`mt-3.5 w-full py-2.5 px-4 rounded-md font-medium text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer ${
            isPlaying
              ? 'bg-rose-500/15 border border-rose-500/50 text-rose-300 hover:bg-rose-500/25'
              : 'bg-amber-500 text-slate-950 font-semibold hover:bg-amber-400'
          }`}
        >
          {isPlaying ? (
            <>
              <Square className="w-4 h-4 fill-current" aria-hidden="true" />
              <span>Pausar Ritmo</span>
            </>
          ) : (
            <>
              <Play className="w-4 h-4 fill-current" aria-hidden="true" />
              <span>Iniciar {activeRhythm && activeRhythm.id !== 'livre' ? activeRhythm.name : 'Metrônomo'}</span>
            </>
          )}
        </button>
      </div>

      {/* Interactive Strumming Diagram OR Beat Sequencer */}
      <div className="py-4 border-b border-[#1E2430]">
        {strumPattern.length > 0 ? (
          <>
            <div className="flex items-center justify-between mb-2.5">
              <span className="text-xs font-medium text-slate-300">Desenho da Batida</span>
              <span className="text-[11px] text-slate-500">Clique na seta para editar</span>
            </div>

            {strumPattern.length === 6 &&
            strumPattern[0] === 'down-roll' &&
            strumPattern[1] === 'rest' ? (
              <div className="grid grid-cols-6 gap-1.5">
                {/* ROM: spans beats 1-2 with dashed downward arrow */}
                <button
                  type="button"
                  onClick={() => onCycleStrumStep(0)}
                  aria-label="Tempos 1 e 2: ROM (Rasqueado descendo). Clique para alterar"
                  className={`col-span-2 flex flex-col items-center justify-between py-2.5 px-2 rounded-md border transition-transform duration-75 cursor-pointer ${
                    isPlaying && (currentGlobalStep === 0 || currentGlobalStep === 1)
                      ? 'bg-orange-500 border-orange-300 text-slate-950 scale-[1.03]'
                      : 'bg-[#171C26] border-orange-500/45 text-orange-400 hover:border-orange-400'
                  }`}
                >
                  <span className="text-xs font-bold tracking-wide">ROM</span>
                  <RomDashedArrowSvg className="w-7 h-10 my-1" />
                  <span className="font-mono text-[10px] opacity-80 tabular-nums">1–2</span>
                </button>

                {/* Steps 2..5 (indices 2, 3, 4, 5) */}
                {strumPattern.slice(2).map((stroke, offset) => {
                  const idx = offset + 2;
                  const isNow = isPlaying && currentGlobalStep === idx;
                  const meta = STROKE_META[stroke];
                  const syllable =
                    stroke === 'up'
                      ? 'Dim'
                      : stroke === 'down' || stroke === 'down-bass'
                        ? 'Dom'
                        : meta.short;

                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => onCycleStrumStep(idx)}
                      aria-label={`Tempo ${idx + 1}: ${syllable} (${meta.label}). Clique para alterar`}
                      className={`col-span-1 flex flex-col items-center justify-between py-2.5 px-1 rounded-md border transition-transform duration-75 cursor-pointer ${
                        isNow
                          ? stroke === 'rest'
                            ? 'bg-[#171C26] border-slate-400 text-slate-300 scale-[1.03]'
                            : 'bg-orange-500 border-orange-300 text-slate-950 scale-[1.04]'
                          : stroke === 'rest'
                            ? 'bg-[#0B0D12] border-[#191E28] text-slate-600 hover:border-slate-600'
                            : 'bg-[#10141B] border-[#222937] text-orange-400 hover:border-orange-400/60'
                      }`}
                    >
                      <span className="text-[11px] font-semibold leading-none">{syllable}</span>
                      <div className="my-1 flex items-center justify-center h-10">
                        {stroke === 'up' && <SolidVerticalArrowSvg direction="up" className="w-5 h-9" />}
                        {(stroke === 'down' || stroke === 'down-bass') && (
                          <SolidVerticalArrowSvg direction="down" className="w-5 h-9" />
                        )}
                        {stroke === 'down-roll' && <RomDashedArrowSvg className="w-5 h-9" />}
                        {stroke === 'mute' && <X className="w-4 h-4 stroke-[2.4]" aria-hidden="true" />}
                        {stroke === 'rest' && (
                          <span className="font-mono text-base leading-none">·</span>
                        )}
                      </div>
                      <span className="font-mono text-[10px] opacity-75 tabular-nums">
                        {idx + 1}
                      </span>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div
                className="grid gap-1.5"
                style={{
                  gridTemplateColumns: `repeat(${Math.min(8, strumPattern.length)}, minmax(0, 1fr))`,
                }}
              >
                {strumPattern.map((stroke, idx) => {
                  const isNow = isPlaying && currentGlobalStep === idx;
                  const meta = STROKE_META[stroke];
                  const stepNum =
                    subdivision === 2
                      ? idx % 2 === 0
                        ? String(Math.floor(idx / 2) + 1)
                        : 'e'
                      : String(idx + 1);

                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => onCycleStrumStep(idx)}
                      aria-label={`Tempo ${stepNum}: ${meta.label}. Clique para alterar`}
                      className={`flex flex-col items-center justify-center py-2 px-1 rounded-md border transition-transform duration-75 cursor-pointer ${
                        isNow
                          ? stroke === 'rest'
                            ? 'bg-[#171C26] border-slate-400 text-slate-300 scale-[1.03]'
                            : stroke === 'down-bass' || stroke === 'down-roll'
                              ? 'bg-amber-500 border-amber-300 text-slate-950 scale-[1.04]'
                              : 'bg-emerald-500/25 border-emerald-400 text-emerald-200 scale-[1.03]'
                          : stroke === 'down-bass' || stroke === 'down-roll'
                            ? 'bg-[#171C26] border-amber-500/45 text-amber-300 hover:border-amber-400'
                            : stroke === 'rest'
                              ? 'bg-[#0B0D12] border-[#191E28] text-slate-600 hover:border-slate-600'
                              : 'bg-[#10141B] border-[#222937] text-slate-200 hover:border-slate-500'
                      }`}
                    >
                      <span className="font-mono text-[10px] opacity-75 tabular-nums mb-1">
                        {stepNum}
                      </span>
                      {stroke === 'down-roll' && <RomDashedArrowSvg className="w-4 h-4" />}
                      {stroke === 'down-bass' && (
                        <ArrowDown className="w-4 h-4 stroke-[2.6]" aria-hidden="true" />
                      )}
                      {stroke === 'down' && (
                        <ArrowDown className="w-4 h-4 stroke-[1.8]" aria-hidden="true" />
                      )}
                      {stroke === 'up' && (
                        <ArrowUp className="w-4 h-4 stroke-[2]" aria-hidden="true" />
                      )}
                      {stroke === 'mute' && (
                        <X className="w-4 h-4 stroke-[2.2]" aria-hidden="true" />
                      )}
                      {stroke === 'rest' && (
                        <span className="w-4 h-4 flex items-center justify-center font-mono text-sm leading-none">
                          ·
                        </span>
                      )}
                      <span className="text-[9px] mt-1 leading-none">{meta.short}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </>
        ) : (
          <>
            <div className="flex items-center justify-between mb-2.5">
              <span className="text-xs font-medium text-slate-300">Acentuação do Compasso</span>
              <span className="text-[11px] text-slate-500">Clique no tempo para alternar</span>
            </div>

            <div
              className="grid gap-2"
              style={{
                gridTemplateColumns: `repeat(${Math.min(6, accents.length)}, minmax(0, 1fr))`,
              }}
            >
              {accents.map((accent, idx) => {
                const isNow = isPlaying && currentBeat === idx;
                const accentLabel =
                  accent === 'accent' ? 'Forte' : accent === 'normal' ? 'Normal' : 'Mudo';

                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => onCycleBeatAccent(idx)}
                    className={`flex flex-col items-center justify-center py-2 px-1 rounded-md border transition-transform duration-75 cursor-pointer ${
                      isNow
                        ? accent === 'accent'
                          ? 'bg-amber-500 border-amber-300 text-slate-950 scale-[1.03]'
                          : accent === 'normal'
                            ? 'bg-emerald-500/25 border-emerald-400 text-emerald-200 scale-[1.02]'
                            : 'bg-[#171C26] border-slate-500 text-slate-400'
                        : accent === 'accent'
                          ? 'bg-[#171C26] border-amber-500/40 text-amber-300 hover:border-amber-400'
                          : accent === 'normal'
                            ? 'bg-[#10141B] border-[#222937] text-slate-300 hover:border-slate-500'
                            : 'bg-[#0B0D12] border-[#191E28] text-slate-600 hover:border-slate-600'
                    }`}
                    aria-label={`Tempo ${idx + 1}: ${accentLabel}. Clique para alternar`}
                  >
                    <span className="font-mono text-xs font-bold tabular-nums">{idx + 1}</span>
                    <span className="text-[10px] mt-0.5 leading-none">{accentLabel}</span>
                  </button>
                );
              })}
            </div>

            {/* Subdivision visual pips when subdivision > 1 */}
            {subdivision > 1 && (
              <div className="mt-2.5 flex items-center justify-between text-[11px] text-slate-500">
                <span>Subdivisão ativa</span>
                <div className="flex items-center gap-1.5">
                  {Array.from({ length: subdivision }).map((_, sIdx) => (
                    <span
                      key={sIdx}
                      className={`font-mono text-xs px-1.5 py-0.5 rounded border tabular-nums ${
                        isPlaying && currentSub === sIdx
                          ? 'bg-amber-500/20 border-amber-400 text-amber-300'
                          : 'bg-[#0E1117] border-[#1E2430] text-slate-500'
                      }`}
                    >
                      {sIdx + 1}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Time Signature, Subdivision, Timbre & Volume */}
      <div className="pt-4 space-y-3.5">
        <div>
          <span className="block text-xs font-medium text-slate-300 mb-2">
            Fórmula de Compasso
          </span>
          <div className="grid grid-cols-4 gap-1.5">
            {TIME_SIGNATURES.map((ts) => (
              <button
                key={ts.id}
                type="button"
                onClick={() => onChangeTimeSignature(ts.id)}
                className={`py-1.5 rounded font-mono text-xs font-medium border transition-colors cursor-pointer ${
                  timeSignatureId === ts.id
                    ? 'bg-[#19202D] border-amber-500/60 text-amber-300'
                    : 'bg-[#0E1117] border-[#1E2430] text-slate-400 hover:text-slate-200'
                }`}
              >
                {ts.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <span className="block text-xs font-medium text-slate-300 mb-2">Subdivisão</span>
          <div className="grid grid-cols-2 gap-1.5">
            {SUBDIVISIONS.map((sub) => (
              <button
                key={sub.value}
                type="button"
                onClick={() => onChangeSubdivision(sub.value)}
                className={`py-1.5 px-2.5 rounded text-xs font-medium border text-left transition-colors whitespace-nowrap truncate cursor-pointer ${
                  subdivision === sub.value
                    ? 'bg-[#19202D] border-amber-500/60 text-amber-300'
                    : 'bg-[#0E1117] border-[#1E2430] text-slate-400 hover:text-slate-200'
                }`}
              >
                {sub.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <span className="block text-xs font-medium text-slate-300 mb-2">Timbre</span>
          <div className="grid grid-cols-3 sm:grid-cols-5 gap-1.5">
            {TIMBRES.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => onChangeTimbre(t.id)}
                className={`py-1.5 px-1.5 rounded text-xs font-medium border text-center transition-colors whitespace-nowrap truncate cursor-pointer ${
                  timbre === t.id
                    ? 'bg-[#19202D] border-amber-500/60 text-amber-300'
                    : 'bg-[#0E1117] border-[#1E2430] text-slate-400 hover:text-slate-200'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-3 pt-1">
          <Volume2 className="w-4 h-4 text-slate-400 shrink-0" aria-hidden="true" />
          <input
            type="range"
            min={0}
            max={100}
            value={Math.round(volume * 100)}
            onChange={(e) => onChangeVolume(Number(e.target.value) / 100)}
            aria-label={`Volume do metrônomo: ${Math.round(volume * 100)}%`}
            className="precision-slider flex-1"
          />
          <span className="font-mono text-xs text-slate-400 tabular-nums w-9 text-right">
            {Math.round(volume * 100)}%
          </span>
        </div>
      </div>
    </div>
  );
};

