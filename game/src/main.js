// Emberfall — Survive the Long Night.
// A 2D canvas survival game: gather by day, build a campfire before dark,
// and hold out against the wolves until dawn. All art is drawn in code.
import { CONFIG } from './config.js';
import { generateWorld, updateWorld, nearestNode, harvestNode } from './world.js';
import { createPlayer, updatePlayer, startSwing, aimPoint, eatBerry, eatMeat } from './player.js';
import { spawnNightWolves, updateWolf, swingAtWolves } from './wolves.js';
import { RECIPES, canAfford, costText, buildCampfire, lightTorch, updateCampfires } from './craft.js';
import { Input } from './input.js';
import { Sfx } from './audio.js';
import { render } from './render.js';
import { makeRandom, clamp, dist } from './random.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = CONFIG.viewWidth;
canvas.height = CONFIG.viewHeight;

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || 7) >>> 0;
const shot = params.get('shot') || '';

function newGame(seedValue) {
  const world = generateWorld(seedValue);
  const player = createPlayer(world.center.x, world.center.y + 40);
  return {
    screen: 'title',
    now: 0,
    day: 1,
    cycleT: 0,
    isNight: false,
    darkness: 0,
    world,
    player,
    campfires: [],
    wolves: [],
    floaters: [],
    camera: { x: 0, y: 0 },
    toast: '',
    toastLife: 0,
    daysSurvived: 0,
    nightSpawned: false,
    recipes: [],
    rng: makeRandom(seedValue ^ 0x9e3779b9),
  };
}

let game = newGame(seed);
const input = new Input(canvas);
game.input = input;
const sfx = new Sfx();

function say(text) {
  game.toast = text;
  game.toastLife = 3.2;
}

function addFloater(x, y, text, color) {
  game.floaters.push({ x, y, text, life: 0.95, color: color || '#ffe9a8' });
  if (game.floaters.length > 14) game.floaters.shift();
}

// Daylight fades in and out at the edges of the night.
function darknessFor(cycleT) {
  const dayEnd = CONFIG.dayLength / (CONFIG.dayLength + CONFIG.nightLength);
  const smooth = (a, b, t) => {
    const u = clamp((t - a) / (b - a), 0, 1);
    return u * u * (3 - 2 * u);
  };
  if (cycleT < 0.55) return 0;
  if (cycleT < dayEnd) return CONFIG.nightDarkness * smooth(0.55, dayEnd, cycleT);
  if (cycleT < 0.97) return CONFIG.nightDarkness;
  return CONFIG.nightDarkness * (1 - smooth(0.97, 1, cycleT));
}

function startNight() {
  const count = 2 + Math.min(game.day, 4);
  game.wolves.push(...spawnNightWolves(count, game.world, game.player, game.rng));
  sfx.howl();
  say('Night falls — wolves are hunting!');
}

function startDay() {
  game.daysSurvived += 1;
  game.wolves = [];
  sfx.dawn();
  say(`Day ${game.day} — you survived the night!`);
}

function doSwing() {
  const p = game.player;
  if (!startSwing(p)) return;
  const aim = aimPoint(p, input, game.camera);
  p.facing = aim.angle;
  // Wolves first: a swing that lands on a wolf never wastes itself on a tree.
  const hit = swingAtWolves(game.wolves, p, aim.angle);
  if (hit.length > 0) {
    sfx.hit();
    for (const w of hit) {
      addFloater(w.x, w.y - 20, w.hp > 0 ? 'Hit!' : 'Wolf driven off! +2 meat', '#ffd23e');
      if (w.hp <= 0) {
        p.inventory.meat += 2;
        p.kills += 1;
        sfx.wolfDown();
      }
    }
    game.wolves = game.wolves.filter((w) => w.hp > 0);
    return;
  }
  const node = nearestNode(game.world, p.x, p.y, CONFIG.gatherReach);
  if (!node) {
    // A swing at nothing still shows the player acting.
    return;
  }
  const got = harvestNode(node);
  p.gathered += 1;
  if (got.wood) {
    p.inventory.wood += got.wood;
    sfx.chop();
  } else if (got.stone) {
    p.inventory.stone += got.stone;
    sfx.mine();
  } else if (got.berry) {
    p.inventory.berry += got.berry;
    sfx.pick();
  }
  addFloater(node.x, node.y - 24, got.label, '#ffe9a8');
}

