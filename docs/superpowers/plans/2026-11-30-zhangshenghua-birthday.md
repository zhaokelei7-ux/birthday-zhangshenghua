# 章圣花的生日祝福 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 做一个可本地预览的单页生日祝福：黄金像素风金店里，28 个扇区的三层金蛋糕，点击姓名即点亮并显示祝福，全部点亮后下金币雨 + 放烟花。

**Architecture:** 纯静态 HTML/CSS/原生 ES Modules，无构建步骤、无运行时依赖。场景与蛋糕用双层低分辨率 canvas 绘制（360×480 逻辑像素，最近邻放大），页面 UI 用 DOM。几何、命中、状态、存储是纯函数模块，用 Node 内置测试框架覆盖；音频模块先留空，之后补录音可直接接入。

**Tech Stack:** HTML5、CSS3、原生 ES Modules、Canvas 2D、Node.js（仅测试）、Python 3.13（音频脚本，本阶段不跑）、Chrome CDP（截图验收）。

**Spec:** `docs/superpowers/specs/2026-11-30-zhangshenghua-birthday-design.md`

## Global Constraints

- 项目根目录：`E:\claude code\项目\章圣花的生日祝福`。
- 寿星章圣花不占扇区。28 人 = 同学 20（冲刺 / 战神 / 超越 / 力量各 5）+ 志工 7 + 班主任 1。章圣花原来的超越队位置由周美琪补上；叶智睿、周美琪都在名单里。
- 本阶段无录音：`data/audio-manifest.json` 为 `{}`，点击直接点亮并显示祝福。不出现「语音暂缺 / 待补录」字样。
- 场景基准分辨率 `360×480`，CSS 显示宽度 `min(100%, 720px)`，`image-rendering: pixelated`；所有绘制落在整数逻辑像素上。
- 像素风硬规则：不用渐变、不用 `shadowBlur`、不用抗锯齿曲线；圆/环/扇区用逐像素或整数矩形绘制。
- 调色板：墙面 `#1a1116` / `#2b1a1d`，木色 `#5a3a24` / `#3d2718`，亮金 `#ffe9a8`、中金 `#f5c542`、暗金 `#b8862b`、金阴影 `#7a5418`，未点亮铜色 `#6b4a2a` / `#4a3018`，地砖 `#3a2320` / `#4a2c26`，红毯 `#7a1f2b`，玻璃 `#7fd7e8`，文字 `#fff3d0` / `#ffd76a`。
- 宝石色：冲刺 `#e05a6b`、战神 `#f0a03c`、超越 `#4fb98a`、力量 `#5b8fe0`、志工 `#e39ab5`、班主任 `#ffe9a8`。
- 像素字体打包 Zpix（`assets/fonts/zpix.woff2`，个人项目免费），界面兜底 `system-ui, "PingFang SC", "Microsoft YaHei", sans-serif`。Zpix 只用于标题、进度、按钮、姓名等短文本；祝福正文用系统字体 16px / 1.9 行高。
- `localStorage` 键：`zsh-gold-shop-lit-v1`。
- 页面加 `<meta name="robots" content="noindex, nofollow">`；全部资源用相对路径 `./`。
- 不推 GitHub、不部署。只做本地 git 提交。
- Python 命令：`/d/miniconda/envs/finpy/python.exe`。
- 手机 375px 宽无横向滚动；名单按钮不小于 44×44px；尊重 `prefers-reduced-motion`。
- 祝福文案：8–300 字，必须提到「章圣花」，真诚通用，不编造具体共同经历。

## Review Focus

- **扇区交界与缩放后的点击**：CSS 把 360×480 拉伸到任意宽度后，指针坐标必须先换算回逻辑坐标再判定；环边界（r=44 / 92 / 132）与角度边界（0°、18°、跨 360°）都不能点错人。Task 2 的 hit 测试固定边界；Task 7 的指针换算用 `SCENE` 常量；Task 9 在 375px 真机尺寸下复验。
- **名单变动后的旧进度**：localStorage 里可能残留不在当前名单的姓名。`filterKnown` 必须去重并丢弃未知姓名，进度不能超过 28。Task 3 测试，Task 7 初始化时调用。
- **第 28 个点亮只触发一次终局**：关闭终局、重置、刷新都不能重复弹终局；已全亮时只能手动「再看一次金币雨」。Task 8 用脚本点满 28 人验证。
- **像素字体加载失败**：`@font-face` 加载失败或字体未就绪时，标题/姓名不能溢出或变成方框。Task 4 写兜底字体栈，Task 10 在 `document.fonts` 未命中时截图检查。
- **手机竖屏与减动效**：375×667 下不能横向滚动、蛋糕姓名不能互相压住；`prefers-reduced-motion: reduce` 时关闭闪烁/金粉/金币雨，终局文字仍然可读。Task 9 验证。

---

### Task 1: 项目骨架、28 人数据、数据测试

**Files:**
- Create: `.gitignore`
- Create: `package.json`
- Create: `data/people.json`
- Create: `data/audio-manifest.json`
- Create: `tests/data.test.js`
- Create: `README.md`（最小说明，Task 10 补全）

**Interfaces:**
- Produces: `data/people.json` — 28 个对象的数组，字段 `name: string`、`group: "classmate"|"volunteer"|"teacher"`、`team: string`、`blessing: string`。数组顺序即蛋糕排布顺序：前 20 位同学按冲刺→战神→超越→力量，中圈 7 位志工，最后 1 位班主任。
- Produces: `npm test` → `node --test "tests/**/*.test.js"`。

- [ ] **Step 1: 初始化仓库与骨架**

```bash
cd "E:/claude code/项目/章圣花的生日祝福"
git init -b main
```

`.gitignore` 内容：

```
audio-src/
node_modules/
__pycache__/
*.pyc
.venv/
.superpowers/
.DS_Store
Thumbs.db
```

`package.json` 内容：

```json
{
  "name": "zhangshenghua-birthday",
  "version": "1.0.0",
  "private": true,
  "type": "module",
  "scripts": {
    "test": "node --test \"tests/**/*.test.js\""
  }
}
```

`README.md` 先写最小内容：项目名「章圣花的生日祝福」、一句话说明、本地预览命令 `/d/miniconda/envs/finpy/python.exe -m http.server 8000`。Task 10 再补全。

- [ ] **Step 2: 先写数据测试（会失败）**

`tests/data.test.js`：

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const people = JSON.parse(
  readFileSync(new URL('../data/people.json', import.meta.url), 'utf8'),
);
const names = people.map((p) => p.name);
const TEAMS = ['冲刺队', '战神队', '超越队', '力量队'];

test('共 28 人，姓名唯一', () => {
  assert.equal(people.length, 28);
  assert.equal(new Set(names).size, 28);
});

