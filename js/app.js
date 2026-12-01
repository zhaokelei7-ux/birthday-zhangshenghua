import { SCENE, TEAM_ORDER, buildLayout } from './geometry.js';
import { hitTest } from './hit.js';
import {
  TOTAL, createState, beginPlayback, completePlayback, cancelPlayback,
  isLit, countLit, isComplete, filterKnown,
} from './state.js';
import { loadLit, saveLit, clearLit } from './storage.js';
import { createPlayer } from './audio.js';
import { drawScene, drawEffects, drawReducedEffects } from './scene.js';
import { teamColor } from './pixel.js';
import { startCoinFinale } from './finale.js';

const els = {
  sceneWrap: document.querySelector('.scene-wrap'),
  base: document.querySelector('#scene-base'),
  fx: document.querySelector('#scene-fx'),
  progress: document.querySelector('#progress-count'),
  hint: document.querySelector('#hint'),
  reset: document.querySelector('#reset-btn'),
  roster: document.querySelector('#roster'),
  card: document.querySelector('#card'),
  cardClose: document.querySelector('#card-close'),
  cardKicker: document.querySelector('#card-kicker'),
  cardTitle: document.querySelector('#card-title'),
  cardBlessing: document.querySelector('#card-blessing'),
  cardBar: document.querySelector('#card-bar'),
  cardStatus: document.querySelector('#card-status'),
  cardReplay: document.querySelector('#card-replay'),
  finale: document.querySelector('#finale'),
  finaleCanvas: document.querySelector('#finale-canvas'),
  finaleClose: document.querySelector('#finale-close'),
  finaleAgain: document.querySelector('#finale-again'),
  finaleReplay: document.querySelector('#finale-replay'),
};

const GROUP_LABEL = { classmate: '同学', volunteer: '志工', teacher: '班主任' };
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

let layout = [];
let manifest = {};
let state = createState();
let player = null;
let baseCtx = null;
let fxCtx = null;
let focusName = null;
let activeName = null;
let activeView = 'blessing';
let lastFocus = null;
let finaleReturnFocus = null;
let lastFrame = 0;
let stopFinale = null;

