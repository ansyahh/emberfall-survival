// Emberfall tuning: every number that shapes the game lives here so the
// rest of the code reads like rules, not magic constants.
export const CONFIG = {
  // Canvas the game draws into (fixed: screenshots come out 1280x800).
  viewWidth: 1280,
  viewHeight: 800,
  // World the camera roams over.
  worldWidth: 2600,
  worldHeight: 1800,
  // One full day: 150 s of daylight, then 90 s of night.
  dayLength: 150,
  nightLength: 90,
  // Player.
  playerSpeed: 215,
  playerRadius: 16,
  playerMaxHealth: 100,
  playerMaxHunger: 100,
  hungerDrainPerSec: 0.45,
  healthRegenPerSec: 1.4, // only while hunger is above 60
  healthStarvePerSec: 2.0, // while hunger is empty
  // Gathering: reach, hits per node, yield per hit.
  gatherReach: 100,
  gatherCooldownSec: 0.45,
  treeHits: 3,
  woodPerHit: 3,
  rockHits: 3,
  stonePerHit: 2,
  bushBerries: 3,
  berriesPerPick: 2,
  // Regrowth, in seconds, after a node is spent.
  treeRegrowSec: 90,
  rockRegrowSec: 120,
  bushRegrowSec: 45,
  // Crafting recipes.
  campfireCost: { wood: 5, stone: 3 },
  torchCost: { wood: 2 },
  torchDurationSec: 75,
  campfireFuelSec: 240,
  campfireLightRadius: 270,
  campfireRepelRadius: 195,
  torchLightRadius: 185,
  playerLightRadius: 130,
  // Food.
  berryHunger: 18,
  berryHeal: 4,
  meatHunger: 30,
  // Wolves.
  wolfSpeed: 152,
  wolfBite: 10,
  wolfBiteCooldownSec: 1.2,
  wolfHealth: 3,
  wolfAttackReach: 82,
  wolfBiteReach: 30,
  wolfMeatDrop: 2,
  // Night lighting.
  nightDarkness: 0.84,
  // World population.
  treeCount: 95,
  rockCount: 48,
  bushCount: 38,
  pondCount: 2,
};

// Colours, kept in one place so the day and night palettes stay coherent.
export const COLORS = {
  grassA: '#5d8a3c',
  grassB: '#5a8639',
  grassTuft: '#6b9a48',
  dirt: '#8a6b45',
  pond: '#3f7fae',
  pondEdge: '#6fb0d8',
  trunk: '#6b4a2f',
  trunkDark: '#54371f',
  leaf: '#3e7a2e',
  leafLight: '#57a03c',
  leafDark: '#2f5c22',
  rock: '#8d8d94',
  rockDark: '#6f6f76',
  berry: '#d93a4e',
  bushLeaf: '#2e6b2a',
  playerCloak: '#c96f2e',
  playerCloakDark: '#9d5220',
  playerSkin: '#e8b98a',
  wolf: '#4a4a55',
  wolfDark: '#33333d',
  wolfEye: '#ff5340',
  fireCore: '#ffd23e',
  fireMid: '#ff8a2a',
  fireEdge: '#e8481f',
  hudPanel: 'rgba(12, 18, 12, 0.72)',
  hudText: '#f2ead8',
  hudMuted: '#c9bd9f',
  healthBar: '#e8483f',
  hungerBar: '#f59a2e',
  nightTint: '#04081a',
};
