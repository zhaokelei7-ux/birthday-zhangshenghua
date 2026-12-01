import { SCENE, CAKE, polar } from './geometry.js';
import { hitTest } from './hit.js';
import {
  PALETTE,
  createRng,
  hashSeed,
  teamColor,
  fillRect,
  pixel,
  line,
  disc,
  ring,
  ditherRect,
  drawPixelText,
} from './pixel.js';

const SHOP_SEED = hashSeed('zsh-gold-shop');

const UNLIT = { outer: '#7a5424', middle: '#6f4a20', center: '#5f3d1a' };
const UNLIT_DARK = { outer: '#6a461c', middle: '#604019', center: '#523313' };
const LIT = { outer: '#f5c542', middle: '#ffd76a', center: '#ffe9a8' };

let cacheLayout = null;
let backgroundLayer = null;
let cakeMask = null;

export function drawScene(ctx, layout, litSet) {
  ensureCache(layout);
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, SCENE.width, SCENE.height);
  ctx.drawImage(backgroundLayer, 0, 0);
  drawCake(ctx, layout, litSet);
}

function ensureCache(layout) {
  if (cacheLayout === layout && backgroundLayer && cakeMask) return;

  cacheLayout = layout;
  backgroundLayer = document.createElement('canvas');
  backgroundLayer.width = SCENE.width;
  backgroundLayer.height = SCENE.height;
  const background = backgroundLayer.getContext('2d');
  background.imageSmoothingEnabled = false;
  drawBackground(background);

  const size = CAKE.outerRadius * 2 + 1;
  const left = CAKE.cx - CAKE.outerRadius;
  const top = CAKE.cy - CAKE.outerRadius;
  const mask = new Uint8Array(size * size);
  const entryIndex = new Map(layout.map((entry, index) => [entry, index + 1]));

  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const entry = hitTest(layout, left + x + 0.5, top + y + 0.5);
      if (entry) mask[y * size + x] = entryIndex.get(entry) ?? 0;
    }
  }

  cakeMask = { data: mask, size, left, top };
}

export function drawEffects(ctx, layout, litSet, timeMs, focusName = null) {
  ctx.clearRect(0, 0, SCENE.width, SCENE.height);

  for (let index = 0; index < 18; index += 1) {
    const seed = hashSeed(`dust-${index}`);
    const x = seed % SCENE.width;
    const speed = 0.012 + ((seed >>> 9) % 20) / 1000;
    const y = ((seed >>> 3) % SCENE.height + timeMs * speed) % (SCENE.height + 16) - 8;
    const alpha = 0.2 + ((seed >>> 17) % 40) / 100;
    pixel(ctx, x, y, `rgba(255,225,150,${alpha.toFixed(2)})`);
    if ((seed >>> 21) % 5 === 0) {
      pixel(ctx, x + 1, y - 1, `rgba(255,235,170,${(alpha * 0.7).toFixed(2)})`);
    }
  }

  const flicker = Math.floor(timeMs / 160) % 2;
  for (const entry of layout) {
    if (!isLit(litSet, entry.name)) continue;
    const point = candlePoint(entry);
    const x = Math.round(point.x);
    const y = Math.round(point.y);

    fillRect(ctx, x - 1, y - 12 - flicker, 2, 2, '#fff3c4');
    pixel(ctx, x - 2 + flicker, y - 10, '#ffd166');
    pixel(ctx, x + 1, y - 11, '#ff9f3f');

    const sparkleAngle = ((hashSeed(entry.name) + Math.floor(timeMs / 700)) % 360) * Math.PI / 180;
    const sparkleX = Math.round(CAKE.cx + Math.cos(sparkleAngle) * (entry.labelRadius - 8));
    const sparkleY = Math.round(CAKE.cy + Math.sin(sparkleAngle) * (entry.labelRadius - 8));
    pixel(ctx, sparkleX, sparkleY, 'rgba(255,243,208,0.65)');
  }

  if (focusName) {
    const entry = layout.find((person) => person.name === focusName);
    if (entry) drawFocus(ctx, entry, timeMs);
  }
}

