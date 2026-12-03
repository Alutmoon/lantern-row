// Lantern Row — input: mouse picks a plot, keys build and drive the day.
import { PLOT, STAGE } from './config.js';
import { plotCentre } from './state.js';

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_SPEED = 4;
export const ACTION_ESC = 8;

export function createInput(canvas, onPlotClick) {
  let actions = 0;
  let buildKey = -1;

  function toLocal(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * STAGE.width,
      y: ((event.clientY - rect.top) / rect.height) * STAGE.height,
    };
  }

  function pickPlot(x, y) {
    for (let i = 0; i < 9; i += 1) {
      const c = plotCentre(i);
      if (Math.abs(x - c.x) <= PLOT.w / 2 + 4 && Math.abs(y - c.y) <= PLOT.h / 2 + 4) return i;
    }
    return -1;
  }

  canvas.addEventListener('pointerdown', (event) => {
    const p = toLocal(event);
    const i = pickPlot(p.x, p.y);
    if (i >= 0) onPlotClick(i);
    else onPlotClick(-1);
  });

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    if (event.key >= '1' && event.key <= '6') buildKey = Number(event.key) - 1;
    else if (event.key === ' ' || event.key === 'Enter') { actions |= ACTION_CONFIRM; event.preventDefault(); }
    else if (event.key === 'p' || event.key === 'P') actions |= ACTION_PAUSE;
    else if (event.key === 'f' || event.key === 'F') actions |= ACTION_SPEED;
    else if (event.key === 'Escape') actions |= ACTION_ESC;
  });

  return {
    takeActions() { const a = actions; actions = 0; return a; },
    takeBuildKey() { const k = buildKey; buildKey = -1; return k; },
  };
}
