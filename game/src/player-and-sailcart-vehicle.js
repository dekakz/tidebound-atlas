'use strict';
/* The traveller on foot and the sail-cart vehicle. The world is crossable
   both ways: feet are slow but can wade flooded shores and climb; the cart
   is ~2.4x faster on roads and drained lakebeds but cannot enter floodwater.
   E enters/leaves the cart, rings a nearby tide-bell, or talks to a local. */
const Player = (() => {
  function create() {
    return {
      x: 59.2, y: 39.6, vx: 0, vy: 0, face: 1, walkPhase: 0, moving: false,
      inVehicle: false, speedNow: 0, ground: 'road', distKm: 0,
      cart: { x: 60.6, y: 40.6, angle: -0.25, sail: 0 },
    };
  }
  function nearestBell(world, p) {
    let best = null, bd = 3.4;
    for (const lm of world.landmarks) if (lm.isBell) {
      const d = TB.dist(lm.x, lm.y, p.x, p.y);
      if (d < bd) { bd = d; best = lm; }
    }
    return best;
  }
  function nearestNpc(world, p) {
    let best = null, bd = 2.2;
    for (const n of world.npcs) { const d = TB.dist(n.x, n.y, p.x, p.y); if (d < bd) { bd = d; best = n; } }
    return best;
  }
  function interact(world, game) {
    const p = game.player;
    const bell = nearestBell(world, p);
    if (bell && !p.inVehicle) { TideBells.ring(bell.name, game); return 'bell'; }
    if (p.inVehicle) {
      p.inVehicle = false;
      p.x = p.cart.x + 1.1; p.y = p.cart.y + 0.7;
      game.toast = 'You step down from the sail-cart.'; game.toastT = 2;
      return 'exit-cart';
    }
    if (TB.dist(p.x, p.y, p.cart.x, p.cart.y) < 2.4) {
      p.inVehicle = true;
      game.toast = '⛵ Sail-cart! Roads and drained lakebeds are fast — floodwater stops wheels.';
      game.toastT = 3.4;
      if (typeof window !== 'undefined' && window.GameAudio) GameAudio.chime();
      return 'enter-cart';
    }
    const npc = nearestNpc(world, p);
    if (npc) {
      const lines = [
        'Ring a bell and the valleys trade their water. Plan the road home before you ring!',
        'Eastmere is drained — its lakebed road runs straight to the Serpent Causeway.',
        'Westmere is flooded. The Drowned Arch only shows its crown above the water.',
        'Follow the lit beacons. 240 of them, and every one you light is remembered.',
      ];
      game.toast = npc.name + ': “' + lines[Math.floor(game.elapsed) % lines.length] + '”';
      game.toastT = 4.6;
      return 'talk';
    }
    if (bell && p.inVehicle) { game.toast = 'Step down (E) to ring ' + bell.name + '.'; game.toastT = 2.4; }
    return 'none';
  }
  function update(world, game, input, dt) {
    const p = game.player;
    let mx = input.x, my = input.y;
    if (input.clickTarget) {
      const dx = input.clickTarget.x - p.x, dy = input.clickTarget.y - p.y;
      const d = Math.hypot(dx, dy);
      if (d < 0.5) input.clickTarget = null; else { mx = dx / d; my = dy / d; }
    }
    const mag = Math.hypot(mx, my);
    p.moving = mag > 0.05;
    if (!p.moving) { p.speedNow *= 0.8; return; }
    mx /= mag; my /= mag;
    if (Math.abs(mx) > 0.1) p.face = mx > 0 ? 1 : -1;
    const here = TideBells.passable(world, p.x, p.y, p.inVehicle);
    const base = p.inVehicle ? 8.6 : (input.sprint ? 5.4 : 3.6); // tiles per second
    const speed = base * here.speed;
    const nx = p.x + mx * speed * dt, ny = p.y + my * speed * dt;
    const tryX = TideBells.passable(world, nx, p.y, p.inVehicle);
    const tryY = TideBells.passable(world, p.x, ny, p.inVehicle);
    let moved = 0;
    if (tryX.ok) { moved += Math.abs(nx - p.x); p.x = nx; }
    if (tryY.ok) { moved += Math.abs(ny - p.y); p.y = ny; }
    if (!tryX.ok && !tryY.ok && (tryX.why === 'flooded' || tryY.why === 'flooded') && game.toastT <= 0) {
      game.toast = '🌊 Flooded! Ring a tide-bell to drain this valley — or take the ridge road.';
      game.toastT = 3;
    }
    p.ground = TideBells.passable(world, p.x, p.y, p.inVehicle).why;
    p.speedNow = dt > 0 ? moved / dt : 0;
    p.distKm += moved * TB.TILE_KM;
    p.walkPhase += dt * (p.inVehicle ? 2 : 9);
    if (p.inVehicle) {
      p.cart.x = p.x; p.cart.y = p.y;
      p.cart.angle = Math.atan2(my, mx);
      p.cart.sail = Math.min(1, p.cart.sail + dt * 2);
    } else p.cart.sail = Math.max(0, p.cart.sail - dt);
  }
  function updateNpcs(world, game, dt) {
    for (const n of world.npcs) {
      n.phase += dt;
      if (Math.sin(n.phase * 0.35) > 0.2) {
        n.x += Math.cos(n.dir) * dt * 0.55; n.y += Math.sin(n.dir) * dt * 0.4;
        if (TB.dist(n.x, n.y, n.home.x, n.home.y) > 4.5) n.dir += Math.PI;
        if (Math.random() < dt * 0.08) n.dir = Math.random() * 6.28;
      }
    }
    for (const a of world.animals) {
      a.phase += dt;
      a.x += Math.cos(a.dir) * dt * (a.kind === 'bird' ? 2.2 : 0.5);
      a.y += Math.sin(a.dir) * dt * (a.kind === 'bird' ? 1.2 : 0.35);
      if (a.x < 1 || a.x > TB.W - 1 || a.y < 4 || a.y > TB.H - 1) a.dir += Math.PI;
      if (Math.random() < dt * 0.05) a.dir = Math.random() * 6.28;
    }
  }
  return { create, update, interact, nearestBell, nearestNpc, updateNpcs };
})();
