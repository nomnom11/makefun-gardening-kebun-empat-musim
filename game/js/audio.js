// audio.js — efek suara tersintesis via WebAudio, tanpa file eksternal.
// Satu tugas: semua bunyi game (tanam/siram/panen/koin/hari). Audio TIDAK
// autoplay: AudioContext dibuat saat interaksi pertama pemain.
'use strict';

const SFX = (function () {
  let ctx = null;
  let muted = false;

  function ac() {
    if (!ctx) {
      try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { ctx = null; }
    }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freq, dur, type, vol, when) {
    if (muted) return;
    const c = ac();
    if (!c) return;
    const t0 = c.currentTime + (when || 0);
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t0);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol || 0.12, t0 + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g);
    g.connect(c.destination);
    o.start(t0);
    o.stop(t0 + dur + 0.05);
  }

  function noise(dur, vol, when) {
    if (muted) return;
    const c = ac();
    if (!c) return;
    const t0 = c.currentTime + (when || 0);
    const len = Math.floor(c.sampleRate * dur);
    const buf = c.createBuffer(1, len, c.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = c.createBufferSource();
    src.buffer = buf;
    const g = c.createGain();
    g.gain.value = vol || 0.08;
    const f = c.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = 1200;
    src.connect(f);
    f.connect(g);
    g.connect(c.destination);
    src.start(t0);
  }

  return {
    plant:   function () { tone(420, 0.12, 'triangle', 0.10); tone(640, 0.10, 'triangle', 0.08, 0.06); },
    water:   function () { noise(0.35, 0.10); tone(300, 0.25, 'sine', 0.05); },
    harvest: function () { tone(523, 0.10, 'triangle', 0.12); tone(659, 0.10, 'triangle', 0.12, 0.08); tone(784, 0.16, 'triangle', 0.12, 0.16); },
    coin:    function () { tone(988, 0.09, 'square', 0.06); tone(1319, 0.14, 'square', 0.06, 0.08); },
    error:   function () { tone(140, 0.18, 'sawtooth', 0.07); },
    day:     function () { tone(392, 0.12, 'sine', 0.10); tone(523, 0.12, 'sine', 0.10, 0.10); tone(659, 0.20, 'sine', 0.10, 0.20); },
    win:     function () { const n = [523, 659, 784, 1047]; n.forEach(function (f, i) { tone(f, 0.22, 'triangle', 0.12, i * 0.13); }); },
    lose:    function () { const n = [392, 330, 262]; n.forEach(function (f, i) { tone(f, 0.28, 'sine', 0.10, i * 0.16); }); },
    toggleMute: function () { muted = !muted; return muted; },
    isMuted: function () { return muted; },
    unlock: function () { ac(); },
  };
})();
