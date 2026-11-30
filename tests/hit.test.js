import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CAKE, buildLayout, polar } from '../js/geometry.js';
import { angleOf, hitTest } from '../js/hit.js';

const people = JSON.parse(
  readFileSync(new URL('../data/people.json', import.meta.url), 'utf8'),
);
const layout = buildLayout(people);
const at = (r, deg) => {
  const p = polar(CAKE.cx, CAKE.cy, r, deg);
  return [p.x, p.y];
};

test('角度 0 在正上方', () => {
  assert.equal(angleOf(CAKE.cx, CAKE.cy - 100), 0);
});

test('中心是班主任', () => {
  assert.equal(hitTest(layout, CAKE.cx, CAKE.cy).name, '卢钰涵');
  assert.equal(hitTest(layout, ...at(44, 37)).name, '卢钰涵');
});

test('外圈按角度命中', () => {
  assert.equal(hitTest(layout, ...at(112, 9)).name, '宋书涵');
  assert.equal(hitTest(layout, ...at(112, 18.1)).name, '卢冲');
  assert.equal(hitTest(layout, ...at(112, 359)).name, '张珊妮');
});

test('中圈命中且跨 0° 环绕正确', () => {
  assert.equal(hitTest(layout, ...at(68, 0)).name, '赵慢慢');
  assert.equal(hitTest(layout, ...at(68, 355)).name, '赵慢慢');
  assert.equal(hitTest(layout, ...at(68, 60)).name, '郑会');
});

test('环边界', () => {
  assert.equal(hitTest(layout, ...at(44.5, 0)).ring, 'middle');
  assert.equal(hitTest(layout, ...at(92.5, 0)).ring, 'outer');
  assert.equal(hitTest(layout, ...at(132.5, 0)), null);
});
