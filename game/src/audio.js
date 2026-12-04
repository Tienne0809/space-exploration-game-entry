// audio.js — all sound is synthesized live with WebAudio: no audio files,
// no network. A soft thrust hum, scan blips, mining ticks, discovery
// chimes and a dock fanfare. Muted until the first user gesture.
export function createAudio() {
  const state = {
    ctx: null,
    muted: false,
    humOsc: null,
    humGain: null,
    gestured: false,
  };

  function ensureContext() {
    if (state.ctx) return state.ctx;
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return null;
    state.ctx = new Ctor();
    return state.ctx;
  }

  function tone(freq, duration, type, volume, slideTo) {
    if (state.muted) return;
    const ctx = ensureContext();
    if (!ctx) return;
    if (ctx.state === 'suspended' && state.gestured) ctx.resume();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + duration);
    gain.gain.setValueAtTime(volume || 0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + duration + 0.02);
  }

  function unlockOnGesture() {
    state.gestured = true;
    const ctx = ensureContext();
    if (ctx && ctx.state === 'suspended') ctx.resume();
    window.removeEventListener('pointerdown', unlockOnGesture);
    window.removeEventListener('keydown', unlockOnGesture);
  }
  window.addEventListener('pointerdown', unlockOnGesture);
  window.addEventListener('keydown', unlockOnGesture);

  return {
    unlock() {
      ensureContext();
    },
    toggleMute() {
      state.muted = !state.muted;
      if (state.muted) this.setThrust(0);
      return state.muted;
    },
    isMuted() {
      return state.muted;
    },
    setThrust(level) {
      if (state.muted || level <= 0) {
        if (state.humGain) state.humGain.gain.setTargetAtTime(0, state.ctx.currentTime, 0.05);
        return;
      }
      const ctx = ensureContext();
      if (!ctx) return;
      if (ctx.state === 'suspended' && state.gestured) ctx.resume();
      if (!state.humOsc) {
        state.humOsc = ctx.createOscillator();
        state.humGain = ctx.createGain();
        state.humOsc.type = 'sawtooth';
        state.humOsc.frequency.value = 52;
        state.humGain.gain.value = 0;
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 240;
        state.humOsc.connect(filter);
        filter.connect(state.humGain);
        state.humGain.connect(ctx.destination);
        state.humOsc.start();
      }
      state.humGain.gain.setTargetAtTime(0.035 * level, ctx.currentTime, 0.08);
    },
    scanBlip() {
      tone(880, 0.18, 'sine', 0.09, 1320);
      setTimeout(() => tone(1320, 0.22, 'sine', 0.07, 1760), 90);
    },
    mineTick() {
      tone(320 + Math.random() * 120, 0.07, 'triangle', 0.05);
    },
    dockChime() {
      tone(523, 0.16, 'sine', 0.09);
      setTimeout(() => tone(659, 0.16, 'sine', 0.09), 120);
      setTimeout(() => tone(784, 0.3, 'sine', 0.1), 240);
    },
    discoveryChime() {
      tone(1046, 0.2, 'sine', 0.08, 1568);
    },
    thunk() {
      tone(140, 0.16, 'square', 0.1, 70);
    },
    failBlip() {
      tone(220, 0.12, 'square', 0.06, 160);
    },
  };
}
