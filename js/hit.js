import { CAKE } from './geometry.js';

export function angleOf(x, y, cake = CAKE) {
  const degrees = (Math.atan2(x - cake.cx, cake.cy - y) * 180) / Math.PI;
  return (degrees + 360) % 360;
}

const EPSILON = 1e-6;

export function hitTest(layout, x, y, cake = CAKE) {
  const radius = Math.hypot(x - cake.cx, y - cake.cy);
  if (radius > cake.outerRadius + EPSILON) return null;

  if (radius <= cake.centerRadius + EPSILON) {
    return layout.find((entry) => entry.ring === 'center') ?? null;
  }

  const ring = radius <= cake.middleOuter + EPSILON ? 'middle' : 'outer';
  const angle = angleOf(x, y, cake);

  for (const entry of layout) {
    if (entry.ring !== ring) continue;
    const span = entry.endAngle - entry.startAngle;
    const relative = (((angle - entry.startAngle) % 360) + 360) % 360;
    if (relative < span) return entry;
  }

  return null;
}