function getStorage() {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

async function init() {
  try {
    const [peopleResponse, manifestResponse] = await Promise.all([
      fetch('./data/people.json'),
      fetch('./data/audio-manifest.json').catch(() => null),
    ]);
    if (!peopleResponse.ok) throw new Error(`people.json ${peopleResponse.status}`);
    const people = await peopleResponse.json();

    if (manifestResponse && manifestResponse.ok) {
      try {
        manifest = await manifestResponse.json();
      } catch {
        manifest = {};
      }
    }

    layout = buildLayout(people);
    const knownNames = people.map((person) => person.name);
    state = createState({
      lit: filterKnown(loadLit(getStorage()), knownNames),
    });

    player = createPlayer({
      onEnded: handleAudioEnded,
      onError: handleAudioError,
      onProgress: handleProgress,
      onDuration: handleDuration,
    });

    baseCtx = els.base.getContext('2d');
    fxCtx = els.fx.getContext('2d');
    baseCtx.imageSmoothingEnabled = false;
    fxCtx.imageSmoothingEnabled = false;

    drawScene(baseCtx, layout, new Set(state.lit));
    renderRoster();
    bindEvents();
    render();
    startEffects();

  } catch (error) {
    console.error('[birthday] 初始化失败', error);
    els.hint.textContent = '页面加载失败，请刷新重试；如果仍然失败，请联系制作人。';
    els.base.getContext('2d').clearRect(0, 0, SCENE.width, SCENE.height);
  }
}

function refreshEffects() {
  if (reducedMotion) drawReducedEffects(fxCtx, layout, focusName);
}

function startEffects() {
  if (reducedMotion) {
    drawReducedEffects(fxCtx, layout, focusName);
    return;
  }

  const tick = (now) => {
    if (now - lastFrame >= 50) {
      lastFrame = now;
      if (els.finale.hidden) {
        drawEffects(fxCtx, layout, new Set(state.lit), now, focusName);
      }
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

function bindEvents() {
  els.sceneWrap.addEventListener('click', (event) => {
    const rect = els.sceneWrap.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * SCENE.width;
    const y = ((event.clientY - rect.top) / rect.height) * SCENE.height;
    const entry = hitTest(layout, x, y);
    if (entry) handleSlice(entry.name);
  });

  els.cardClose.addEventListener('click', () => closeCard());
  els.card.addEventListener('click', (event) => {
    if (event.target === els.card) closeCard();
  });
  els.card.addEventListener('keydown', (event) => trapTab(event, els.card));
  els.finale.addEventListener('keydown', (event) => trapTab(event, els.finale));
  els.cardReplay.addEventListener('click', replay);
  els.reset.addEventListener('click', resetProgress);
  els.finaleClose.addEventListener('click', hideFinale);
  els.finaleAgain.addEventListener('click', showFinale);
  els.finaleReplay.addEventListener('click', showFinale);

  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    if (!els.finale.hidden) {
      hideFinale();
    } else if (!els.card.hidden) {
      closeCard();
    }
  });
}

function handleSlice(name) {
  if (state.status === 'playing') return;
  const entry = layout.find((person) => person.name === name);
  if (!entry) return;

  lastFocus = document.activeElement;

  if (isLit(state, name)) {
    openCard(entry, 'blessing');
    return;
  }

  const started = beginPlayback(state, name);
  if (!started) return;
  state = started;

  const audio = manifest[name];
  if (!audio) {
    state = completePlayback(state, name, { missingAudio: true });
    afterLit(entry, true);
    return;
  }

  openCard(entry, 'playing');
  player.play(audio.file, { durationHint: audio.duration });
  render();
}

function afterLit(entry, newlyLit) {
  saveLit(getStorage(), state.lit);
  if (newlyLit) drawScene(baseCtx, layout, new Set(state.lit));
  refreshEffects();
  render();

  if (newlyLit && isComplete(state)) {
    closeCard({ stopAudio: false });
    showFinale();
    return;
  }

  openCard(entry, 'blessing');
}

function handleAudioEnded() {
  const name = state.playingName;
  if (!name) return;
  const entry = layout.find((person) => person.name === name);
  if (!entry) return;
  const newlyLit = !isLit(state, name);
  state = completePlayback(state, name);
  afterLit(entry, newlyLit);
}

function handleAudioError() {
  const name = state.playingName;
  if (!name) return;
  const entry = layout.find((person) => person.name === name);
  if (!entry) return;
  const newlyLit = !isLit(state, name);
  state = completePlayback(state, name, { missingAudio: true });
  afterLit(entry, newlyLit);
}

function openCard(entry, view) {
  activeName = entry.name;
  activeView = view;
  const groupName = entry.group === 'classmate' ? entry.team : GROUP_LABEL[entry.group];
  els.card.hidden = false;
  els.cardKicker.textContent = view === 'playing' ? '正在收听' : '来自';
  els.cardTitle.textContent = view === 'playing' ? entry.name : `${entry.name} · ${groupName}`;
  els.cardBlessing.textContent = view === 'playing'
    ? '请听 TA 对你说的话…'
    : entry.blessing;
  els.cardStatus.textContent = view === 'playing' ? '正在播放 0″' : '这份祝福已点亮';
  els.cardBar.style.width = view === 'playing' ? '0%' : '100%';
  els.cardReplay.hidden = view !== 'blessing' || !manifest[entry.name];
  els.cardClose.focus({ preventScroll: true });
}

function closeCard({ stopAudio = true } = {}) {
  if (stopAudio && state.status === 'playing') {
    player.stop();
    state = cancelPlayback(state);
    render();
  }
  els.card.hidden = true;
  activeName = null;
  if (lastFocus && document.contains(lastFocus)) {
    lastFocus.focus({ preventScroll: true });
  }
  lastFocus = null;
}

function replay() {
  const name = activeName;
  if (!name || state.status === 'playing') return;
  const entry = layout.find((person) => person.name === name);
  const audio = manifest[name];
  if (!entry || !audio) return;

  const started = beginPlayback(state, name);
  if (!started) return;
  state = started;
  openCard(entry, 'playing');
  player.play(audio.file, { durationHint: audio.duration });
  render();
}

function handleProgress(current, duration) {
  if (activeView !== 'playing' || els.card.hidden || !duration) return;
  const ratio = Math.max(0, Math.min(1, current / duration));
  els.cardBar.style.width = `${(ratio * 100).toFixed(1)}%`;
  els.cardStatus.textContent = `正在播放 ${formatTime(current)} / ${formatTime(duration)}`;
}

function handleDuration(duration) {
  if (activeView !== 'playing' || els.card.hidden) return;
  els.cardStatus.textContent = `正在播放 0″ / ${formatTime(duration)}`;
}

function formatTime(seconds) {
  return `${Math.max(0, Math.round(seconds))}″`;
}

function render() {
  const count = countLit(state);
  els.progress.textContent = String(count);
  els.progress.parentElement.setAttribute('aria-label', `已点亮 ${count} / ${TOTAL} 份祝福`);

  if (count >= TOTAL) {
    els.hint.textContent = '28 份祝福，全部点亮。';
  } else if (count === 0) {
    els.hint.textContent = '点一点金蛋糕，收下 TA 的祝福';
  } else {
    els.hint.textContent = `已有 ${count} 份祝福被点亮，继续点暗色的蛋糕吧`;
  }

  els.finaleReplay.hidden = !isComplete(state);

  for (const button of els.roster.querySelectorAll('button[data-name]')) {
    const name = button.dataset.name;
    const lit = isLit(state, name);
    const entry = layout.find((person) => person.name === name);
    const group = entry.group === 'classmate' ? entry.team : GROUP_LABEL[entry.group];
    button.setAttribute('aria-pressed', lit ? 'true' : 'false');
    button.setAttribute(
      'aria-label',
      `${name}，${group}，${lit ? '已点亮，点击查看祝福' : '未点亮，点击查看祝福'}`,
    );
  }
}

function renderRoster() {
  const groups = new Map();
  for (const entry of layout) {
    if (!groups.has(entry.team)) groups.set(entry.team, []);
    groups.get(entry.team).push(entry);
  }

  els.roster.replaceChildren();
  for (const team of [...TEAM_ORDER, '志工团', '班主任']) {
    const members = groups.get(team);
    if (!members) continue;

    const section = document.createElement('div');
    section.className = 'roster-group';
    const heading = document.createElement('h3');
    heading.className = 'roster-team';
    heading.textContent = team;
    const list = document.createElement('ul');
    list.className = 'roster-list';

    for (const entry of members) {
      const item = document.createElement('li');
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'roster-btn';
      button.dataset.name = entry.name;
      const dot = document.createElement('span');
      dot.className = 'roster-dot';
      dot.style.background = teamColor(team);
      button.append(dot, document.createTextNode(entry.name));
      button.addEventListener('click', () => handleSlice(entry.name));
      button.addEventListener('keydown', (event) => {
        if (event.key !== 'Enter' && event.key !== ' ') return;
        event.preventDefault();
        handleSlice(entry.name);
      });
      button.addEventListener('focus', () => {
        focusName = entry.name;
        refreshEffects();
      });
      button.addEventListener('blur', () => {
        if (focusName === entry.name) focusName = null;
        refreshEffects();
      });
      item.append(button);
      list.append(item);
    }

    section.append(heading, list);
    els.roster.append(section);
  }
}

function trapTab(event, container) {
  if (event.key !== 'Tab') return;
  const focusables = [...container.querySelectorAll('button')]
    .filter((element) => element.offsetParent !== null);
  if (focusables.length === 0) return;
  const first = focusables[0];
  const last = focusables[focusables.length - 1];
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault();
    last.focus({ preventScroll: true });
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first.focus({ preventScroll: true });
  }
}

function showFinale() {
  if (stopFinale) {
    stopFinale();
    stopFinale = null;
  }
  if (els.finale.hidden) {
    finaleReturnFocus = document.activeElement;
    els.finale.hidden = false;
    els.finale.setAttribute('aria-hidden', 'false');
    refreshEffects();
    els.finaleClose.focus({ preventScroll: true });
  }
  stopFinale = startCoinFinale(els.finaleCanvas, { reducedMotion });
}

function hideFinale() {
  if (stopFinale) {
    stopFinale();
    stopFinale = null;
  }
  els.finale.hidden = true;
  els.finale.setAttribute('aria-hidden', 'true');
  refreshEffects();
  if (finaleReturnFocus && document.contains(finaleReturnFocus)) {
    finaleReturnFocus.focus({ preventScroll: true });
  }
  finaleReturnFocus = null;
}

function resetProgress() {
  if (!window.confirm('确定要清空 28 份祝福的点亮进度吗？')) return;
  player.stop();
  clearLit(getStorage());
  state = createState();
  closeCard({ stopAudio: false });
  hideFinale();
  els.finaleReplay.hidden = true;
  drawScene(baseCtx, layout, new Set(state.lit));
  refreshEffects();
  render();
}

init();
