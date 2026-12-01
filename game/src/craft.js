// Crafting: what the player builds from what they gathered. A campfire
// is the heart of the game — light, warmth and a wall the wolves will not
// cross — and a torch is the light you carry with you.
import { CONFIG } from './config.js';
import { clamp } from './random.js';

export const RECIPES = [
  {
    key: '1',
    name: 'Campfire',
    cost: { wood: CONFIG.campfireCost.wood, stone: CONFIG.campfireCost.stone },
    hint: 'Light + safety',
  },
  {
    key: '2',
    name: 'Torch',
    cost: { wood: CONFIG.torchCost.wood },
    hint: 'Carried light, 75s',
  },
  {
    key: '3',
    name: 'Eat berry',
    cost: { berry: 1 },
    hint: 'Hunger +18',
  },
  {
    key: '4',
    name: 'Eat meat',
    cost: { meat: 1 },
    hint: 'Hunger +30',
  },
];

export function canAfford(inventory, cost) {
  for (const [item, n] of Object.entries(cost)) {
    if ((inventory[item] ?? 0) < n) return false;
  }
  return true;
}

export function payCost(inventory, cost) {
  for (const [item, n] of Object.entries(cost)) {
    inventory[item] -= n;
  }
}

export function costText(cost) {
  return Object.entries(cost)
    .map(([item, n]) => `${n} ${item}`)
    .join(' + ');
}

// Build a campfire just in front of the player. Returns a message.
export function buildCampfire(game, now) {
  const { player } = game;
  if (!canAfford(player.inventory, CONFIG.campfireCost)) {
    return `Need ${costText(CONFIG.campfireCost)} for a campfire.`;
  }
  const fx = player.x + Math.cos(player.facing) * 46;
  const fy = player.y + Math.sin(player.facing) * 46;
  const x = clamp(fx, 50, CONFIG.worldWidth - 50);
  const y = clamp(fy, 50, CONFIG.worldHeight - 50);
  payCost(player.inventory, CONFIG.campfireCost);
  game.campfires.push({ x, y, fuel: CONFIG.campfireFuelSec, born: now, flicker: Math.random() * 10 });
  player.crafted += 1;
  return 'Campfire built — wolves keep their distance.';
}

export function lightTorch(game, now) {
  const { player } = game;
  if (!canAfford(player.inventory, CONFIG.torchCost)) {
    return `Need ${costText(CONFIG.torchCost)} for a torch.`;
  }
  payCost(player.inventory, CONFIG.torchCost);
  player.torchUntil = now + CONFIG.torchDurationSec;
  player.crafted += 1;
  return 'Torch lit — 75 seconds of light.';
}

// Campfire fuel burns down; a spent fire goes out.
export function updateCampfires(game, dt) {
  for (const f of game.campfires) {
    f.fuel -= dt;
    f.flicker += dt * 9;
  }
  const before = game.campfires.length;
  game.campfires = game.campfires.filter((f) => f.fuel > 0);
  return before - game.campfires.length;
}
