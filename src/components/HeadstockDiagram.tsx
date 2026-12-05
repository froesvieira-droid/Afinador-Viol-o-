import React from 'react';
import { Volume2, Check } from 'lucide-react';
import { midiToFreq, midiToNoteInfo } from '../data/tunings';

interface HeadstockDiagramProps {
  stringMidis: [number, number, number, number, number, number]; // 6th to 1st
  capoFret: number;
  a4Hz: number;
  selectedStringIndex: number; // 0 = 6th string ... 5 = 1st string
  detectedStringIndex: number | null;
  tunedStrings: boolean[]; // length 6, true if verified in tune this session
  autoMode: boolean;
  onSelectAndPlayString: (index: number) => void;
}

export const HeadstockDiagram: React.FC<HeadstockDiagramProps> = ({
  stringMidis,
  capoFret,
  a4Hz,
  selectedStringIndex,
  detectedStringIndex,
  tunedStrings,
  autoMode,
  onSelectAndPlayString,
}) => {
  // Left side of 3+3 headstock: 4th (index 2), 5th (index 1), 6th (index 0) from top to bottom
  // Right side of 3+3 headstock: 3rd (index 3), 2nd (index 4), 1st (index 5) from top to bottom
  const leftIndices = [2, 1, 0]; // D3, A2, E2 (top-left -> bottom-left)
  const rightIndices = [3, 4, 5]; // G3, B3, E4 (top-right -> bottom-right)

  const renderPegButton = (idx: number, side: 'left' | 'right') => {
    const stringNumber = (6 - idx) as 6 | 5 | 4 | 3 | 2 | 1;
    const effectiveMidi = stringMidis[idx] + capoFret;
    const info = midiToNoteInfo(effectiveMidi);
    const freq = midiToFreq(effectiveMidi, a4Hz);
    const isActiveTarget = autoMode ? detectedStringIndex === idx : selectedStringIndex === idx;
    const isTuned = tunedStrings[idx];

    return (
      <button
        key={idx}
        type="button"
        onClick={() => onSelectAndPlayString(idx)}
        className={`group flex items-center justify-between gap-2.5 w-full px-3 py-2.5 rounded-md border text-left transition-colors cursor-pointer ${
          side === 'left' ? 'flex-row' : 'flex-row-reverse text-right'
        } ${
          isActiveTarget
            ? 'bg-[#19202D] border-amber-500/70 text-slate-50'
            : isTuned
              ? 'bg-[#101B18] border-emerald-500/40 text-slate-100 hover:border-emerald-400/70'
              : 'bg-[#10131A] border-[#222937] text-slate-300 hover:border-slate-500 hover:text-slate-100'
        }`}
        aria-label={`${stringNumber}ª corda ${info.label} (${freq.toFixed(1)} Hz) — clicar para ouvir e selecionar`}
      >
        <div className="min-w-0">
          <div className={`flex items-baseline gap-1.5 ${side === 'right' ? 'justify-end' : ''}`}>
            <span className="font-mono text-base font-bold tabular-nums text-slate-100">
              {info.note}
              <span className="text-xs text-slate-400">{info.octave}</span>
            </span>
            <span className="text-xs text-slate-400">{info.latinName}</span>
          </div>
          <div className="font-mono text-[11px] text-slate-500 tabular-nums">
            {stringNumber}ª · {freq.toFixed(1)} Hz
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {isTuned && (
            <span
              className="inline-flex items-center justify-center w-5 h-5 rounded bg-emerald-500/15 text-emerald-400"
              title="Corda afinada"
            >
              <Check className="w-3.5 h-3.5" aria-hidden="true" />
            </span>
          )}
          <span
            className={`inline-flex items-center justify-center w-6 h-6 rounded ${
              isActiveTarget
                ? 'bg-amber-500/20 text-amber-300'
                : 'bg-[#171C26] text-slate-400 group-hover:text-amber-300'
            }`}
          >
            <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
          </span>
        </div>
      </button>
    );
  };

  return (
    <div className="border-t border-[#1E2430] pt-5 mt-5">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <h3 className="text-sm font-semibold text-slate-200">
          Mão do Violão (Tarraxas e Cordas)
        </h3>
        <span className="text-xs text-slate-400">
          Clique em uma tarraxa para ouvir o timbre acústico e fixar a corda
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-[1fr_140px_1fr] items-center gap-4">
        {/* Left Pegs: 4th, 5th, 6th */}
        <div className="flex flex-col gap-2.5">
          {leftIndices.map((idx) => renderPegButton(idx, 'left'))}
        </div>

        {/* Center Acoustic Guitar Headstock SVG */}
        <div className="hidden sm:flex justify-center">
          <svg
            viewBox="0 0 140 196"
            className="w-[140px] h-[196px]"
            aria-hidden="true"
          >
            {/* Neck & Headstock silhouette */}
            <path
              d="M 46 194 L 46 156 L 30 132 L 24 22 Q 70 8 116 22 L 110 132 L 94 156 L 94 194 Z"
              fill="#141820"
              stroke="#2A3242"
              strokeWidth="1.5"
            />
            {/* Rosewood fretboard top */}
            <rect x="46" y="156" width="48" height="38" fill="#1C1917" />
            {/* Bone Nut */}
            <rect x="44" y="151" width="52" height="5" rx="1" fill="#E7E5E4" />

            {/* Tuning posts (6 total) */}
            {/* Left posts: 4th (y=38), 5th (y=76), 6th (y=114) */}
            {[
              { idx: 2, x: 42, y: 38, nutX: 60 },
              { idx: 1, x: 44, y: 76, nutX: 54 },
              { idx: 0, x: 46, y: 114, nutX: 48 },
            ].map(({ idx, x, y, nutX }) => {
              const active = autoMode ? detectedStringIndex === idx : selectedStringIndex === idx;
              const tuned = tunedStrings[idx];
              const strokeColor = active ? '#F59E0B' : tuned ? '#10B981' : '#64748B';
              const thickness = idx === 0 ? 2.4 : idx === 1 ? 2.0 : 1.7;
              return (
                <g key={idx}>
                  <line x1={x} y1={y} x2={nutX} y2={152} stroke={strokeColor} strokeWidth={thickness} />
                  <line x1={nutX} y1={156} x2={nutX} y2={194} stroke={strokeColor} strokeWidth={thickness} />
                  <circle cx={x} cy={y} r="5.5" fill="#0B0D11" stroke={strokeColor} strokeWidth="2" />
                </g>
              );
            })}

            {/* Right posts: 3rd (y=38), 2nd (y=76), 1st (y=114) */}
            {[
              { idx: 3, x: 98, y: 38, nutX: 80 },
              { idx: 4, x: 96, y: 76, nutX: 86 },
              { idx: 5, x: 94, y: 114, nutX: 92 },
            ].map(({ idx, x, y, nutX }) => {
              const active = autoMode ? detectedStringIndex === idx : selectedStringIndex === idx;
              const tuned = tunedStrings[idx];
              const strokeColor = active ? '#F59E0B' : tuned ? '#10B981' : '#64748B';
              const thickness = idx === 3 ? 1.45 : idx === 4 ? 1.2 : 1.0;
              return (
                <g key={idx}>
                  <line x1={x} y1={y} x2={nutX} y2={152} stroke={strokeColor} strokeWidth={thickness} />
                  <line x1={nutX} y1={156} x2={nutX} y2={194} stroke={strokeColor} strokeWidth={thickness} />
                  <circle cx={x} cy={y} r="5.5" fill="#0B0D11" stroke={strokeColor} strokeWidth="2" />
                </g>
              );
            })}
          </svg>
        </div>

        {/* Right Pegs: 3rd, 2nd, 1st */}
        <div className="flex flex-col gap-2.5">
          {rightIndices.map((idx) => renderPegButton(idx, 'right'))}
        </div>
      </div>
    </div>
  );
};