export function drawReducedEffects(ctx, layout, focusName = null) {
  ctx.clearRect(0, 0, SCENE.width, SCENE.height);
  if (!focusName) return;
  const entry = layout.find((person) => person.name === focusName);
  if (entry) drawFocus(ctx, entry, 0);
}

function drawFocus(ctx, entry, timeMs) {
  const pulse = 0.4 + 0.3 * Math.sin(timeMs / 280);
  const color = `rgba(255,244,210,${pulse.toFixed(2)})`;
  if (entry.ring === 'center') {
    ring(ctx, CAKE.cx, CAKE.cy, CAKE.centerRadius - 4, CAKE.centerRadius - 2, color);
    return;
  }
  const radius = entry.ring === 'outer'
    ? CAKE.outerRadius - 4
    : CAKE.middleOuter - 4;
  drawArc(ctx, radius, entry.startAngle + 1, entry.endAngle - 1, color);
}

function candlePoint(entry) {
  if (entry.ring === 'center') {
    return { x: CAKE.cx, y: CAKE.cy - 38 };
  }
  const span = entry.endAngle - entry.startAngle;
  const radius = entry.ring === 'outer' ? 157 : 107;
  return polar(CAKE.cx, CAKE.cy, radius, entry.startAngle + span * 0.18);
}

export function drawCake(ctx, layout, litSet) {
  drawTable(ctx);
  fillCake(ctx, layout, litSet);
  drawCakeDetails(ctx, layout, litSet);
  drawCandles(ctx, layout, litSet);
  drawNames(ctx, layout, litSet);
}

function isLit(litSet, name) {
  return litSet instanceof Set ? litSet.has(name) : litSet.includes(name);
}

function drawTable(ctx) {
  disc(ctx, CAKE.cx + 3, CAKE.cy + 5, 176, 'rgba(0,0,0,0.38)');
  disc(ctx, CAKE.cx, CAKE.cy, 173, PALETTE.wood1);
  ring(ctx, CAKE.cx, CAKE.cy, 169, 173, PALETTE.goldShadow);
  ring(ctx, CAKE.cx, CAKE.cy, 167, 169, PALETTE.wood0);

  drawTableGold(ctx);
}

function drawTableGold(ctx) {
  for (let angle = 0; angle < 360; angle += 12) {
    const point = polar(CAKE.cx, CAKE.cy, 171, angle);
    drawCoin(ctx, point.x - 1, point.y - 1, 3);
  }
  for (let angle = 0; angle < 360; angle += 36) {
    const point = polar(CAKE.cx, CAKE.cy, 168, angle + 18);
    drawIngot(ctx, point.x - 4, point.y - 2, 9, 4);
  }
  for (let angle = 0; angle < 360; angle += 22.5) {
    const point = polar(CAKE.cx, CAKE.cy, 170, angle + 11.25);
    drawBrick(ctx, point.x - 5, point.y - 3, 11, 6);
  }
}

function fillCake(ctx, layout, litSet) {
  if (!cakeMask || cacheLayout !== layout) ensureCache(layout);
  const { data, size, left, top } = cakeMask;
  const inner = CAKE.centerRadius;
  const middle = CAKE.middleOuter;
  const outer = CAKE.outerRadius;

  for (let y = 0; y < size; y += 1) {
    const row = y * size;
    let runStart = 0;
    let runColor = null;

    for (let x = 0; x < size; x += 1) {
      const code = data[row + x];
      let color = null;

      if (code) {
        const entry = layout[code - 1];
        const lit = isLit(litSet, entry.name);
        const ringName = entry.ring;
        const px = left + x;
        const py = top + y;
        color = lit ? LIT[ringName] : UNLIT[ringName];
        if (lit && ((px * 5 + py * 3) % 29 === 0)) {
          color = PALETTE.goldLight;
        } else if (!lit && ((px * 3 + py * 5 + entry.index * 7) % 11 === 0)) {
          color = UNLIT_DARK[ringName];
        } else if (!lit && ((px * 7 + py * 11 + entry.index * 3) % 37 === 0)) {
          color = PALETTE.goldDark;
        }
      }

      if (color !== runColor) {
        if (runColor !== null) {
          ctx.fillStyle = runColor;
          ctx.fillRect(left + runStart, top + y, x - runStart, 1);
        }
        runStart = x;
        runColor = color;
      }
    }

    if (runColor !== null) {
      ctx.fillStyle = runColor;
      ctx.fillRect(left + runStart, top + y, size - runStart, 1);
    }
  }

  ring(ctx, CAKE.cx, CAKE.cy, inner - 1, inner + 1, '#2a170c');
  ring(ctx, CAKE.cx, CAKE.cy, middle - 1, middle + 1, '#2a170c');
  ring(ctx, CAKE.cx, CAKE.cy, outer - 2, outer, '#2a170c');

  for (const radius of [inner, middle, outer - 3]) {
    for (let angle = 0; angle < 360; angle += 6) {
      const point = polar(CAKE.cx, CAKE.cy, radius, angle);
      pixel(ctx, point.x, point.y, angle % 18 === 0 ? PALETTE.goldLight : PALETTE.goldDark);
    }
  }
}

