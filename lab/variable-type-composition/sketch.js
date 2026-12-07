/*
 * CHENSIO LAB — Variable Type Composition
 * Original experiment: overlapping letters, mixed weights and monochrome noise.
 * Revised: responsive, snapshot-based, low-CPU p5.js/noCanvas composition.
 * Each glyph owns independent wght, dspl and anim axes. A selected subset
 * continuously sweeps from minimum to maximum weight using CSS animations.
 * Change DURATION to customize the automatic refresh interval.
 */
'use strict';

const DURATION = 2000;
const stage = document.getElementById('stage');
const composition = document.getElementById('composition');
const grain = document.getElementById('grain');
const counter = document.getElementById('counter');
const pauseButton = document.getElementById('pause');

let timer = null;
let initialized = false;
let paused = false;
let frame = 0;
let size = { width: 0, height: 0 };

// p5.js supplies the sketch lifecycle and random(); built-in fallback also works
// when the CDN is blocked or the file is opened without internet access.
function randomValue(min = 0, max = 1) {
  const t = typeof window.random === 'function' ? window.random() : Math.random();
  return min + (max - min) * t;
}
function choose(items) { return items[Math.floor(randomValue(0, items.length))]; }
function chance(p) { return randomValue() < p; }
function clamp(n, min, max) { return Math.max(min, Math.min(max, n)); }

function makeGlyph(char, x, y, px, weight, opts = {}) {
  const el = document.createElement('span');
  const style = opts.style || 'white';
  const morph = opts.morph ?? chance(.16);
  el.className = `glyph glyph--${style}${morph ? ' glyph--morph' : ''}`;
  el.textContent = char;

  const dspl = opts.dspl ?? randomValue(0, 100);
  const anim = opts.anim ?? randomValue(0, 100);
  const rotation = opts.rotation ?? randomValue(-29, 29);
  const stretch = opts.stretch ?? randomValue(.78, 1.24);
  const alpha = opts.alpha ?? 1;
  const z = opts.z ?? 5;
  // Continuous weight motion is independent per letter, while 'dspl' and
  // 'anim' remain individually randomized. CSS animates the native wght axis
  // through font-weight (explicit 'wght' in variation-settings would block it).
  const pulseDuration = randomValue(1320, 1880);
  const pulseOffset = -randomValue(0, 580);

  el.style.cssText = `
    left:${x.toFixed(2)}%; top:${y.toFixed(2)}%;
    font-size:${Math.round(px)}px;
    font-weight:${Math.round(weight)};
    font-variation-settings:'dspl' ${dspl.toFixed(1)}, 'anim' ${anim.toFixed(1)};
    --pulse-duration:${pulseDuration.toFixed(0)}ms;
    --pulse-offset:${pulseOffset.toFixed(0)}ms;
    transform:translate(-50%,-50%) rotate(${rotation.toFixed(1)}deg) scaleX(${stretch.toFixed(2)});
    opacity:${alpha.toFixed(2)};
    z-index:${z};
    --appear-offset:${Math.round(randomValue(0, 90))}ms;
  `;
  return el;
}

