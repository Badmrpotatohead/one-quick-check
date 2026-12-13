let sharedAudioContext: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") {
    return null;
  }

  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;

  if (!AudioCtx) {
    return null;
  }

  if (!sharedAudioContext || sharedAudioContext.state === "closed") {
    try {
      sharedAudioContext = new AudioCtx();
    } catch {
      return null;
    }
  }

  if (sharedAudioContext.state === "suspended") {
    sharedAudioContext.resume().catch(() => {
      // Ignore autoplay lock errors cleanly
    });
  }

  return sharedAudioContext;
}

/**
 * Synthesizes a comedic two-tone rubber-chicken inhale + warbling squawk
 * entirely via the Web Audio API (no external audio assets).
 */
export function playRubberChickenSqueak(muted: boolean): void {
  if (muted) {
    return;
  }

  const ctx = getAudioContext();
  if (!ctx) {
    return;
  }

  try {
    const now = ctx.currentTime;

    // Tone 1: Short rubber compression inhale chirp
    const inhaleOsc = ctx.createOscillator();
    const inhaleFilter = ctx.createBiquadFilter();
    const inhaleGain = ctx.createGain();

    inhaleOsc.type = "sawtooth";
    inhaleOsc.frequency.setValueAtTime(390, now);
    inhaleOsc.frequency.exponentialRampToValueAtTime(910, now + 0.11);

    inhaleFilter.type = "bandpass";
    inhaleFilter.frequency.setValueAtTime(860, now);
    inhaleFilter.Q.setValueAtTime(3.2, now);

    inhaleGain.gain.setValueAtTime(0.001, now);
    inhaleGain.gain.linearRampToValueAtTime(0.16, now + 0.02);
    inhaleGain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);

    inhaleOsc.connect(inhaleFilter);
    inhaleFilter.connect(inhaleGain);
    inhaleGain.connect(ctx.destination);

    inhaleOsc.start(now);
    inhaleOsc.stop(now + 0.13);

    // Tone 2: Main rubber-chicken descending squawk with throat warble LFO
    const squawkStart = now + 0.12;
    const squawkOsc = ctx.createOscillator();
    const squawkSub = ctx.createOscillator();
    const vibrato = ctx.createOscillator();
    const vibratoGain = ctx.createGain();
    const formant = ctx.createBiquadFilter();
    const squawkGain = ctx.createGain();

    squawkOsc.type = "sawtooth";
    squawkOsc.frequency.setValueAtTime(760, squawkStart);
    squawkOsc.frequency.linearRampToValueAtTime(850, squawkStart + 0.07);
    squawkOsc.frequency.exponentialRampToValueAtTime(295, squawkStart + 0.48);

    squawkSub.type = "triangle";
    squawkSub.frequency.setValueAtTime(382, squawkStart);
    squawkSub.frequency.exponentialRampToValueAtTime(150, squawkStart + 0.48);

    vibrato.type = "sine";
    vibrato.frequency.setValueAtTime(24, squawkStart);
    vibratoGain.gain.setValueAtTime(34, squawkStart);

    vibrato.connect(vibratoGain);
    vibratoGain.connect(squawkOsc.frequency);

    formant.type = "bandpass";
    formant.frequency.setValueAtTime(1180, squawkStart);
    formant.frequency.exponentialRampToValueAtTime(460, squawkStart + 0.48);
    formant.Q.setValueAtTime(2.6, squawkStart);

    squawkGain.gain.setValueAtTime(0.001, squawkStart);
    squawkGain.gain.linearRampToValueAtTime(0.24, squawkStart + 0.03);
    squawkGain.gain.setValueAtTime(0.22, squawkStart + 0.25);
    squawkGain.gain.exponentialRampToValueAtTime(0.001, squawkStart + 0.5);

    squawkOsc.connect(formant);
    squawkSub.connect(formant);
    formant.connect(squawkGain);
    squawkGain.connect(ctx.destination);

    vibrato.start(squawkStart);
    squawkOsc.start(squawkStart);
    squawkSub.start(squawkStart);

    vibrato.stop(squawkStart + 0.52);
    squawkOsc.stop(squawkStart + 0.52);
    squawkSub.stop(squawkStart + 0.52);
  } catch {
    // Audio playback failure must never block verification flow
  }
}

/**
 * Crisp federal rubber-stamp thud for bot rejection and advisory-only overrides.
 */