function handleKeys() {
  if (input.tapped('enter') && game.screen === 'title') {
    sfx.unlock();
    game.screen = 'playing';
    say('Gather wood and stone — build a campfire before dark.');
    return;
  }
  if (game.screen === 'title') return;
  if (game.screen === 'over') {
    if (input.tapped('r')) {
      game = newGame((Math.random() * 1e9) | 0);
      game.input = input;
      game.screen = 'playing';
    }
    return;
  }
  if (input.tapped('1')) {
    const msg = buildCampfire(game, game.now);
    say(msg);
    if (msg.startsWith('Campfire built')) sfx.craft();
  }
  if (input.tapped('2')) {
    const msg = lightTorch(game, game.now);
    say(msg);
    if (msg.startsWith('Torch lit')) sfx.craft();
  }
  if (input.tapped('3')) {
    const msg = eatBerry(game.player);
    say(msg);
    if (msg.startsWith('Ate')) sfx.eat();
  }
  if (input.tapped('4')) {
    const msg = eatMeat(game.player);
    say(msg);
    if (msg.startsWith('Ate')) sfx.eat();
  }
  if (input.tapped(' ') || input.takeClick()) {
    sfx.unlock();
    doSwing();
  }
}

function update(dt) {
  if (game.screen === 'title' || game.screen === 'over') {
    // The world still breathes behind the overlay.
    game.now += dt * 0.2;
    updateWorld(game.world, dt * 0.2);
    return;
  }
  game.now += dt;
  const cycle = CONFIG.dayLength + CONFIG.nightLength;
  game.cycleT = (game.now % cycle) / cycle;
  game.day = Math.floor(game.now / cycle) + 1;
  game.darkness = darknessFor(game.cycleT);
  const wasNight = game.isNight;
  game.isNight = game.cycleT >= CONFIG.dayLength / cycle;
  if (game.isNight && !wasNight) startNight();
  if (!game.isNight && wasNight) startDay();

  const alive = updatePlayer(game.player, input, dt, game.now, game.world);
  updateWorld(game.world, dt);
  const burntOut = updateCampfires(game, dt);
  if (burntOut > 0) say('A campfire burned out.');
  for (const w of game.wolves) {
    const result = updateWolf(w, game.player, game.campfires, dt, game.now);
    if (result === 'bite') {
      game.player.health -= CONFIG.wolfBite;
      const a = Math.atan2(game.player.y - w.y, game.player.x - w.x);
      game.player.x += Math.cos(a) * 26;
      game.player.y += Math.sin(a) * 26;
      sfx.hurt();
      addFloater(game.player.x, game.player.y - 30, `-${CONFIG.wolfBite} HP`, '#ff6a5e');
      if (game.player.health <= 0) break;
    }
  }
  // Wolves that fled past the map edge are gone.
  game.wolves = game.wolves.filter(
    (w) => w.x > 10 && w.x < CONFIG.worldWidth - 10 && w.y > 10 && w.y < CONFIG.worldHeight - 10,
  );
  for (const f of game.floaters) f.life -= dt;
  game.floaters = game.floaters.filter((f) => f.life > 0);
  if (game.toastLife > 0) game.toastLife -= dt;

  // Camera follows the player, clamped to the world.
  game.camera.x = clamp(game.player.x - CONFIG.viewWidth / 2, 0, CONFIG.worldWidth - CONFIG.viewWidth);
  game.camera.y = clamp(game.player.y - CONFIG.viewHeight / 2, 0, CONFIG.worldHeight - CONFIG.viewHeight);

  // The crafting bar's affordability, for the HUD.
  game.recipes = RECIPES.map((r) => ({
    ...r,
    cost: costText(r.cost),
    affordable: canAfford(game.player.inventory, r.cost),
  }));

  if (!alive || game.player.health <= 0) {
    game.screen = 'over';
    say('');
  }
}

