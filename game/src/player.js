// The survivor: movement, hunger and health, and the swing that gathers
// and fights. Everything the player owns lives in `inventory`.
import { CONFIG } from './config.js';
import { clamp, angleTo } from './random.js';

export function createPlayer(x, y) {
  return {
    x,
    y,
    radius: CONFIG.playerRadius,
    health: CONFIG.playerMaxHealth,
    hunger: CONFIG.playerMaxHunger,
    facing: -Math.PI / 2,
    moving: false,
    swingIn: 0, // seconds left of the swing animation
    swingCooldown: 0,
    torchUntil: -1, // game clock; -1 means no torch lit
    inventory: { wood: 0, stone: 0, berry: 0, meat: 0 },
    gathered: 0,
    crafted: 0,
    kills: 0,
  };
}

export function torchLit(player, now) {
  return now < player.torchUntil;
}

export function updatePlayer(player, input, dt, now, world) {
  const move = input.moveVector();
  player.moving = move.x !== 0 || move.y !== 0;
  if (player.moving) {
    player.x += move.x * CONFIG.playerSpeed * dt;
    player.y += move.y * CONFIG.playerSpeed * dt;
    player.facing = Math.atan2(move.y, move.x);
    player.x = clamp(player.x, 30, CONFIG.worldWidth - 30);
    player.y = clamp(player.y, 30, CONFIG.worldHeight - 30);
  }
  // Face the mouse when it is held still over the world: the swing goes
  // where the player looks.
  if (!player.moving && input.mouseX !== 0) {
    // Facing follows movement; the mouse only steers the swing (see swing()).
  }
  if (player.swingIn > 0) player.swingIn -= dt;
  if (player.swingCooldown > 0) player.swingCooldown -= dt;

  // Hunger always drains; health follows it.
  player.hunger = clamp(player.hunger - CONFIG.hungerDrainPerSec * dt, 0, CONFIG.playerMaxHunger);
  if (player.hunger <= 0) {
    player.health -= CONFIG.healthStarvePerSec * dt;
  } else if (player.hunger > 60) {
    player.health = clamp(player.health + CONFIG.healthRegenPerSec * dt, 0, CONFIG.playerMaxHealth);
  }
  player.health = clamp(player.health, 0, CONFIG.playerMaxHealth);
  return player.health > 0;
}

// Start a swing if the cooldown allows; returns true when one started.
export function startSwing(player) {
  if (player.swingCooldown > 0) return false;
  player.swingCooldown = CONFIG.gatherCooldownSec;
  player.swingIn = 0.28;
  return true;
}

// World position the player is aiming at, from the mouse on screen.
export function aimPoint(player, input, camera) {
  const wx = camera.x + input.mouseX;
  const wy = camera.y + input.mouseY;
  return { x: wx, y: wy, angle: angleTo(player.x, player.y, wx, wy) };
}

export function eatBerry(player) {
  if (player.inventory.berry <= 0) return 'No berries — pick red bushes.';
  if (player.hunger >= CONFIG.playerMaxHunger && player.health >= CONFIG.playerMaxHealth) {
    return 'Already full.';
  }
  player.inventory.berry -= 1;
  player.hunger = clamp(player.hunger + CONFIG.berryHunger, 0, CONFIG.playerMaxHunger);
  player.health = clamp(player.health + CONFIG.berryHeal, 0, CONFIG.playerMaxHealth);
  return 'Ate berries. Hunger +18.';
}

export function eatMeat(player) {
  if (player.inventory.meat <= 0) return 'No meat — drive off a wolf.';
  if (player.hunger >= CONFIG.playerMaxHunger) return 'Already full.';
  player.inventory.meat -= 1;
  player.hunger = clamp(player.hunger + CONFIG.meatHunger, 0, CONFIG.playerMaxHunger);
  return 'Ate roasted meat. Hunger +30.';
}
