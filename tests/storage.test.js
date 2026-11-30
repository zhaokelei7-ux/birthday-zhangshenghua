import test from 'node:test';
import assert from 'node:assert/strict';
import { LIT_KEY, loadLit, saveLit, clearLit } from '../js/storage.js';

function memoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };
}

test('键名固定', () => assert.equal(LIT_KEY, 'zsh-gold-shop-lit-v1'));

test('保存后可读回', () => {
  const storage = memoryStorage();
  saveLit(storage, ['宋书涵']);
  assert.deepEqual(loadLit(storage), ['宋书涵']);
});

test('坏 JSON、非数组、非字符串项都安全降级', () => {
  const storage = memoryStorage();
  storage.setItem(LIT_KEY, '{oops');
  assert.deepEqual(loadLit(storage), []);
  storage.setItem(LIT_KEY, '{"a":1}');
  assert.deepEqual(loadLit(storage), []);
  storage.setItem(LIT_KEY, '["a",1,null,"b"]');
  assert.deepEqual(loadLit(storage), ['a', 'b']);
});

test('清除后为空', () => {
  const storage = memoryStorage();
  saveLit(storage, ['宋书涵']);
  clearLit(storage);
  assert.deepEqual(loadLit(storage), []);
});

test('storage 为 null 时不报错', () => {
  assert.deepEqual(loadLit(null), []);
  assert.doesNotThrow(() => saveLit(null, ['a']));
  assert.doesNotThrow(() => clearLit(null));
});