test('寿星不在名单，叶智睿与周美琪在名单', () => {
  assert.ok(!names.includes('章圣花'));
  assert.ok(names.includes('叶智睿'));
  assert.ok(names.includes('周美琪'));
});

test('分组数量 20/7/1，每队 5 人', () => {
  const count = (fn) => people.filter(fn).length;
  assert.equal(count((p) => p.group === 'classmate'), 20);
  assert.equal(count((p) => p.group === 'volunteer'), 7);
  assert.equal(count((p) => p.group === 'teacher'), 1);
  for (const team of TEAMS) {
    assert.equal(count((p) => p.group === 'classmate' && p.team === team), 5);
  }
});

test('数组顺序为外圈 20、志工 7、班主任 1', () => {
  assert.ok(people.slice(0, 20).every((p) => p.group === 'classmate'));
  assert.ok(people.slice(20, 27).every((p) => p.group === 'volunteer'));
  assert.equal(people[27].group, 'teacher');
  assert.deepEqual([...new Set(people.slice(0, 20).map((p) => p.team))], TEAMS);
});

test('祝福文案 8–300 字且提到章圣花', () => {
  for (const person of people) {
    const text = person.blessing.trim();
    assert.ok(text.length >= 8 && text.length <= 300, `${person.name} 长度 ${text.length}`);
    assert.ok(text.includes('章圣花'), `${person.name} 未提到寿星`);
  }
});
```

- [ ] **Step 3: 运行测试确认失败**

Run: `npm test`
Expected: FAIL，`ENOENT: no such file or directory ... data/people.json`

- [ ] **Step 4: 写 28 人数据**

按下面的名单和顺序写 `data/people.json`。每人写一条 12–40 字的占位祝福：必须出现「章圣花」，使用不同的祝愿（平安、健康、开心、工作顺利、心想事成、被偏爱、旅行、财运、少烦恼、常相聚等），不要写具体共同经历。

| 顺序 | 姓名 | group | team |
|---|---|---|---|
| 1 | 宋书涵 | classmate | 冲刺队 |
| 2 | 卢冲 | classmate | 冲刺队 |
| 3 | 周慧惠 | classmate | 冲刺队 |
| 4 | 姚翔 | classmate | 冲刺队 |
| 5 | 金联盟 | classmate | 冲刺队 |
| 6 | 姚蓬杰 | classmate | 战神队 |
| 7 | 张慧峰 | classmate | 战神队 |
| 8 | 冯伟 | classmate | 战神队 |
| 9 | 欧阳玲玲 | classmate | 战神队 |
| 10 | 樊佳 | classmate | 战神队 |
| 11 | 赵柯雷 | classmate | 超越队 |
| 12 | 顾桢 | classmate | 超越队 |
| 13 | 周美琪 | classmate | 超越队 |
| 14 | 孙中旺 | classmate | 超越队 |
| 15 | 王玉国 | classmate | 超越队 |
| 16 | 邓可 | classmate | 力量队 |
| 17 | 叶智睿 | classmate | 力量队 |
| 18 | 唐文瀚 | classmate | 力量队 |
| 19 | 黄崇珂 | classmate | 力量队 |
| 20 | 张珊妮 | classmate | 力量队 |
| 21 | 赵慢慢 | volunteer | 志工团 |
| 22 | 郑会 | volunteer | 志工团 |
| 23 | 彭文 | volunteer | 志工团 |
| 24 | 高大保 | volunteer | 志工团 |
| 25 | 金慧 | volunteer | 志工团 |
| 26 | 黄美娟 | volunteer | 志工团 |
| 27 | 金文权 | volunteer | 志工团 |
| 28 | 卢钰涵 | teacher | 班主任 |

`data/audio-manifest.json` 写 `{}`。

- [ ] **Step 5: 运行测试确认通过**

Run: `npm test`
Expected: PASS，5 个测试全部通过。

- [ ] **Step 6: 提交**

```bash
git add .gitignore package.json data tests README.md
git commit -m "chore: scaffold project with 28-person roster"
```

---

### Task 2: 蛋糕几何与点击命中

**Files:**
- Create: `js/geometry.js`
- Create: `js/hit.js`
- Test: `tests/geometry.test.js`
- Test: `tests/hit.test.js`

**Interfaces:**
- Produces `js/geometry.js`:

```js
export const SCENE = { width: 360, height: 480 };
export const CAKE = { cx: 180, cy: 302, centerRadius: 44, middleOuter: 92, outerRadius: 132 };
export const RING_COUNTS = { outer: 20, middle: 7, center: 1 };
export const TEAM_ORDER = ['冲刺队', '战神队', '超越队', '力量队'];

// 角度 0° 在正上方，顺时针增加。
export function polar(cx, cy, r, angleDeg) // -> { x: number, y: number }

// Entry = { name, group, team, blessing, ring, index, startAngle, endAngle, labelAngle, labelRadius }
export function buildLayout(people) // -> Entry[]，外圈 20 + 中圈 7 + 中心 1
```

- Produces `js/hit.js`:

```js
export function angleOf(x, y, cake = CAKE) // -> 0..360，0° 正上方
export function hitTest(layout, x, y, cake = CAKE) // -> Entry | null
```

- 环边界：`r <= 44` 中心；`44 < r <= 92` 中圈；`92 < r <= 132` 外圈；`r > 132` 返回 `null`。
- 外圈：第 i 块 `startAngle = i * 18`，`endAngle = start + 18`，`labelAngle = start + 9`，`labelRadius = 112`。
- 中圈：第 i 块 `startAngle = -9 + i * (360 / 7)`，`endAngle = start + 360 / 7`，`labelAngle = start + 180 / 7`，`labelRadius = 68`。
- 中心：`startAngle = 0`，`endAngle = 360`，`labelAngle = 0`，`labelRadius = 0`。

- [ ] **Step 1: 写几何与命中测试（会失败）**

`tests/geometry.test.js`：

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SCENE, CAKE, buildLayout, polar } from '../js/geometry.js';

const people = JSON.parse(
  readFileSync(new URL('../data/people.json', import.meta.url), 'utf8'),
);

test('场景基准尺寸', () => {
  assert.deepEqual(SCENE, { width: 360, height: 480 });
});

test('polar 从正上方顺时针', () => {
  assert.deepEqual(polar(CAKE.cx, CAKE.cy, 112, 0), { x: 180, y: 190 });
  const east = polar(CAKE.cx, CAKE.cy, 100, 90);
  assert.ok(Math.abs(east.x - 280) < 1e-9);
  assert.ok(Math.abs(east.y - CAKE.cy) < 1e-9);
});

test('三层数量与姓名', () => {
  const layout = buildLayout(people);
  assert.equal(layout.length, 28);
  assert.equal(layout.filter((e) => e.ring === 'outer').length, 20);
  assert.equal(layout.filter((e) => e.ring === 'middle').length, 7);
  assert.equal(layout.filter((e) => e.ring === 'center').length, 1);
  assert.equal(layout.find((e) => e.ring === 'center').name, '卢钰涵');
});

test('外圈角度与姓名位置', () => {
  const first = buildLayout(people)[0];
  assert.equal(first.name, '宋书涵');
  assert.equal(first.ring, 'outer');
  assert.equal(first.startAngle, 0);
  assert.equal(first.endAngle, 18);
  assert.equal(first.labelAngle, 9);
  assert.equal(first.labelRadius, 112);
});

test('中圈错开半格', () => {
  const middle = buildLayout(people).filter((e) => e.ring === 'middle');
  assert.equal(middle[0].startAngle, -9);
  assert.ok(Math.abs(middle[0].endAngle - (-9 + 360 / 7)) < 1e-9);
  assert.equal(middle[0].labelRadius, 68);
});

test('人数不对时抛错', () => {
  const broken = structuredClone(people);
  broken.splice(0, 1);
  assert.throws(() => buildLayout(broken), /同学数量/);
});
```

