import test from 'node:test';
import assert from 'node:assert/strict';
import {
  TOTAL, createState, beginPlayback, completePlayback, cancelPlayback,
  isLit, countLit, isComplete, filterKnown,
} from '../js/state.js';

test('TOTAL 是 28', () => assert.equal(TOTAL, 28));

test('初始 lit 去重', () => {
  const state = createState({ lit: ['a', 'a', 'b'] });
  assert.deepEqual(state.lit, ['a', 'b']);
});

test('播放中不能再开始', () => {
  const state = beginPlayback(createState(), '宋书涵');
  assert.equal(state.status, 'playing');
  assert.equal(beginPlayback(state, '卢冲'), null);
});

test('完成播放点亮并清空播放状态', () => {
  let state = beginPlayback(createState(), '宋书涵');
  state = completePlayback(state, '宋书涵');
  assert.equal(state.status, 'idle');
  assert.equal(state.playingName, null);
  assert.ok(isLit(state, '宋书涵'));
});

test('姓名不匹配时完成播放是空操作', () => {
  const state = beginPlayback(createState(), '宋书涵');
  assert.equal(completePlayback(state, '卢冲'), state);
});

test('取消播放不点亮', () => {
  let state = beginPlayback(createState(), '宋书涵');
  state = cancelPlayback(state);
  assert.equal(state.status, 'idle');
  assert.equal(countLit(state), 0);
});

test('filterKnown 去重并丢弃未知姓名', () => {
  assert.deepEqual(filterKnown(['a', 'a', 'x', 'b'], ['a', 'b', 'c']), ['a', 'b']);
});

test('28 人点亮即完成', () => {
  const names = Array.from({ length: 28 }, (_, i) => `n${i}`);
  const state = createState({ lit: names });
  assert.equal(countLit(state), 28);
  assert.equal(isComplete(state), true);
});
