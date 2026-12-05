/**
 * High-precision monophonic pitch detector using YIN-style CMNDF
 * (Cumulative Mean Normalized Difference Function) + parabolic interpolation.
 * Tuned specifically for acoustic/electric guitar fundamentals (60 Hz - 1100 Hz).
 */

export interface PitchDetectionResult {
  frequency: number;
  clarity: number; // 0..1 (higher is cleaner)
  rms: number;
}

const MIN_FREQ = 58; // Below Drop C (C2 ~ 65.41 Hz)
const MAX_FREQ = 1100; // Well above 1st string 12th fret harmonics
const YIN_THRESHOLD = 0.14;

export function detectPitch(
  buffer: Float32Array,
  sampleRate: number,
  noiseGateRms = 0.009
): PitchDetectionResult | null {
  const n = buffer.length;

  // 1. Compute RMS level for noise gating
  let sumSquares = 0;
  for (let i = 0; i < n; i++) {
    const val = buffer[i];
    sumSquares += val * val;
  }
  const rms = Math.sqrt(sumSquares / n);
  if (rms < noiseGateRms) {
    return null;
  }

  // Lag range derived from frequency bounds
  const minLag = Math.max(2, Math.floor(sampleRate / MAX_FREQ));
  const maxLag = Math.min(Math.floor(n / 2), Math.ceil(sampleRate / MIN_FREQ));

  if (maxLag <= minLag) {
    return null;
  }

  // 2. Difference function d(tau)
  const yinBuffer = new Float32Array(maxLag + 1);
  for (let tau = 1; tau <= maxLag; tau++) {
    let diff = 0;
    const limit = n - maxLag;
    for (let i = 0; i < limit; i++) {
      const delta = buffer[i] - buffer[i + tau];
      diff += delta * delta;
    }
    yinBuffer[tau] = diff;
  }

  // 3. Cumulative Mean Normalized Difference Function d'(tau)
  yinBuffer[0] = 1;
  let runningSum = 0;
  for (let tau = 1; tau <= maxLag; tau++) {
    runningSum += yinBuffer[tau];
    if (runningSum === 0) {
      yinBuffer[tau] = 1;
    } else {
      yinBuffer[tau] = (yinBuffer[tau] * tau) / runningSum;
    }
  }

  // 4. Absolute threshold search within guitar lag bounds
  let tauEstimate = -1;
  for (let tau = minLag; tau <= maxLag; tau++) {
    if (yinBuffer[tau] < YIN_THRESHOLD) {
      while (tau + 1 <= maxLag && yinBuffer[tau + 1] < yinBuffer[tau]) {
        tau++;
      }
      tauEstimate = tau;
      break;
    }
  }

  // Fallback: global minimum if signal is slightly noisy/inharmonic
  if (tauEstimate === -1) {
    let minVal = Infinity;
    for (let tau = minLag; tau <= maxLag; tau++) {
      if (yinBuffer[tau] < minVal) {
        minVal = yinBuffer[tau];
        tauEstimate = tau;
      }
    }
    if (minVal > 0.34) {
      return null;
    }
  }

  // 5. Parabolic interpolation around tauEstimate for sub-sample precision
  let betterTau = tauEstimate;
  if (tauEstimate > 1 && tauEstimate < maxLag) {
    const s0 = yinBuffer[tauEstimate - 1];
    const s1 = yinBuffer[tauEstimate];
    const s2 = yinBuffer[tauEstimate + 1];
    const denom = 2 * (2 * s1 - s2 - s0);
    if (Math.abs(denom) > 1e-9) {
      betterTau = tauEstimate + (s2 - s0) / denom;
    }
  }

  const frequency = sampleRate / betterTau;
  if (!Number.isFinite(frequency) || frequency < MIN_FREQ || frequency > MAX_FREQ) {
    return null;
  }

  const clarity = Math.max(0, Math.min(1, 1 - yinBuffer[tauEstimate]));
  return {
    frequency,
    clarity,
    rms,
  };
}
