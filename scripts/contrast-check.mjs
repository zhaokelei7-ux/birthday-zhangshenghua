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
await send('Page.navigate', { url: 'http://127.0.0.1:8000/' });
await wait(1400);
await evaluate(`(async () => {
  const people = await (await fetch('./data/people.json')).json();
  localStorage.setItem('zsh-gold-shop-lit-v1', JSON.stringify(people.map((p) => p.name)));
})()`);
await send('Page.reload');
await wait(2200);
await evaluate(`document.querySelector('#finale-replay').click()`);
await wait(400);

const result = await evaluate(`(() => {
  const style = getComputedStyle(document.querySelector('.finale-content'));
  return {
    background: style.backgroundColor,
    border: style.borderTopWidth,
    padding: style.padding,
    kickerColor: getComputedStyle(document.querySelector('.finale-kicker')).color,
    subColor: getComputedStyle(document.querySelector('.finale-sub')).color,
  };
})()`);
console.log(JSON.stringify(result, null, 2));
ws.close();
