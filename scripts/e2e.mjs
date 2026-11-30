const DEBUG = 'http://127.0.0.1:9338';
const BASE = 'http://127.0.0.1:8000/';
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const list = await (await fetch(`${DEBUG}/json`)).json();
const target = list.find((item) => item.type === 'page');
const ws = new WebSocket(target.webSocketDebuggerUrl);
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
  const result = await send('Runtime.evaluate', {
    expression,
    awaitPromise: true,
    returnByValue: true,
  });
  if (result.result?.exceptionDetails) {
    throw new Error(result.result.exceptionDetails.text);
  }
  return result.result?.result?.value;
};

await send('Page.enable');
await send('Runtime.enable');
await send('Emulation.setDeviceMetricsOverride', {
  width: 390, height: 844, deviceScaleFactor: 2, mobile: true,
});

await send('Page.navigate', { url: BASE });
await wait(1500);
await evaluate('localStorage.clear()');
await send('Page.reload');
await wait(1800);

const before = await evaluate(`document.querySelector('#progress-count').textContent`);

const clicked = await evaluate(`(() => {
  const wrap = document.querySelector('.scene-wrap');
  const rect = wrap.getBoundingClientRect();
  const angle = 9 * Math.PI / 180;
  const lx = 180 + 148 * Math.sin(angle);
  const ly = 300 - 148 * Math.cos(angle);
  wrap.dispatchEvent(new MouseEvent('click', {
    bubbles: true,
    clientX: rect.left + (lx / 360) * rect.width,
    clientY: rect.top + (ly / 480) * rect.height,
  }));
  return true;
})()`);
await wait(600);

const afterClick = await evaluate(`({
  progress: document.querySelector('#progress-count').textContent,
  cardHidden: document.querySelector('#card').hidden,
  title: document.querySelector('#card-title').textContent,
  status: document.querySelector('#card-status').textContent,
})`);

await send('Page.reload');
await wait(1800);
const afterReload = await evaluate(`document.querySelector('#progress-count').textContent`);

const reset = await evaluate(`(() => {
  window.confirm = () => true;
  document.querySelector('#reset-btn').click();
  return true;
})()`);
await wait(400);
const afterReset = await evaluate(`document.querySelector('#progress-count').textContent`);

await evaluate(`(async () => {
  const people = await (await fetch('./data/people.json')).json();
  localStorage.setItem('zsh-gold-shop-lit-v1', JSON.stringify(people.map((person) => person.name)));
})()`);
await send('Page.reload');
await wait(2000);

const fullState = await evaluate(`({
  progress: document.querySelector('#progress-count').textContent,
  finaleHidden: document.querySelector('#finale').hidden,
  replayHidden: document.querySelector('#finale-replay').hidden,
})`);

await evaluate(`document.querySelector('#finale-replay').click()`);
await wait(900);
const opened = await evaluate(`document.querySelector('#finale').hidden`);

await evaluate(`document.querySelector('#finale-close').click()`);
await wait(300);
const closed = await evaluate(`({
  hidden: document.querySelector('#finale').hidden,
  progress: document.querySelector('#progress-count').textContent,
})`);

for (let index = 0; index < 3; index += 1) {
  await evaluate(`document.querySelector('#finale-replay').click()`);
  await wait(250);
  await evaluate(`document.querySelector('#finale-close').click()`);
  await wait(120);
}
const afterReplays = await evaluate(`({
  hidden: document.querySelector('#finale').hidden,
  progress: document.querySelector('#progress-count').textContent,
})`);

console.log(JSON.stringify({
  before, clicked, afterClick, afterReload, reset, afterReset,
  fullState, opened, closed, afterReplays,
}, null, 2));
ws.close();