`tests/hit.test.js`：

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CAKE, buildLayout, polar } from '../js/geometry.js';
import { angleOf, hitTest } from '../js/hit.js';

const people = JSON.parse(
  readFileSync(new URL('../data/people.json', import.meta.url), 'utf8'),
);
const layout = buildLayout(people);
const at = (r, deg) => {
  const p = polar(CAKE.cx, CAKE.cy, r, deg);
  return [p.x, p.y];
};

test('角度 0 在正上方', () => {
  assert.equal(angleOf(CAKE.cx, CAKE.cy - 100), 0);
});

test('中心是班主任', () => {
  assert.equal(hitTest(layout, CAKE.cx, CAKE.cy).name, '卢钰涵');
  assert.equal(hitTest(layout, ...at(44, 37)).name, '卢钰涵');
});

test('外圈按角度命中', () => {
  assert.equal(hitTest(layout, ...at(112, 9)).name, '宋书涵');
  assert.equal(hitTest(layout, ...at(112, 18.1)).name, '卢冲');
  assert.equal(hitTest(layout, ...at(112, 359)).name, '张珊妮');
});

test('中圈命中且跨 0° 环绕正确', () => {
  assert.equal(hitTest(layout, ...at(68, 0)).name, '赵慢慢');
  assert.equal(hitTest(layout, ...at(68, 355)).name, '赵慢慢');
  assert.equal(hitTest(layout, ...at(68, 60)).name, '郑会');
});

test('环边界', () => {
  assert.equal(hitTest(layout, ...at(44.5, 0)).ring, 'middle');
  assert.equal(hitTest(layout, ...at(92.5, 0)).ring, 'outer');
  assert.equal(hitTest(layout, ...at(132.5, 0)), null);
});
```

- [ ] **Step 2: 运行测试确认失败**

Run: `npm test`
Expected: FAIL，`Cannot find module '../js/geometry.js'`

- [ ] **Step 3: 实现 geometry.js 与 hit.js**

`buildLayout` 先按 `group` 过滤：同学必须 20、志工必须 7、班主任必须 1，每队必须 5；不满足时抛错，错误信息带「同学数量」「志工数量」「班主任数量」或「应有 5 位同学」。按上面的角度规则生成 Entry，把 `name/group/team/blessing` 原样展开进 Entry。

`hitTest`：先算 `dx = x - cake.cx`、`dy = y - cake.cy`、`r = Math.hypot(dx, dy)`；按环边界找候选；中心直接返回中心 Entry；角度用 `angleOf`；角度包含判断用「相对起点取模 360 后小于跨度」，这样 `startAngle` 为负也能正确环绕。

- [ ] **Step 4: 运行测试确认通过**

Run: `npm test`
Expected: PASS，data + geometry + hit 全部通过。

- [ ] **Step 5: 提交**

```bash
git add js/geometry.js js/hit.js tests/geometry.test.js tests/hit.test.js
git commit -m "feat: add cake geometry and hit testing"
```

---

### Task 3: 状态机、存储、音频播放器

**Files:**
- Create: `js/state.js`
- Create: `js/storage.js`
- Create: `js/audio.js`
- Test: `tests/state.test.js`
- Test: `tests/storage.test.js`

**Interfaces:**
- `js/state.js`：

```js
export const TOTAL = 28;
export function createState({ lit = [], missingAudio = [] } = {})
export function beginPlayback(state, name) // 播放中返回 null
export function completePlayback(state, name, { missingAudio = false } = {})
export function cancelPlayback(state)
export function isLit(state, name) // -> boolean
export function countLit(state) // -> number
export function isComplete(state) // -> boolean
export function filterKnown(lit, names) // -> string[]，去重并丢弃未知姓名
```

- `js/storage.js`：

```js
export const LIT_KEY = 'zsh-gold-shop-lit-v1';
export function loadLit(storage) // -> string[]
export function saveLit(storage, names) // void
export function clearLit(storage) // void
```

- `js/audio.js`：`createPlayer({ onEnded, onError, onProgress, onDuration }) -> { play(src, { durationHint }), stop() }`。行为与 `../叶智睿的生日祝福/js/audio.js` 一致，直接移植。

- [ ] **Step 1: 写状态与存储测试（会失败）**

`tests/state.test.js`：

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  TOTAL, createState, beginPlayback, completePlayback, cancelPlayback,
  isLit, countLit, isComplete, filterKnown,
} from '../js/state.js';

test('TOTAL 是 28', () => assert.equal(TOTAL, 28));

test('初始 lit 去重', () => {
  const state = createState({ lit: ['a', 'a', 'b'] });
  assert.deepEqual(state.lit, ['a', 'b']);
});

test('播放中不能再开始', () => {
  const state = beginPlayback(createState(), '宋书涵');
  assert.equal(state.status, 'playing');
  assert.equal(beginPlayback(state, '卢冲'), null);
});

test('完成播放点亮并清空播放状态', () => {
  let state = beginPlayback(createState(), '宋书涵');
  state = completePlayback(state, '宋书涵');
  assert.equal(state.status, 'idle');
  assert.equal(state.playingName, null);
  assert.ok(isLit(state, '宋书涵'));
});

test('姓名不匹配时完成播放是空操作', () => {
  const state = beginPlayback(createState(), '宋书涵');
  assert.equal(completePlayback(state, '卢冲'), state);
});

test('取消播放不点亮', () => {
  let state = beginPlayback(createState(), '宋书涵');
  state = cancelPlayback(state);
  assert.equal(state.status, 'idle');
  assert.equal(countLit(state), 0);
});

test('filterKnown 去重并丢弃未知姓名', () => {
  assert.deepEqual(filterKnown(['a', 'a', 'x', 'b'], ['a', 'b', 'c']), ['a', 'b']);
});

test('28 人点亮即完成', () => {
  const names = Array.from({ length: 28 }, (_, i) => `n${i}`);
  const state = createState({ lit: names });
  assert.equal(countLit(state), 28);
  assert.equal(isComplete(state), true);
});
```

