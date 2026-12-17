/**
 * KeyFret — Web Audio API Synthesizer
 * - Electric Guitar: Karplus-Strong physical plucked-string modeling with magnetic pickup EQ & subtle cabinet warmth.
 * - Piano: Multi-harmonic velocity-shaped synthesis with felt hammer transient & pitch-scaled decay.
 * Zero external audio assets required; works seamlessly offline (file://) and online.
 */
(function (global) {
  'use strict';

  const Theory = global.KeyFret.Theory;

  let audioCtx = null;
  let masterGain = null;
  let compressor = null;
  let reverbNode = null;
  let reverbSend = null;
  let isMuted = false;

  // Cache Karplus-Strong guitar pluck buffers per MIDI note for instant, glitch-free polyphony
  const guitarBufferCache = new Map();

  function ensureContext() {
    if (!audioCtx) {
      const AudioContextCtor = window.AudioContext || window.webkitAudioContext;
      audioCtx = new AudioContextCtor();

      masterGain = audioCtx.createGain();
      masterGain.gain.value = isMuted ? 0 : 0.85;

      compressor = audioCtx.createDynamicsCompressor();
      compressor.threshold.value = -14;
      compressor.knee.value = 18;
      compressor.ratio.value = 4;
      compressor.attack.value = 0.004;
      compressor.release.value = 0.16;

      // Subtle warm room ambience via generated stereo impulse response
      reverbNode = audioCtx.createConvolver();
      reverbNode.buffer = createStudioReverbIR(audioCtx, 1.35, 2.8);

      reverbSend = audioCtx.createGain();
      reverbSend.gain.value = 0.16;

      compressor.connect(masterGain);
      reverbSend.connect(reverbNode);
      reverbNode.connect(masterGain);
      masterGain.connect(audioCtx.destination);
    }

    if (audioCtx.state === 'suspended') {
      audioCtx.resume();
    }
    return audioCtx;
  }

  function createStudioReverbIR(ctx, durationSeconds, decay) {
    const sampleRate = ctx.sampleRate;
    const length = Math.floor(sampleRate * durationSeconds);
    const impulse = ctx.createBuffer(2, length, sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = impulse.getChannelData(ch);
      let lp = 0;
      for (let i = 0; i < length; i++) {
        const env = Math.pow(1 - i / length, decay);
        const white = (Math.random() * 2 - 1) * env;
        // Gentle low-pass damping for warm wooden studio room
        lp = lp * 0.72 + white * 0.28;
        data[i] = lp;
      }
    }
    return impulse;
  }

  /**
   * Generate a realistic clean electric guitar pluck buffer via extended Karplus-Strong.
   * Uses fractional delay linear interpolation + pick position comb filtering + string damping.
   */
  function getGuitarBuffer(ctx, midi) {
    if (guitarBufferCache.has(midi)) {
      return guitarBufferCache.get(midi);
    }

    const sampleRate = ctx.sampleRate;
    const freq = Theory.midiToFreq(midi);
    const duration = midi < 52 ? 3.2 : midi < 68 ? 2.6 : 2.0;
    const totalSamples = Math.floor(sampleRate * duration);
    const buffer = ctx.createBuffer(1, totalSamples, sampleRate);
    const out = buffer.getChannelData(0);

    // Exact fractional period in samples
    const period = sampleRate / freq;
    const delayLen = Math.max(2, Math.floor(period));
    const frac = period - delayLen;

    // Excitation burst: soft-filtered noise shaped like a medium plectrum pluck
    const ring = new Float32Array(delayLen + 2);
    let smooth = 0;
    const brightness = Math.min(0.82, Math.max(0.38, 0.42 + (midi - 40) * 0.008));
    for (let i = 0; i < delayLen; i++) {
      const n = Math.random() * 2 - 1;
      smooth = smooth * (1 - brightness) + n * brightness;
      ring[i] = smooth;
    }

    // Simulate magnetic pickup comb filter (neck/middle pickup blend ~22% along string)
    const pickOffset = Math.max(1, Math.floor(delayLen * 0.22));
    const excitation = new Float32Array(delayLen);
    for (let i = 0; i < delayLen; i++) {
      excitation[i] = ring[i] - 0.55 * ring[(i + pickOffset) % delayLen];
    }
    for (let i = 0; i < delayLen; i++) {
      ring[i] = excitation[i];
    }

    // Damping factor tuned by pitch so bass strings sustain warmly and treble strings ring clearly
    const decayFactor = midi < 50 ? 0.9972 : midi < 68 ? 0.9964 : 0.9948;
    const blend = 0.5; // Classic Karplus-Strong two-point averaging filter

    let idx = 0;
    let prevOut = 0;
    let maxPeak = 0.0001;

    for (let i = 0; i < totalSamples; i++) {
      const nextIdx = (idx + 1) % delayLen;
      const next2Idx = (idx + 2) % delayLen;

      // Linear fractional delay interpolation for accurate intonation across 24 frets
      const s0 = ring[idx] * (1 - frac) + ring[nextIdx] * frac;
      const s1 = ring[nextIdx] * (1 - frac) + ring[next2Idx] * frac;

      const filtered = decayFactor * (blend * s0 + (1 - blend) * s1);
      ring[idx] = filtered;

      // Subtle DC blocker / warmth
      const sample = filtered - 0.002 * prevOut;
      prevOut = sample;

      // Short fade-out tail
      const tailPos = i / totalSamples;
      const tailEnv = tailPos > 0.82 ? Math.max(0, 1 - (tailPos - 0.82) / 0.18) : 1;
      const val = sample * tailEnv;
      out[i] = val;
      const abs = Math.abs(val);
      if (abs > maxPeak) maxPeak = abs;

      idx = nextIdx;
    }

    // Normalize with slight headroom
    const norm = 0.78 / maxPeak;
    for (let i = 0; i < totalSamples; i++) {
      out[i] *= norm;
    }

    guitarBufferCache.set(midi, buffer);
    return buffer;
  }

  /**
   * Play a clean electric guitar note with subtle amp EQ shaping.
   */
  function playGuitar(midi, delaySeconds = 0, velocity = 0.85) {
    if (isMuted) return;
    const ctx = ensureContext();
    const startTime = ctx.currentTime + Math.max(0, delaySeconds);
    const buffer = getGuitarBuffer(ctx, midi);

    const src = ctx.createBufferSource();
    src.buffer = buffer;

    // Electric guitar magnetic pickup & clean amp tone stack
    const bodyBoost = ctx.createBiquadFilter();
    bodyBoost.type = 'peaking';
    bodyBoost.frequency.value = 220;
    bodyBoost.Q.value = 1.1;
    bodyBoost.gain.value = 2.6;

    const presence = ctx.createBiquadFilter();
    presence.type = 'peaking';
    presence.frequency.value = 2400;
    presence.Q.value = 1.4;
    presence.gain.value = 2.2;

    const cabLowpass = ctx.createBiquadFilter();
    cabLowpass.type = 'lowpass';
    cabLowpass.frequency.value = 5400;
    cabLowpass.Q.value = 0.7;

    const gain = ctx.createGain();
    const level = 0.42 * velocity;
    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(level, startTime + 0.004);
    gain.gain.setValueAtTime(level, startTime + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.0008, startTime + buffer.duration);

    src.connect(bodyBoost);
    bodyBoost.connect(presence);
    presence.connect(cabLowpass);
    cabLowpass.connect(gain);
    gain.connect(compressor);
    gain.connect(reverbSend);

    src.start(startTime);
    src.stop(startTime + buffer.duration + 0.05);
  }

  /**
   * Play a warm studio acoustic piano note using layered partials + felt hammer transient.
   */
  function playPiano(midi, delaySeconds = 0, velocity = 0.85) {
    if (isMuted) return;
    const ctx = ensureContext();
    const startTime = ctx.currentTime + Math.max(0, delaySeconds);
    const freq = Theory.midiToFreq(midi);

    // Decay scales naturally with register (bass rings longer, treble crisper)
    const decayTime = Math.max(0.95, Math.min(2.8, 3.1 - (midi - 40) * 0.036));

    const noteBus = ctx.createGain();
    noteBus.gain.setValueAtTime(0.0001, startTime);
    noteBus.gain.linearRampToValueAtTime(0.32 * velocity, startTime + 0.006);
    noteBus.gain.exponentialRampToValueAtTime(0.11 * velocity, startTime + 0.28);
    noteBus.gain.exponentialRampToValueAtTime(0.0008, startTime + decayTime);

    // Piano soundboard warmth filter (opens on hammer strike, settles softly)
    const toneFilter = ctx.createBiquadFilter();
    toneFilter.type = 'lowpass';
    const peakCutoff = Math.min(9500, freq * 7.5);
    const sustainCutoff = Math.min(3600, freq * 2.8);
    toneFilter.frequency.setValueAtTime(peakCutoff, startTime);
    toneFilter.frequency.exponentialRampToValueAtTime(Math.max(380, sustainCutoff), startTime + 0.45);
    toneFilter.Q.value = 0.6;

    // Harmonic partials with realistic slight inharmonicity & unison string chorus
    const partials = [
      { mult: 1.0, detune: -1.4, amp: 0.62, type: 'triangle', decayScale: 1.0 },
      { mult: 1.0, detune: 1.4, amp: 0.52, type: 'sine', decayScale: 1.0 },
      { mult: 2.001, detune: 0, amp: 0.28, type: 'sine', decayScale: 0.65 },
      { mult: 3.004, detune: 0, amp: 0.13, type: 'sine', decayScale: 0.42 },
      { mult: 4.009, detune: 0, amp: 0.055, type: 'sine', decayScale: 0.28 },
    ];

    partials.forEach((p) => {
      const f = freq * p.mult;
      if (f > ctx.sampleRate * 0.45) return;
      const osc = ctx.createOscillator();
      osc.type = p.type;
      osc.frequency.setValueAtTime(f, startTime);
      osc.detune.setValueAtTime(p.detune, startTime);

      const pGain = ctx.createGain();
      const pEnd = startTime + Math.max(0.16, decayTime * p.decayScale);
      pGain.gain.setValueAtTime(p.amp, startTime);
      pGain.gain.exponentialRampToValueAtTime(0.0008, pEnd);

      osc.connect(pGain);
      pGain.connect(toneFilter);
      osc.start(startTime);
      osc.stop(pEnd + 0.04);
    });

    // Subtle felt hammer percussive transient
    const hammerDur = 0.028;
    const hammerBuf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * hammerDur), ctx.sampleRate);
    const hData = hammerBuf.getChannelData(0);
    for (let i = 0; i < hData.length; i++) {
      const env = Math.pow(1 - i / hData.length, 3.2);
      hData[i] = (Math.random() * 2 - 1) * env;
    }
    const hammerSrc = ctx.createBufferSource();
    hammerSrc.buffer = hammerBuf;
    const hammerFilter = ctx.createBiquadFilter();
    hammerFilter.type = 'bandpass';
    hammerFilter.frequency.value = Math.min(3400, Math.max(850, freq * 3.2));
    hammerFilter.Q.value = 1.6;
    const hammerGain = ctx.createGain();
    hammerGain.gain.value = 0.11 * velocity;

    hammerSrc.connect(hammerFilter);
    hammerFilter.connect(hammerGain);
    hammerGain.connect(noteBus);
    hammerSrc.start(startTime);

    toneFilter.connect(noteBus);
    noteBus.connect(compressor);
    noteBus.connect(reverbSend);
  }

  /**
   * Strum or arpeggiate a collection of MIDI notes cleanly.
   */
  function playChord(midiNotes, instrument = 'guitar', strumStep = 0.042) {
    if (!midiNotes || midiNotes.length === 0) return;
    const sorted = [...new Set(midiNotes)].sort((a, b) => a - b);
    sorted.forEach((midi, idx) => {
      const delay = idx * strumStep;
      const vel = Math.max(0.55, 0.85 - sorted.length * 0.04);
      if (instrument === 'piano') {
        playPiano(midi, delay, vel);
      } else {
        playGuitar(midi, delay, vel);
      }
    });
  }

  function setMuted(muted) {
    isMuted = Boolean(muted);
    if (masterGain && audioCtx) {
      masterGain.gain.setTargetAtTime(isMuted ? 0 : 0.85, audioCtx.currentTime, 0.02);
    }
  }

  function getMuted() {
    return isMuted;
  }

  global.KeyFret = global.KeyFret || {};
  global.KeyFret.Audio = {
    playGuitar,
    playPiano,
    playChord,
    setMuted,
    getMuted,
  };
})(window);
