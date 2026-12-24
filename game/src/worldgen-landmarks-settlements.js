'use strict';
/* TIDEBOUND ATLAS — world generation.
   Scale, all real in code: the world is a 120 x 75 tile atlas. Each tile is
   0.4 km x 0.4 km, so the crossable world is 48 km x 30 km = 1,440 km2.
   Generation places exactly 36 named landmarks, 18 named settlements,
   240 route beacons along the road network and 96 shrine task posts,
   plus thousands of trees, rocks, houses and field plots. */
const TB = (() => {
  const W = 120, H = 75, TILE_KM = 0.4;
  const WORLD_KM2 = Math.round(W * TILE_KM * H * TILE_KM); // 1440

  function mulberry(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const clamp = (v, lo, hi) => v < lo ? lo : v > hi ? hi : v;
  const lerp = (a, b, t) => a + (b - a) * t;
  const dist = (x1, y1, x2, y2) => Math.hypot(x2 - x1, y2 - y1);

  // Value-noise height / moisture fields, seeded so ?seed= rebuilds a world.
  function noiseField(rng, cellsX, cellsY) {
    const g = [];
    for (let i = 0; i < (cellsX + 1) * (cellsY + 1); i++) g.push(rng());
    return (x, y) => {
      const fx = clamp(x / W, 0, 0.999) * cellsX, fy = clamp(y / H, 0, 0.999) * cellsY;
      const ix = Math.floor(fx), iy = Math.floor(fy), tx = fx - ix, ty = fy - iy;
      const sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
      const at = (a, b) => g[b * (cellsX + 1) + a];
      return lerp(lerp(at(ix, iy), at(ix + 1, iy), sx), lerp(at(ix, iy + 1), at(ix + 1, iy + 1), sx), sy);
    };
  }

  const LANDMARK_DEFS = [
    ['Bell Spire of the Twin Tides', 'bell', 61, 33],
    ['Westmere Lighthouse', 'lighthouse', 40, 34],
    ['Mount Vesper', 'mountain', 88, 10],
    ['The Drowned Arch', 'arch', 46, 42],
    ['Eastmere Bell Tower', 'bell', 82, 33],
    ['Cinder Falls', 'falls', 24, 18],
    ['Old King Ruins', 'ruins', 102, 52],
    ['Mother Willow', 'tree', 30, 58],
    ['Windmill of Nine Sails', 'windmill', 70, 60],
    ['Saltspire Tower', 'tower', 108, 24],
    ['Glass Dunes Gate', 'arch', 96, 66],
    ['Harbour Bell of Lorn', 'bell', 14, 40],
    ['Pale Observatory', 'tower', 52, 12],
    ['Serpent Causeway Head', 'ruins', 76, 42],
    ['Ember Pine Giant', 'tree', 18, 64],
    ['Frostbite Peak', 'mountain', 36, 7],
    ['Mirror Tarn Shrine', 'shrine', 64, 18],
    ['The Sunken Market', 'ruins', 54, 48],
    ['Gullcry Lighthouse', 'lighthouse', 112, 44],
    ['Thornwall Keep', 'tower', 8, 22],
    ['Bell of the Low Road', 'bell', 61, 56],
    ['Amber Canyon Mouth', 'arch', 84, 70],
    ['Whispering Falls', 'falls', 44, 22],
    ['Stone Shepherd Circle', 'ruins', 26, 30],
    ['Lanternwood Elder', 'tree', 92, 34],
    ['Stormglass Spire', 'tower', 116, 10],
    ['Moonwell Shrine', 'shrine', 20, 48],
    ['Dragonback Ridge', 'mountain', 72, 8],
    ['Tidewheel Mill', 'windmill', 38, 66],
    ['Foghorn Bell', 'bell', 100, 60],
    ['Crystal Hollow', 'arch', 58, 68],
    ['Watcher of the Ford', 'tower', 67, 48],
    ['Saffron Terraces', 'shrine', 106, 34],
    ['Broken Crown Peak', 'mountain', 12, 8],
    ['Reedmother Shrine', 'shrine', 34, 46],
    ['Last Lantern Lighthouse', 'lighthouse', 4, 58],
  ]; // 36 named landmarks

  const SETTLEMENT_DEFS = [
    ['Ridgeford', 61, 40], ['Westmere Port', 34, 36], ['Eastmere Landing', 88, 37],
    ['Lorn Harbour', 12, 44], ['Vesper Village', 84, 16], ['Willowmere', 28, 54],
    ['Nine Sails Hamlet', 68, 63], ['Saltspire Town', 104, 28], ['Cinderford', 22, 22],
    ['Pale Observatory Camp', 50, 16], ['Gullcry', 110, 48], ['Thornwall', 10, 26],
    ['Low Road Inn', 63, 53], ['Amberford', 86, 66], ['Lanternwood', 94, 38],
    ['Moonwell Village', 18, 52], ['Foghorn Quay', 98, 63], ['Saffron Steps', 103, 38],
  ]; // 18 settlements

  // The two paired tide valleys. Ringing any tide-bell swaps which one is
  // flooded and which one is drained (see tide-bell-flood-system.js).
  const VALLEYS = [
    { id: 'west', name: 'Westmere Valley', x: 46, y: 43, rx: 12.5, ry: 9 },
    { id: 'east', name: 'Eastmere Valley', x: 76, y: 43, rx: 12.5, ry: 9 },
  ];

  // Road network polylines (tile coordinates). The main road crosses both
  // valley floors on causeways: dry lakebed road when drained, drowned
  // causeway when flooded. That is the whole route-choice game.
  const ROADS = [
    [[1, 40], [14, 42], [28, 38], [38, 41], [46, 43], [55, 40], [61, 38], [68, 40], [76, 43], [86, 39], [96, 38], [110, 40], [119, 38]],
    [[61, 38], [60, 28], [58, 18], [54, 8], [52, 1]],
    [[61, 38], [62, 48], [64, 58], [70, 68], [74, 74]],
    [[28, 38], [24, 28], [22, 20], [26, 10]],
    [[96, 38], [100, 48], [98, 60], [92, 70]],
    [[14, 42], [16, 54], [22, 64], [34, 70]],
    [[86, 39], [88, 26], [90, 14]],
  ];

  function roadPointAt(road, t) {
    let total = 0; const lens = [];
    for (let i = 1; i < road.length; i++) { const l = dist(road[i - 1][0], road[i - 1][1], road[i][0], road[i][1]); lens.push(l); total += l; }
    let d = t * total;
    for (let i = 1; i < road.length; i++) {
      if (d <= lens[i - 1] || i === road.length - 1) {
        const f = lens[i - 1] ? clamp(d / lens[i - 1], 0, 1) : 0;
        return [lerp(road[i - 1][0], road[i][0], f), lerp(road[i - 1][1], road[i][1], f)];
      }
      d -= lens[i - 1];
    }
    return road[road.length - 1];
  }
  function distToRoads(x, y) {
    let best = 1e9;
    for (const road of ROADS) for (let i = 1; i < road.length; i++) {
      const [ax, ay] = road[i - 1], [bx, by] = road[i];
      const dx = bx - ax, dy = by - ay, len2 = dx * dx + dy * dy || 1;
      const t = clamp(((x - ax) * dx + (y - ay) * dy) / len2, 0, 1);
      best = Math.min(best, dist(x, y, ax + dx * t, ay + dy * t));
    }
    return best;
  }
  function valleyDepth(x, y) { // 0 outside, ->1 at valley centre
    let best = 0, which = -1;
    VALLEYS.forEach((v, i) => {
      const e = Math.hypot((x - v.x) / v.rx, (y - v.y) / v.ry);
      if (e < 1 && 1 - e > best) { best = 1 - e; which = i; }
    });
    return { depth: best, valley: which };
  }

  function generate(seed) {
    const rng = mulberry(seed * 7919 + 13);
    const heightN = noiseField(rng, 10, 7);
    const moistN = noiseField(rng, 8, 6);
    const detailN = noiseField(rng, 28, 18);

    const landmarks = LANDMARK_DEFS.map(([name, kind, x, y], i) => ({
      id: i, name, kind, x: x + (rng() - 0.5) * 0.6, y: y + (rng() - 0.5) * 0.6,
      discovered: false, isBell: kind === 'bell',
    }));
    const settlements = SETTLEMENT_DEFS.map(([name, x, y], i) => ({ id: i, name, x, y, houses: [] }));
    for (const s of settlements) {
      const n = 9 + Math.floor(rng() * 8);
      for (let i = 0; i < n; i++) {
        const a = rng() * Math.PI * 2, r = 0.8 + rng() * 2.4;
        s.houses.push({ x: s.x + Math.cos(a) * r, y: s.y + Math.sin(a) * r * 0.75,
          w: 0.55 + rng() * 0.5, hue: Math.floor(rng() * 5), roof: Math.floor(rng() * 4) });
      }
    }
    // 240 route beacons spaced along the whole road network.
    const beacons = [];
    const roadWeights = ROADS.map(r => { let t = 0; for (let i = 1; i < r.length; i++) t += dist(r[i-1][0], r[i-1][1], r[i][0], r[i][1]); return t; });
    const totalRoad = roadWeights.reduce((a, b) => a + b, 0);
    ROADS.forEach((road, ri) => {
      const count = ri === ROADS.length - 1 ? 240 - beacons.length : Math.round(240 * roadWeights[ri] / totalRoad);
      for (let i = 0; i < count; i++) {
        const [x, y] = roadPointAt(road, (i + 0.5) / count);
        beacons.push({ id: beacons.length, x, y, lit: false, road: ri });
      }
    });
    // 96 shrine task posts: at landmarks, settlements, then beacon stops.
    const shrines = [];
    const shrineNames = ['Tide-Seal', 'Bell-Rope', 'Salt Offering', 'Route Letter', 'Lantern Oil', 'Map Fragment'];
    const anchors = [...landmarks.map(l => [l.x, l.y, l.name]), ...settlements.map(s => [s.x, s.y, s.name])];
    for (let i = 0; i < 96; i++) {
      let x, y, place;
      if (i < anchors.length) { [x, y, place] = anchors[i]; x += 1.1; y += 0.8; }
      else { const b = beacons[(i * 37) % beacons.length]; x = b.x + 0.9; y = b.y + 0.7; place = 'Beacon ' + (b.id + 1); }
      shrines.push({ id: i, x: clamp(x, 1, W - 2), y: clamp(y, 1, H - 2), place,
        cargo: shrineNames[i % shrineNames.length], done: false });
    }
    // Scatter: thousands of trees / rocks / field plots, kept off roads & water floors.
    const trees = [], rocks = [], fields = [];
    let guard = 0;
    while (trees.length < 2600 && guard++ < 30000) {
      const x = rng() * W, y = rng() * H;
      if (valleyDepth(x, y).depth > 0.12 || distToRoads(x, y) < 0.9) continue;
      if (settlements.some(s => dist(x, y, s.x, s.y) < 3.6)) continue;
      if (landmarks.some(l => dist(x, y, l.x, l.y) < 3.0)) continue;
      if (moistN(x, y) < 0.34 && rng() < 0.8) continue;
      trees.push({ x, y, s: 0.55 + rng() * 0.65, kind: rng() < 0.45 ? 'pine' : 'round', tone: rng() });
    }
    guard = 0;
    while (rocks.length < 700 && guard++ < 12000) {
      const x = rng() * W, y = rng() * H;
      if (distToRoads(x, y) < 0.8) continue;
      rocks.push({ x, y, s: 0.4 + rng() * 0.9, tone: rng() });
    }
    for (const s of settlements) for (let i = 0; i < 6; i++) {
      const a = rng() * Math.PI * 2, r = 3 + rng() * 2.5;
      fields.push({ x: s.x + Math.cos(a) * r, y: s.y + Math.sin(a) * r * 0.7, w: 2.4 + rng() * 2, h: 1.4 + rng(), tone: rng() });
    }
    const npcs = [], animals = [];
    const npcNames = ['Mara the Ferryman', 'Old Tobin', 'Sister Wren', 'Cartwright Pim', 'Bellkeeper Ana', 'Fisher Col', 'Mapmaker Ilya', 'Goatherd Rue'];
    for (let i = 0; i < 40; i++) {
      const s = settlements[i % settlements.length];
      npcs.push({ x: s.x + (rng() - 0.5) * 5, y: s.y + (rng() - 0.5) * 4, home: s,
        name: npcNames[i % npcNames.length], hue: Math.floor(rng() * 6), phase: rng() * 9, dir: rng() * 6.28 });
    }
    for (let i = 0; i < 60; i++) animals.push({ x: rng() * W, y: 12 + rng() * 55, kind: i % 3 ? 'goat' : 'bird', phase: rng() * 9, dir: rng() * 6.28 });

    function tileAt(x, y) {
      const vd = valleyDepth(x, y);
      const hgt = heightN(x, y) * 0.75 + detailN(x, y) * 0.25 + clamp((16 - y) / 16, 0, 1) * 0.35;
      const moist = moistN(x, y);
      if (vd.depth > 0.55) return { type: 'basin-deep', valley: vd.valley, hgt, moist };
      if (vd.depth > 0.18) return { type: 'basin-shallow', valley: vd.valley, hgt, moist };
      if (vd.depth > 0.02) return { type: 'shore', valley: vd.valley, hgt, moist };
      if (y < 5 && hgt > 0.62) return { type: 'snow', valley: -1, hgt, moist };
      if (hgt > 0.94) return { type: 'rocky', valley: -1, hgt, moist };
      if (x > 88 && y > 52 && moist < 0.45) return { type: 'desert', valley: -1, hgt, moist };
      if (moist > 0.62) return { type: 'forest-floor', valley: -1, hgt, moist };
      if (moist < 0.3) return { type: 'dry-grass', valley: -1, hgt, moist };
      return { type: 'meadow', valley: -1, hgt, moist };
    }
    return { seed, rng, landmarks, settlements, beacons, shrines, trees, rocks, fields, npcs, animals, tileAt, heightN, moistN, detailN };
  }

  return { W, H, TILE_KM, WORLD_KM2, VALLEYS, ROADS, clamp, lerp, dist, mulberry,
           roadPointAt, distToRoads, valleyDepth, generate,
           COUNTS: { landmarks: 36, settlements: 18, beacons: 240, shrines: 96 } };
})();