`tests/storage.test.js`：

```js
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
```

- [ ] **Step 2: 运行测试确认失败**

Run: `npm test`
Expected: FAIL，找不到 `../js/state.js` / `../js/storage.js`

- [ ] **Step 3: 实现三个模块**

状态机、存储直接移植 `叶智睿的生日祝福/js/state.js`、`js/storage.js`，把键名换成 `zsh-gold-shop-lit-v1`，并新增 `filterKnown`。`js/audio.js` 原样移植 `叶智睿的生日祝福/js/audio.js`。

- [ ] **Step 4: 运行测试确认通过**

Run: `npm test`
Expected: PASS。

- [ ] **Step 5: 提交**

```bash
git add js/state.js js/storage.js js/audio.js tests/state.test.js tests/storage.test.js
git commit -m "feat: add lit state, storage, and audio player"
```

---

### Task 4: 页面骨架、像素字体、整体样式

**Files:**
- Create: `index.html`
- Create: `styles.css`
- Create: `assets/fonts/zpix.woff2`
- Create: `assets/fonts/LICENSE-zpix.txt`
- Create: `scripts/shoot.mjs`
- Create: `js/app.js`（本任务只放占位导出，Task 5 实现场景，Task 7 实现交互）
- Create: `.superpowers/sdd/`（截图输出，已 gitignore）

**Interfaces:**
- DOM 契约（后续任务依赖这些 id）：
  - `#progress-count`、`#hint`、`#reset-btn`、`#finale-replay`
  - `#scene-base`、`#scene-fx`（各 `width="360" height="480"`）
  - `#card`、`#card-close`、`#card-kicker`、`#card-title`、`#card-blessing`、`#card-status`、`#card-replay`
  - `#finale`、`#finale-canvas`、`#finale-again`、`#finale-close`
  - `#roster`（名单面板容器，初始为空，由 app.js 填充）
- `scripts/shoot.mjs`：连接 `http://127.0.0.1:9338/json` 的 Chrome 页面，输出 `desktop.png`、`mobile.png` 到命令行参数目录。卡片等交互场景在 Task 7 追加。

- [ ] **Step 1: 下载并放置像素字体**

```bash
mkdir -p assets/fonts
curl -L -o assets/fonts/zpix.woff2 \
  https://github.com/SolidZORO/zpix-pixel-font/releases/download/v3.3.0/zpix.woff2
```

Expected: 文件大小约 966KB，非空。

`assets/fonts/LICENSE-zpix.txt` 写明：字体名 Zpix（最像素），作者 SolidZORO，版本 v3.3.0，来源 `https://github.com/SolidZORO/zpix-pixel-font`，原 README 声明个人项目免费、教育项目免费、商业项目需授权；本项目为个人生日礼物，属个人项目使用。

- [ ] **Step 2: 写 index.html**

结构：

```html
<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <meta name="robots" content="noindex, nofollow">
  <title>章圣花，生日快乐</title>
  <link rel="stylesheet" href="./styles.css">
</head>
<body>
  <header class="topbar">
    <h1>章圣花，生日快乐</h1>
    <div class="progress" aria-live="polite"><strong id="progress-count">0</strong> / 28 份祝福</div>
    <button id="finale-replay" class="pixel-btn" type="button" hidden>再看一次金币雨</button>
    <button id="reset-btn" class="pixel-btn" type="button">重新开始</button>
  </header>
  <main>
    <p id="hint" class="hint">点一点金蛋糕，收下 TA 的祝福</p>
    <div class="scene-wrap">
      <canvas id="scene-base" width="360" height="480" aria-hidden="true"></canvas>
      <canvas id="scene-fx" width="360" height="480" aria-hidden="true"></canvas>
    </div>
    <ul class="legend" aria-label="队伍图例">
      <li><span class="dot sprint"></span>冲刺队</li>
      <li><span class="dot war"></span>战神队</li>
      <li><span class="dot beyond"></span>超越队</li>
      <li><span class="dot power"></span>力量队</li>
      <li><span class="dot volunteer"></span>志工团</li>
      <li><span class="dot teacher"></span>班主任</li>
    </ul>
    <details class="roster-panel">
      <summary>查看 28 人名单</summary>
      <div id="roster"></div>
    </details>
  </main>
  <div id="card" class="card" role="dialog" aria-modal="true" aria-labelledby="card-title" hidden>
    <div class="card-panel">
      <button id="card-close" class="card-close" type="button" aria-label="关闭">×</button>
      <p id="card-kicker" class="card-kicker"></p>
      <h2 id="card-title" class="card-title"></h2>
      <p id="card-blessing" class="card-blessing" aria-live="polite"></p>
      <p id="card-status" class="card-status" aria-live="polite"></p>
      <button id="card-replay" class="pixel-btn" type="button" hidden>重播语音</button>
    </div>
  </div>
  <div id="finale" class="finale" role="dialog" aria-modal="true" aria-label="生日祝福结局" hidden>
    <canvas id="finale-canvas"></canvas>
    <div class="finale-content">
      <p class="finale-kicker">28 份祝福，全部点亮</p>
      <h2>章圣花，生日快乐！</h2>
      <p class="finale-sub">愿新的一岁，金玉满堂，万事胜意。</p>
      <div class="finale-actions">
        <button id="finale-again" class="pixel-btn" type="button">再看一次金币雨</button>
        <button id="finale-close" class="pixel-btn" type="button">合上金店</button>
      </div>
    </div>
  </div>
  <noscript>请开启 JavaScript 后再打开这份生日祝福。</noscript>
  <script type="module" src="./js/app.js"></script>
</body>
</html>
```

- [ ] **Step 3: 写 styles.css**

要点（具体数值由实现者微调，但下面这些必须满足）：

