// Lantern Row — screenshot scenes behind ?shot=title|play|customers|profit.
// Each plays the real rules forward from a fresh market with a fixed seed and a
// simple build plan, so every frame is what a real game looks like.
import { STEP, DAY_SECONDS, EVENTS } from './config.js';
import { PHASE_PLAY, PHASE_SUMMARY, PHASE_TITLE } from './state.js';

const SAMPLE = STEP;

function runFor(world, seconds) {
  const steps = Math.round(seconds / SAMPLE);
  for (let i = 0; i < steps; i += 1) {
    if (world.state.phase !== PHASE_PLAY) break;
    world.step(SAMPLE);
  }
}

function buildPlan(world, plan) {
  for (const [plot, type, staff] of plan) {
    const err = world.buildPlot(plot, type);
    if (err) throw new Error(`shot build failed: ${err}`);
    if (staff) world.hireStaff(plot);
  }
}

/** Stage `name` and return the screen the renderer should draw over it. */
export function stageShot(name, world) {
  world.reset();
  world.startGame();
  // Staging funds the market so the scenes can show a full row of stalls;
  // the build plan below is what a player could reach by mid-game.
  world.state.cash = 2000;
  if (name === 'title') {
    buildPlan(world, [[3, 'noodle', true], [4, 'tea', false], [5, 'lantern', false], [1, 'sweet', false]]);
    runFor(world, 26);
    world.state.phase = PHASE_TITLE;
    return { screen: PHASE_TITLE };
  }
  if (name === 'customers') {
    // Festival night + a stage: the busiest the Row gets, queues at the stalls.
    world.state.event = EVENTS[0];
    buildPlan(world, [[0, 'stage', false], [1, 'lantern', false], [3, 'noodle', true], [4, 'tea', true], [5, 'toy', false], [7, 'sweet', true]]);
    runFor(world, 58);
    return { screen: PHASE_PLAY };
  }
  if (name === 'profit') {
    buildPlan(world, [[3, 'noodle', true], [4, 'tea', false], [5, 'sweet', false]]);
    // Play the whole first day out, then sit on the profit screen.
    runFor(world, DAY_SECONDS + 2);
    if (world.state.phase !== PHASE_SUMMARY) throw new Error('profit scene did not reach the summary');
    return { screen: PHASE_SUMMARY };
  }
  // Default: play — a busy mid-day market with a stage and a queue.
  buildPlan(world, [[0, 'stage', false], [3, 'noodle', true], [4, 'tea', true], [5, 'lantern', false], [7, 'toy', false], [8, 'sweet', false]]);
  world.upgradePlot(3);
  runFor(world, 38);
  return { screen: PHASE_PLAY };
}
