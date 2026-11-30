import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const outDir = process.argv[2] || '.superpowers/sdd/shots';
const BASE = 'http://127.0.0.1:8000/';
const DEBUG = 'http://127.0.0.1:9338';

mkdirSync(outDir, { recursive: true });

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function pageTarget() {
  for (let attempt = 0; attempt < 40; attempt += 1) {
    try {
      const list = await (await fetch(`${DEBUG}/json`)).json();
      const page = list.find((target) => target.type === 'page');
      if (page) return page;
    } catch {
      // Chrome 还没起来
    }
    await wait(250);
  }
  throw new Error('没有找到 Chrome 页面，请先启动远程调试端口 9338');
}

function client(url) {
  const ws = new WebSocket(url);
  let nextId = 0;
  const pending = new Map();
  const ready = new Promise((resolve) => { ws.onopen = resolve; });
  ws.onmessage = (event) => {
    const message = JSON.parse(event.data);
    if (message.id && pending.has(message.id)) {
      pending.get(message.id)(message);
      pending.delete(message.id);
    }
  };
  const send = async (method, params = {}) => {
    await ready;
    const id = ++nextId;
    return new Promise((resolve) => {
      pending.set(id, resolve);
      ws.send(JSON.stringify({ id, method, params }));
    });
  };
  return { send, close: () => ws.close() };
}

async function capture(cdp, { width, height, mobile, file, setup }) {
  await cdp.send('Emulation.setDeviceMetricsOverride', {
    width,
    height,
    deviceScaleFactor: mobile ? 2 : 1,
    mobile,
  });
  await cdp.send('Page.navigate', { url: BASE });
  await wait(2200);
  if (setup) {
    const result = await cdp.send('Runtime.evaluate', {
      expression: setup,
      awaitPromise: true,
      returnByValue: true,
    });
    if (result.result?.exceptionDetails) {
      console.error('setup error:', result.result.exceptionDetails.text);
    }
    await wait(700);
  }
  const shot = await cdp.send('Page.captureScreenshot', { format: 'png' });
  writeFileSync(join(outDir, file), Buffer.from(shot.result.data, 'base64'));
  console.log('wrote', join(outDir, file));
}

const target = await pageTarget();
const cdp = client(target.webSocketDebuggerUrl);
await cdp.send('Page.enable');
await cdp.send('Runtime.enable');

await capture(cdp, { width: 1280, height: 900, mobile: false, file: 'desktop.png' });
await capture(cdp, { width: 390, height: 844, mobile: true, file: 'mobile.png' });

cdp.close();
console.log('done');
