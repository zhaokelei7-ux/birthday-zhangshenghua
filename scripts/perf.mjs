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
await send('Page.navigate', { url: 'http://127.0.0.1:8000/' });
await wait(2200);

const result = await evaluate(`(async () => {
  const [{ buildLayout }, { drawScene }, people] = await Promise.all([
    import('./js/geometry.js'),
    import('./js/scene.js'),
    fetch('./data/people.json').then((response) => response.json()),
  ]);
  const layout = buildLayout(people);
  const ctx = document.querySelector('#scene-base').getContext('2d');
  ctx.imageSmoothingEnabled = false;
  const lit = new Set(people.slice(0, 10).map((person) => person.name));
  const times = [];
  for (let index = 0; index < 7; index += 1) {
    const start = performance.now();
    drawScene(ctx, layout, lit);
    times.push(performance.now() - start);
  }
  const sorted = [...times].sort((a, b) => a - b);
  return { times, median: sorted[Math.floor(sorted.length / 2)] };
})()`);

console.log(JSON.stringify(result, null, 2));
ws.close();
