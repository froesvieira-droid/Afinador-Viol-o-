import React, { useState } from 'react';
import { RotateCcw, Minus, Plus, SlidersHorizontal } from 'lucide-react';
import {
  TUNING_PRESETS,
  TuningCategory,
  TuningPreset,
  midiToNoteInfo,
  midiToFreq,
} from '../data/tunings';

interface TuningPanelProps {
  activeTuningId: string;
  customMidis: [number, number, number, number, number, number];
  capoFret: number;
  a4Hz: number;
  onSelectPreset: (preset: TuningPreset) => void;
  onUpdateCustomMidi: (stringIndex: number, delta: number) => void;
  onResetCustom: () => void;
  onChangeCapo: (fret: number) => void;
  onChangeA4: (hz: number) => void;
}

const CATEGORIES: ('Todas' | TuningCategory)[] = [
  'Todas',
  'Padrão',
  'Drop',
  'Abertas',
  'Alternativas',
  'Personalizada',
];

export const TuningPanel: React.FC<TuningPanelProps> = ({
  activeTuningId,
  customMidis,
  capoFret,
  a4Hz,
  onSelectPreset,
  onUpdateCustomMidi,
  onResetCustom,
  onChangeCapo,
  onChangeA4,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<'Todas' | TuningCategory>('Todas');

  const filteredPresets =
    selectedCategory === 'Todas'
      ? TUNING_PRESETS
      : TUNING_PRESETS.filter((p) => p.category === selectedCategory);

  const isCustomActive = activeTuningId === 'custom' || selectedCategory === 'Personalizada';

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between pb-3 border-b border-[#1E2430]">
        <div>
          <h2 className="text-base font-semibold text-slate-100">Afinações do Violão</h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Escolha uma afinação ou personalize cada corda
          </p>
        </div>
        <SlidersHorizontal className="w-4 h-4 text-slate-500 shrink-0" aria-hidden="true" />
      </div>

      {/* Category Filter Buttons */}
      <div className="flex flex-wrap gap-1.5 py-3 border-b border-[#1E2430]">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => {
              setSelectedCategory(cat);
              if (cat === 'Personalizada') {
                onUpdateCustomMidi(0, 0); // activates custom mode without changing notes
              }
            }}
            className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              selectedCategory === cat
                ? 'bg-amber-500/15 text-amber-300 border border-amber-500/40'
                : 'bg-[#12161F] text-slate-400 border border-[#1E2430] hover:text-slate-200'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Custom Tuning Editor or Presets List */}
      {isCustomActive ? (
        <div className="py-4 flex-1 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-300">
              Editor por Corda (6ª à 1ª)
            </span>
            <button
              type="button"
              onClick={onResetCustom}
              className="flex items-center gap-1 text-xs text-slate-400 hover:text-amber-300 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" aria-hidden="true" />
              <span>Restaurar Mi Padrão</span>
            </button>
          </div>

          <div className="space-y-2">
            {customMidis.map((midi, idx) => {
              const stringNum = 6 - idx;
              const effectiveMidi = midi + capoFret;
              const info = midiToNoteInfo(effectiveMidi);
              const freq = midiToFreq(effectiveMidi, a4Hz);

              return (
                <div
                  key={idx}
                  className="flex items-center justify-between px-3 py-2 rounded-md bg-[#0E1117] border border-[#1E2430]"
                >
                  <div className="flex items-baseline gap-2.5">
                    <span className="font-mono text-xs text-slate-500 tabular-nums w-5">
                      {stringNum}ª
                    </span>
                    <span className="font-mono text-sm font-semibold text-slate-100 tabular-nums w-9">
                      {info.label}
                    </span>
                    <span className="text-xs text-slate-400">
                      {info.latinName} ·{' '}
                      <span className="font-mono tabular-nums">{freq.toFixed(1)} Hz</span>
                    </span>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onUpdateCustomMidi(idx, -1)}
                      disabled={midi <= 28}
                      aria-label={`Baixar ${stringNum}ª corda em meio tom`}
                      className="w-7 h-7 flex items-center justify-center rounded bg-[#171C26] border border-[#262E3D] text-slate-300 hover:text-amber-300 disabled:opacity-35 cursor-pointer"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onUpdateCustomMidi(idx, 1)}
                      disabled={midi >= 76}
                      aria-label={`Subir ${stringNum}ª corda em meio tom`}
                      className="w-7 h-7 flex items-center justify-center rounded bg-[#171C26] border border-[#262E3D] text-slate-300 hover:text-amber-300 disabled:opacity-35 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="py-3 flex-1 overflow-y-auto max-h-[380px] pr-1 space-y-1.5">
          {filteredPresets.map((preset) => {
            const isSelected = activeTuningId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => onSelectPreset(preset)}
                className={`w-full text-left px-3 py-2.5 rounded-md border transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-[#19202D] border-amber-500/60'
                    : 'bg-[#0E1117] border-[#1B212C] hover:border-[#2E384A]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`text-sm font-medium truncate ${
                      isSelected ? 'text-amber-300' : 'text-slate-100'
                    }`}
                  >
                    {preset.name}
                  </span>
                  <span className="text-[11px] text-slate-500 shrink-0">{preset.category}</span>
                </div>
                <div className="mt-1 font-mono text-xs text-slate-400 tracking-wider tabular-nums">
                  {preset.shortLabel}
                </div>
                {isSelected && (
                  <p className="mt-1.5 text-xs text-slate-400 leading-relaxed">
                    {preset.description}
                  </p>
                )}
              </button>
            );
          })}
        </div>
      )}

      {/* Calibration & Capo Controls */}
      <div className="pt-4 mt-2 border-t border-[#1E2430] space-y-3.5">
        <div className="flex items-center justify-between gap-3">
          <div>
            <div className="text-xs font-medium text-slate-200">Capotraste</div>
            <div className="text-[11px] text-slate-500">Transpõe automaticamente as notas</div>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onChangeCapo(Math.max(0, capoFret - 1))}
              disabled={capoFret === 0}
              aria-label="Diminuir casa do capotraste"
              className="w-7 h-7 flex items-center justify-center rounded bg-[#141821] border border-[#252D3B] text-slate-300 hover:text-amber-300 disabled:opacity-35 cursor-pointer"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <span className="font-mono text-xs text-slate-100 tabular-nums w-16 text-center">
              {capoFret === 0 ? 'Sem capo' : `${capoFret}ª casa`}
            </span>
            <button
              type="button"
              onClick={() => onChangeCapo(Math.min(7, capoFret + 1))}
              disabled={capoFret === 7}
              aria-label="Aumentar casa do capotraste"
              className="w-7 h-7 flex items-center justify-center rounded bg-[#141821] border border-[#252D3B] text-slate-300 hover:text-amber-300 disabled:opacity-35 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between gap-3">
          <div>
            <div className="text-xs font-medium text-slate-200">Referência Lá (A4)</div>
            <div className="text-[11px] text-slate-500">Padrão internacional: 440 Hz</div>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onChangeA4(Math.max(432, a4Hz - 1))}
              disabled={a4Hz <= 432}
              aria-label="Diminuir frequência de referência A4"
              className="w-7 h-7 flex items-center justify-center rounded bg-[#141821] border border-[#252D3B] text-slate-300 hover:text-amber-300 disabled:opacity-35 cursor-pointer"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onChangeA4(440)}
              title="Clique para restaurar 440 Hz"
              className="font-mono text-xs text-slate-100 tabular-nums w-16 text-center hover:text-amber-300 cursor-pointer"
            >
              {a4Hz} Hz
            </button>
            <button
              type="button"
              onClick={() => onChangeA4(Math.min(446, a4Hz + 1))}
              disabled={a4Hz >= 446}
              aria-label="Aumentar frequência de referência A4"
              className="w-7 h-7 flex items-center justify-center rounded bg-[#141821] border border-[#252D3B] text-slate-300 hover:text-amber-300 disabled:opacity-35 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
