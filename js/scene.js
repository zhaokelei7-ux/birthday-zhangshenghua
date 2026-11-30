import { SCENE, CAKE } from './geometry.js';
import {
  PALETTE,
  createRng,
  hashSeed,
  fillRect,
  pixel,
  line,
  disc,
  ring,
  ditherRect,
  drawPixelText,
} from './pixel.js';

const SHOP_SEED = hashSeed('zsh-gold-shop');

export function drawScene(ctx, layout, litSet) {
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, SCENE.width, SCENE.height);
  drawBackground(ctx);
  // 蛋糕在 Task 6 里叠到背景之上。
}

export function drawEffects() {}

function drawBackground(ctx) {
  const rng = createRng(SHOP_SEED);

  drawWall(ctx);
  drawFloor(ctx, rng);
  drawCarpet(ctx, rng);
  drawBackCounter(ctx);
  drawDisplayCase(ctx, 4, 150);
  drawDisplayCase(ctx, SCENE.width - 44, 150);
  drawLamp(ctx, 36, 58);
  drawLamp(ctx, SCENE.width - 36, 58);
  drawSign(ctx);
  drawForeground(ctx);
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
  const x = 94;
  const y = 98;
  const w = 172;
  const h = 40;

  fillRect(ctx, x + 2, y + 4, w, h, '#24160f');
  fillRect(ctx, x, y, w, h, PALETTE.wood1);
  fillRect(ctx, x, y, w, 5, PALETTE.wood0);
  fillRect(ctx, x, y, w, 1, '#7a5233');
  fillRect(ctx, x, y + h - 3, w, 3, '#2a1a10');

  for (let lx = x + 8; lx < x + w; lx += 28) {
    fillRect(ctx, lx, y + h, 4, 5, PALETTE.wood1);
  }

  drawIngot(ctx, x + 18, y + 24, 14, 7);
  drawIngot(ctx, x + 36, y + 24, 14, 7);
  drawIngot(ctx, x + 27, y + 17, 14, 7);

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

function drawDisplayCase(ctx, x, y) {
  const w = 40;
  const h = 240;
  const glass = x + 3;
  const glassW = w - 6;

  fillRect(ctx, x + 2, y + 3, w, h, '#1a0f0a');
  fillRect(ctx, x, y, w, h, PALETTE.wood1);
  fillRect(ctx, x, y, w, 4, PALETTE.wood0);
  fillRect(ctx, x, y + h - 4, w, 4, PALETTE.wood0);
  fillRect(ctx, x, y, 4, h, PALETTE.wood0);
  fillRect(ctx, x + w - 4, y, 4, h, PALETTE.wood0);

  fillRect(ctx, glass, y + 4, glassW, h - 8, '#1d2b31');
  fillRect(ctx, glass, y + 4, glassW, h - 8, 'rgba(127,215,232,0.16)');

  for (let shelf = 0; shelf < 3; shelf += 1) {
    const shelfY = y + 54 + shelf * 72;
    fillRect(ctx, glass, shelfY, glassW, 3, PALETTE.wood0);
    for (let bar = 0; bar < 3; bar += 1) {
      const bx = glass + 3 + bar * 11;
      drawBar(ctx, bx, shelfY - 6, 8, 5);
    }
    fillRect(ctx, glass + 5, shelfY - 18, 7, 5, '#e8d7b0');
    fillRect(ctx, glass + 6, shelfY - 17, 5, 1, '#8a7452');
    fillRect(ctx, glass + 6, shelfY - 15, 4, 1, '#8a7452');
  }

  line(ctx, glass + 3, y + 18, glass + glassW - 4, y + 62, 'rgba(200,245,255,0.35)', 2);
  line(ctx, glass + 3, y + 22, glass + glassW - 4, y + 66, 'rgba(200,245,255,0.16)', 1);
  line(ctx, glass + 4, y + 186, glass + glassW - 6, y + 226, 'rgba(200,245,255,0.22)', 2);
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
  drawCat(ctx, 20, 438);
  drawPlant(ctx, 314, 414);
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
  ring(ctx, CAKE.cx, CAKE.cy, 134, 136, 'rgba(122,84,24,0.35)');
}
