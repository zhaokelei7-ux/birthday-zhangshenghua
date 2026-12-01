export const PALETTE = {
  wall0: '#1a1116',
  wall1: '#2b1a1d',
  wood0: '#5a3a24',
  wood1: '#3d2718',
  goldLight: '#ffe9a8',
  gold: '#f5c542',
  goldDark: '#b8862b',
  goldShadow: '#7a5418',
  bronze: '#6b4a2a',
  bronzeDark: '#4a3018',
  tile0: '#3a2320',
  tile1: '#4a2c26',
  carpet: '#7a1f2b',
  glass: '#7fd7e8',
  ink: '#fff3d0',
  inkDim: '#c9ae7c',
};

export const GEMS = {
  冲刺队: '#e05a6b',
  战神队: '#f0a03c',
  超越队: '#4fb98a',
  力量队: '#5b8fe0',
  志工团: '#e39ab5',
  班主任: '#ffe9a8',
};

export function teamColor(team) {
  return GEMS[team] || PALETTE.goldLight;
}

export function hashSeed(text) {
  let hash = 2166136261 >>> 0;
  for (const char of String(text)) {
    hash ^= char.codePointAt(0);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export function createRng(seed) {
  let state = seed >>> 0;
  return function random() {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function fillRect(ctx, x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

export function pixel(ctx, x, y, color) {
  fillRect(ctx, x, y, 1, 1, color);
}

export function line(ctx, x0, y0, x1, y1, color, thickness = 1) {
  let x = Math.round(x0);
  let y = Math.round(y0);
  const endX = Math.round(x1);
  const endY = Math.round(y1);
  const dx = Math.abs(endX - x);
  const dy = Math.abs(endY - y);
  const stepX = x < endX ? 1 : -1;
  const stepY = y < endY ? 1 : -1;
  let error = dx - dy;
  const offset = Math.floor(thickness / 2);

  ctx.fillStyle = color;
  for (;;) {
    ctx.fillRect(x - offset, y - offset, thickness, thickness);
    if (x === endX && y === endY) break;
    const doubled = 2 * error;
    if (doubled > -dy) {
      error -= dy;
      x += stepX;
    }
    if (doubled < dx) {
      error += dx;
      y += stepY;
    }
  }
}

export function disc(ctx, cx, cy, r, color) {
  const centerX = Math.round(cx);
  const centerY = Math.round(cy);
  const radius = Math.round(r);
  ctx.fillStyle = color;
  for (let dy = -radius; dy <= radius; dy += 1) {
    const dx = Math.floor(Math.sqrt(Math.max(0, radius * radius - dy * dy)));
    ctx.fillRect(centerX - dx, centerY + dy, dx * 2 + 1, 1);
  }
}

export function ring(ctx, cx, cy, innerR, outerR, color) {
  const centerX = Math.round(cx);
  const centerY = Math.round(cy);
  const inner = Math.round(innerR);
  const outer = Math.round(outerR);
  ctx.fillStyle = color;
  for (let dy = -outer; dy <= outer; dy += 1) {
    const outerDx = Math.floor(Math.sqrt(Math.max(0, outer * outer - dy * dy)));
    if (Math.abs(dy) < inner) {
      const innerDx = Math.floor(Math.sqrt(Math.max(0, inner * inner - dy * dy)));
      ctx.fillRect(centerX - outerDx, centerY + dy, outerDx - innerDx + 1, 1);
      ctx.fillRect(centerX + innerDx, centerY + dy, outerDx - innerDx + 1, 1);
    } else {
      ctx.fillRect(centerX - outerDx, centerY + dy, outerDx * 2 + 1, 1);
    }
  }
}

export function ditherRect(ctx, x, y, w, h, color, density, rng) {
  ctx.fillStyle = color;
  for (let yy = 0; yy < h; yy += 1) {
    for (let xx = 0; xx < w; xx += 1) {
      if (rng() < density) ctx.fillRect(Math.round(x) + xx, Math.round(y) + yy, 1, 1);
    }
  }
}

const textCache = new Map();

export function clearTextCache() {
  textCache.clear();
}

export function drawPixelText(ctx, text, x, y, opts = {}) {
  const {
    size = 12,
    color = PALETTE.ink,
    align = 'center',
    baseline = 'middle',
  } = opts;
  const key = `${text}|${size}|${color}`;
  let entry = textCache.get(key);

  if (!entry) {
    const scale = 2;
    const renderSize = size * scale;
    const measureCanvas = document.createElement('canvas');
    const measure = measureCanvas.getContext('2d');
    const family = 'Zpix, "PingFang SC", "Microsoft YaHei", sans-serif';
    measure.font = `${renderSize}px ${family}`;
    const width = Math.max(1, Math.ceil(measure.measureText(text).width));

    const highCanvas = document.createElement('canvas');
    highCanvas.width = width + 2 * scale;
    highCanvas.height = renderSize + 4 * scale;
    const high = highCanvas.getContext('2d');
    high.font = `${renderSize}px ${family}`;
    high.textBaseline = 'top';
    high.fillStyle = color;
    high.fillText(text, scale, 2 * scale);
    const image = high.getImageData(0, 0, highCanvas.width, highCanvas.height);
    const data = image.data;
    for (let index = 3; index < data.length; index += 4) {
      data[index] = data[index] > 128 ? 255 : 0;
    }
    high.putImageData(image, 0, 0);

    const canvas = document.createElement('canvas');
    canvas.width = width + 2;
    canvas.height = size + 4;
    const off = canvas.getContext('2d');
    off.imageSmoothingEnabled = true;
    off.drawImage(highCanvas, 0, 0, canvas.width, canvas.height);

    entry = { canvas, width: canvas.width, height: canvas.height };
    textCache.set(key, entry);
  }

  let dx = Math.round(x - entry.width / 2);
  if (align === 'left') dx = Math.round(x);
  else if (align === 'right') dx = Math.round(x - entry.width);

  let dy = Math.round(y - entry.height / 2);
  if (baseline === 'top') dy = Math.round(y);
  else if (baseline === 'bottom') dy = Math.round(y - entry.height);

  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(entry.canvas, dx, dy);
}
