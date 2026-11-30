const list = await (await fetch('http://127.0.0.1:9338/json')).json();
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
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

await send('Page.enable');
await send('Runtime.enable');
await send('Network.enable');
await send('Network.setCacheDisabled', { cacheDisabled: true });
await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
await send('Emulation.setFocusEmulationEnabled', { enabled: true });

await send('Page.navigate', { url: 'http://127.0.0.1:8000/' });
await wait(1400);
await evaluate('localStorage.clear()');
await send('Page.reload');
await wait(2200);

await evaluate(`(() => {
  document.querySelector('.roster-panel').open = true;
  window.__focusEvents = 0;
  document.addEventListener('focusin', () => { window.__focusEvents += 1; });
  document.activeElement.blur();
  document.querySelector('#roster button').focus();
})()`);
await wait(300);
const focusArcAlpha = await evaluate(`(() => {
  const ctx = document.querySelector('#scene-fx').getContext('2d');
  const data = ctx.getImageData(0, 0, 360, 480).data;
  let count = 0;
  for (let i = 3; i < data.length; i += 4) if (data[i] > 0) count += 1;
  return {
    arc: ctx.getImageData(205, 141, 1, 1).data[3],
    arcNear: ctx.getImageData(200, 141, 12, 1).data.join(','),
    active: document.activeElement?.dataset?.name || document.activeElement?.tagName,
    reduced: matchMedia('(prefers-reduced-motion: reduce)').matches,
    fxPixels: count,
    focusEvents: window.__focusEvents,
    hasFocusHandler: !!document.querySelector('#roster button').onfocus,
  };
})()`);

await evaluate(`(async () => {
  const people = await (await fetch('./data/people.json')).json();
  localStorage.setItem('zsh-gold-shop-lit-v1', JSON.stringify(people.slice(0, 5).map((p) => p.name)));
})()`);
await send('Page.reload');
await wait(2200);
const flameBeforeReset = await evaluate(`(() => {
  const ctx = document.querySelector('#scene-fx').getContext('2d');
  return ctx.getImageData(188, 131, 1, 1).data[3];
})()`);

await evaluate(`(() => { window.confirm = () => true; document.querySelector('#reset-btn').click(); })()`);
await wait(400);
const flameAfterReset = await evaluate(`(() => {
  const ctx = document.querySelector('#scene-fx').getContext('2d');
  return ctx.getImageData(188, 131, 1, 1).data[3];
})()`);

const manual = await evaluate(`(async () => {
  const [{ buildLayout }, { drawReducedEffects }, people] = await Promise.all([
    import('./js/geometry.js'),
    import('./js/scene.js'),
    fetch('./data/people.json').then((r) => r.json()),
  ]);
  const ctx = document.querySelector('#scene-fx').getContext('2d');
  drawReducedEffects(ctx, buildLayout(people), '宋书涵');
  return ctx.getImageData(205, 141, 1, 1).data[3];
})()`);

console.log(JSON.stringify({ focusArcAlpha, manual, flameBeforeReset, flameAfterReset }, null, 2));
ws.close();