function drawCakeDetails(ctx, layout, litSet) {
  for (const entry of layout) {
    if (!isLit(litSet, entry.name)) continue;

    if (entry.ring === 'center') {
      drawArc(ctx, 52, 0, 360, PALETTE.goldLight);
    } else {
      const radius = entry.ring === 'outer'
        ? CAKE.outerRadius - 5
        : CAKE.middleOuter - 4;
      drawArc(ctx, radius, entry.startAngle + 2, entry.endAngle - 2, PALETTE.goldLight);
    }

    const rng = createRng(hashSeed(entry.name));
    const span = entry.ring === 'center' ? 360 : entry.endAngle - entry.startAngle;
    for (let index = 0; index < 3; index += 1) {
      const angle = (entry.ring === 'center' ? 0 : entry.startAngle)
        + span * (0.15 + rng() * 0.7);
      const radius = entry.labelRadius + (rng() - 0.5) * 18;
      const point = polar(CAKE.cx, CAKE.cy, Math.max(8, radius), angle);
      fillRect(ctx, point.x, point.y, 3, 2, PALETTE.goldLight);
    }
  }
}

function drawArc(ctx, radius, startAngle, endAngle, color) {
  const steps = Math.max(4, Math.ceil((endAngle - startAngle) * 1.5));
  for (let index = 0; index <= steps; index += 1) {
    const angle = startAngle + ((endAngle - startAngle) * index) / steps;
    const point = polar(CAKE.cx, CAKE.cy, radius, angle);
    pixel(ctx, point.x, point.y, color);
  }
}

function drawCandles(ctx, layout, litSet) {
  for (const entry of layout) {
    const point = candlePoint(entry);
    drawCandle(ctx, point.x, point.y, isLit(litSet, entry.name), teamColor(entry.team));
  }
}

function drawCandle(ctx, x, y, lit, waxColor) {
  const left = Math.round(x) - 1;
  const top = Math.round(y) - 7;

  fillRect(ctx, left, top, 3, 7, lit ? waxColor : '#4a3018');
  fillRect(ctx, left, top, 3, 1, lit ? PALETTE.goldLight : '#6b4a2a');
  fillRect(ctx, left + 1, top - 2, 1, 2, '#3a2519');

  if (!lit) return;

  fillRect(ctx, left, top - 5, 3, 3, '#ff9f3f');
  pixel(ctx, left + 1, top - 5, '#fff3c4');
  pixel(ctx, left, top - 4, '#ffd166');
  pixel(ctx, left + 2, top - 4, '#ffd166');
}

const NAME_SIZE = 13;

function drawNames(ctx, layout, litSet) {
  for (const entry of layout) {
    const lit = isLit(litSet, entry.name);
    const color = lit ? '#3a2a12' : '#fff3d0';

    if (entry.ring === 'center') {
      drawLabel(ctx, entry.name, CAKE.cx, CAKE.cy, color, 16);
      continue;
    }

    const point = polar(CAKE.cx, CAKE.cy, entry.labelRadius, entry.labelAngle);
    drawLabel(ctx, entry.name, point.x, point.y, color, NAME_SIZE);
  }
}