// ---- staged scenes for the entry's screenshots ----
// ?shot=start|play|night|end arranges a real game state; the screenshots
// are renders of this same code, not pictures drawn for the occasion.
function applyShot(name) {
  const p = game.player;
  const centerTree = game.world.trees[3];
  if (name === 'start') {
    game.screen = 'title';
    game.now = 30;
    game.cycleT = 30 / (CONFIG.dayLength + CONFIG.nightLength);
    game.darkness = 0;
  } else if (name === 'play') {
    game.screen = 'playing';
    game.now = 60;
    game.cycleT = 60 / 240;
    p.x = centerTree.x + 74;
    p.y = centerTree.y + 30;
    p.facing = Math.atan2(centerTree.y - p.y, centerTree.x - p.x);
    p.inventory.wood = 6;
    p.inventory.stone = 4;
    p.inventory.berry = 3;
    p.swingIn = 0.28;
    p.swingCooldown = 0.3;
    game.campfires.push({ x: p.x + 150, y: p.y + 90, fuel: 200, born: 60, flicker: 1.2 });
    addFloater(centerTree.x, centerTree.y - 30, '+3 Wood', '#ffe9a8');
    say('Gather wood and stone — build a campfire before dark.');
    game.toastLife = 3;
  } else if (name === 'night') {
    game.screen = 'playing';
    game.now = 205;
    game.cycleT = 205 / 240;
    game.isNight = true;
    game.darkness = CONFIG.nightDarkness;
    p.x = game.world.center.x;
    p.y = game.world.center.y;
    p.torchUntil = game.now + 60;
    p.inventory.wood = 12;
    p.inventory.stone = 8;
    p.inventory.berry = 5;
    p.inventory.meat = 2;
    p.health = 82;
    p.hunger = 64;
    game.campfires.push({ x: p.x + 130, y: p.y + 70, fuel: 200, born: 200, flicker: 2.4 });
    game.wolves = spawnNightWolves(3, game.world, p, game.rng);
    game.wolves[0].x = p.x - 260;
    game.wolves[0].y = p.y - 120;
    game.wolves[1].x = p.x + 300;
    game.wolves[1].y = p.y - 60;
    game.wolves[2].x = p.x - 120;
    game.wolves[2].y = p.y + 260;
    say('Night falls — wolves are hunting!');
    game.toastLife = 3;
  } else if (name === 'end') {
    game.screen = 'over';
    game.now = 210;
    game.day = 3;
    game.daysSurvived = 2;
    p.health = 0;
    p.gathered = 87;
    p.crafted = 5;
    p.kills = 4;
    p.x = game.world.center.x;
    p.y = game.world.center.y;
    game.wolves = spawnNightWolves(2, game.world, p, game.rng);
    game.wolves[0].x = p.x - 200;
    game.wolves[0].y = p.y - 90;
    game.wolves[1].x = p.x + 230;
    game.wolves[1].y = p.y + 110;
    game.darkness = CONFIG.nightDarkness;
    game.isNight = true;
  }
  game.camera.x = clamp(p.x - CONFIG.viewWidth / 2, 0, CONFIG.worldWidth - CONFIG.viewWidth);
  game.camera.y = clamp(p.y - CONFIG.viewHeight / 2, 0, CONFIG.worldHeight - CONFIG.viewHeight);
  game.recipes = RECIPES.map((r) => ({
    ...r,
    cost: costText(r.cost),
    affordable: canAfford(p.inventory, r.cost),
  }));
}

if (shot) applyShot(shot);

// Clicking the title starts the game; a click anywhere else is a swing.
canvas.addEventListener('mousedown', () => {
  if (game.screen === 'title') {
    sfx.unlock();
    game.screen = 'playing';
    say('Gather wood and stone — build a campfire before dark.');
  }
});

let last = performance.now();
function frame(nowMs) {
  const dt = Math.min((nowMs - last) / 1000, 0.05);
  last = nowMs;
  handleKeys();
  update(dt);
  render(ctx, game);
  input.endFrame();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