- `@font-face { font-family: "Zpix"; src: url("./assets/fonts/zpix.woff2") format("woff2"); font-display: swap; }`
- `:root` 定义 Global Constraints 里的颜色变量；宝石色变量 `--gem-sprint` 等。
- `body` 深色墙纸背景，页面纵向排列，`overflow-x: hidden`；安全区内边距。
- `.topbar` 宽 `min(100%, 760px)`，标题用 Zpix 24px，进度、按钮用 Zpix 12px；按钮为硬边像素样式（无圆角、2px 边框、`box-shadow: 3px 3px 0`）。
- `.scene-wrap`：`width: min(100%, 720px); aspect-ratio: 3 / 4; position: relative;` 两个 canvas 绝对定位铺满，`image-rendering: pixelated; image-rendering: crisp-edges;`（或等价写法）。
- `.legend` 居中换行；`.dot` 为 10×10 方块（不是圆形），用宝石色。
- `.roster-panel` 宽 `min(100%, 720px)`；`summary` 用 Zpix 12px；名单按钮最小 44×44，硬边，按队伍分组显示（app.js 生成结构）。
- `.card` 固定全屏遮罩；`.card-panel` 木牌/羊皮纸风格：深木色底、金色 3px 边框、`box-shadow: 6px 6px 0 #0b0705`、无圆角；宽 `min(92vw, 440px)`；`box-sizing: border-box`。
- `.card-blessing` 系统字体 16px / 1.9，最大高度 40svh 可滚动。
- `.finale` 全屏，深色半透明遮罩（纯色 `rgba(10, 7, 5, 0.82)`，需要氛围时用低透明度抖动纹理，不用渐变）；`.finale-content h2` 用 Zpix 36px（手机 24px），金色，硬阴影；`#finale-canvas` 绝对定位铺满。
- `@media (max-width: 520px)` 收紧内边距与字号，保证 375px 无横向滚动。
- `@media (prefers-reduced-motion: reduce)` 关闭所有 CSS 动画与过渡。
- 页面字体栈兜底：`"Zpix", system-ui, "PingFang SC", "Microsoft YaHei", sans-serif`。

- [ ] **Step 4: 写截图脚本并跑通基线**

`scripts/shoot.mjs` 参考 `叶智睿的生日祝福/.superpowers/sdd/preview.mjs` 的 CDP 写法，本任务支持两个场景：

1. `desktop.png`：1280×900，初始页面。
2. `mobile.png`：390×844，`mobile: true`，初始页面。

`js/app.js` 本任务先写占位内容：`console.info('[birthday] shell ready');`，避免 404；Task 5 再实现场景渲染。

启动本地服务器与 Chrome：

```bash
cd "E:/claude code/项目/章圣花的生日祝福"
/d/miniconda/envs/finpy/python.exe -m http.server 8000 &
"/c/Program Files/Google/Chrome/Application/chrome.exe" --headless=new --disable-gpu \
  --remote-debugging-port=9338 --window-size=1280,900 about:blank &
sleep 2
node scripts/shoot.mjs .superpowers/sdd
```

Expected: 输出 2 张 PNG。用 Read 工具查看：页面有标题、进度、空场景框（后续任务填充），无横向滚动，字体不是方框。

- [ ] **Step 5: 提交**

```bash
git add index.html styles.css assets/fonts js/app.js scripts/shoot.mjs
git commit -m "feat: add pixel page shell, Zpix font, and base styles"
```

---

### Task 5: 像素绘图工具与金店背景

**Files:**
- Create: `js/pixel.js`
- Create: `js/scene.js`
- Modify: `scripts/shoot.mjs`（截图等待场景绘制完成）

**Interfaces:**
- `js/pixel.js`：

```js
export const PALETTE = { wall0, wall1, wood0, wood1, goldLight, gold, goldDark, goldShadow,
  bronze, bronzeDark, tile0, tile1, carpet, glass, ink, inkDim };
export const GEMS = { classmate: {...team->color}, volunteer, teacher } // 或 teamColor(team)
export function hashSeed(text) // -> uint32
export function createRng(seed) // -> () => number (0..1)
export function fillRect(ctx, x, y, w, h, color)
export function pixel(ctx, x, y, color)
export function line(ctx, x0, y0, x1, y1, color, thickness = 1) // Bresenham
export function disc(ctx, cx, cy, r, color) // 整数扫描线
export function ditherRect(ctx, x, y, w, h, color, density, rng)
export function drawPixelText(ctx, text, x, y, opts)
// opts = { size = 12, color = '#fff3d0', align = 'center', baseline = 'middle' }
```

`drawPixelText` 的实现要求（否则放大后会糊）：先用 `ctx.font = `${size}px Zpix, ...``，在 1× 离屏 canvas 上绘制，读出 `ImageData`，把每个像素的 alpha 阈值化为 0 或 255，再 `putImageData`，最后按整数坐标 `drawImage` 到目标 canvas，且目标 `imageSmoothingEnabled = false`。这样中文在 12px 的整数倍下保持硬边。离屏结果按 `${text}|${size}|${color}` 缓存，避免 28 个姓名每次重绘都重新阈值化。首帧绘制前必须 `await document.fonts.load('12px Zpix')` 与 `await document.fonts.load('24px Zpix')`（或 `await document.fonts.ready`），否则会拿到系统字体。

- 场景常量从 `geometry.js` 导入 `SCENE` 与 `CAKE`，不要重复定义。

- [ ] **Step 1: 实现 pixel.js**

按上面的接口实现。`disc` 用逐行扫描：对 `y = cy-r .. cy+r`，计算 `dx = Math.floor(Math.sqrt(r*r - dy*dy))`，`fillRect(cx-dx, y, 2*dx+1, 1, color)`，所有坐标取整。`line` 用 Bresenham，`thickness > 1` 时对每个点画 `thickness×thickness` 方块。`createRng` 用 mulberry32。

- [ ] **Step 2: 实现金店背景（先不画蛋糕）**

`js/scene.js` 导出：

```js
export function drawScene(ctx, layout, litSet) // 清空并绘制背景 + 蛋糕；Task 5 先只画背景
export function drawEffects(ctx, layout, litSet, timeMs, focusName = null) // Task 6/7 用
```

背景构图（逻辑坐标 360×480，参考设计稿草图）：

- `y 0–96` 墙面：`#1a1116` 底 + 竖向壁纸条纹 `#2b1a1d`；左右挂壁灯（木框 + 暖黄光晕，光晕用 40% 密度抖动圆环）。
- 招牌：`x 70, y 14, w 220, h 44`，木色边框 + 金色内边；`drawPixelText('金玉满堂', 180, 36, { size: 24, color: '#ffe9a8' })`；下方 `y 70` 一行 12px 跑马灯文字 `章圣花 · 生日快乐`。
- 后柜台：`x 96, y 98, w 168, h 40` 木色；台面摆金元宝（金色 3 层方块金字塔）和一个小收银机（深灰方块 + 绿色屏幕）。
- 左右玻璃展柜：左侧 `x 8, y 150, w 46, h 240`，右侧 `x 306, y 150, w 46, h 240`；外框木色 3px，内部玻璃 `#7fd7e8` 低透明度；三层货架，每层排 3 块金条（亮金顶面 + 暗金侧面 + 1px 高光）；玻璃斜向高光用 2px 浅色对角线。
- 地砖：`y 96–480` 铺 20×20 棋盘 `#3a2320` / `#4a2c26`，用 `ditherRect` 加少量噪声；中央红毯从 `y 150` 到 `y 480`，宽 96，两侧金色滚边，毯面 `#7a1f2b` + 稀疏金色菱形。
- 前景装饰：左下招财猫（白/金色 20×24 像素方块拼），右下绿植（陶盆 + 三层深绿方块叶），底部 8px 深色柜台压边。
- 背景固定种子 `hashSeed('zsh-gold-shop')` 生成噪声，刷新不变。
- 不画蛋糕圆盘，留给 Task 6。

