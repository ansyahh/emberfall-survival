// Every pixel the player sees: the world, the night lighting, the HUD
// and the title and game-over screens. All art is drawn here, in code —
// there are no image assets.
import { CONFIG, COLORS } from './config.js';
import { clamp, lerp, dist } from './random.js';
import { torchLit } from './player.js';

const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function bar(ctx, x, y, w, h, frac, color, label, icon) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  roundRect(ctx, x, y, w, h, h / 2);
  ctx.fill();
  ctx.fillStyle = color;
  const inner = Math.max(0, Math.min(1, frac)) * (w - 4);
  if (inner > 4) {
    roundRect(ctx, x + 2, y + 2, inner, h - 4, (h - 4) / 2);
    ctx.fill();
  }
  ctx.fillStyle = '#fff';
  ctx.font = `700 ${Math.round(h - 6)}px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${icon} ${label}`, x + 10, y + h / 2 + 0.5);
}

// ---- world ----

function drawGround(ctx, game, cam) {
  const { world } = game;
  const tile = 130;
  const x0 = Math.max(0, Math.floor(cam.x / tile) * tile);
  const y0 = Math.max(0, Math.floor(cam.y / tile) * tile);
  const x1 = Math.min(CONFIG.worldWidth, cam.x + CONFIG.viewWidth + tile);
  const y1 = Math.min(CONFIG.worldHeight, cam.y + CONFIG.viewHeight + tile);
  for (let y = y0; y < y1; y += tile) {
    for (let x = x0; x < x1; x += tile) {
      const checker = (Math.floor(x / tile) + Math.floor(y / tile)) % 2 === 0;
      ctx.fillStyle = checker ? COLORS.grassA : COLORS.grassB;
      ctx.fillRect(x - cam.x, y - cam.y, tile, tile);
    }
  }
  // Grass tufts and flowers that happen to be on screen.
  ctx.strokeStyle = COLORS.grassTuft;
  ctx.lineWidth = 2;
  for (const t of world.tufts) {
    const sx = t.x - cam.x;
    const sy = t.y - cam.y;
    if (sx < -20 || sy < -20 || sx > CONFIG.viewWidth + 20 || sy > CONFIG.viewHeight + 20) continue;
    ctx.beginPath();
    ctx.moveTo(sx - 5 * t.s, sy);
    ctx.lineTo(sx - 7 * t.s, sy - 9 * t.s);
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx, sy - 11 * t.s);
    ctx.moveTo(sx + 5 * t.s, sy);
    ctx.lineTo(sx + 7 * t.s, sy - 9 * t.s);
    ctx.stroke();
  }
  for (const f of world.flowers) {
    const sx = f.x - cam.x;
    const sy = f.y - cam.y;
    if (sx < -10 || sy < -10 || sx > CONFIG.viewWidth + 10 || sy > CONFIG.viewHeight + 10) continue;
    ctx.fillStyle = f.color;
    ctx.beginPath();
    ctx.arc(sx, sy, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  // Ponds.
  for (const p of world.ponds) {
    const sx = p.x - cam.x;
    const sy = p.y - cam.y;
    ctx.fillStyle = COLORS.pondEdge;
    ctx.beginPath();
    ctx.ellipse(sx, sy, p.rx + 8, p.ry + 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = COLORS.pond;
    ctx.beginPath();
    ctx.ellipse(sx, sy, p.rx, p.ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(sx - p.rx * 0.2, sy - p.ry * 0.25, p.rx * 0.45, p.ry * 0.4, 0, Math.PI * 1.05, Math.PI * 1.5);
    ctx.stroke();
  }
}

function drawTree(ctx, t, cam, now) {
  const sx = t.x - cam.x;
  const sy = t.y - cam.y;
  const sway = Math.sin(now * 0.8 + t.sway) * 2;
  const s = t.size;
  const spent = t.hitsLeft <= 0;
  ctx.fillStyle = COLORS.trunk;
  ctx.fillRect(sx - 5 * s, sy - 6, 10 * s, 22);
  ctx.fillStyle = spent ? '#7a7a5a' : COLORS.leafDark;
  ctx.beginPath();
  ctx.arc(sx + sway, sy - 26 * s, 26 * s, 0, Math.PI * 2);
  ctx.fill();
  if (!spent) {
    ctx.fillStyle = COLORS.leaf;
    ctx.beginPath();
    ctx.arc(sx + sway - 6 * s, sy - 34 * s, 20 * s, 0, Math.PI * 2);
    ctx.arc(sx + sway + 8 * s, sy - 30 * s, 18 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = COLORS.leafLight;
    ctx.beginPath();
    ctx.arc(sx + sway - 4 * s, sy - 40 * s, 11 * s, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // A stump, waiting to regrow.
    ctx.fillStyle = COLORS.trunkDark;
    ctx.fillRect(sx - 8 * s, sy - 8, 16 * s, 8);
  }
}

function drawRock(ctx, r, cam) {
  const sx = r.x - cam.x;
  const sy = r.y - cam.y;
  const s = r.size * (r.hitsLeft <= 0 ? 0.55 : 1);
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(r.rot);
  ctx.fillStyle = COLORS.rockDark;
  ctx.beginPath();
  ctx.moveTo(-20 * s, 8 * s);
  ctx.lineTo(-12 * s, -12 * s);
  ctx.lineTo(8 * s, -14 * s);
  ctx.lineTo(20 * s, 2 * s);
  ctx.lineTo(12 * s, 12 * s);
  ctx.lineTo(-8 * s, 12 * s);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = COLORS.rock;
  ctx.beginPath();
  ctx.moveTo(-14 * s, 4 * s);
  ctx.lineTo(-8 * s, -9 * s);
  ctx.lineTo(7 * s, -10 * s);
  ctx.lineTo(14 * s, 2 * s);
  ctx.lineTo(6 * s, 8 * s);
  ctx.lineTo(-6 * s, 8 * s);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawBush(ctx, b, cam) {
  const sx = b.x - cam.x;
  const sy = b.y - cam.y;
  const s = b.size;
  ctx.fillStyle = COLORS.bushLeaf;
  ctx.beginPath();
  ctx.arc(sx - 10 * s, sy, 13 * s, 0, Math.PI * 2);
  ctx.arc(sx + 10 * s, sy, 13 * s, 0, Math.PI * 2);
  ctx.arc(sx, sy - 8 * s, 14 * s, 0, Math.PI * 2);
  ctx.fill();
  if (b.berries > 0) {
    ctx.fillStyle = COLORS.berry;
    const spots = [
      [-12, -4],
      [2, -12],
      [12, 2],
      [-2, 4],
      [8, -8],
    ];
    for (let i = 0; i < b.berries * 2 && i < spots.length; i += 1) {
      ctx.beginPath();
      ctx.arc(sx + spots[i][0] * s, sy + spots[i][1] * s, 3.4 * s, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawCampfire(ctx, f, cam) {
  const sx = f.x - cam.x;
  const sy = f.y - cam.y;
  const fl = Math.sin(f.flicker) * 0.5 + 0.5;
  // Stone ring.
  ctx.fillStyle = COLORS.rockDark;
  for (let i = 0; i < 7; i += 1) {
    const a = (i / 7) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(sx + Math.cos(a) * 20, sy + Math.sin(a) * 13, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  // Logs.
  ctx.strokeStyle = COLORS.trunkDark;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(sx - 12, sy + 4);
  ctx.lineTo(sx + 12, sy - 2);
  ctx.moveTo(sx - 12, sy - 2);
  ctx.lineTo(sx + 12, sy + 4);
  ctx.stroke();
  // Flame, two flickering layers.
  const h = 26 + fl * 10;
  ctx.fillStyle = COLORS.fireEdge;
  ctx.beginPath();
  ctx.moveTo(sx - 11, sy - 2);
  ctx.quadraticCurveTo(sx - 6, sy - h * 0.7, sx, sy - h);
  ctx.quadraticCurveTo(sx + 6, sy - h * 0.7, sx + 11, sy - 2);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = COLORS.fireCore;
  ctx.beginPath();
  ctx.moveTo(sx - 6, sy - 2);
  ctx.quadraticCurveTo(sx - 3, sy - h * 0.5, sx, sy - h * 0.72);
  ctx.quadraticCurveTo(sx + 3, sy - h * 0.5, sx + 6, sy - 2);
  ctx.closePath();
  ctx.fill();
}

function drawWolf(ctx, w, cam) {
  const sx = w.x - cam.x;
  const sy = w.y - cam.y;
  const bob = Math.sin(w.phase) * 2;
  ctx.fillStyle = w.state === 'flee' ? COLORS.wolfDark : COLORS.wolf;
  // Body, head, ears, tail — a low, lean shape.
  ctx.beginPath();
  ctx.ellipse(sx, sy + bob, 22, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(sx + 20, sy - 4 + bob, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(sx + 14, sy - 12 + bob);
  ctx.lineTo(sx + 17, sy - 20 + bob);
  ctx.lineTo(sx + 21, sy - 12 + bob);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(sx - 20, sy + bob);
  ctx.lineTo(sx - 32, sy - 6 + bob);
  ctx.lineTo(sx - 30, sy + 4 + bob);
  ctx.closePath();
  ctx.fill();
  // Eyes glow at night.
  ctx.fillStyle = COLORS.wolfEye;
  ctx.beginPath();
  ctx.arc(sx + 22, sy - 6 + bob, 2.2, 0, Math.PI * 2);
  ctx.fill();
  // Wounds show as the player lands hits.
  if (w.hp < 3) {
    ctx.strokeStyle = 'rgba(30,30,30,0.8)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(sx - 8, sy - 8 + bob);
    ctx.lineTo(sx + 2, sy + 2 + bob);
    ctx.stroke();
  }
}

function drawPlayer(ctx, game, cam) {
  const p = game.player;
  const sx = p.x - cam.x;
  const sy = p.y - cam.y;
  const walk = p.moving ? Math.sin(game.now * 10) * 3 : 0;
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(sx, sy + 14, 14, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Legs.
  ctx.strokeStyle = '#3a2c1e';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(sx - 5, sy + 6);
  ctx.lineTo(sx - 5 + walk, sy + 15);
  ctx.moveTo(sx + 5, sy + 6);
  ctx.lineTo(sx + 5 - walk, sy + 15);
  ctx.stroke();
  // Cloak.
  ctx.fillStyle = COLORS.playerCloak;
  ctx.beginPath();
  ctx.moveTo(sx, sy - 20);
  ctx.quadraticCurveTo(sx + 14, sy - 8, sx + 11, sy + 10);
  ctx.lineTo(sx - 11, sy + 10);
  ctx.quadraticCurveTo(sx - 14, sy - 8, sx, sy - 20);
  ctx.fill();
  ctx.fillStyle = COLORS.playerCloakDark;
  ctx.fillRect(sx - 11, sy + 6, 22, 4);
  // Head and hood.
  ctx.fillStyle = COLORS.playerSkin;
  ctx.beginPath();
  ctx.arc(sx, sy - 22, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = COLORS.playerCloakDark;
  ctx.beginPath();
  ctx.arc(sx, sy - 24, 10, Math.PI, 0);
  ctx.fill();
  // Torch in hand, when lit.
  if (torchLit(p, game.now)) {
    const tx = sx + Math.cos(p.facing) * 20;
    const ty = sy - 6 + Math.sin(p.facing) * 10;
    ctx.strokeStyle = '#5a3a1e';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(sx + Math.cos(p.facing) * 10, sy);
    ctx.lineTo(tx, ty);
    ctx.stroke();
    ctx.fillStyle = COLORS.fireMid;
    ctx.beginPath();
    ctx.arc(tx, ty - 4, 6 + Math.sin(game.now * 11) * 1.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = COLORS.fireCore;
    ctx.beginPath();
    ctx.arc(tx, ty - 4, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  // Swing arc while gathering or fighting.
  if (p.swingIn > 0) {
    const t = 1 - p.swingIn / 0.28;
    const a0 = p.facing - 1.1 + t * 2.2;
    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(sx, sy, 44, a0 - 0.5, a0 + 0.5);
    ctx.stroke();
  }
}

function drawFloaters(ctx, game, cam) {
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const f of game.floaters) {
    const a = clamp(f.life / 0.9, 0, 1);
    ctx.globalAlpha = a;
    ctx.font = `700 17px ${FONT}`;
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x - cam.x, f.y - cam.y - (0.9 - f.life) * 34);
  }
  ctx.globalAlpha = 1;
}

// ---- lighting ----

let lightCanvas = null;

function drawLighting(ctx, game, cam) {
  const darkness = game.darkness;
  if (darkness <= 0.02) return;
  if (!lightCanvas) {
    lightCanvas = document.createElement('canvas');
    lightCanvas.width = CONFIG.viewWidth;
    lightCanvas.height = CONFIG.viewHeight;
  }
  const lctx = lightCanvas.getContext('2d');
  lctx.clearRect(0, 0, CONFIG.viewWidth, CONFIG.viewHeight);
  lctx.globalCompositeOperation = 'source-over';
  lctx.fillStyle = `rgba(4, 8, 26, ${darkness})`;
  lctx.fillRect(0, 0, CONFIG.viewWidth, CONFIG.viewHeight);
  lctx.globalCompositeOperation = 'destination-out';
  const hole = (x, y, r) => {
    const g = lctx.createRadialGradient(x, y, 8, x, y, r);
    g.addColorStop(0, 'rgba(0,0,0,1)');
    g.addColorStop(0.7, 'rgba(0,0,0,0.85)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    lctx.fillStyle = g;
    lctx.beginPath();
    lctx.arc(x, y, r, 0, Math.PI * 2);
    lctx.fill();
  };
  const p = game.player;
  const pr = torchLit(p, game.now) ? CONFIG.torchLightRadius : CONFIG.playerLightRadius;
  hole(p.x - cam.x, p.y - cam.y, pr);
  for (const f of game.campfires) {
    const flicker = 1 + Math.sin(f.flicker) * 0.06;
    hole(f.x - cam.x, f.y - cam.y, CONFIG.campfireLightRadius * flicker);
  }
  ctx.drawImage(lightCanvas, 0, 0);
  // Fireflies drift through the dark.
  if (darkness > 0.4) {
    ctx.fillStyle = 'rgba(220, 255, 140, 0.8)';
    for (let i = 0; i < 14; i += 1) {
      const fx = ((i * 173 + 40) % CONFIG.worldWidth) - cam.x;
      const fy = ((i * 311 + 90) % CONFIG.worldHeight) - cam.y;
      if (fx < 0 || fy < 0 || fx > CONFIG.viewWidth || fy > CONFIG.viewHeight) continue;
      const tw = 0.4 + 0.6 * Math.abs(Math.sin(game.now * 1.3 + i));
      ctx.globalAlpha = tw * 0.8;
      ctx.beginPath();
      ctx.arc(fx + Math.sin(game.now + i * 2) * 8, fy + Math.cos(game.now * 0.7 + i) * 6, 2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
}

// ---- HUD ----

function drawIcon(ctx, kind, x, y) {
  ctx.save();
  ctx.translate(x, y);
  if (kind === 'wood') {
    ctx.fillStyle = '#7a5230';
    ctx.fillRect(-7, -4, 14, 8);
    ctx.fillStyle = '#a87a4a';
    ctx.beginPath();
    ctx.arc(7, 0, 4, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'stone') {
    ctx.fillStyle = COLORS.rock;
    ctx.beginPath();
    ctx.arc(0, 0, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = COLORS.rockDark;
    ctx.beginPath();
    ctx.arc(-2, -2, 3, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'berry') {
    ctx.fillStyle = COLORS.berry;
    ctx.beginPath();
    ctx.arc(-3, 1, 4, 0, Math.PI * 2);
    ctx.arc(4, -1, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3e7a2e';
    ctx.fillRect(-1, -8, 2, 5);
  } else if (kind === 'meat') {
    ctx.fillStyle = '#a8543a';
    ctx.beginPath();
    ctx.ellipse(0, 0, 8, 5, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#e8d8c0';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(7, -3);
    ctx.lineTo(11, -7);
    ctx.stroke();
  } else if (kind === 'torch') {
    ctx.fillStyle = COLORS.fireMid;
    ctx.beginPath();
    ctx.arc(0, -4, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#5a3a1e';
    ctx.fillRect(-2, 0, 4, 8);
  }
  ctx.restore();
}

function drawHUD(ctx, game) {
  const p = game.player;
  // Top-left: day, health, hunger.
  ctx.fillStyle = COLORS.hudPanel;
  roundRect(ctx, 14, 12, 300, 96, 12);
  ctx.fill();
  ctx.fillStyle = COLORS.hudText;
  ctx.font = `800 20px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  const dayLabel = game.isNight ? 'NIGHT' : 'DAY';
  ctx.fillText(`Day ${game.day} — ${dayLabel}`, 28, 38);
  // Sun / moon dial.
  const cx = 288;
  const cy = 38;
  ctx.strokeStyle = 'rgba(242,234,216,0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, 12, 0, Math.PI * 2);
  ctx.stroke();
  const dialAngle = -Math.PI / 2 + game.cycleT * Math.PI * 2;
  const dotX = cx + Math.cos(dialAngle) * 12;
  const dotY = cy + Math.sin(dialAngle) * 12;
  ctx.fillStyle = game.isNight ? '#cfd8ff' : '#ffd23e';
  ctx.beginPath();
  ctx.arc(dotX, dotY, 5, 0, Math.PI * 2);
  ctx.fill();
  bar(ctx, 28, 50, 272, 20, p.health / 100, COLORS.healthBar, `${Math.ceil(p.health)}`, '♥');
  bar(ctx, 28, 76, 272, 20, p.hunger / 100, COLORS.hungerBar, `${Math.ceil(p.hunger)}`, '🍖');

  // Top-right: inventory.
  const inv = p.inventory;
  const items = [
    ['wood', inv.wood],
    ['stone', inv.stone],
    ['berry', inv.berry],
    ['meat', inv.meat],
  ];
  const iw = 46 * items.length + 24;
  ctx.fillStyle = COLORS.hudPanel;
  roundRect(ctx, CONFIG.viewWidth - 14 - iw, 12, iw, 54, 12);
  ctx.fill();
  ctx.fillStyle = COLORS.hudText;
  ctx.font = `800 15px ${FONT}`;
  items.forEach(([kind, n], i) => {
    const x = CONFIG.viewWidth - 14 - iw + 26 + i * 46;
    drawIcon(ctx, kind, x, 32);
    ctx.textAlign = 'center';
    ctx.fillText(String(n), x, 58);
  });
  if (torchLit(p, game.now)) {
    const left = Math.max(0, Math.ceil(p.torchUntil - game.now));
    ctx.fillStyle = COLORS.hudText;
    ctx.font = `700 14px ${FONT}`;
    ctx.textAlign = 'right';
    ctx.fillText(`Torch ${left}s`, CONFIG.viewWidth - 20, 84);
  }

  // Bottom: crafting bar.
  const recipes = game.recipes;
  const bw = 250;
  const gap = 10;
  const totalW = recipes.length * bw + (recipes.length - 1) * gap;
  let bx = (CONFIG.viewWidth - totalW) / 2;
  const by = CONFIG.viewHeight - 56;
  recipes.forEach((r) => {
    const afford = r.affordable;
    ctx.fillStyle = afford ? 'rgba(20, 30, 20, 0.78)' : 'rgba(20, 20, 20, 0.55)';
    roundRect(ctx, bx, by, bw, 44, 10);
    ctx.fill();
    ctx.strokeStyle = afford ? 'rgba(242,234,216,0.5)' : 'rgba(242,234,216,0.18)';
    ctx.lineWidth = 1.5;
    roundRect(ctx, bx, by, bw, 44, 10);
    ctx.stroke();
    ctx.fillStyle = afford ? COLORS.hudText : COLORS.hudMuted;
    ctx.font = `800 15px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText(`[${r.key}] ${r.name}`, bx + 12, by + 19);
    ctx.font = `400 12.5px ${FONT}`;
    ctx.fillStyle = COLORS.hudMuted;
    ctx.fillText(`${r.cost}  ·  ${r.hint}`, bx + 12, by + 36);
    bx += bw + gap;
  });

  // Toast message, under the day panel.
  if (game.toast && game.toastLife > 0) {
    ctx.globalAlpha = clamp(game.toastLife, 0, 1);
    ctx.font = `700 18px ${FONT}`;
    ctx.textAlign = 'center';
    const tw = ctx.measureText(game.toast).width + 36;
    ctx.fillStyle = 'rgba(12,18,12,0.75)';
    roundRect(ctx, (CONFIG.viewWidth - tw) / 2, 122, tw, 36, 10);
    ctx.fill();
    ctx.fillStyle = COLORS.hudText;
    ctx.fillText(game.toast, CONFIG.viewWidth / 2, 146);
    ctx.globalAlpha = 1;
  }

  // Aim ring at the mouse.
  if (game.screen === 'playing') {
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(game.input.mouseX, game.input.mouseY, 10, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawTitle(ctx, game) {
  ctx.fillStyle = 'rgba(6, 10, 8, 0.55)';
  ctx.fillRect(0, 0, CONFIG.viewWidth, CONFIG.viewHeight);
  ctx.fillStyle = 'rgba(12, 18, 12, 0.85)';
  roundRect(ctx, 330, 170, 620, 420, 18);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 180, 60, 0.6)';
  ctx.lineWidth = 2;
  roundRect(ctx, 330, 170, 620, 420, 18);
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffb43c';
  ctx.font = `900 64px ${FONT}`;
  ctx.fillText('EMBERFALL', 640, 260);
  ctx.fillStyle = COLORS.hudText;
  ctx.font = `400 22px ${FONT}`;
  ctx.fillText('Survive the Long Night', 640, 298);
  ctx.fillStyle = COLORS.hudMuted;
  ctx.font = `400 16px ${FONT}`;
  const lines = [
    'Gather wood, stone and berries by day.',
    'Build a campfire before dark — wolves hunt at night.',
    'Eat to stay alive. See how many days you last.',
    '',
    'WASD / arrows — move      Click — gather & fight',
    '1 — Campfire (5 wood + 3 stone)    2 — Torch (2 wood)',
    '3 — Eat berries    4 — Eat meat',
  ];
  lines.forEach((line, i) => {
    ctx.fillText(line, 640, 340 + i * 26);
  });
  ctx.fillStyle = '#ffd23e';
  ctx.font = `800 20px ${FONT}`;
  const pulse = 0.65 + 0.35 * Math.sin(game.now * 3);
  ctx.globalAlpha = pulse;
  ctx.fillText('Click or press Enter to begin', 640, 556);
  ctx.globalAlpha = 1;
}

function drawGameOver(ctx, game) {
  ctx.fillStyle = 'rgba(8, 4, 6, 0.62)';
  ctx.fillRect(0, 0, CONFIG.viewWidth, CONFIG.viewHeight);
  ctx.fillStyle = 'rgba(20, 8, 8, 0.88)';
  roundRect(ctx, 380, 220, 520, 330, 18);
  ctx.fill();
  ctx.strokeStyle = 'rgba(232, 72, 63, 0.6)';
  ctx.lineWidth = 2;
  roundRect(ctx, 380, 220, 520, 330, 18);
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff6a5e';
  ctx.font = `900 44px ${FONT}`;
  ctx.fillText('THE NIGHT TOOK YOU', 640, 300);
  ctx.fillStyle = COLORS.hudText;
  ctx.font = `400 20px ${FONT}`;
  ctx.fillText(`You survived ${game.daysSurvived} ${game.daysSurvived === 1 ? 'day' : 'days'} in the wild.`, 640, 350);
  ctx.fillStyle = COLORS.hudMuted;
  ctx.font = `400 17px ${FONT}`;
  ctx.fillText(`Gathered ${game.player.gathered} resources  ·  Built ${game.player.crafted} things  ·  Drove off ${game.player.kills} wolves`, 640, 392);
  ctx.fillStyle = '#ffd23e';
  ctx.font = `800 20px ${FONT}`;
  const pulse = 0.65 + 0.35 * Math.sin(game.now * 3);
  ctx.globalAlpha = pulse;
  ctx.fillText('Press R to try again', 640, 500);
  ctx.globalAlpha = 1;
}

// ---- entry point ----

export function render(ctx, game) {
  const cam = game.camera;
  drawGround(ctx, game, cam);
  // Entities in depth order (by world y).
  const drawables = [];
  for (const t of game.world.trees) drawables.push({ y: t.y, fn: () => drawTree(ctx, t, cam, game.now) });
  for (const r of game.world.rocks) drawables.push({ y: r.y, fn: () => drawRock(ctx, r, cam) });
  for (const b of game.world.bushes) drawables.push({ y: b.y, fn: () => drawBush(ctx, b, cam) });
  for (const f of game.campfires) drawables.push({ y: f.y + 6, fn: () => drawCampfire(ctx, f, cam) });
  for (const w of game.wolves) drawables.push({ y: w.y, fn: () => drawWolf(ctx, w, cam) });
  drawables.push({ y: game.player.y, fn: () => drawPlayer(ctx, game, cam) });
  drawables.sort((a, b) => a.y - b.y);
  for (const d of drawables) d.fn();
  drawFloaters(ctx, game, cam);
  drawLighting(ctx, game, cam);
  if (game.screen === 'playing') drawHUD(ctx, game);
  if (game.screen === 'title') drawTitle(ctx, game);
  if (game.screen === 'over') drawGameOver(ctx, game);
}
