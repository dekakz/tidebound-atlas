'use strict';
/* Keyboard + mouse: WASD/arrows walk or drive, Shift sprint, E interact
   (ring bell / enter cart / talk), M full map, R restart, Enter start.
   Clicking the world sets a walk-to target; clicking also starts audio. */
const Input = (() => {
  const keys = {};
  const state = { x: 0, y: 0, sprint: false, clickTarget: null, pressed: {} };
  function attach(canvas, game, screenToWorld) {
    window.addEventListener('keydown', e => {
      const k = e.key.toLowerCase();
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
      if (!keys[k]) state.pressed[k] = true;
      keys[k] = true;
      GameAudio.ensure();
    });
    window.addEventListener('keyup', e => { keys[e.key.toLowerCase()] = false; });
    canvas.addEventListener('pointerdown', e => {
      GameAudio.ensure();
      const r = canvas.getBoundingClientRect();
      const sx = (e.clientX - r.left) * (canvas.width / r.width);
      const sy = (e.clientY - r.top) * (canvas.height / r.height);
      if (game.mode === 'start') { game.startRun(); return; }
      if (game.mode === 'end') { game.startRun(); return; }
      if (game.mode === 'map') { game.mode = 'play'; return; }
      state.clickTarget = screenToWorld(sx, sy);
    });
  }
  function poll() {
    state.x = (keys['d'] || keys['arrowright'] ? 1 : 0) - (keys['a'] || keys['arrowleft'] ? 1 : 0);
    state.y = (keys['s'] || keys['arrowdown'] ? 1 : 0) - (keys['w'] || keys['arrowup'] ? 1 : 0);
    state.sprint = !!(keys['shift']);
    if (state.x || state.y) state.clickTarget = null;
    return state;
  }
  function consume(k) { const v = !!state.pressed[k]; state.pressed[k] = false; return v; }
  return { attach, poll, consume, state };
})();
