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

async function capture(cdp, { width, height, mobile, file, setup, clip }) {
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
  const params = { format: 'png' };
  if (clip) params.clip = clip;
  const shot = await cdp.send('Page.captureScreenshot', params);
  writeFileSync(join(outDir, file), Buffer.from(shot.result.data, 'base64'));
  console.log('wrote', join(outDir, file));
}

const LIT_SETUP = `(async () => {
  const [{ buildLayout }, { drawScene }, people] = await Promise.all([
    import('./js/geometry.js'),
    import('./js/scene.js'),
    fetch('./data/people.json').then((response) => response.json()),
  ]);
  const ctx = document.querySelector('#scene-base').getContext('2d');
  ctx.imageSmoothingEnabled = false;
  drawScene(ctx, buildLayout(people), new Set(['宋书涵', '卢冲', '周慧惠', '姚翔', '金联盟']));
})()`;

const target = await pageTarget();
const cdp = client(target.webSocketDebuggerUrl);
await cdp.send('Page.enable');
await cdp.send('Runtime.enable');
await cdp.send('Network.enable');
await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });

cdp.send('Runtime.evaluate', { expression: '1' });
await cdp.send('Page.navigate', { url: BASE });
await wait(1200);
await cdp.send('Runtime.evaluate', { expression: 'localStorage.clear()' });

await capture(cdp, { width: 1280, height: 900, mobile: false, file: 'desktop.png' });
await capture(cdp, { width: 390, height: 844, mobile: true, file: 'mobile.png' });
await capture(cdp, {
  width: 1280,
  height: 900,
  mobile: false,
  file: 'cake.png',
  clip: { x: 363, y: 280, width: 554, height: 554, scale: 2 },
});
await capture(cdp, {
  width: 390,
  height: 844,
  mobile: true,
  file: 'cake-mobile.png',
  clip: { x: 8, y: 196, width: 374, height: 374, scale: 2 },
});
await capture(cdp, {
  width: 1280,
  height: 900,
  mobile: false,
  file: 'lit.png',
  setup: LIT_SETUP,
});
await capture(cdp, {
  width: 1280,
  height: 900,
  mobile: false,
  file: 'desktop-card.png',
  setup: `document.querySelector('#roster button[data-name="宋书涵"]').click()`,
});
await capture(cdp, {
  width: 390,
  height: 844,
  mobile: true,
  file: 'mobile-card.png',
  setup: `document.querySelector('#roster button[data-name="宋书涵"]').click()`,
});
await capture(cdp, {
  width: 390,
  height: 844,
  mobile: true,
  file: 'after-click.png',
  setup: `document.querySelector('#roster button[data-name="卢冲"]').click(); document.querySelector('#card-close').click()`,
});
await capture(cdp, {
  width: 1280,
  height: 900,
  mobile: false,
  file: 'seed.png',
  setup: `(async () => {
    const people = await (await fetch('./data/people.json')).json();
    localStorage.setItem('zsh-gold-shop-lit-v1', JSON.stringify(people.map((p) => p.name)));
    location.reload();
  })()`,
});
await capture(cdp, {
  width: 1280,
  height: 900,
  mobile: false,
  file: 'finale.png',
  setup: `(async () => {
    document.querySelector('#finale-replay').click();
    await new Promise((resolve) => setTimeout(resolve, 1500));
  })()`,
});

cdp.close();
console.log('done');
