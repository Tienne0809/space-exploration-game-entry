// audio.js — synthesized WebAudio sounds only: no audio files, no network.
// Thrust hum, pickup blips, chart chimes, hull thuds, slingshot whoosh.
export function makeAudio() {
  let ctx = null;
  let muted = false;
  let hum = null;

  function ensure() {
    if (!ctx) {
      try {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
      } catch (e) {
        ctx = null;
      }
    }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freq, dur, type, vol, slideTo) {
    const ac = ensure();
    if (!ac || muted) return;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, ac.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + dur);
    gain.gain.setValueAtTime(vol || 0.12, ac.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start();
    osc.stop(ac.currentTime + dur);
  }

  return {
    play(name) {
      if (muted) return;
      if (name === 'pickup') tone(660, 0.12, 'sine', 0.14, 990);
      else if (name === 'combo') { tone(660, 0.1, 'sine', 0.14, 990); setTimeout(() => tone(880, 0.12, 'sine', 0.14, 1320), 70); }
      else if (name === 'chart') { tone(523, 0.18, 'triangle', 0.16); setTimeout(() => tone(784, 0.22, 'triangle', 0.16), 110); }
      else if (name === 'hit') tone(140, 0.25, 'sawtooth', 0.2, 60);
      else if (name === 'slingshot') tone(300, 0.5, 'sine', 0.12, 1200);
      else if (name === 'dock') { tone(440, 0.15, 'triangle', 0.14); setTimeout(() => tone(660, 0.2, 'triangle', 0.14), 120); }
      else if (name === 'rescue') tone(220, 0.6, 'sawtooth', 0.12, 110);
    },
    setThrust(on) {
      const ac = ensure();
      if (!ac) return;
      if (on && !muted && !hum) {
        hum = ac.createOscillator();
        const gain = ac.createGain();
        hum.type = 'sawtooth';
        hum.frequency.setValueAtTime(55, ac.currentTime);
        gain.gain.setValueAtTime(0.04, ac.currentTime);
        hum.connect(gain);
        gain.connect(ac.destination);
        hum.start();
        hum._gain = gain;
      } else if (!on && hum) {
        try { hum.stop(); } catch (e) { /* already stopped */ }
        hum = null;
      }
    },
    toggleMute() {
      muted = !muted;
      if (muted && hum) {
        try { hum.stop(); } catch (e) { /* already stopped */ }
        hum = null;
      }
      return muted;
    },
    isMuted() { return muted; },
  };
}
