// Golden Hour Harbor — all sound is synthesised with WebAudio.
// No audio files, no network: waves, birds, cast, splash, reel, chimes.
'use strict';

const Sound = (() => {
  let ctx = null, master = null, muted = false, ambienceOn = false;

  function ensure() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return true; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.55;
    master.connect(ctx.destination);
    return true;
  }

  function tone(freq, dur, type, vol, slideTo, delay) {
    if (!ensure()) return;
    const t0 = ctx.currentTime + (delay || 0);
    const osc = ctx.createOscillator(), g = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(vol || 0.2, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g); g.connect(master);
    osc.start(t0); osc.stop(t0 + dur + 0.05);
  }

  function noise(dur, vol, filterFreq, type, delay) {
    if (!ensure()) return;
    const t0 = ctx.currentTime + (delay || 0);
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource(); src.buffer = buf;
    const f = ctx.createBiquadFilter(); f.type = type || 'lowpass'; f.frequency.value = filterFreq || 900;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol || 0.25, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(f); f.connect(g); g.connect(master);
    src.start(t0);
  }

  // Gentle looping surf: filtered noise breathing on a slow LFO.
  function ambience() {
    if (!ensure() || ambienceOn) return;
    ambienceOn = true;
    const len = ctx.sampleRate * 3;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const ch = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; ch[i] = last * 3.2; }
    const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 520;
    const g = ctx.createGain(); g.gain.value = 0.10;
    const lfo = ctx.createOscillator(); lfo.frequency.value = 0.09;
    const lfoGain = ctx.createGain(); lfoGain.gain.value = 0.055;
    lfo.connect(lfoGain); lfoGain.connect(g.gain);
    src.connect(f); f.connect(g); g.connect(master);
    src.start(); lfo.start();
  }

  return {
    unlock() { if (ensure()) ambience(); },
    toggleMute() {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 0.55;
      return muted;
    },
    cast()  { noise(0.45, 0.16, 2400, 'bandpass'); },
    splash(big) { noise(big ? 0.7 : 0.35, big ? 0.4 : 0.22, big ? 700 : 1100); tone(180, 0.25, 'sine', 0.10, 70); },
    plip()  { tone(880, 0.14, 'sine', 0.16, 1320); },
    bite()  { tone(1175, 0.12, 'triangle', 0.22); tone(1568, 0.16, 'triangle', 0.22, null, 0.09); },
    hook()  { noise(0.18, 0.25, 1800, 'bandpass'); tone(520, 0.2, 'triangle', 0.18, 780); },
    reelTick() { tone(1900 + Math.random() * 500, 0.03, 'square', 0.025); },
    strain() { tone(90, 0.3, 'sawtooth', 0.05, 130); },
    snap()  { noise(0.12, 0.3, 3200, 'highpass'); tone(1400, 0.3, 'sine', 0.12, 300, 0.03); },
    escape(){ tone(392, 0.35, 'triangle', 0.16, 262); },
    coin()  { tone(1319, 0.1, 'square', 0.07); tone(1760, 0.22, 'square', 0.07, null, 0.08); },
    buy()   { tone(784, 0.1, 'triangle', 0.14); tone(1047, 0.18, 'triangle', 0.14, null, 0.08); },
    quest() { [659, 880, 1175].forEach((f, i) => tone(f, 0.22, 'triangle', 0.16, null, i * 0.1)); },
    caught(rarity) {
      const base = [523, 659, 784, 1047];
      base.forEach((f, i) => tone(f, 0.34, 'triangle', 0.17, null, i * 0.09));
      if (rarity >= 3) [1319, 1568, 2093].forEach((f, i) => tone(f, 0.45, 'sine', 0.15, null, 0.38 + i * 0.1));
      this.splash(true);
    },
    bird() {
      const f = 2400 + Math.random() * 900;
      tone(f, 0.09, 'sine', 0.045, f * 1.25);
      tone(f * 1.1, 0.08, 'sine', 0.04, f * 0.9, 0.13);
    },
    ui() { tone(660, 0.06, 'triangle', 0.08); },
  };
})();
