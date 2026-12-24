'use strict';
/* Main loop + screens. Complete loop: start screen -> play (walk / sail-cart,
   ring bells, deliver to shrines) -> full atlas map -> scored end screen ->
   restart. Screenshot modes (?shot=cover|map|vehicle|end&seed=1) stage
   deterministic scenes through the exact same renderer. */
(() => {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const params = new URLSearchParams(location.search);
  const seed = parseInt(params.get('seed') || '1', 10) || 1;
  const shot = params.get('shot');
  const world = TB.generate(seed);

  const game = {
    mode: 'start', score: 0, tasksDone: 0, landmarksFound: 0, beaconsLit: 0,
    timeLeft: 420, elapsed: 0, dayT: 0.32, toast: '', toastT: 0,
    player: Player.create(), task: null, cam: { x: 61, y: 40 }, camLock: null,
    endReason: '', shotDrive: false,
    finish(reason) { this.mode = 'end'; this.endReason = reason; if (typeof window !== 'undefined' && window.GameAudio) GameAudio.fanfare(); },
    startRun() {
      TideBells.reset();
      for (const b of world.beacons) b.lit = false;
      for (const lm of world.landmarks) lm.discovered = false;
      for (const s of world.shrines) s.done = false;
      this.score = 0; this.tasksDone = 0; this.landmarksFound = 0; this.beaconsLit = 0;
      this.timeLeft = 420; this.elapsed = 0; this.toast = ''; this.toastT = 0;
      this.player = Player.create();
      this.task = Tasks.pickNext(world, this);
      this.cam = { x: this.player.x, y: this.player.y };
      this.mode = 'play';
      this.toast = '🔔 ' + (this.task ? this.task.label : '') + ' — Westmere is flooded, Eastmere is drained.';
      this.toastT = 5;
    },
  };
  game.task = Tasks.pickNext(world, game);

  function screenToWorld(sx, sy) {
    return { x: game.cam.x + (sx - View.cx) / View.TW, y: game.cam.y + (sy - View.cy) / View.TH };
  }
  Input.attach(canvas, game, screenToWorld);
  function fit() {
    const scale = Math.min(innerWidth / View.W, innerHeight / View.H);
    canvas.style.width = Math.floor(View.W * scale) + 'px';
    canvas.style.height = Math.floor(View.H * scale) + 'px';
  }
  addEventListener('resize', fit); fit();

  // ---- deterministic screenshot staging (same renderer, staged state) ----
  function stageCover() {
    game.mode = 'play'; game.elapsed = 26; game.dayT = 0.34;
    game.player.x = 56.9; game.player.y = 42.2; game.player.face = 1;
    game.player.cart.x = 59.1; game.player.cart.y = 43.0; game.player.cart.sail = 0.85;
    // Keep the staged foreground readable: no tree/NPC stands on the courier.
    world.trees = world.trees.filter(t => TB.dist(t.x, t.y, 58, 42.6) > 2.6);
    for (const n of world.npcs) if (TB.dist(n.x, n.y, 58, 42.6) < 6.5) { n.x += 8; n.y -= 3.5; n.home = world.settlements[2]; }
    game.camLock = { x: 61, y: 39.6 }; game.cam = { x: 61, y: 39.6 };
    const shrine = world.shrines[13]; // Serpent Causeway Head, across drained Eastmere
    game.task = { shrine, cargo: shrine.cargo, place: shrine.place, label: 'Deliver the Tide-Seal to Serpent Causeway' };
    game.score = 2450; game.tasksDone = 1; game.landmarksFound = 4; game.beaconsLit = 37; game.timeLeft = 338;
    world.landmarks[0].discovered = true;
    for (const b of world.beacons) if (TB.dist(b.x, b.y, game.player.x, game.player.y) < 9) b.lit = true;
    game.toast = '🔔 Ring the Bell Spire: Westmere floods ⇄ Eastmere drains';
    game.toastT = 99;
  }
  if (shot === 'cover') stageCover();
  else if (shot === 'map') { stageCover(); game.mode = 'map'; game.toastT = 0; }
  else if (shot === 'vehicle') {
    stageCover();
    game.player.x = 71.5; game.player.y = 42.7; game.player.inVehicle = true;
    game.player.cart.x = 71.5; game.player.cart.y = 42.7; game.player.cart.sail = 1;
    game.camLock = { x: 74, y: 42.4 }; game.cam = { x: 74, y: 42.4 };
    game.shotDrive = true; game.toast = '⛵ Sail-cart across the drained Eastmere lakebed road'; game.toastT = 99;
  } else if (shot === 'end') {
    stageCover();
    game.mode = 'end'; game.endReason = 'deliveries';
    game.score = 9840; game.tasksDone = 6; game.landmarksFound = 19; game.beaconsLit = 112;
    game.player.distKm = 38.6; TideBells.state.rings = 5; game.timeLeft = 96; game.toastT = 0;
  }

  function grade() {
    if (game.score >= 9000) return 'S — Master of the Twin Tides';
    if (game.score >= 6500) return 'A — Atlas Courier';
    if (game.score >= 4200) return 'B — Valley Runner';
    if (game.score >= 2200) return 'C — Road Walker';
    return 'D — Still Learning the Bells';
  }
  function drawStart() {
    drawSkyAndHorizon(ctx, game, game.cam);
    drawTerrain(ctx, world, game, game.cam);
    drawRouteAndBeacons(ctx, world, game, game.cam);
    drawEntities(ctx, world, game, game.cam);
    ctx.fillStyle = 'rgba(10,26,34,0.55)'; ctx.fillRect(0, 0, View.W, View.H);
    ctx.fillStyle = 'rgba(247,238,214,0.97)'; rr(ctx, 240, 86, 800, 628, 22); ctx.fill();
    ctx.strokeStyle = '#8a6a42'; ctx.lineWidth = 4; ctx.stroke();
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = '900 76px Georgia, serif'; ctx.fillStyle = '#14424f';
    ctx.fillText('TIDEBOUND ATLAS', 640, 158);
    ctx.font = 'italic 800 27px Georgia, serif'; ctx.fillStyle = '#0e7c86';
    ctx.fillText('Every bell you ring floods one valley and drains another —', 640, 212);
    ctx.fillText('so the road home is never the road out.', 640, 246);
    ctx.font = '800 25px Georgia, serif'; ctx.fillStyle = '#4a3418';
    ctx.fillText('1,440 km²  •  36 named landmarks  •  240 route beacons', 640, 300);
    ctx.fillText('96 shrine tasks  •  18 settlements  •  crossable on foot or by sail-cart', 640, 336);
    ctx.font = '700 24px Georgia, serif'; ctx.fillStyle = '#33424f';
    const lines = [
      'Deliver 6 shrine cargos before the light fails (7:00).',
      'A flooded valley drowns its causeway; a drained one opens its lakebed road.',
      'WASD / click — walk & drive      Shift — sprint',
      'E — ring a tide-bell / board the sail-cart / talk',
      'M — full atlas map      R — restart',
    ];
    lines.forEach((l, i) => ctx.fillText(l, 640, 396 + i * 38));
    const pulse = 0.75 + Math.sin(game.elapsed * 4) * 0.25;
    ctx.fillStyle = `rgba(14,124,134,${pulse})`; rr(ctx, 440, 606, 400, 66, 16); ctx.fill();
    ctx.font = '900 32px Georgia, serif'; ctx.fillStyle = '#ffffff';
    ctx.fillText('▶  ENTER / CLICK TO SET OUT', 640, 640);
  }
  function drawEnd() {
    drawSkyAndHorizon(ctx, game, game.cam);
    drawTerrain(ctx, world, game, game.cam);
    drawRouteAndBeacons(ctx, world, game, game.cam);
    drawEntities(ctx, world, game, game.cam);
    ctx.fillStyle = 'rgba(10,26,34,0.52)'; ctx.fillRect(0, 0, View.W, View.H);
    ctx.fillStyle = 'rgba(247,238,214,0.97)'; rr(ctx, 300, 96, 680, 608, 22); ctx.fill();
    ctx.strokeStyle = '#8a6a42'; ctx.lineWidth = 4; ctx.stroke();
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = '900 54px Georgia, serif'; ctx.fillStyle = '#14424f';
    ctx.fillText(game.endReason === 'deliveries' ? '✦ ATLAS COMPLETE ✦' : '🌅 THE LIGHT FAILS', 640, 162);
    ctx.font = '900 92px Georgia, serif'; ctx.fillStyle = '#c47f0a';
    ctx.fillText(game.score.toLocaleString(), 640, 248);
    ctx.font = '800 27px Georgia, serif'; ctx.fillStyle = '#0e7c86';
    ctx.fillText('GRADE  ' + grade(), 640, 308);
    ctx.font = '700 27px Georgia, serif'; ctx.fillStyle = '#33424f';
    const rows = [
      'Shrine deliveries      ' + game.tasksDone + ' / ' + Tasks.TOTAL,
      'Landmarks discovered   ' + game.landmarksFound + ' / 36',
      'Route beacons lit      ' + game.beaconsLit + ' / 240',
      'Tide-bells rung        ' + TideBells.state.rings,
      'Distance travelled     ' + game.player.distKm.toFixed(1) + ' km of 1,440 km²',
      'Time remaining         ' + fmtTime(game.timeLeft),
    ];
    rows.forEach((r, i) => ctx.fillText(r, 640, 372 + i * 42));
    const pulse = 0.75 + Math.sin(game.elapsed * 4) * 0.25;
    ctx.fillStyle = `rgba(14,124,134,${pulse})`; rr(ctx, 450, 616, 380, 60, 16); ctx.fill();
    ctx.font = '900 30px Georgia, serif'; ctx.fillStyle = '#ffffff';
    ctx.fillText('↻  R / CLICK — NEW ATLAS', 640, 647);
  }
  function draw() {
    if (game.mode === 'start') { drawStart(); return; }
    if (game.mode === 'map') { drawFullMap(ctx, world, game); return; }
    if (game.mode === 'end') { drawEnd(); return; }
    drawSkyAndHorizon(ctx, game, game.cam);
    drawTerrain(ctx, world, game, game.cam);
    drawRouteAndBeacons(ctx, world, game, game.cam);
    drawEntities(ctx, world, game, game.cam);
    if (TideBells.state.swapFlash > 0) {
      ctx.fillStyle = `rgba(120,210,255,${TideBells.state.swapFlash * 0.16})`;
      ctx.fillRect(0, 0, View.W, View.H);
    }
    drawHUD(ctx, world, game);
  }

  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    game.elapsed += dt;
    game.dayT = 0.18 + (game.elapsed % 240) / 240 * 0.7;
    if (game.toastT > 0 && game.toastT < 90) game.toastT -= dt;
    TideBells.update(dt);
    Player.updateNpcs(world, game, dt);
    const input = Input.poll();
    if (game.mode === 'start' && (Input.consume('enter') || Input.consume(' '))) game.startRun();
    else if (game.mode === 'end' && (Input.consume('r') || Input.consume('enter'))) game.startRun();
    else if (game.mode === 'play' || game.mode === 'map') {
      if (Input.consume('m')) game.mode = game.mode === 'map' ? 'play' : 'map';
      if (Input.consume('r')) game.startRun();
      if (game.mode === 'play') {
        if (Input.consume('e')) Player.interact(world, game);
        if (game.shotDrive) { input.x = 1; input.y = 0.06; }
        Player.update(world, game, input, dt);
        Tasks.update(world, game, dt);
        if (!shot) {
          game.timeLeft -= dt;
          if (game.timeLeft <= 0) { game.timeLeft = 0; game.finish('time'); }
        }
      }
    }
    const target = game.camLock || { x: TB.clamp(game.player.x, 13, TB.W - 13), y: TB.clamp(game.player.y, 9.5, TB.H - 9) };
    game.cam.x += (target.x - game.cam.x) * Math.min(1, dt * 5);
    game.cam.y += (target.y - game.cam.y) * Math.min(1, dt * 5);
    draw();
    requestAnimationFrame(frame);
  }
  draw();
  requestAnimationFrame(frame);
  window.__tidebound = { game, world, TB }; // handy for local verification
})();