- [ ] **Step 3: 让 app.js 渲染背景**

把 `js/app.js` 从占位内容改成最小初始化：先 `await document.fonts.load('12px Zpix')` 与 `await document.fonts.load('24px Zpix')`，再 `fetch('./data/people.json')` → `buildLayout` → 取 `#scene-base` 的 2d context → `drawScene(ctx, layout, new Set())`。不添加点击、卡片等交互（Task 7 再扩展）。`drawEffects` 在本任务先导出空实现 `() => {}`，Task 7 补上动画。

- [ ] **Step 4: 截图验收**

Run: `node scripts/shoot.mjs .superpowers/sdd`
Expected: 金店背景可见、像素边缘硬朗、无模糊；招牌文字清晰；左右展柜金条可辨；375/390px 下无横向滚动。用 Read 查看 PNG；不满足就调整重跑。

- [ ] **Step 5: 提交**

```bash
git add js/pixel.js js/scene.js js/app.js scripts/shoot.mjs
git commit -m "feat: draw pixel gold-shop scene"
```

---

### Task 6: 三层金蛋糕、姓名、点亮状态

**Files:**
- Modify: `js/scene.js`
- Modify: `scripts/shoot.mjs`（增加蛋糕特写、点亮后截图）

**Interfaces:**
- `drawScene(ctx, layout, litSet)` 现在必须画出：圆桌/托盘、三层蛋糕、28 个姓名、未点亮/已点亮外观。
- 新增导出 `export function drawCake(ctx, layout, litSet)`，供 `drawScene` 调用。
- 姓名与招牌文字统一用 `pixel.js` 的 `drawPixelText`。

- [ ] **Step 1: 画圆桌与蛋糕底**

- 托盘：`disc(ctx, 180, 302, 140, '#3d2718')`，外圈 3px `#7a5418`，再叠一圈 1px 亮金点（每 12° 一个 2×2 亮金像素）。
- 蛋糕主体：中心 `(180,302)`，外半径 132，中圈外 92，中心半径 44。用逐像素填充：遍历包围盒 `x 48..312, y 170..434`，对每个像素中心调用 `hitTest(layout, x + 0.5, y + 0.5)`；命中则按 `entry.ring` 和是否点亮取颜色，`fillRect(ctx, x, y, 1, 1, color)`。这样扇区边缘是硬像素，不会抗锯齿。
- 颜色：未点亮外圈 `#6b4a2a`、中圈 `#5e3f22`、中心 `#52361d`；点亮外圈 `#f5c542`、中圈 `#ffd76a`、中心 `#ffe9a8`。
- 层线：在 r=44、92、132 画 2px 深棕 `#2a170c` 圆环（逐行扫描）。
- 每块点亮扇区加 1px 高光：在该扇区角度范围内、半径靠外 2px 处画亮金 `#ffe9a8` 弧线。
- 未点亮时叠加 15% 密度的暗金抖动纹理；点亮时叠加 3 个金色糖针（2×1 长条，按姓名种子生成位置）。

- [ ] **Step 2: 画姓名**

- 外圈：对每个 Entry，在 `labelAngle` / `labelRadius` 处绘制姓名。使用 `ctx.save(); translate(x,y); rotate(rad); drawPixelText(name, 0, 0, { size: 12, color, align: 'center' }); restore();`。其中 `rad = labelAngle * Math.PI / 180`；若 `labelAngle` 在 90°–270°（左半边），额外旋转 180° 保持正读。
- 中圈同样处理，字号 12。
- 中心「卢钰涵」水平居中，字号 12。
- 未点亮文字 `#fff3d0`，点亮文字 `#3a2a12`。

- [ ] **Step 3: 截图验收**

在 `scripts/shoot.mjs` 增加：

1. `cake.png`：桌面 1280×900，裁剪场景中心 `x 300, y 140, width 680, height 680`（按实际布局调整），2× 缩放。
2. `cake-mobile.png`：390×844 的蛋糕区域。
3. `lit.png`：先点击前 5 个名单按钮，再截图，确认点亮效果与进度。

Run: `node scripts/shoot.mjs .superpowers/sdd`
Expected: 28 个姓名全部可读且不互相压住；三层分明；点亮扇区呈金色并有糖针；没有模糊边。用 Read 检查并微调半径、字号、颜色对比。

- [ ] **Step 4: 提交**

```bash
git add js/scene.js scripts/shoot.mjs
git commit -m "feat: draw golden three-tier cake with labels"
```

---

### Task 7: 页面交互、卡片、进度与持久化

**Files:**
- Create: `js/app.js`（完整实现）
- Modify: `styles.css`（卡片打开态、焦点态、按钮）
- Modify: `scripts/shoot.mjs`（交互回归）

**Interfaces:**
- 使用 Task 2/3/5/6 的模块：`buildLayout`、`hitTest`、`createState`/`beginPlayback`/`completePlayback`/`cancelPlayback`/`isLit`/`countLit`/`isComplete`/`filterKnown`、`loadLit`/`saveLit`/`clearLit`、`createPlayer`、`drawScene`、`drawEffects`。
- DOM 契约见 Task 4。

- [ ] **Step 1: 初始化流程**

`init()`：

1. 先 `await document.fonts.load('12px Zpix')`、`await document.fonts.load('24px Zpix')`（失败也不阻塞，使用兜底字体）。
2. `Promise.all` 拉取 `./data/people.json` 与 `./data/audio-manifest.json`；manifest 失败或为空时用 `{}`。
3. `layout = buildLayout(people)`。
4. `state = createState({ lit: filterKnown(loadLit(storage), people.map((p) => p.name)) })`。
5. `player = createPlayer({ onEnded: handleAudioEnded, onError: handleAudioError })`。
6. 取 `#scene-base` 的 2d context，调用 `drawScene(ctx, layout, new Set(state.lit))`。
7. `renderRoster()`（按 `TEAM_ORDER` + 志工团 + 班主任分组，生成 `#roster` 里的 `<h3>` + `<ul>` + `<button data-name>` 结构）、`bindEvents()`、`render()`。
8. 启动 `requestAnimationFrame` 循环绘制 `#scene-fx`（`drawEffects(fxCtx, layout, litSet, now, focusName)`）；`prefers-reduced-motion` 时只绘制一帧静态效果。

