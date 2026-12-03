// Lantern Row — boot and the one loop. The market advances in fixed 1/60 s steps;
// ?seed=N fixes the market, ?shot=title|play|customers|profit stages that scene
// instead of running the loop, paints it twice and sets window.__shotReady.
import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_SALE, EVENT_ANGRY, EVENT_BUILT, EVENT_DAY_END, EVENT_WIN, EVENT_LOSE, PHASE_TITLE, PHASE_PLAY, PHASE_SUMMARY, PHASE_WON, PHASE_LOST } from './state.js';
import { ACTION_CONFIRM, ACTION_PAUSE, ACTION_SPEED, ACTION_ESC, createInput } from './input.js';
import { createRenderer } from './render.js';
import { createUI } from './ui.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;
const SPEEDS = [1, 2, 3];

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

let screen = PHASE_TITLE;
let speedIndex = 0;
let paused = false;
let lastCoinAt = 0;
let best = readBest();

const ui = createUI(world, audio, {
  speed: () => SPEEDS[speedIndex],
  paused: () => paused,
  cycleSpeed: () => { speedIndex = (speedIndex + 1) % SPEEDS.length; ui.refresh(); },
  togglePause: () => { if (world.state.phase === PHASE_PLAY) { paused = !paused; ui.refresh(); } },
  startGame: () => { startGame(); },
  toTitle: () => { world.reset(); screen = PHASE_TITLE; paused = false; ui.refresh(); },
});

const input = createInput(canvas, (i) => {
  if (world.state.phase === PHASE_PLAY && !paused) ui.setSelected(i);
  else if (i >= 0) ui.setSelected(i);
});

function readBest() {
  try { return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0; } catch { return 0; }
}

function saveBest(value) {
  try { window.localStorage.setItem(BEST_KEY, String(value)); } catch { /* storage can be off */ }
}

function announce(message) { status.textContent = message; }

function startGame() {
  world.startGame();
  screen = PHASE_PLAY;
  paused = false;
  speedIndex = 0;
  announce(`Day 1. Build stalls, hire hands, and reach $${2500} net worth by Day 14.`);
  ui.refresh();
}

function finishRun() {
  const worth = world.netWorth();
  if (worth > best) { best = worth; saveBest(best); }
  ui.setBest(best);
  if (world.state.phase === PHASE_WON) audio.win();
  else audio.dayEnd();
}

function handleEvents(events) {
  const now = performance.now();
  if (events & EVENT_SALE && now - lastCoinAt > 250) { audio.coin(); lastCoinAt = now; }
  if (events & EVENT_ANGRY) audio.angry();
  if (events & EVENT_BUILT) audio.build();
  if (events & EVENT_DAY_END) {
    if (world.state.phase === PHASE_SUMMARY) { screen = PHASE_SUMMARY; announce(`Day ${world.state.summary.day} closed. Profit $${world.state.summary.profit}.`); }
    else if (world.state.phase === PHASE_WON || world.state.phase === PHASE_LOST) { screen = world.state.phase; finishRun(); }
  }
  if (events & (EVENT_WIN | EVENT_LOSE)) finishRun();
}

function runShot(name) {
  const scene = stageShot(name, world);
  ui.setBest(best);
  ui.refresh();
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, 12.5);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  ui.setBest(best);
  ui.refresh();
  let accumulator = 0;
  let last = performance.now();
  let elapsed = 0;

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    elapsed += dt;

    const actions = input.takeActions();
    const buildKey = input.takeBuildKey();
    if (buildKey >= 0 && world.state.phase === PHASE_PLAY && !paused) {
      const key = ['noodle', 'sweet', 'toy', 'tea', 'lantern', 'stage'][buildKey];
      const sel = ui.getSelected();
      if (sel >= 0 && !world.state.plots[sel].type) {
        const err = world.buildPlot(sel, key);
        if (err) { ui.flash(err, true); audio.error(); } else audio.build();
        ui.refresh();
      } else {
        ui.flash('Select an empty plot first, then press 1–6 to build.');
      }
    }
    if (actions & ACTION_CONFIRM) {
      if (world.state.phase === PHASE_TITLE) startGame();
      else if (world.state.phase === PHASE_SUMMARY) { world.nextDay(); screen = PHASE_PLAY; ui.refresh(); }
      else if (world.state.phase === PHASE_WON || world.state.phase === PHASE_LOST) startGame();
    }
    if (actions & ACTION_PAUSE && world.state.phase === PHASE_PLAY) { paused = !paused; ui.refresh(); }
    if (actions & ACTION_SPEED) { speedIndex = (speedIndex + 1) % SPEEDS.length; ui.refresh(); }
    if (actions & ACTION_ESC) ui.setSelected(-1);

    if (world.state.phase === PHASE_PLAY && !paused) {
      accumulator += dt * SPEEDS[speedIndex];
      let guard = 0;
      while (accumulator >= STEP && guard < 600) {
        const events = world.step(STEP);
        handleEvents(events);
        accumulator -= STEP;
        guard += 1;
        if (world.state.phase !== PHASE_PLAY) { accumulator = 0; break; }
      }
    } else {
      accumulator = 0;
    }

    screen = world.state.phase;
    renderer.draw(world.state, screen, elapsed);
    ui.refresh();
  }

  announce('Lantern Row. Press Space or click Start to open your market.');
  requestAnimationFrame(frame);
  window.__gameReady = true;
}

// Test hooks: the playtest drives the real game through these.
window.__game = {
  world,
  ui,
  audio,
  startGame,
  get screen() { return screen; },
  get paused() { return paused; },
  setPaused(v) { paused = v; },
  get speed() { return SPEEDS[speedIndex]; },
  setSpeedIndex(i) { speedIndex = i % SPEEDS.length; },
};

if (shot) runShot(shot);
else runGame();