function drawLabel(ctx, text, x, y, color, size = NAME_SIZE) {
  ctx.save();
  ctx.font = `700 ${size}px system-ui, "PingFang SC", "Microsoft YaHei", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
  ctx.restore();
}

function drawBackground(ctx) {
  const rng = createRng(SHOP_SEED);

  drawWall(ctx);
  drawWallBricks(ctx);
  drawFloor(ctx, rng);
  drawCarpet(ctx, rng);
  drawBackCounter(ctx);
  drawWallShelf(ctx, 8, 84);
  drawWallShelf(ctx, SCENE.width - 70, 84);
  drawLamp(ctx, 36, 58);
  drawLamp(ctx, SCENE.width - 36, 58);
  drawSign(ctx);
  drawGoldTrim(ctx);
  drawForeground(ctx);
  drawFloorGold(ctx, rng);
  drawDust(ctx, rng);
}

function drawWall(ctx) {
  fillRect(ctx, 0, 0, SCENE.width, 96, PALETTE.wall0);
  for (let x = 4; x < SCENE.width; x += 20) {
    fillRect(ctx, x, 0, 3, 88, '#241519');
  }
  fillRect(ctx, 0, 86, SCENE.width, 10, PALETTE.wood1);
  fillRect(ctx, 0, 86, SCENE.width, 1, PALETTE.goldShadow);
  fillRect(ctx, 0, 95, SCENE.width, 1, '#150d0b');
}

function drawFloor(ctx, rng) {
  const size = 20;
  for (let y = 96; y < SCENE.height; y += size) {
    for (let x = 0; x < SCENE.width; x += size) {
      const light = ((x / size) + (y / size)) % 2 === 0;
      fillRect(ctx, x, y, size, size, light ? PALETTE.tile1 : PALETTE.tile0);
    }
  }
  ditherRect(ctx, 0, 96, SCENE.width, SCENE.height - 96, '#2a1815', 0.06, rng);
  ditherRect(ctx, 0, 96, SCENE.width, SCENE.height - 96, '#55352a', 0.03, rng);
}

function drawCarpet(ctx, rng) {
  const left = 118;
  const width = 124;
  fillRect(ctx, left, 140, width, SCENE.height - 140, PALETTE.goldShadow);
  fillRect(ctx, left + 4, 144, width - 8, SCENE.height - 144, PALETTE.carpet);
  fillRect(ctx, left + 8, 144, width - 16, 2, '#a83544');
  fillRect(ctx, left + 8, SCENE.height - 4, width - 16, 2, '#5b141f');

  for (let y = 160; y < SCENE.height - 12; y += 30) {
    const offset = ((y / 30) % 2) * 8;
    for (let x = left + 20 + offset; x < left + width - 14; x += 24) {
      pixel(ctx, x, y, 'rgba(255,215,120,0.55)');
      pixel(ctx, x - 1, y, 'rgba(255,215,120,0.3)');
      pixel(ctx, x + 1, y, 'rgba(255,215,120,0.3)');
      pixel(ctx, x, y - 1, 'rgba(255,215,120,0.3)');
      pixel(ctx, x, y + 1, 'rgba(255,215,120,0.3)');
    }
  }

  for (let x = left + 6; x < left + width - 6; x += 6) {
    pixel(ctx, x, 141, PALETTE.gold);
  }

  ditherRect(ctx, left + 6, 148, width - 12, 300, '#4d1420', 0.05, rng);
}

function drawBackCounter(ctx) {
  const x = 110;
  const y = 84;
  const w = 140;
  const h = 40;

  fillRect(ctx, x + 2, y + 4, w, h, '#24160f');
  fillRect(ctx, x, y, w, h, PALETTE.wood1);
  fillRect(ctx, x, y, w, 5, PALETTE.wood0);
  fillRect(ctx, x, y, w, 1, '#7a5233');
  fillRect(ctx, x, y + h - 3, w, 3, '#2a1a10');

  for (let lx = x + 8; lx < x + w; lx += 28) {
    fillRect(ctx, lx, y + h, 4, 5, PALETTE.wood1);
  }

  drawIngotStack(ctx, x + 8, y + 34, 3);
  drawCoinPile(ctx, x + 58, y + 30, 12, createRng(hashSeed('counter-coins')));
  for (let bar = 0; bar < 3; bar += 1) {
    drawBar(ctx, x + 84, y + 33 - bar * 5, 10, 5);
  }
  for (let coinX = x + 4; coinX < x + w - 34; coinX += 11) {
    drawCoin(ctx, coinX, y + h - 4, 2);
  }

  fillRect(ctx, x + w - 38, y + 12, 22, 22, '#2b2f33');
  fillRect(ctx, x + w - 36, y + 14, 18, 4, '#4a5055');
  fillRect(ctx, x + w - 34, y + 21, 12, 6, '#3f7f66');
  pixel(ctx, x + w - 32, y + 23, '#a8e6c8');
  for (let bx = x + w - 34; bx < x + w - 22; bx += 4) {
    pixel(ctx, bx, y + 30, '#786a4a');
  }
}

function drawIngot(ctx, x, y, w, h) {
  fillRect(ctx, x, y, w, h, PALETTE.goldDark);
  fillRect(ctx, x + 1, y - 3, w - 2, 4, PALETTE.gold);
  fillRect(ctx, x + 2, y - 3, w - 4, 1, PALETTE.goldLight);
  fillRect(ctx, x, y + h - 1, w, 1, PALETTE.goldShadow);
}

function drawCoin(ctx, x, y, size = 3) {
  fillRect(ctx, x, y, size, size, PALETTE.goldDark);
  fillRect(ctx, x, y, size - 1, size - 1, PALETTE.gold);
  pixel(ctx, x, y, PALETTE.goldLight);
  pixel(ctx, x + size - 1, y + size - 1, PALETTE.goldShadow);
}

function drawCoinPile(ctx, x, y, count, rng) {
  for (let index = 0; index < count; index += 1) {
    const offsetX = Math.round((rng() - 0.5) * 22);
    const offsetY = Math.round(rng() * 7);
    drawCoin(ctx, x + offsetX, y + offsetY, 3);
  }
}

function drawIngotStack(ctx, x, y, layers = 3) {
  const width = 14;
  const height = 7;
  for (let layer = 0; layer < layers; layer += 1) {
    const count = layers - layer;
    const startX = x + layer * (width / 2);
    const baseY = y - layer * (height - 3);
    for (let index = 0; index < count; index += 1) {
      drawIngot(ctx, startX + index * (width + 1), baseY, width, height);
    }
  }
}

function drawChain(ctx, x, y, length) {
  for (let step = 0; step < length; step += 2) {
    pixel(ctx, x, y + step, PALETTE.goldDark);
    if (step % 6 === 0) drawCoin(ctx, x - 1, y + step, 2);
  }
}

function drawGoldTrim(ctx) {
  for (let x = 78; x <= 282; x += 12) {
    drawCoin(ctx, x, 16, 2);
    drawCoin(ctx, x, 55, 2);
  }
  drawChain(ctx, 78, 58, 22);
  drawChain(ctx, 282, 58, 22);
}

function drawFloorGold(ctx, rng) {
  for (let index = 0; index < 18; index += 1) {
    const side = index % 2 === 0;
    const x = side ? 4 + Math.floor(rng() * 56) : 300 + Math.floor(rng() * 56);
    const y = 400 + Math.floor(rng() * 64);
    drawCoin(ctx, x, y, 2);
  }
}

function drawBrick(ctx, x, y, w = 11, h = 6) {
  fillRect(ctx, x, y, w, h, PALETTE.goldDark);
  fillRect(ctx, x, y, w - 1, h - 2, PALETTE.gold);
  fillRect(ctx, x + 1, y, w - 3, 1, PALETTE.goldLight);
  fillRect(ctx, x, y + h - 1, w, 1, PALETTE.goldShadow);
  fillRect(ctx, x + w - 1, y, 1, h - 1, PALETTE.goldShadow);
}

function drawBrickWall(ctx, x, y, cols, rows) {
  const width = 11;
  const height = 6;
  for (let row = 0; row < rows; row += 1) {
    const offset = (row % 2) * 5;
    for (let col = 0; col < cols; col += 1) {
      drawBrick(ctx, x + col * width - offset, y - row * height, width, height);
    }
  }
}

function drawWallBricks(ctx) {
  drawBrickWall(ctx, 4, 80, 6, 14);
  drawBrickWall(ctx, 294, 80, 6, 14);
  drawBrickWall(ctx, 72, 14, 20, 2);
  drawBrickWall(ctx, 74, 126, 3, 2);
  drawBrickWall(ctx, 255, 126, 3, 2);
}

function drawWallShelf(ctx, x, y) {
  const w = 62;
  const h = 36;
  const glass = x + 3;
  const glassW = w - 6;

  fillRect(ctx, x + 2, y + 3, w, h, '#1a0f0a');
  fillRect(ctx, x, y, w, h, PALETTE.wood1);
  fillRect(ctx, x, y, w, 3, PALETTE.wood0);
  fillRect(ctx, x, y + h - 3, w, 3, PALETTE.wood0);
  fillRect(ctx, x, y, 3, h, PALETTE.wood0);
  fillRect(ctx, x + w - 3, y, 3, h, PALETTE.wood0);

  fillRect(ctx, glass, y + 3, glassW, h - 6, '#1d2b31');
  fillRect(ctx, glass, y + 3, glassW, h - 6, 'rgba(127,215,232,0.16)');
  fillRect(ctx, glass, y + 19, glassW, 2, PALETTE.wood0);

  for (let bar = 0; bar < 4; bar += 1) {
    drawBar(ctx, glass + 4 + bar * 13, y + 11, 9, 5);
    drawBar(ctx, glass + 4 + bar * 13, y + 24, 9, 5);
  }
  for (let coin = 0; coin < 4; coin += 1) {
    drawCoin(ctx, glass + 6 + coin * 12, y + 30, 2);
  }
  fillRect(ctx, glass + 4, y + 6, 9, 3, '#e8d7b0');
  fillRect(ctx, glass + 5, y + 7, 6, 1, '#8a7452');

  line(ctx, glass + 3, y + 6, glass + glassW - 3, y + 18, 'rgba(200,245,255,0.35)', 1);
}

function drawBar(ctx, x, y, w, h) {
  fillRect(ctx, x, y, w, h, PALETTE.goldDark);
  fillRect(ctx, x, y, w - 1, 1, PALETTE.gold);
  fillRect(ctx, x, y, 1, h, PALETTE.goldLight);
  fillRect(ctx, x + w - 1, y, 1, h, PALETTE.goldShadow);
  fillRect(ctx, x, y + h - 1, w, 1, PALETTE.goldShadow);
}

function drawLamp(ctx, x, y) {
  fillRect(ctx, x + 6, y - 14, 3, 18, PALETTE.wood1);
  fillRect(ctx, x, y, 16, 22, PALETTE.goldShadow);
  fillRect(ctx, x + 3, y + 3, 10, 16, PALETTE.gold);
  fillRect(ctx, x + 3, y + 3, 10, 2, PALETTE.goldLight);
  fillRect(ctx, x + 5, y + 19, 6, 2, PALETTE.goldDark);

  disc(ctx, x + 8, y + 11, 30, 'rgba(255,214,120,0.08)');
  disc(ctx, x + 8, y + 11, 40, 'rgba(255,214,120,0.05)');
  pixel(ctx, x + 8, y + 11, '#fff6d8');
}

function drawSign(ctx) {
  const x = 70;
  const y = 14;
  const w = 220;
  const h = 44;

  fillRect(ctx, x + 4, y + 4, w, h, '#0c0705');
  fillRect(ctx, x, y, w, h, PALETTE.wood0);
  fillRect(ctx, x + 3, y + 3, w - 6, h - 6, PALETTE.wood1);
  fillRect(ctx, x + 6, y + 6, w - 12, 1, PALETTE.goldShadow);
  fillRect(ctx, x + 6, y + h - 7, w - 12, 1, PALETTE.goldShadow);

  for (const studX of [x + 8, x + w - 10]) {
    pixel(ctx, studX, y + 8, PALETTE.gold);
    pixel(ctx, studX, y + h - 9, PALETTE.gold);
  }

  drawPixelText(ctx, '金玉满堂', SCENE.width / 2, y + h / 2, {
    size: 24,
    color: PALETTE.goldLight,
  });

  fillRect(ctx, 118, 62, 124, 16, '#160d0b');
  fillRect(ctx, 118, 62, 124, 1, PALETTE.goldShadow);
  fillRect(ctx, 118, 77, 124, 1, PALETTE.goldShadow);
  drawPixelText(ctx, '章圣花 · 生日快乐', SCENE.width / 2, 70, {
    size: 12,
    color: PALETTE.gold,
  });
}

function drawForeground(ctx) {
  fillRect(ctx, 0, SCENE.height - 8, SCENE.width, 8, '#160d0b');
  fillRect(ctx, 0, SCENE.height - 8, SCENE.width, 1, PALETTE.wood0);
  drawBrickWall(ctx, 0, 470, 6, 5);
  drawBrickWall(ctx, 294, 470, 6, 5);
  drawBrickWall(ctx, 74, 478, 4, 3);
  drawBrickWall(ctx, 250, 478, 4, 3);
  drawBrickWall(ctx, 0, 474, 33, 1);
  drawCat(ctx, 20, 438);
  drawPlant(ctx, 314, 414);
  drawIngotStack(ctx, 52, 466, 3);
  drawIngotStack(ctx, 268, 466, 3);
  drawCoinPile(ctx, 92, 456, 10, createRng(hashSeed('floor-coins-left')));
  drawCoinPile(ctx, 278, 456, 10, createRng(hashSeed('floor-coins-right')));
  for (let x = 60; x <= 300; x += 12) {
    if (x > 148 && x < 212) continue;
    drawCoin(ctx, x, 471, 2);
  }
  for (let bar = 0; bar < 3; bar += 1) {
    drawBar(ctx, 8, 450 + bar * 4, 10, 4);
    drawBar(ctx, 342, 450 + bar * 4, 10, 4);
  }
}

function drawCat(ctx, x, y) {
  fillRect(ctx, x + 2, y + 14, 20, 18, '#efe1c2');
  fillRect(ctx, x + 2, y + 30, 20, 3, '#d6c39d');
  fillRect(ctx, x + 4, y + 4, 16, 13, '#f6ead0');
  fillRect(ctx, x + 4, y + 2, 5, 4, '#f6ead0');
  fillRect(ctx, x + 15, y + 2, 5, 4, '#f6ead0');
  pixel(ctx, x + 6, y + 3, '#e8a7a7');
  pixel(ctx, x + 17, y + 3, '#e8a7a7');
  fillRect(ctx, x + 8, y + 9, 2, 2, '#3a2a22');
  fillRect(ctx, x + 15, y + 9, 2, 2, '#3a2a22');
  pixel(ctx, x + 12, y + 12, '#3a2a22');
  fillRect(ctx, x + 4, y + 17, 16, 3, PALETTE.carpet);
  fillRect(ctx, x + 10, y + 20, 4, 4, PALETTE.gold);
  fillRect(ctx, x + 21, y + 10, 5, 14, '#f6ead0');
  fillRect(ctx, x + 21, y + 9, 5, 2, '#d6c39d');
  fillRect(ctx, x + 8, y + 27, 3, 6, '#f6ead0');
  fillRect(ctx, x + 15, y + 27, 3, 6, '#f6ead0');
}

function drawPlant(ctx, x, y) {
  fillRect(ctx, x, y + 34, 26, 4, '#8a4a2c');
  fillRect(ctx, x + 3, y + 38, 20, 16, '#6f3a22');
  fillRect(ctx, x + 3, y + 38, 20, 2, '#a35a35');
  fillRect(ctx, x + 8, y + 12, 8, 24, '#2f6b45');
  fillRect(ctx, x + 16, y + 4, 8, 32, '#3f7a4f');
  fillRect(ctx, x + 10, y + 18, 6, 18, '#24583a');
  fillRect(ctx, x + 18, y + 10, 2, 6, '#78b98a');
  fillRect(ctx, x + 9, y + 20, 2, 6, '#78b98a');
  pixel(ctx, x + 22, y + 2, '#4f8f5f');
}

function drawDust(ctx, rng) {
  for (let index = 0; index < 26; index += 1) {
    const x = Math.floor(rng() * SCENE.width);
    const y = 100 + Math.floor(rng() * 330);
    const color = rng() < 0.4 ? 'rgba(255,235,170,0.7)' : 'rgba(255,225,150,0.4)';
    pixel(ctx, x, y, color);
    if (rng() < 0.25) pixel(ctx, x + 1, y - 1, color);
  }
}