失败时在 `#hint` 显示「页面加载失败，请刷新重试」，清空画布，`console.error`。

- [ ] **Step 2: 点击与流程**

- 在 `.scene-wrap` 上监听 `click`：用 `getBoundingClientRect()` 把 `clientX/clientY` 换算为逻辑坐标：`x = (clientX - rect.left) / rect.width * SCENE.width`，`y` 同理；`hitTest(layout, x, y)`；命中则 `handleSlice(entry.name)`。
- `handleSlice(name)`：
  - `state.status === 'playing'` 时忽略。
  - 已点亮：`openCard(entry, 'blessing')`。
  - 未点亮：`beginPlayback`；manifest 无该人 → 立即 `completePlayback` + `afterLit`；有音频 → 打开 playing 卡片并 `player.play(...)`。
  - 本阶段 manifest 为 `{}`，所以所有点击都走立即点亮分支。
- `afterLit(entry, newlyLit)`：`saveLit`、重绘静态场景、`render()`；若 `newlyLit && isComplete(state)` → 关闭卡片、`showFinale()`；否则 `openCard(entry, 'blessing')`。
- 卡片：`openCard(entry, 'blessing')` 写 kicker「来自」、title「姓名 · 队伍」、blessing 全文、status「这份祝福已点亮」；不显示播放进度，`#card-replay` 保持 hidden（本阶段无录音）。
- `handleAudioEnded()` / `handleAudioError()` 按 `叶智睿的生日祝福/js/app.js` 的实现移植：取 `state.playingName`，`completePlayback` 后 `afterLit`；本阶段 manifest 为空不会触发，但保持接口完整。
- `closeCard()` 恢复焦点到触发元素；点击遮罩、关闭按钮、Esc 都关闭。
- `render()`：进度数字、提示文案（0 份 / 进行中 / 全部点亮）、`#finale-replay` 的 hidden 状态。
- `resetProgress()`：确认后 `player.stop()`、`clearLit`、`state = createState()`、关闭卡片与终局、重绘、`render()`。

- [ ] **Step 3: 重绘与特效**

- 状态变化时重绘 `#scene-base`（`drawScene`）；`#scene-fx` 每帧由 `drawEffects` 清空并绘制：已点亮扇区的蜡烛火苗（两帧闪烁）、金粉（慢速漂浮）、可选的点击扫光。
- 动画限制在约 20fps（按 `now` 跳帧），无点亮时也保留少量金粉；减动效模式下不启动循环，只画一帧静态火苗。

- [ ] **Step 4: 交互验收**

启动服务器与 Chrome 后：

1. 点击画面里宋书涵所在扇区（可用 `scripts/shoot.mjs` 的 `Runtime.evaluate` 触发 `.scene-wrap` 的点击坐标，或点击名单按钮），确认进度从 0 变 1、卡片出现、扇区变金。
2. 刷新页面，确认进度保留。
3. 点击已点亮的人，确认卡片重新出现且进度不变。
4. 点击「重新开始」并确认，进度归零。
5. `Runtime.evaluate('document.documentElement.scrollWidth <= window.innerWidth')` 应返回 `true`。

在 `scripts/shoot.mjs` 追加场景：`desktop-card.png`（桌面点击 `#roster button[data-name="宋书涵"]` 后截图）、`mobile-card.png`（390×844 同上）、`after-click.png`（点击后回到场景截图）。用 Read 查看，无控制台报错（CDP `Runtime.exceptionThrown` 监听）。

- [ ] **Step 5: 提交**

```bash
git add js/app.js styles.css scripts/shoot.mjs
git commit -m "feat: wire clicks, cards, progress, and persistence"
```

---

### Task 8: 终局金币雨与像素烟花

**Files:**
- Create: `js/finale.js`
- Modify: `js/app.js`
- Modify: `styles.css`
- Modify: `scripts/shoot.mjs`

**Interfaces:**
- `js/finale.js`：

```js
export function startCoinFinale(canvas, { duration = 9000, reducedMotion = false } = {})
// -> stop(): void
```

- 行为：清空 canvas 并启动动画；`duration` 后停止并清空；`stop()` 立即停止、取消 rAF、移除 resize 监听。`reducedMotion` 为 true 时不启动粒子，只清空并返回空 stop。

- [ ] **Step 1: 实现金币雨 + 像素烟花**

- 画布按 `devicePixelRatio`（上限 2）调整 backing store，CSS 铺满视口；`imageSmoothingEnabled = false`。
- 金币：约 60 枚，逻辑坐标；每枚 `{x, y, speed, spin, size}`；绘制为 4×6 或 6×4 的方块（旋转两帧交替），金色 `#f5c542`，左上 1 像素 `#ffe9a8` 高光，右下 1 像素 `#7a5418` 阴影；从顶部下落，超出底部后回到顶部随机 x。
- 烟花：每 600ms 在画面上部随机位置爆一次；每次 40–60 个 2×2 方块粒子，颜色从亮金、玫瑰、青绿、白中随机；粒子受重力、逐渐消失。
- 背景保持透明，让金店场景透出来；终局遮罩由 CSS 提供暗色 + 金色氛围。

- [ ] **Step 2: 接入终局流程**

- `showFinale()`：若已有 `stopFinale` 先调用停止；显示 `#finale`，`#finale-close` 聚焦；`startCoinFinale(canvas, { reducedMotion })`；保存新的 `stopFinale`。
- `hideFinale()`：停止动画、隐藏、焦点回到触发元素。
- 「再看一次金币雨」：重新 `showFinale()`；顶部 `#finale-replay` 也调用它。
- 第 28 个点亮时自动 `showFinale()`；刷新后已全亮不自动触发，只显示顶部按钮。
- 重置时停止终局。

- [ ] **Step 3: 验收**

在 `scripts/shoot.mjs` 增加 `finale.png`：通过 CDP 执行 `localStorage.setItem('zsh-gold-shop-lit-v1', JSON.stringify([...28 个姓名]))`，刷新，点击 `#finale-replay`，等 1.5s 截图。

检查：

- 终局标题、副标题、两个按钮完整可见。
- 金币/烟花在动（两张相隔 500ms 的截图应有差异）。
- 点击「合上金店」回到点亮全部的金店，进度仍为 28。
- 再次点击「再看一次金币雨」可重播；不会叠加多个动画循环（连续开关 3 次后页面仍流畅）。