export function playStampThud(muted: boolean): void {
  if (muted) {
    return;
  }

  const ctx = getAudioContext();
  if (!ctx) {
    return;
  }

  try {
    const now = ctx.currentTime;

    const bodyOsc = ctx.createOscillator();
    const bodyGain = ctx.createGain();
    bodyOsc.type = "triangle";
    bodyOsc.frequency.setValueAtTime(145, now);
    bodyOsc.frequency.exponentialRampToValueAtTime(42, now + 0.09);

    bodyGain.gain.setValueAtTime(0.28, now);
    bodyGain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);

    bodyOsc.connect(bodyGain);
    bodyGain.connect(ctx.destination);
    bodyOsc.start(now);
    bodyOsc.stop(now + 0.12);

    // Brief ink-pad percussive transient
    const bufferSize = Math.floor(ctx.sampleRate * 0.04);
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i += 1) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
    }

    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(620, now);
    filter.Q.setValueAtTime(1.1, now);

    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.14, now);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);

    noise.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(ctx.destination);
    noise.start(now);
  } catch {
    // Ignore audio errors
  }
}

/**
 * Synthesizes an unmistakable startled barnyard chicken squawk ("BAWK-BAWK-BAAAAWK!")
 * for the fake CAPTCHA audio accessibility button.
 */
export function playChickenSquawk(muted: boolean): void {
  if (muted) {
    return;
  }

  const ctx = getAudioContext();
  if (!ctx) {
    return;
  }

  try {
    const now = ctx.currentTime;

    const triggerCluck = (
      offset: number,
      duration: number,
      startFreq: number,
      peakFreq: number,
      endFreq: number,
      volume: number,
    ) => {
      const t0 = now + offset;
      const osc = ctx.createOscillator();
      const harmonic = ctx.createOscillator();
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      const bandpass = ctx.createBiquadFilter();
      const highShelf = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(startFreq, t0);
      osc.frequency.exponentialRampToValueAtTime(peakFreq, t0 + duration * 0.28);
      osc.frequency.exponentialRampToValueAtTime(endFreq, t0 + duration);

      harmonic.type = "square";
      harmonic.frequency.setValueAtTime(startFreq * 1.5, t0);
      harmonic.frequency.exponentialRampToValueAtTime(endFreq * 1.35, t0 + duration);

      lfo.type = "sine";
      lfo.frequency.setValueAtTime(36, t0);
      lfoGain.gain.setValueAtTime(48, t0);
      lfo.connect(lfoGain);
      lfoGain.connect(osc.frequency);

      bandpass.type = "bandpass";
      bandpass.frequency.setValueAtTime(1450, t0);
      bandpass.frequency.exponentialRampToValueAtTime(780, t0 + duration);
      bandpass.Q.setValueAtTime(3.1, t0);

      highShelf.type = "peaking";
      highShelf.frequency.setValueAtTime(2200, t0);
      highShelf.gain.setValueAtTime(6, t0);

      gain.gain.setValueAtTime(0.001, t0);
      gain.gain.linearRampToValueAtTime(volume, t0 + 0.018);
      gain.gain.setValueAtTime(volume * 0.85, t0 + duration * 0.65);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + duration);

      osc.connect(bandpass);
      harmonic.connect(bandpass);
      bandpass.connect(highShelf);
      highShelf.connect(gain);
      gain.connect(ctx.destination);

      lfo.start(t0);
      osc.start(t0);
      harmonic.start(t0);

      lfo.stop(t0 + duration + 0.02);
      osc.stop(t0 + duration + 0.02);
      harmonic.stop(t0 + duration + 0.02);
    };

    // Rapid "bawk-bawk-BAAAAWK!" three-note barnyard squawk
    triggerCluck(0.0, 0.11, 520, 960, 410, 0.19);
    triggerCluck(0.13, 0.12, 560, 1080, 440, 0.21);
    triggerCluck(0.27, 0.36, 620, 1280, 310, 0.26);
  } catch {
    // Ignore audio errors
  }
}

/**
 * Brief retro-corporate approval chime on human certification.
 */
export function playVerificationChime(muted: boolean): void {
  if (muted) {
    return;
  }

  const ctx = getAudioContext();
  if (!ctx) {
    return;
  }

  try {
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99];

    notes.forEach((freq, idx) => {
      const start = now + idx * 0.07;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.12, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.28);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(start);
      osc.stop(start + 0.3);
    });
  } catch {
    // Ignore audio errors
  }
}
