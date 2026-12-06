import React, { useEffect, useRef } from 'react';
import { Volume2 } from 'lucide-react';
import { midiToNoteInfo } from '../data/tunings';

export interface TunerReading {
  detectedFreq: number | null;
  cents: number; // -50 to +50 clamped for display, raw available
  rawCents: number;
  clarity: number;
  noteLabel: string;
  noteName: string;
  latinName: string;
  octave: number | null;
  targetMidi: number;
  targetFreq: number;
  targetStringNumber: 6 | 5 | 4 | 3 | 2 | 1;
  status: 'idle' | 'in-tune' | 'flat' | 'sharp';
}

interface TunerGaugeProps {
  reading: TunerReading;
  micActive: boolean;
  analyserNode: AnalyserNode | null;
  autoMode: boolean;
  onToggleAutoMode: () => void;
  onPlayTargetTone: () => void;
}

export const TunerGauge: React.FC<TunerGaugeProps> = ({
  reading,
  micActive,
  analyserNode,
  autoMode,
  onToggleAutoMode,
  onPlayTargetTone,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Live waveform oscilloscope rendering
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    const dataArray = analyserNode ? new Float32Array(analyserNode.fftSize) : null;

    const draw = () => {
      const dpr = window.devicePixelRatio || 1;
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      if (width <= 0 || height <= 0) {
        animId = requestAnimationFrame(draw);
        return;
      }
      if (canvas.width !== Math.floor(width * dpr) || canvas.height !== Math.floor(height * dpr)) {
        canvas.width = Math.floor(width * dpr);
        canvas.height = Math.floor(height * dpr);
      }

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, width, height);

      // Subtle center reference line
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, height / 2);
      ctx.lineTo(width, height / 2);
      ctx.stroke();

      if (micActive && analyserNode && dataArray) {
        analyserNode.getFloatTimeDomainData(dataArray);
        ctx.strokeStyle =
          reading.status === 'in-tune'
            ? '#10B981'
            : reading.status === 'flat'
              ? '#F59E0B'
              : reading.status === 'sharp'
                ? '#F43F5E'
                : '#38BDF8';
        ctx.lineWidth = 1.6;
        ctx.beginPath();

        const step = Math.max(1, Math.floor(dataArray.length / width));
        for (let x = 0; x < width; x++) {
          const sample = dataArray[Math.min(dataArray.length - 1, x * step)] ?? 0;
          const amplified = Math.max(-1, Math.min(1, sample * 3.2));
          const y = height / 2 + amplified * (height * 0.42);
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }

      ctx.restore();
      animId = requestAnimationFrame(draw);
    };

    animId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(animId);
  }, [micActive, analyserNode, reading.status]);

  // Angle mapping: -50 cents -> -58 deg, 0 cents -> 0 deg, +50 cents -> +58 deg
  const clampedCents = Math.max(-50, Math.min(50, reading.cents));
  const needleAngle = reading.detectedFreq ? (clampedCents / 50) * 58 : 0;

  const targetInfo = midiToNoteInfo(reading.targetMidi);

  const statusConfig = {
    idle: {
      symbol: '○',
      text: micActive ? 'Toque uma corda do violão' : 'Microfone em espera — ouça uma corda ou ative o microfone',
      colorClass: 'text-slate-400',
    },
    'in-tune': {
      symbol: '●',
      text: 'Afinado — Precisão nominal',
      colorClass: 'text-emerald-400',
    },
    flat: {
      symbol: '▼',
      text: 'Abaixo do tom (Bemol) — Apertar tarraxa',
      colorClass: 'text-amber-400',
    },
    sharp: {
      symbol: '▲',
      text: 'Acima do tom (Sustenido) — Afrouxar tarraxa',
      colorClass: 'text-rose-400',
    },
  }[reading.status];

  const ticks = [-50, -40, -30, -20, -10, -5, 0, 5, 10, 20, 30, 40, 50];

  return (
    <div className="flex flex-col">
      {/* Stage Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#1E2430] pb-4">
        <div className="flex items-center gap-3 text-xs text-slate-400">
          <span className="font-medium text-slate-200">Modo de Detecção</span>
          <span aria-hidden="true">·</span>
          <span>
            Alvo atual:{' '}
            <strong className="font-mono text-slate-100 tabular-nums">
              {reading.targetStringNumber}ª corda ({targetInfo.label})
            </strong>
          </span>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center rounded-md bg-[#0E1117] p-0.5 border border-[#1E2430]">
            <button
              type="button"
              onClick={() => {
                if (!autoMode) onToggleAutoMode();
              }}
              className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                autoMode
                  ? 'bg-[#1D2432] text-amber-300'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Automático
            </button>
            <button
              type="button"
              onClick={() => {
                if (autoMode) onToggleAutoMode();
              }}
              className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                !autoMode
                  ? 'bg-[#1D2432] text-amber-300'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Manual por Corda
            </button>
          </div>

          <button
            type="button"
            onClick={onPlayTargetTone}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-[#262E3D] bg-[#141821] text-slate-200 hover:border-amber-500/50 hover:text-amber-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            title="Ouvir som de referência da corda selecionada"
          >
            <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Ouvir {targetInfo.label}</span>
          </button>
        </div>
      </div>

      {/* Main Arc Gauge & Digital Readout */}
      <div className="relative flex flex-col items-center pt-5 pb-3">
        <div className="w-full max-w-[440px]">
          <svg
            viewBox="0 0 360 190"
            className="w-full h-auto overflow-visible"
            role="img"
            aria-label="Medidor de afinação em cents de -50 a +50"
          >
            {/* Outer Reference Arc */}
            <path
              d="M 40 165 A 150 150 0 0 1 320 165"
              fill="none"
              stroke="#1E2430"
              strokeWidth="10"
              strokeLinecap="round"
            />

            {/* Sweet Spot Arc (-4 to +4 cents around top center 180,15) */}
            <path
              d="M 167 16 A 150 150 0 0 1 193 16"
              fill="none"
              stroke={reading.status === 'in-tune' ? '#10B981' : '#065F46'}
              strokeWidth="10"
              strokeLinecap="round"
              className="transition-colors duration-150"
            />

            {/* Tick Marks */}
            {ticks.map((tick) => {
              const angleDeg = (tick / 50) * 58;
              const angleRad = ((angleDeg - 90) * Math.PI) / 180;
              const cx = 180;
              const cy = 165;
              const isMajor = tick % 10 === 0;
              const isCenter = tick === 0;
              const rOuter = 150;
              const rInner = isCenter ? 128 : isMajor ? 134 : 140;

              const x1 = cx + rOuter * Math.cos(angleRad);
              const y1 = cy + rOuter * Math.sin(angleRad);
              const x2 = cx + rInner * Math.cos(angleRad);
              const y2 = cy + rInner * Math.sin(angleRad);

              const tx = cx + 166 * Math.cos(angleRad);
              const ty = cy + 166 * Math.sin(angleRad);

              return (
                <g key={tick}>
                  <line
                    x1={x1}
                    y1={y1}
                    x2={x2}
                    y2={y2}
                    stroke={isCenter ? '#10B981' : isMajor ? '#64748B' : '#334155'}
                    strokeWidth={isCenter ? 2.5 : isMajor ? 1.75 : 1}
                  />
                  {isMajor && (
                    <text
                      x={tx}
                      y={ty}
                      textAnchor="middle"
                      dominantBaseline="middle"
                      className="fill-slate-500 font-mono text-[9px] tabular-nums"
                    >
                      {tick > 0 ? `+${tick}` : tick}
                    </text>
                  )}
                </g>
              );
            })}

            {/* Flat / Sharp directional hints on arc */}
            <text x="36" y="182" textAnchor="start" className="fill-amber-500/80 font-mono text-[10px]">
              ♭ BEMOL
            </text>
            <text x="324" y="182" textAnchor="end" className="fill-rose-400/80 font-mono text-[10px]">
              SUSTENIDO ♯
            </text>

            {/* Calibrated Needle */}
            <g
              style={{
                transform: `rotate(${needleAngle}deg)`,
                transformOrigin: '180px 165px',
                transition: 'transform 110ms cubic-bezier(0.16, 1, 0.3, 1)',
                opacity: reading.detectedFreq ? 1 : 0.28,
              }}
            >
              <line
                x1="180"
                y1="165"
                x2="180"
                y2="24"
                stroke={
                  reading.status === 'in-tune'
                    ? '#10B981'
                    : reading.status === 'flat'
                      ? '#F59E0B'
                      : reading.status === 'sharp'
                        ? '#F43F5E'
                        : '#64748B'
                }
                strokeWidth="2.5"
                strokeLinecap="round"
              />
              <circle
                cx="180"
                cy="24"
                r="4"
                fill={
                  reading.status === 'in-tune'
                    ? '#10B981'
                    : reading.status === 'flat'
                      ? '#F59E0B'
                      : reading.status === 'sharp'
                        ? '#F43F5E'
                        : '#64748B'
                }
              />
            </g>

            {/* Pivot Hub */}
            <circle cx="180" cy="165" r="8" fill="#181D27" stroke="#334155" strokeWidth="2" />
            <circle cx="180" cy="165" r="3" fill="#94A3B8" />
          </svg>
        </div>

        {/* Primary Note & Metric Readout */}
        <div className="mt-2 flex flex-col items-center text-center">
          <div className="flex items-baseline gap-2">
            <span
              className={`font-mono text-6xl font-bold tracking-tight tabular-nums leading-none ${
                reading.status === 'in-tune'
                  ? 'text-emerald-400'
                  : reading.detectedFreq
                    ? 'text-slate-50'
                    : 'text-slate-500'
              }`}
            >
              {reading.detectedFreq ? reading.noteName : targetInfo.note}
            </span>
            <span className="font-mono text-2xl font-semibold text-slate-400 tabular-nums">
              {reading.detectedFreq ? reading.octave : targetInfo.octave}
            </span>
            <span className="ml-2 text-base font-medium text-slate-400">
              ({reading.detectedFreq ? reading.latinName : targetInfo.latinName})
            </span>
          </div>

          {/* Numeric Frequency & Cents Telemetry Row */}
          <div className="mt-3 flex flex-wrap items-center justify-center gap-6 font-mono text-sm tabular-nums">
            <div className="flex items-baseline gap-1.5">
              <span className="text-slate-500 text-xs">MEDIDA</span>
              <span className="text-slate-100 font-semibold">
                {reading.detectedFreq ? reading.detectedFreq.toFixed(2) : '---.--'}
              </span>
              <span className="text-slate-500 text-xs">Hz</span>
            </div>

            <span className="text-slate-700" aria-hidden="true">|</span>

            <div className="flex items-baseline gap-1.5">
              <span className="text-slate-500 text-xs">DESVIO</span>
              <span
                className={`font-semibold ${
                  reading.status === 'in-tune'
                    ? 'text-emerald-400'
                    : reading.status === 'flat'
                      ? 'text-amber-400'
                      : reading.status === 'sharp'
                        ? 'text-rose-400'
                        : 'text-slate-400'
                }`}
              >
                {reading.detectedFreq
                  ? `${reading.rawCents >= 0 ? '+' : ''}${reading.rawCents.toFixed(1)}`
                  : '0.0'}
              </span>
              <span className="text-slate-500 text-xs">¢</span>
            </div>

            <span className="text-slate-700" aria-hidden="true">|</span>

            <div className="flex items-baseline gap-1.5">
              <span className="text-slate-500 text-xs">ALVO</span>
              <span className="text-slate-200 font-semibold">{reading.targetFreq.toFixed(2)}</span>
              <span className="text-slate-500 text-xs">Hz</span>
            </div>
          </div>

          {/* Text-First Explicit Status */}
          <p className={`mt-3 text-sm font-medium flex items-center gap-2 ${statusConfig.colorClass}`}>
            <span aria-hidden="true">{statusConfig.symbol}</span>
            <span>{statusConfig.text}</span>
          </p>
        </div>
      </div>

      {/* Live Waveform Strip */}
      <div className="mt-3 border-t border-[#1E2430] pt-3">
        <div className="flex items-center justify-between text-[11px] font-mono text-slate-500 mb-1.5">
          <span>OSCILOSCÓPIO DE ENTRADA</span>
          <span className="tabular-nums">
            {micActive
              ? `CLAREZA HARMONICA: ${Math.round((reading.detectedFreq ? reading.clarity : 0) * 100)}%`
              : 'MODO DE REFERÊNCIA SONORA'}
          </span>
        </div>
        <canvas
          ref={canvasRef}
          className="w-full h-12 rounded bg-[#080A0D] border border-[#1A202B] block"
        />
      </div>
    </div>
  );
};