function renderComposition() {
  size.width = stage.clientWidth;
  size.height = stage.clientHeight;
  const { width, height } = size;
  const base = Math.min(width, height);
  const mobile = width < 620;
  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const fragment = document.createDocumentFragment();

  // A pair of editorial-size glyphs creates hierarchy behind the texture.
  fragment.appendChild(makeGlyph(choose(letters), randomValue(20, 43), randomValue(28, 66),
    base * randomValue(.86, 1.22), randomValue(60, 142),
    { style: 'white', rotation: randomValue(-19, 19), dspl: randomValue(5, 70), z: 1, morph: true }));
  fragment.appendChild(makeGlyph(choose(letters), randomValue(61, 85), randomValue(30, 73),
    base * randomValue(.85, 1.23), randomValue(30, 100),
    { style: 'outline', rotation: randomValue(-24, 24), z: 2, morph: chance(.75) }));

  // Smaller characters are placed across the viewport, not a fixed 1080px square.
  const mediumCount = mobile ? 12 : 16;
  for (let i = 0; i < mediumCount; i++) {
    const style = chance(.17) ? 'inverse' : chance(.12) ? 'signal' : chance(.2) ? 'dim' : 'white';
    fragment.appendChild(makeGlyph(choose(letters), randomValue(-4, 104), randomValue(9, 94),
      base * randomValue(.13, .42), randomValue(25, 175),
      { style, z: Math.round(randomValue(3, 8)), rotation: randomValue(-40, 40), morph: chance(.38) }));
  }

  const smallCount = clamp(Math.round(width * height / 12500), mobile ? 58 : 70, 128);
  for (let i = 0; i < smallCount; i++) {
    const style = chance(.07) ? 'signal' : chance(.21) ? 'dim' : 'white';
    fragment.appendChild(makeGlyph(choose(letters), randomValue(-3, 103), randomValue(6, 98),
      clamp(base * randomValue(.028, .16), 13, mobile ? 80 : 145), randomValue(25, 200),
      { style, z: Math.round(randomValue(8, 13)), rotation: randomValue(-38, 38), morph: chance(.11) }));
  }

  composition.replaceChildren(fragment);
}

function renderGrain() {
  const w = Math.min(Math.ceil(size.width), 1000);
  const h = Math.min(Math.ceil(size.height), 1000);
  if (grain.width !== w) grain.width = w;
  if (grain.height !== h) grain.height = h;
  const ctx = grain.getContext('2d', { alpha: true });
  if (!ctx) return;
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = '#fff';
  const count = Math.round(w * h * .017);
  for (let i = 0; i < count; i++) {
    const pixel = chance(.88) ? 1 : 2;
    ctx.fillRect(Math.floor(randomValue(0, w)), Math.floor(randomValue(0, h)), pixel, pixel);
  }
}

function stopTimer() {
  if (timer !== null) window.clearTimeout(timer);
  timer = null;
}
function schedule() {
  stopTimer();
  if (!paused && !document.hidden) {
    timer = window.setTimeout(() => { refresh(); }, DURATION);
  }
}
function refresh() {
  renderComposition();
  renderGrain();
  frame += 1;
  counter.textContent = String(frame).padStart(4, '0');
  schedule();
}

function boot() {
  if (initialized) return;
  initialized = true;
  stage.addEventListener('pointerdown', (event) => {
    if (event.target.closest('button')) return;
    refresh();
  });
  window.addEventListener('keydown', (event) => {
    if (event.code === 'Space' && event.target !== pauseButton) {
      event.preventDefault();
      refresh();
    }
  });
  pauseButton.addEventListener('click', (event) => {
    event.stopPropagation();
    paused = !paused;
    stage.classList.toggle('is-paused', paused);
    pauseButton.setAttribute('aria-pressed', String(paused));
    pauseButton.textContent = paused ? '[ PLAY ]' : '[ PAUSE ]';
    schedule();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stopTimer();
    else schedule();
  });
  let resizeTimer;
  window.addEventListener('resize', () => {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(refresh, 140);
  });

  // Prevent flashing the fallback font during startup.
  if (document.fonts && document.fonts.load) {
    Promise.race([
      document.fonts.load('180 64px "Chens Sans"'),
      new Promise(resolve => window.setTimeout(resolve, 1200))
    ]).then(refresh, refresh);
  } else refresh();
}

// Native p5 sketch (no continuous draw loop): all visual output is DOM/CSS.
function setup() {
  noCanvas();
  noLoop();
  boot();
}
// If p5.js CDN is unavailable, the experiment still runs as normal JavaScript.
document.addEventListener('DOMContentLoaded', () => {
  if (typeof window.p5 !== 'function') boot();
});
