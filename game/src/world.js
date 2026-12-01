// The world: where every tree, rock, berry bush and pond grows, and what
// happens when the player works one of them. Nodes are spent by gathering
// and grow back on their own timer, so the map never runs dry.
import { CONFIG } from './config.js';
import { makeRandom, dist } from './random.js';

function scatter(rng, count, margin, avoid) {
  const points = [];
  let guard = 0;
  while (points.length < count && guard < count * 40) {
    guard += 1;
    const x = rng.range(margin, CONFIG.worldWidth - margin);
    const y = rng.range(margin, CONFIG.worldHeight - margin);
    let ok = true;
    for (const a of avoid) {
      if (dist(x, y, a.x, a.y) < a.r) {
        ok = false;
        break;
      }
    }
    if (!ok) continue;
    for (const p of points) {
      if (dist(x, y, p.x, p.y) < 46) {
        ok = false;
        break;
      }
    }
    if (ok) points.push({ x, y });
  }
  return points;
}

export function generateWorld(seed) {
  const rng = makeRandom(seed);
  const center = { x: CONFIG.worldWidth / 2, y: CONFIG.worldHeight / 2, r: 220 };
  const ponds = scatter(rng, CONFIG.pondCount, 320, [center]).map((p) => ({
    ...p,
    rx: rng.range(150, 230),
    ry: rng.range(95, 140),
  }));
  const pondAvoid = ponds.map((p) => ({ x: p.x, y: p.y, r: Math.max(p.rx, p.ry) + 60 }));
  const trees = scatter(rng, CONFIG.treeCount, 70, [center, ...pondAvoid]).map((p) => ({
    ...p,
    kind: 'tree',
    hitsLeft: CONFIG.treeHits,
    regrowIn: 0,
    sway: rng.range(0, Math.PI * 2),
    size: rng.range(0.85, 1.25),
  }));
  const rocks = scatter(rng, CONFIG.rockCount, 70, [center, ...pondAvoid]).map((p) => ({
    ...p,
    kind: 'rock',
    hitsLeft: CONFIG.rockHits,
    regrowIn: 0,
    size: rng.range(0.8, 1.3),
    rot: rng.range(0, Math.PI * 2),
  }));
  const bushes = scatter(rng, CONFIG.bushCount, 70, [center, ...pondAvoid]).map((p) => ({
    ...p,
    kind: 'bush',
    berries: CONFIG.bushBerries,
    regrowIn: 0,
    size: rng.range(0.9, 1.2),
  }));
  const tufts = [];
  for (let i = 0; i < 420; i += 1) {
    tufts.push({
      x: rng.range(30, CONFIG.worldWidth - 30),
      y: rng.range(30, CONFIG.worldHeight - 30),
      s: rng.range(0.6, 1.4),
    });
  }
  const flowers = [];
  for (let i = 0; i < 90; i += 1) {
    flowers.push({
      x: rng.range(40, CONFIG.worldWidth - 40),
      y: rng.range(40, CONFIG.worldHeight - 40),
      color: rng.pick(['#e8e06a', '#e89ac0', '#f2f2f2', '#d98a3a']),
    });
  }
  return { seed, trees, rocks, bushes, ponds, tufts, flowers, center };
}

// A node is spent when it has nothing left to give.
export function nodeSpent(node) {
  if (node.kind === 'tree' || node.kind === 'rock') return node.hitsLeft <= 0;
  return node.berries <= 0;
}

// Tick regrowth timers; returns nothing, mutates the world in place.
export function updateWorld(world, dt) {
  for (const t of world.trees) {
    if (t.hitsLeft <= 0) {
      t.regrowIn -= dt;
      if (t.regrowIn <= 0) {
        t.hitsLeft = CONFIG.treeHits;
        t.regrowIn = 0;
      }
    }
  }
  for (const r of world.rocks) {
    if (r.hitsLeft <= 0) {
      r.regrowIn -= dt;
      if (r.regrowIn <= 0) {
        r.hitsLeft = CONFIG.rockHits;
        r.regrowIn = 0;
      }
    }
  }
  for (const b of world.bushes) {
    if (b.berries <= 0) {
      b.regrowIn -= dt;
      if (b.regrowIn <= 0) {
        b.berries = CONFIG.bushBerries;
        b.regrowIn = 0;
      }
    }
  }
}

// The nearest gatherable node inside reach of (x, y), or null.
export function nearestNode(world, x, y, reach) {
  let best = null;
  let bestD = reach;
  const consider = (node) => {
    if (nodeSpent(node)) return;
    const d = dist(x, y, node.x, node.y);
    if (d < bestD) {
      bestD = d;
      best = node;
    }
  };
  for (const t of world.trees) consider(t);
  for (const r of world.rocks) consider(r);
  for (const b of world.bushes) consider(b);
  return best;
}

// Take one hit from a node. Returns what the player carried away.
export function harvestNode(node) {
  if (node.kind === 'tree') {
    node.hitsLeft -= 1;
    if (node.hitsLeft <= 0) node.regrowIn = CONFIG.treeRegrowSec;
    return { wood: CONFIG.woodPerHit, label: `+${CONFIG.woodPerHit} Wood` };
  }
  if (node.kind === 'rock') {
    node.hitsLeft -= 1;
    if (node.hitsLeft <= 0) node.regrowIn = CONFIG.rockRegrowSec;
    return { stone: CONFIG.stonePerHit, label: `+${CONFIG.stonePerHit} Stone` };
  }
  node.berries -= 1;
  if (node.berries <= 0) node.regrowIn = CONFIG.bushRegrowSec;
  return { berry: CONFIG.berriesPerPick, label: `+${CONFIG.berriesPerPick} Berries` };
}
