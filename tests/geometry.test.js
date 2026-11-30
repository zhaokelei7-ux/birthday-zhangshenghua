import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SCENE, CAKE, buildLayout, polar } from '../js/geometry.js';

const people = JSON.parse(
  readFileSync(new URL('../data/people.json', import.meta.url), 'utf8'),
);

test('场景基准尺寸', () => {
  assert.deepEqual(SCENE, { width: 360, height: 480 });
});

test('polar 从正上方顺时针', () => {
  assert.deepEqual(polar(CAKE.cx, CAKE.cy, 112, 0), { x: 180, y: 190 });
  const east = polar(CAKE.cx, CAKE.cy, 100, 90);
  assert.ok(Math.abs(east.x - 280) < 1e-9);
  assert.ok(Math.abs(east.y - CAKE.cy) < 1e-9);
});

test('三层数量与姓名', () => {
  const layout = buildLayout(people);
  assert.equal(layout.length, 28);
  assert.equal(layout.filter((e) => e.ring === 'outer').length, 20);
  assert.equal(layout.filter((e) => e.ring === 'middle').length, 7);
  assert.equal(layout.filter((e) => e.ring === 'center').length, 1);
  assert.equal(layout.find((e) => e.ring === 'center').name, '卢钰涵');
});

test('外圈角度与姓名位置', () => {
  const first = buildLayout(people)[0];
  assert.equal(first.name, '宋书涵');
  assert.equal(first.ring, 'outer');
  assert.equal(first.startAngle, 0);
  assert.equal(first.endAngle, 18);
  assert.equal(first.labelAngle, 9);
  assert.equal(first.labelRadius, 112);
});

test('中圈错开半格', () => {
  const middle = buildLayout(people).filter((e) => e.ring === 'middle');
  assert.equal(middle[0].startAngle, -9);
  assert.ok(Math.abs(middle[0].endAngle - (-9 + 360 / 7)) < 1e-9);
  assert.equal(middle[0].labelRadius, 68);
});

test('人数不对时抛错', () => {
  const broken = structuredClone(people);
  broken.splice(0, 1);
  assert.throws(() => buildLayout(broken), /同学数量/);
});
