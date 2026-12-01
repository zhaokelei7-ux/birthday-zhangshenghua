import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const people = JSON.parse(
  readFileSync(new URL('../data/people.json', import.meta.url), 'utf8'),
);
const names = people.map((p) => p.name);
const TEAMS = ['冲刺队', '战神队', '超越队', '力量队'];

test('共 28 人，姓名唯一', () => {
  assert.equal(people.length, 28);
  assert.equal(new Set(names).size, 28);
});

test('寿星不在名单，叶智睿与周美琪在名单', () => {
  assert.ok(!names.includes('章圣花'));
  assert.ok(names.includes('叶智睿'));
  assert.ok(names.includes('周美琪'));
});

test('分组数量 20/7/1，每队 5 人', () => {
  const count = (fn) => people.filter(fn).length;
  assert.equal(count((p) => p.group === 'classmate'), 20);
  assert.equal(count((p) => p.group === 'volunteer'), 7);
  assert.equal(count((p) => p.group === 'teacher'), 1);
  for (const team of TEAMS) {
    assert.equal(count((p) => p.group === 'classmate' && p.team === team), 5);
  }
});

test('数组顺序为外圈 20、志工 7、班主任 1', () => {
  assert.ok(people.slice(0, 20).every((p) => p.group === 'classmate'));
  assert.ok(people.slice(20, 27).every((p) => p.group === 'volunteer'));
  assert.equal(people[27].group, 'teacher');
  assert.deepEqual([...new Set(people.slice(0, 20).map((p) => p.team))], TEAMS);
});

test('祝福文案 8–300 字且提到圣花', () => {
  for (const person of people) {
    const text = person.blessing.trim();
    assert.ok(text.length >= 8 && text.length <= 300, `${person.name} 长度 ${text.length}`);
    assert.ok(text.includes('圣花') || text.includes('花姐'), `${person.name} 未提到寿星`);
  }
});