- [ ] **Step 4: 提交**

```bash
git add js/finale.js js/app.js styles.css scripts/shoot.mjs
git commit -m "feat: add coin-rain finale with pixel fireworks"
```

---

### Task 9: 名单面板、键盘与无障碍、减动效

**Files:**
- Modify: `js/app.js`
- Modify: `styles.css`
- Modify: `index.html`（仅在需要补充 ARIA 时）

**Interfaces:**
- 增强 Task 7 已有的 `renderRoster()`：每个按钮补 `aria-label`（如「宋书涵，冲刺队，未点亮，点击查看祝福」）与 `aria-pressed`；已点亮按钮加金色边框视觉。
- 点击或回车 → `handleSlice(name)`；`focus` → 设置 `focusName` 并在特效层高亮该扇区（`drawEffects` 用 30% 透明金色覆盖该扇区），`blur` 清空。
- 卡片与终局打开时：焦点移入、Esc 关闭、关闭后焦点回到触发元素；终局打开时给 `#finale` 设 `aria-hidden="false"`，关闭时恢复。
- 进度区 `aria-live="polite"` 播报 `已点亮 n / 28`。

- [ ] **Step 1: 补全名单面板的语义与状态**

在 Task 7 生成的按钮上补 `aria-label`、`aria-pressed`；每次 `render()` 时同步已点亮状态与标签文案。

- [ ] **Step 2: 键盘与焦点**

- 名单按钮天然可 Tab；Enter/Space 触发点击。
- 卡片打开时 `#card-close` 聚焦；Tab 不应跑出卡片（在卡片内循环焦点）。
- Esc：先关终局，再关卡片。
- 关闭后焦点回到打开它的名单按钮或画布区域（用 `lastFocus`）。
- `focusName` 在 blur 时清空并重绘特效。

- [ ] **Step 3: 减动效与移动端**

- `matchMedia('(prefers-reduced-motion: reduce)')`：不启动 rAF 特效循环，`drawEffects` 只画一帧静态火苗/无金粉；终局用 `startCoinFinale(..., { reducedMotion: true })`，CSS 中隐藏 `#finale-canvas`。
- 375×667 下检查：无横向滚动、名单按钮够大、卡片不溢出、终端标题不折行到按钮区。

- [ ] **Step 4: 验收**

用 CDP 验收：

```js
// 页面内：名单点击后卡片出现
document.querySelector('#roster button').click();
!document.querySelector('#card').hidden; // true

// 移动端：无横向滚动、按钮够高
document.documentElement.scrollWidth <= window.innerWidth; // true
[...document.querySelectorAll('#roster button')]
  .every((b) => b.getBoundingClientRect().height >= 44); // true
```

键盘用 CDP 真实按键验证：`Runtime.evaluate` 先 `document.querySelector('#roster button').focus()`，再依次发送 `Input.dispatchKeyEvent` 的 `keyDown`/`keyUp`（`key: "Enter"`），确认卡片出现。

减动效用 CDP：`Emulation.setEmulatedMedia({ features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] })`，刷新后确认无金粉/火苗动画，终局仍显示文字。

截图 `mobile-375.png` 与 `reduced.png`，用 Read 检查。

- [ ] **Step 5: 提交**

```bash
git add js/app.js styles.css index.html scripts/shoot.mjs
git commit -m "feat: add roster panel, keyboard support, and reduced motion"
```

---

### Task 10: 音频脚本、README、完整验收

**Files:**
- Create: `scripts/convert_audio.py`
- Create: `scripts/check_assets.py`
- Test: `tests/test_audio_tools.py`
- Create: `README.md`（补全）
- Modify: `data/audio-manifest.json`（保持 `{}`）

**Interfaces:**
- `scripts/convert_audio.py`：从 `audio-src/<姓名>.<ext>` 读取，按 `data/people.json` 顺序输出 `audio/p01.mp3`…`p28.mp3`，单声道 16kHz 64kbps、响度归一化，生成 `data/audio-manifest.json`，打印缺失名单。依赖 `imageio-ffmpeg`；没有时只处理 WAV。
- `scripts/check_assets.py`：校验 28 人、分组、每队 5 人、祝福 8–300 字、音频 manifest 路径与时长；`--strict` 要求 28 段齐全且 > 0.3s。非严格模式允许 manifest 为空并退出 0。

- [ ] **Step 1: 移植音频脚本与 Python 测试**

从 `叶智睿的生日祝福/scripts/` 复制两个脚本与 `tests/test_audio_tools.py`，修改：

- 项目根目录按 `Path(__file__).resolve().parents[1]`，无需改。
- 名单校验逻辑保持通用（读 `people.json`），不需硬编码叶子睿。
- 音频输出目录、manifest 结构不变。
- 测试中的临时数据/期望值改为本项目 28 人（可直接复用通用断言）。

- [ ] **Step 2: 运行检查**

```bash
/d/miniconda/envs/finpy/python.exe scripts/check_assets.py
/d/miniconda/envs/finpy/python.exe -m unittest discover -s tests -p "test_*.py" -v
npm test
```

Expected: `check_assets.py` 人员数据通过；音频全部缺失但非严格模式退出 0；Python 与 Node 测试全绿。

- [ ] **Step 3: 补全 README**

包含：项目说明与效果描述、目录结构、本地预览命令（`/d/miniconda/envs/finpy/python.exe -m http.server 8000`）、改名单与祝福的方法、补录音的流程（放到 `audio-src/`，跑 `convert_audio.py`）、校验与测试命令、部署留待后续（未推送 GitHub）、Zpix 字体来源与授权说明。

- [ ] **Step 4: 完整人工验收**

启动服务器 + Chrome：

1. 桌面 1280×900、手机 390×844、小屏 375×667 各截一张首屏。
2. 点击 28 个名单按钮全部点亮（用 CDP 循环点击），确认进度到 28、终局自动出现且只出现一次。
3. 关闭终局、刷新、确认全部点亮保留、顶部「再看一次金币雨」可用。
4. 重置后进度归零。
5. 检查控制台无报错；`document.fonts.check('12px Zpix')` 为 `true`；无横向滚动。
6. 用 Read 查看截图：金店、金蛋糕、姓名、点亮态、卡片、终局均符合设计稿。

- [ ] **Step 5: 最终提交**

```bash
git add scripts tests README.md data/audio-manifest.json
git commit -m "chore: add audio tooling, docs, and final QA"
```

---

## 交付说明

- 全部完成后在项目根目录起 `http.server 8000`，把 `http://localhost:8000/` 交给用户预览。
- 不推送 GitHub；是否部署等用户看完效果再决定。
- 已知待补：28 段录音与正式祝福文案（用户后续提供）。
