import { buildLayout } from './geometry.js';
import { drawScene } from './scene.js';

async function init() {
  try {
    await Promise.all([
      document.fonts.load('12px Zpix'),
      document.fonts.load('24px Zpix'),
    ]);
    const response = await fetch('./data/people.json');
    if (!response.ok) throw new Error(`people.json ${response.status}`);
    const people = await response.json();
    const layout = buildLayout(people);

    const canvas = document.querySelector('#scene-base');
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    drawScene(ctx, layout, new Set());
  } catch (error) {
    console.error('[birthday] 初始化失败', error);
    document.querySelector('#hint').textContent = '页面加载失败，请刷新重试。';
  }
}

init();
