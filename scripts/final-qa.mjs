const DEBUG = 'http://127.0.0.1:9338';
const BASE = 'http://127.0.0.1:8000/';
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const list = await (await fetch(`${DEBUG}/json`)).json();
const page = list.find((item) => item.type === 'page');
const ws = new WebSocket(page.webSocketDebuggerUrl);
let nextId = 0;
const pending = new Map();
const exceptions = [];
await new Promise((resolve) => { ws.onopen = resolve; });
ws.onmessage = (event) => {
  const message = JSON.parse(event.data);
  if (message.method === 'Runtime.exceptionThrown') {
    exceptions.push(message.params?.exceptionDetails?.text || 'unknown');
  }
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

await send('Page.enable');
await send('Runtime.enable');
await send('Network.enable');
await send('Network.setCacheDisabled', { cacheDisabled: true });
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
await send('Page.navigate', { url: BASE });
await wait(1600);
await evaluate('localStorage.clear()');
await send('Page.reload');
await wait(2200);

const baseline = await evaluate(`({
  progress: document.querySelector('#progress-count').textContent,
  fontReady: document.fonts.check('12px Zpix'),
  scrollWidth: document.documentElement.scrollWidth,
  innerWidth: window.innerWidth,
  buttons: document.querySelectorAll('#roster button').length,
})`);

await evaluate(`(() => {
  const buttons = [...document.querySelectorAll('#roster button')];
  buttons.forEach((button) => button.click());
  return buttons.length;
})()`);
await wait(1200);

const allLit = await evaluate(`({
  progress: document.querySelector('#progress-count').textContent,
  finaleHidden: document.querySelector('#finale').hidden,
  cardHidden: document.querySelector('#card').hidden,
  replayHidden: document.querySelector('#finale-replay').hidden,
})`);

await evaluate(`document.querySelector('#finale-close').click()`);
await wait(400);
const closed = await evaluate(`({
  finaleHidden: document.querySelector('#finale').hidden,
  progress: document.querySelector('#progress-count').textContent,
})`);

await send('Page.reload');
await wait(2200);
const reloaded = await evaluate(`({
  progress: document.querySelector('#progress-count').textContent,
  finaleHidden: document.querySelector('#finale').hidden,
  replayHidden: document.querySelector('#finale-replay').hidden,
})`);

await evaluate(`(() => { window.confirm = () => true; document.querySelector('#reset-btn').click(); })()`);
await wait(400);
const reset = await evaluate(`({
  progress: document.querySelector('#progress-count').textContent,
  finaleHidden: document.querySelector('#finale').hidden,
})`);

console.log(JSON.stringify({ baseline, allLit, closed, reloaded, reset, exceptions }, null, 2));
ws.close();
