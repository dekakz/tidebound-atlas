'use strict';
/* The one mechanic: ringing a tide-bell swaps the water between the paired
   valleys. The flooded valley's causeway drowns and its lakebed road closes;
   the drained valley's lakebed, sunken market and arch emerge as dry road.
   The road home is never the road out. Water level animates over ~2.5 s so
   the player watches bridges submerge and lakebeds rise. */
const TideBells = (() => {
  // level[0] = Westmere, level[1] = Eastmere; 1 = flooded, 0 = drained.
  const state = { level: [1, 0], target: [1, 0], rings: 0, lastBell: '', swapFlash: 0 };

  function reset() { state.level = [1, 0]; state.target = [1, 0]; state.rings = 0; state.swapFlash = 0; }
  function flooded(valley) { return state.level[valley] > 0.55; }
  function waterAt(valley) { return state.level[valley]; }

  function ring(bellName, game) {
    state.target = [state.target[1], state.target[0]];
    state.rings++;
    state.lastBell = bellName;
    state.swapFlash = 1;
    const rising = state.target[0] > state.target[1] ? 'Westmere' : 'Eastmere';
    const falling = rising === 'Westmere' ? 'Eastmere' : 'Westmere';
    game.toast = '🔔 ' + bellName + ' — ' + rising + ' floods, ' + falling + ' drains!';
    game.toastT = 4.2;
    game.score += 150;
    if (typeof window !== 'undefined' && window.GameAudio) GameAudio.bell();
    return { rising, falling };
  }

  function update(dt) {
    for (let i = 0; i < 2; i++) {
      const d = state.target[i] - state.level[i];
      if (Math.abs(d) > 0.001) state.level[i] += Math.sign(d) * Math.min(Math.abs(d), dt / 2.5);
    }
    if (state.swapFlash > 0) state.swapFlash = Math.max(0, state.swapFlash - dt * 0.5);
  }

  /* Passability: deep flooded basin blocks feet and wheels alike (the
     causeway is under water); drained lakebed is the fastest road in the
     world; shallow flooded shore can be waded slowly on foot only. */
  function passable(world, x, y, inVehicle) {
    if (x < 0.6 || y < 0.6 || x > TB.W - 0.6 || y > TB.H - 0.6) return { ok: false, speed: 0, why: 'edge' };
    const tile = world.tileAt(x, y);
    if (tile.valley >= 0 && (tile.type === 'basin-deep' || tile.type === 'basin-shallow')) {
      const lvl = state.level[tile.valley];
      if (tile.type === 'basin-deep' && lvl > 0.45) return { ok: false, speed: 0, why: 'flooded' };
      if (tile.type === 'basin-shallow' && lvl > 0.7) return inVehicle
        ? { ok: false, speed: 0, why: 'flooded' } : { ok: true, speed: 0.45, why: 'wading' };
      return { ok: true, speed: 1.25, why: 'lakebed-road' }; // drained basin: fast flat road
    }
    if (TB.distToRoads(x, y) < 0.85) return { ok: true, speed: 1.3, why: 'road' };
    if (tile.type === 'forest-floor') return { ok: true, speed: 0.75, why: 'forest' };
    if (tile.type === 'rocky' || tile.type === 'snow') return { ok: true, speed: 0.6, why: 'highland' };
    return { ok: true, speed: 1, why: 'meadow' };
  }

  return { state, reset, ring, update, flooded, waterAt, passable };
})();
