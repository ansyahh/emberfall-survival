// Wolves: the night's threat. They stalk in from the dark, circle the
// campfire's light, and bite when they get close. A lit torch and a
// campfire both push them back; three solid hits drive one off for good.
import { CONFIG } from './config.js';
import { makeRandom, dist, angleTo, angleDelta, clamp } from './random.js';

export function createWolf(x, y) {
  return {
    x,
    y,
    hp: CONFIG.wolfHealth,
    biteCooldown: 0,
    knockX: 0,
    knockY: 0,
    phase: Math.random() * Math.PI * 2,
    state: 'stalk', // stalk | flee
  };
}

export function spawnNightWolves(count, world, player, rng) {
  const wolves = [];
  for (let i = 0; i < count; i += 1) {
    // Start at a world edge, well away from the player.
    let x = 0;
    let y = 0;
    for (let tries = 0; tries < 12; tries += 1) {
      const side = rng.int(0, 3);
      if (side === 0) {
        x = rng.range(60, CONFIG.worldWidth - 60);
        y = 60;
      } else if (side === 1) {
        x = rng.range(60, CONFIG.worldWidth - 60);
        y = CONFIG.worldHeight - 60;
      } else if (side === 2) {
        x = 60;
        y = rng.range(60, CONFIG.worldHeight - 60);
      } else {
        x = CONFIG.worldWidth - 60;
        y = rng.range(60, CONFIG.worldHeight - 60);
      }
      if (dist(x, y, player.x, player.y) > 550) break;
    }
    wolves.push(createWolf(x, y));
  }
  return wolves;
}

// One wolf, one frame. Returns 'bite' when it lands a bite on the player.
export function updateWolf(wolf, player, campfires, dt, now) {
  wolf.phase += dt * 6;
  if (wolf.biteCooldown > 0) wolf.biteCooldown -= dt;
  // Knockback decays.
  wolf.x += wolf.knockX * dt;
  wolf.y += wolf.knockY * dt;
  wolf.knockX *= 0.86;
  wolf.knockY *= 0.86;

  const dPlayer = dist(wolf.x, wolf.y, player.x, player.y);
  let nearestFire = Infinity;
  for (const f of campfires) {
    nearestFire = Math.min(nearestFire, dist(wolf.x, wolf.y, f.x, f.y));
  }
  // Firelight repels: a wolf that blunders into the ring turns and runs.
  if (nearestFire < CONFIG.campfireRepelRadius) {
    wolf.state = 'flee';
  } else if (wolf.state === 'flee' && nearestFire > CONFIG.campfireRepelRadius + 120) {
    wolf.state = 'stalk';
  }

  let tx;
  let ty;
  let speed = CONFIG.wolfSpeed;
  if (wolf.state === 'flee') {
    // Run away from the nearest fire.
    let fx = wolf.x;
    let fy = wolf.y;
    let best = Infinity;
    for (const f of campfires) {
      const d = dist(wolf.x, wolf.y, f.x, f.y);
      if (d < best) {
        best = d;
        fx = f.x;
        fy = f.y;
      }
    }
    const a = angleTo(fx, fy, wolf.x, wolf.y);
    tx = wolf.x + Math.cos(a) * 100;
    ty = wolf.y + Math.sin(a) * 100;
    speed *= 1.25;
  } else {
    // Stalk: close in, weaving a little so the pack does not stack.
    const wobble = Math.sin(wolf.phase) * 0.5;
    const a = angleTo(wolf.x, wolf.y, player.x, player.y) + wobble * 0.4;
    tx = wolf.x + Math.cos(a) * 100;
    ty = wolf.y + Math.sin(a) * 100;
    if (dPlayer < 130) speed *= 1.15; // the last lunge
  }
  const a = angleTo(wolf.x, wolf.y, tx, ty);
  wolf.x += Math.cos(a) * speed * dt;
  wolf.y += Math.sin(a) * speed * dt;
  wolf.x = clamp(wolf.x, 24, CONFIG.worldWidth - 24);
  wolf.y = clamp(wolf.y, 24, CONFIG.worldHeight - 24);

  if (wolf.state === 'stalk' && dPlayer < CONFIG.wolfBiteReach && wolf.biteCooldown <= 0) {
    wolf.biteCooldown = CONFIG.wolfBiteCooldownSec;
    return 'bite';
  }
  return null;
}

// The player's swing: hurt wolves inside reach and in front of the swing.
export function swingAtWolves(wolves, player, aimAngle) {
  const hit = [];
  for (const w of wolves) {
    const d = dist(player.x, player.y, w.x, w.y);
    if (d > CONFIG.wolfAttackReach) continue;
    const a = angleTo(player.x, player.y, w.x, w.y);
    if (Math.abs(angleDelta(aimAngle, a)) > 1.15) continue;
    w.hp -= 1;
    const ka = angleTo(player.x, player.y, w.x, w.y);
    w.knockX = Math.cos(ka) * 320;
    w.knockY = Math.sin(ka) * 320;
    hit.push(w);
  }
  return hit;
}
