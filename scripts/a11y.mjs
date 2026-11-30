import { mkdirSync, writeFileSync } from 'node:fs';

const DEBUG = 'http://127.0.0.1:9338';
const BASE = 'http://127.0.0.1:8000/';
const outDir = '.superpowers/sdd/shots';
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
mkdirSync(outDir, { recursive: true });

const list = await (await fetch(`${DEBUG}/json`)).json();
const page = list.find((item) => item.type === 'page');
const ws = new WebSocket(page.webSocketDebuggerUrl);
let nextId = 0;
const pending = new Map();
await new Promise((resolve) => { ws.onopen = resolve; });
ws.onmessage = (event) => {
  const message = JSON.parse(event.data);
  if (message.id && pending.has(message.id)) {
    pending.get(message.id)(message);
    pending.delete(message.id);
  }
};
const send = (method, params = {}) => {
  const id = ++nextId;
  return new Promise((resolve) => {
    pending.set(id, resolve);
    ws.send(JSON.stringify({ id, method, params }));
  });
};
const evaluate = async (expression) => {
  const result = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
  if (result.result?.exceptionDetails) throw new Error(result.result.exceptionDetails.text);
  return result.result?.result?.value;
};
const screenshot = async (file) => {
  const shot = await send('Page.captureScreenshot', { format: 'png' });
  writeFileSync(`${outDir}/${file}`, Buffer.from(shot.result.data, 'base64'));
};

await send('Page.enable');
await send('Runtime.enable');
await send('Network.enable');
await send('Network.setCacheDisabled', { cacheDisabled: true });
await send('Emulation.setDeviceMetricsOverride', {
  width: 375, height: 667, deviceScaleFactor: 2, mobile: true,
});
await send('Emulation.setEmulatedMedia', { features: [] });

await send('Page.navigate', { url: BASE });
await wait(1500);
await evaluate('localStorage.clear()');
await send('Page.reload');
await wait(2000);

await evaluate(`document.querySelector('.roster-panel').open = true`);
const layoutCheck = await evaluate(`({
  scrollWidth: document.documentElement.scrollWidth,
  innerWidth: window.innerWidth,
  minButtonHeight: Math.min(...[...document.querySelectorAll('#roster button')].map((b) => b.getBoundingClientRect().height)),
  buttons: document.querySelectorAll('#roster button').length,
})`);
await screenshot('mobile-375.png');

await evaluate(`document.querySelector('#roster button').focus()`);
await send('Input.dispatchKeyEvent', { type: 'rawKeyDown', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13, nativeVirtualKeyCode: 13 });
await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13, nativeVirtualKeyCode: 13 });
await wait(500);
const keyboardCard = await evaluate(`({
  hidden: document.querySelector('#card').hidden,
  active: document.activeElement.id,
  title: document.querySelector('#card-title').textContent,
  focusedName: document.activeElement?.dataset?.name || '',
})`);

await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
await wait(300);
const escapeClosed = await evaluate(`document.querySelector('#card').hidden`);

await send('Emulation.setEmulatedMedia', {
  features: [{ name: 'prefers-reduced-motion', value: 'reduce' }],
});
await send('Page.reload');
await wait(2000);

const reduced = await evaluate(`({
  matches: matchMedia('(prefers-reduced-motion: reduce)').matches,
  finaleCanvasDisplay: getComputedStyle(document.querySelector('#finale-canvas')).display,
})`);
await evaluate(`(async () => {
  const people = await (await fetch('./data/people.json')).json();
  localStorage.setItem('zsh-gold-shop-lit-v1', JSON.stringify(people.map((p) => p.name)));
})()`);
await send('Page.reload');
await wait(2000);
await evaluate(`document.querySelector('#finale-replay').click()`);
await wait(500);
const reducedFinale = await evaluate(`({
  hidden: document.querySelector('#finale').hidden,
  canvasDisplay: getComputedStyle(document.querySelector('#finale-canvas')).display,
  titleVisible: document.querySelector('#finale h2').textContent,
})`);
await screenshot('reduced.png');

console.log(JSON.stringify({ layoutCheck, keyboardCard, escapeClosed, reduced, reducedFinale }, null, 2));
ws.close();
