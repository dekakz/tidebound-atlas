'use strict';
/* All sound is synthesized with WebAudio — no files, no network.
   A deep struck bell (inharmonic partials) for tide-swaps, soft chimes for
   beacons, a discovery arpeggio, and a delivery fanfare. */
const GameAudio = (() => {
  let ctx = null, master = null;
  function ensure() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return true; }
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      master = ctx.createGain(); master.gain.value = 0.5; master.connect(ctx.destination);
      return true;
    } catch (e) { return false; }
  }
  function tone(freq, t0, dur, vol, type) {
    if (!ctx) return;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || 'sine'; o.frequency.value = freq;
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(master); o.start(t0); o.stop(t0 + dur + 0.05);
  }
  function bell() {
    if (!ensure()) return;
    const t = ctx.currentTime;
    // Struck-bell partials: hum, prime, tierce, quint, nominal.
    [[98, 3.2, 0.5], [196, 2.6, 0.42], [233, 1.8, 0.22], [294, 1.5, 0.2], [392, 1.1, 0.26], [587, 0.6, 0.1]]
      .forEach(([f, d, v]) => tone(f, t, d, v));
    tone(147, t + 0.9, 2.4, 0.3); tone(294, t + 0.9, 1.6, 0.18); // answering valley bell
  }
  function chime() { if (!ensure()) return; const t = ctx.currentTime; tone(880, t, 0.5, 0.12); tone(1318, t + 0.07, 0.6, 0.1); }
  function discover() { if (!ensure()) return; const t = ctx.currentTime; [523, 659, 784, 1046].forEach((f, i) => tone(f, t + i * 0.11, 0.7, 0.14, 'triangle')); }
  function fanfare() { if (!ensure()) return; const t = ctx.currentTime; [392, 523, 659, 784].forEach((f, i) => tone(f, t + i * 0.13, 0.9, 0.16, 'triangle')); tone(1046, t + 0.55, 1.4, 0.18); }
  function step() { if (!ctx) return; tone(90 + Math.random() * 40, ctx.currentTime, 0.08, 0.03, 'triangle'); }
  return { ensure, bell, chime, discover, fanfare, step };
})();
