import React, { useRef } from 'react';
import { Play, Square, Minus, Plus, Volume2 } from 'lucide-react';
import {
  BeatAccent,
  MetronomeTimbre,
  SubdivisionOption,
  TIME_SIGNATURES,
  getTempoItalianMarking,
} from '../audio/metronomeEngine';

interface MetronomePanelProps {
  isPlaying: boolean;
  bpm: number;
  timeSignatureId: string;
  subdivision: SubdivisionOption;
  accents: BeatAccent[];
  timbre: MetronomeTimbre;
  volume: number;
  currentBeat: number;
  currentSub: number;
  onTogglePlay: () => void;
  onChangeBpm: (nextBpm: number) => void;
  onChangeTimeSignature: (id: string) => void;
  onChangeSubdivision: (sub: SubdivisionOption) => void;
  onCycleBeatAccent: (beatIdx: number) => void;
  onChangeTimbre: (timbre: MetronomeTimbre) => void;
  onChangeVolume: (vol: number) => void;
}

const TIMBRES: { id: MetronomeTimbre; label: string }[] = [
  { id: 'woodblock', label: 'Madeira' },
  { id: 'digital', label: 'Digital' },
  { id: 'percussion', label: 'Percussão' },
  { id: 'classic', label: 'Clássico' },
];

const SUBDIVISIONS: { value: SubdivisionOption; label: string }[] = [
  { value: 1, label: '1× Semínima' },
  { value: 2, label: '2× Colcheia' },
  { value: 3, label: '3× Tercina' },
  { value: 4, label: '4× Semicolcheia' },
];

export const MetronomePanel: React.FC<MetronomePanelProps> = ({
  isPlaying,
  bpm,
  timeSignatureId,
  subdivision,
  accents,
  timbre,
  volume,
  currentBeat,
  currentSub,
  onTogglePlay,
  onChangeBpm,
  onChangeTimeSignature,
  onChangeSubdivision,
  onCycleBeatAccent,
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

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between pb-3 border-b border-[#1E2430]">
        <div>
          <h2 className="text-base font-semibold text-slate-100">Metrônomo Integrado</h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Atalho: <span className="font-mono text-slate-300">Espaço</span> para iniciar/pausar
          </p>
        </div>
        <span className="font-mono text-xs text-slate-400">{timeSignatureId}</span>
      </div>

      {/* BPM Hero & Transport */}
      <div className="py-5 border-b border-[#1E2430]">
        <div className="flex items-baseline justify-between">
          <div className="flex items-baseline gap-2">
            <span className="font-mono text-5xl font-bold text-slate-50 tabular-nums leading-none">
              {bpm}
            </span>
            <span className="font-mono text-xs text-slate-400 uppercase tracking-wider">BPM</span>
          </div>
          <span className="text-sm font-medium text-amber-400">{italianMarking}</span>
        </div>

        {/* BPM Slider */}
        <div className="mt-4">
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
        <div className="mt-4 flex items-center justify-between gap-2">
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
          className={`mt-4 w-full py-2.5 px-4 rounded-md font-medium text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer ${
            isPlaying
              ? 'bg-rose-500/15 border border-rose-500/50 text-rose-300 hover:bg-rose-500/25'
              : 'bg-amber-500 text-slate-950 font-semibold hover:bg-amber-400'
          }`}
        >
          {isPlaying ? (
            <>
              <Square className="w-4 h-4 fill-current" aria-hidden="true" />
              <span>Pausar Metrônomo</span>
            </>
          ) : (
            <>
              <Play className="w-4 h-4 fill-current" aria-hidden="true" />
              <span>Iniciar Metrônomo</span>
            </>
          )}
        </button>
      </div>

      {/* Interactive Visual Beat Sequencer */}
      <div className="py-4 border-b border-[#1E2430]">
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
      </div>

      {/* Time Signature, Subdivision, Timbre & Volume */}
      <div className="pt-4 space-y-4">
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
          <div className="grid grid-cols-4 gap-1.5">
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
