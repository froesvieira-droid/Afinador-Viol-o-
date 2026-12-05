import React from 'react';
import { X } from 'lucide-react';
import { midiToFreq, midiToNoteInfo, TUNING_PRESETS } from '../data/tunings';

interface ReferenceDrawerProps {
  open: boolean;
  a4Hz: number;
  capoFret: number;
  activeMidis: [number, number, number, number, number, number];
  onClose: () => void;
}

export const ReferenceDrawer: React.FC<ReferenceDrawerProps> = ({
  open,
  a4Hz,
  capoFret,
  activeMidis,
  onClose,
}) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ref-dialog-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[85vh] overflow-y-auto rounded-lg bg-[#11151D] border border-[#232A38] p-6 text-slate-200"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between pb-4 border-b border-[#1E2430]">
          <div>
            <h2 id="ref-dialog-title" className="text-lg font-semibold text-slate-100">
              Guia de Referência e Atalhos
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Tabela de frequências da afinação ativa e boas práticas de afinação
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar guia de referência"
            className="w-8 h-8 flex items-center justify-center rounded bg-[#181D27] border border-[#262E3D] text-slate-300 hover:text-amber-300 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Active String Frequency Table */}
        <div className="mt-5">
          <h3 className="text-sm font-semibold text-slate-200 mb-2">
            Frequências Alvo Atuais (A4 = {a4Hz} Hz{capoFret > 0 ? ` · Capo ${capoFret}ª casa` : ''})
          </h3>
          <div className="overflow-x-auto border border-[#1E2430] rounded-md">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#0C0F14] text-slate-400 border-b border-[#1E2430]">
                <tr>
                  <th className="py-2 px-3 font-medium">Corda</th>
                  <th className="py-2 px-3 font-medium">Nota (Cifra)</th>
                  <th className="py-2 px-3 font-medium">Solfejo</th>
                  <th className="py-2 px-3 font-medium text-right">Frequência</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1A202B] font-mono tabular-nums">
                {activeMidis.map((midi, idx) => {
                  const stringNum = 6 - idx;
                  const effective = midi + capoFret;
                  const info = midiToNoteInfo(effective);
                  const freq = midiToFreq(effective, a4Hz);
                  return (
                    <tr key={idx} className="bg-[#10141C]">
                      <td className="py-2 px-3 text-slate-300">{stringNum}ª corda</td>
                      <td className="py-2 px-3 text-amber-300 font-semibold">{info.label}</td>
                      <td className="py-2 px-3 font-sans text-slate-300">{info.latinName}</td>
                      <td className="py-2 px-3 text-right text-slate-200">{freq.toFixed(2)} Hz</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Practical Tuning Tips */}
        <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs leading-relaxed text-slate-300">
          <div className="p-3.5 rounded-md bg-[#0D1016] border border-[#1E2430]">
            <h4 className="font-semibold text-slate-100 mb-1.5">Técnica de Afinação Estável</h4>
            <p className="text-slate-400">
              Sempre afine subindo a tensão da corda (do grave para o agudo). Se passar do ponto
              sustenido, afrouxe um pouco abaixo da nota e aperte novamente até o centro verde. Isso
              evita folga nas engrenagens da tarraxa.
            </p>
          </div>
          <div className="p-3.5 rounded-md bg-[#0D1016] border border-[#1E2430]">
            <h4 className="font-semibold text-slate-100 mb-1.5">Atalhos de Teclado</h4>
            <ul className="space-y-1 text-slate-400">
              <li>
                <span className="font-mono text-slate-200">Espaço</span> — Iniciar / Pausar metrônomo
              </li>
              <li>
                <span className="font-mono text-slate-200">1 a 6</span> — Ouvir som da 1ª à 6ª corda
              </li>
              <li>
                <span className="font-mono text-slate-200">M</span> — Ativar / Pausar microfone
              </li>
            </ul>
          </div>
        </div>

        {/* Quick Reference of Tunings Count */}
        <p className="mt-5 text-xs text-slate-500">
          Biblioteca com {TUNING_PRESETS.length} afinações pré-configuradas (Padrão, Drop, Abertas e
          Alternativas) além de edição livre por semitom.
        </p>
      </div>
    </div>
  );
};
