/**
 * Acoustic nylon/steel guitar string reference tone synthesizer
 * Combines Karplus-Strong plucked string physical modeling with subtle warm body filtering.
 */

export class GuitarReferenceSynth {
  private ctx: AudioContext | null = null;
  private activeNodes: Set<AudioNode> = new Set();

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

  public stopAll(): void {
    for (const node of this.activeNodes) {
      try {
        if ('stop' in node && typeof (node as AudioBufferSourceNode).stop === 'function') {
          (node as AudioBufferSourceNode).stop();
        }
        node.disconnect();
      } catch {
        // Ignore already-stopped nodes
      }
    }
    this.activeNodes.clear();
  }

  public pluckString(frequency: number, durationSeconds = 2.6, volume = 0.55): void {
    const ctx = this.ensureContext();
    const sampleRate = ctx.sampleRate;
    const totalSamples = Math.floor(sampleRate * durationSeconds);
    const buffer = ctx.createBuffer(1, totalSamples, sampleRate);
    const data = buffer.getChannelData(0);

    // Karplus-Strong delay line length
    const period = sampleRate / frequency;
    const delayLength = Math.max(2, Math.round(period));
    const delayLine = new Float32Array(delayLength);

    // Warm shaped noise burst excitation (simulates finger/pick pluck on nylon/bronze string)
    let prevNoise = 0;
    for (let i = 0; i < delayLength; i++) {
      const white = Math.random() * 2 - 1;
      // Low-pass the excitation slightly for warm acoustic body
      prevNoise = 0.55 * white + 0.45 * prevNoise;
      delayLine[i] = prevNoise;
    }

    // Damping factor tuned by pitch so bass strings sustain longer and trebles decay naturally
    const damping = frequency < 150 ? 0.9965 : frequency < 260 ? 0.995 : 0.9932;

    let ptr = 0;
    let prevSample = delayLine[delayLength - 1];
    for (let i = 0; i < totalSamples; i++) {
      const current = delayLine[ptr];
      // Two-point averaging filter (Karplus-Strong lowpass)
      const filtered = damping * 0.5 * (current + prevSample);
      delayLine[ptr] = filtered;
      prevSample = current;
      data[i] = filtered;

      ptr++;
      if (ptr >= delayLength) {
        ptr = 0;
      }
    }

    const source = ctx.createBufferSource();
    source.buffer = buffer;

    // Acoustic body resonance EQ
    const bodyFilter = ctx.createBiquadFilter();
    bodyFilter.type = 'lowpass';
    bodyFilter.frequency.setValueAtTime(Math.min(4200, frequency * 9), ctx.currentTime);

    const gainNode = ctx.createGain();
    const now = ctx.currentTime;
    gainNode.gain.setValueAtTime(0.001, now);
    gainNode.gain.linearRampToValueAtTime(volume, now + 0.008);
    gainNode.gain.exponentialRampToValueAtTime(0.001, now + durationSeconds);

    source.connect(bodyFilter);
    bodyFilter.connect(gainNode);
    gainNode.connect(ctx.destination);

    this.activeNodes.add(source);
    source.onended = () => {
      this.activeNodes.delete(source);
    };
    source.start(now);
  }

  public dispose(): void {
    this.stopAll();
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}
