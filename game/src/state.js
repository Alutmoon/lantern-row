// Lantern Row — the market simulation: plots, stalls, staff, customers, days, money.
// Pure logic, no DOM: the renderer paints `state`, the UI calls the actions below.
import {
  STEP, DAY_SECONDS, TOTAL_DAYS, START_CASH, WIN_NET_WORTH, DAILY_RENT, STAFF_WAGE,
  PLOT, GATE, BUILDINGS, UPGRADE_COST, UPGRADE_TICKET_MULT, UPGRADE_SERVE_MULT,
  STAGE_FOOTFALL_MULT, STAFF_SERVE_MULT, MAX_QUEUE, BASE_FOOTFALL,
  FAME_FOOTFALL_PER_POINT, FAME_PER_HAPPY, FAME_PER_ANGRY, FAME_PER_LANTERN,
  PATIENCE, TIP_CHANCE, TIP_MULT, EVENTS,
} from './config.js';

export const EVENT_SALE = 1;
export const EVENT_ANGRY = 2;
export const EVENT_DAY_END = 4;
export const EVENT_BUILT = 8;
export const EVENT_WIN = 16;
export const EVENT_LOSE = 32;
export const EVENT_CRITIC = 64;

export const PHASE_TITLE = 'title';
export const PHASE_PLAY = 'play';
export const PHASE_SUMMARY = 'summary';
export const PHASE_WON = 'won';
export const PHASE_LOST = 'lost';

const SHIRTS = ['#e4572e', '#4d96ff', '#2e933c', '#f2b705', '#e56b8c', '#7b2fbe', '#17a398', '#ff7f51'];
let nextCustomerId = 1;

export function plotCentre(i) {
  const col = i % PLOT.cols;
  const row = Math.floor(i / PLOT.cols);
  return {
    x: PLOT.x + col * (PLOT.w + PLOT.gapX) + PLOT.w / 2,
    y: PLOT.y + row * (PLOT.h + PLOT.gapY) + PLOT.h / 2,
  };
}

// Where a customer stands while queuing at plot i, slot q (0 = at the counter).
export function queueSpot(i, q) {
  const c = plotCentre(i);
  return { x: c.x - 52 + q * 0, y: c.y + PLOT.h / 2 + 14 + q * 16 };
}

function emptyPlot() {
  return { type: null, level: 0, staff: false, serveTimer: 0, serving: null, queue: [] };
}

export function createWorld(random) {
  const state = {
    phase: PHASE_TITLE,
    day: 1,
    cash: START_CASH,
    fame: 5,
    timeOfDay: 0,
    plots: [],
    customers: [],
    floaters: [],
    event: EVENTS[3],
    spawnAcc: 0,
    criticSpawned: false,
    stats: { served: 0, lost: 0, revenue: 0, tips: 0 },
    dayStats: { revenue: 0, tips: 0, wages: 0, upkeep: 0, served: 0, lost: 0 },
    total: { revenue: 0, served: 0, lost: 0, built: 0 },
    summary: null,
    message: '',
    messageTimer: 0,
  };

  function reset() {
    state.phase = PHASE_TITLE;
    state.day = 1;
    state.cash = START_CASH;
    state.fame = 5;
    state.timeOfDay = 0;
    state.plots = Array.from({ length: 9 }, emptyPlot);
    state.customers = [];
    state.floaters = [];
    state.event = EVENTS[3];
    state.spawnAcc = 0;
    state.criticSpawned = false;
    state.stats = { served: 0, lost: 0, revenue: 0, tips: 0 };
    state.dayStats = { revenue: 0, tips: 0, wages: 0, upkeep: 0, served: 0, lost: 0 };
    state.total = { revenue: 0, served: 0, lost: 0, built: 0 };
    state.summary = null;
    state.message = '';
    state.messageTimer = 0;
    nextCustomerId = 1;
  }

  function netWorth() {
    let value = state.cash;
    for (const p of state.plots) {
      if (p.type) value += Math.round(BUILDINGS[p.type].price * 0.6 * (p.level ? 1.5 : 1));
    }
    return value;
  }

  function footfall() {
    let mult = state.event.mult * (1 + state.fame * FAME_FOOTFALL_PER_POINT);
    if (state.plots.some((p) => p.type === 'stage')) mult *= STAGE_FOOTFALL_MULT;
    return BASE_FOOTFALL * mult;
  }

  function pickStall(c) {
    const open = [];
    for (let i = 0; i < state.plots.length; i += 1) {
      const p = state.plots[i];
      if (!p.type || p.type === 'stage') continue;
      if (p.queue.length >= MAX_QUEUE) continue;
      open.push({ i, score: BUILDINGS[p.type].appeal / (1 + p.queue.length * 0.9) });
    }
    if (!open.length) return -1;
    let total = 0;
    for (const o of open) total += o.score;
    let roll = random.next() * total;
    for (const o of open) {
      roll -= o.score;
      if (roll <= 0) return o.i;
    }
    return open[open.length - 1].i;
  }

  function spawnCustomer(critic) {
    const plot = pickStall();
    if (plot < 0) return;
    const spot = queueSpot(plot, state.plots[plot].queue.length);
    const c = {
      id: nextCustomerId,
      x: GATE.x + random.range(-30, 30),
      y: GATE.y + random.range(0, 12),
      tx: spot.x,
      ty: spot.y,
      speed: random.range(52, 78),
      mode: 'walk',
      plot,
      wait: 0,
      patience: PATIENCE * random.range(0.85, 1.2),
      shirt: SHIRTS[Math.floor(random.next() * SHIRTS.length)],
      critic: !!critic,
      bob: random.next() * Math.PI * 2,
    };
    nextCustomerId += 1;
    state.plots[plot].queue.push(c.id);
    state.customers.push(c);
  }

  function floater(x, y, text, colour) {
    state.floaters.push({ x, y, text, colour: colour || '#ffd94d', life: 1.4 });
  }

  function serveCustomer(plotIndex, customer) {
    const p = state.plots[plotIndex];
    const b = BUILDINGS[p.type];
    let ticket = b.ticket * (p.level ? UPGRADE_TICKET_MULT : 1);
    ticket = Math.round(ticket);
    let tip = 0;
    if (customer.critic) {
      tip = 25;
      state.fame = Math.min(100, state.fame + 5);
    } else if (random.next() < TIP_CHANCE) {
      tip = Math.max(1, Math.round(ticket * TIP_MULT));
    }
    state.cash += ticket + tip;
    state.stats.revenue += ticket + tip;
    state.dayStats.revenue += ticket;
    state.dayStats.tips += tip;
    state.total.revenue += ticket + tip;
    state.stats.served += 1;
    state.dayStats.served += 1;
    state.total.served += 1;
    state.fame = Math.min(100, state.fame + FAME_PER_HAPPY);
    const c = plotCentre(plotIndex);
    floater(c.x, c.y - PLOT.h / 2 - 6, `+$${ticket + tip}`, customer.critic ? '#ffd94d' : '#a7f3d0');
    customer.mode = 'leave';
    customer.tx = GATE.x + random.range(-40, 40);
    customer.ty = GATE.y + random.range(0, 10);
    p.serving = null;
    p.serveTimer = 0;
    return EVENT_SALE | (customer.critic ? EVENT_CRITIC : 0);
  }

  function removeCustomer(id) {
    const idx = state.customers.findIndex((c) => c.id === id);
    if (idx >= 0) state.customers.splice(idx, 1);
  }

  function settleDay() {
    const wages = state.plots.filter((p) => p.type && p.staff).length * STAFF_WAGE;
    const upkeep = state.plots.reduce((s, p) => s + (p.type ? BUILDINGS[p.type].upkeep : 0), 0);
    // Opening day is rent-free: the town waives the square's rent while you set up.
    const rent = state.day === 1 ? 0 : DAILY_RENT;
    const costs = rent + wages + upkeep;
    state.cash -= costs;
    state.dayStats.wages = wages;
    state.dayStats.upkeep = upkeep + rent;
    const profit = state.dayStats.revenue + state.dayStats.tips - costs;
    state.summary = {
      day: state.day,
      revenue: state.dayStats.revenue,
      tips: state.dayStats.tips,
      wages,
      rent,
      upkeep,
      costs,
      profit,
      served: state.dayStats.served,
      lost: state.dayStats.lost,
      cash: state.cash,
      netWorth: netWorth(),
    };
    // Clear the square for the night.
    for (const p of state.plots) { p.queue = []; p.serving = null; p.serveTimer = 0; }
    state.customers = [];
    state.floaters = [];
    if (state.cash < 0) {
      state.phase = PHASE_LOST;
      return EVENT_DAY_END | EVENT_LOSE;
    }
    if (state.day >= TOTAL_DAYS) {
      state.phase = netWorth() >= WIN_NET_WORTH ? PHASE_WON : PHASE_LOST;
      return EVENT_DAY_END | (state.phase === PHASE_WON ? EVENT_WIN : EVENT_LOSE);
    }
    state.phase = PHASE_SUMMARY;
    return EVENT_DAY_END;
  }

  function step(dt) {
    if (state.phase !== PHASE_PLAY) return 0;
    let events = 0;
    state.timeOfDay += dt / DAY_SECONDS;
    if (state.messageTimer > 0) {
      state.messageTimer -= dt;
      if (state.messageTimer <= 0) state.message = '';
    }
    for (const f of state.floaters) f.life -= dt;
    state.floaters = state.floaters.filter((f) => f.life > 0);

    // Lantern shops slowly light up the Row's fame.
    const lanterns = state.plots.filter((p) => p.type === 'lantern').length;
    state.fame = Math.min(100, state.fame + lanterns * FAME_PER_LANTERN * dt);

    // Spawn visitors.
    state.spawnAcc += footfall() * dt;
    while (state.spawnAcc >= 1) {
      state.spawnAcc -= 1;
      spawnCustomer(false);
    }
    if (state.event.critic && !state.criticSpawned && state.timeOfDay > 0.35) {
      state.criticSpawned = true;
      spawnCustomer(true);
      state.message = 'The food critic has arrived — serve them fast!';
      state.messageTimer = 4;
    }

    // Move customers, serve, lose the impatient.
    for (let ci = state.customers.length - 1; ci >= 0; ci -= 1) {
      const c = state.customers[ci];
      c.bob += dt * 6;
      const dx = c.tx - c.x;
      const dy = c.ty - c.y;
      const dist = Math.hypot(dx, dy);
      const stepLen = c.speed * dt;
      if (dist > stepLen) {
        c.x += (dx / dist) * stepLen;
        c.y += (dy / dist) * stepLen;
      } else {
        c.x = c.tx;
        c.y = c.ty;
        if (c.mode === 'walk') {
          c.mode = 'queue';
        } else if (c.mode === 'leave') {
          removeCustomer(c.id);
          continue;
        }
      }
      if (c.mode === 'queue') {
        const p = state.plots[c.plot];
        const qi = p.queue.indexOf(c.id);
        if (qi < 0) { c.mode = 'leave'; continue; }
        const spot = queueSpot(c.plot, qi);
        c.tx = spot.x;
        c.ty = spot.y;
        c.wait += dt;
        if (qi === 0 && !p.serving) {
          p.serving = c.id;
          const b = BUILDINGS[p.type];
          let serve = b.serve * (p.level ? UPGRADE_SERVE_MULT : 1);
          if (p.staff) serve *= STAFF_SERVE_MULT;
          p.serveTimer = serve;
        }
        if (c.wait > c.patience) {
          p.queue.splice(qi, 1);
          if (p.serving === c.id) { p.serving = null; p.serveTimer = 0; }
          state.fame = Math.max(0, state.fame + FAME_PER_ANGRY);
          state.stats.lost += 1;
          state.dayStats.lost += 1;
          state.total.lost += 1;
          const cc = plotCentre(c.plot);
          floater(cc.x, cc.y - PLOT.h / 2 - 6, 'walked off!', '#f87171');
          c.mode = 'leave';
          c.tx = GATE.x;
          c.ty = GATE.y;
          events |= EVENT_ANGRY;
        }
      }
    }

    // Serve the head of each queue.
    for (let i = 0; i < state.plots.length; i += 1) {
      const p = state.plots[i];
      if (!p.type || p.type === 'stage' || !p.serving) continue;
      p.serveTimer -= dt;
      if (p.serveTimer <= 0) {
        const c = state.customers.find((x) => x.id === p.serving);
        p.queue.shift();
        if (c) events |= serveCustomer(i, c);
        else { p.serving = null; }
      }
    }

    if (state.timeOfDay >= 1) {
      state.timeOfDay = 1;
      events |= settleDay();
    }
    return events;
  }

  function buildPlot(i, type) {
    const p = state.plots[i];
    if (state.phase !== PHASE_PLAY) return 'The market is closed right now.';
    if (p.type) return 'That plot is already built on.';
    const b = BUILDINGS[type];
    if (!b) return 'Unknown stall.';
    if (state.cash < b.price) return `Need $${b.price} — you have $${state.cash}.`;
    state.cash -= b.price;
    state.plots[i] = { type, level: 0, staff: false, serveTimer: 0, serving: null, queue: [] };
    state.total.built += 1;
    const c = plotCentre(i);
    floater(c.x, c.y - 20, b.name, '#ffffff');
    return null;
  }

  function demolishPlot(i) {
    const p = state.plots[i];
    if (!p.type) return 'Nothing to demolish.';
    state.cash += Math.round(BUILDINGS[p.type].price * 0.3);
    state.plots[i] = emptyPlot();
    return null;
  }

  function upgradePlot(i) {
    const p = state.plots[i];
    if (!p.type || p.type === 'stage') return 'This stall cannot be upgraded.';
    if (p.level >= 1) return 'Already at the top level.';
    if (state.cash < UPGRADE_COST) return `Upgrade costs $${UPGRADE_COST}.`;
    state.cash -= UPGRADE_COST;
    p.level = 1;
    return null;
  }

  function hireStaff(i) {
    const p = state.plots[i];
    if (!p.type || p.type === 'stage') return 'This stall needs no staff.';
    if (p.staff) return 'Already staffed.';
    p.staff = true;
    return null;
  }

  function fireStaff(i) {
    const p = state.plots[i];
    if (!p.staff) return 'No staff to let go.';
    p.staff = false;
    return null;
  }

  function startGame() {
    reset();
    state.phase = PHASE_PLAY;
    state.event = pickEvent(1);
    state.message = `${state.event.name}: ${state.event.text}`;
    state.messageTimer = 4;
  }

  function pickEvent(day) {
    if (day === 1) return EVENTS[3];
    let total = 0;
    for (const e of EVENTS) total += e.weight;
    let roll = random.next() * total;
    for (const e of EVENTS) {
      roll -= e.weight;
      if (roll <= 0) return e;
    }
    return EVENTS[3];
  }

  function nextDay() {
    if (state.phase !== PHASE_SUMMARY) return;
    state.day += 1;
    state.timeOfDay = 0;
    state.dayStats = { revenue: 0, tips: 0, wages: 0, upkeep: 0, served: 0, lost: 0 };
    state.event = pickEvent(state.day);
    state.criticSpawned = false;
    state.spawnAcc = 0;
    state.phase = PHASE_PLAY;
    state.message = `Day ${state.day} — ${state.event.name}: ${state.event.text}`;
    state.messageTimer = 4;
  }

  function endDayNow() {
    if (state.phase !== PHASE_PLAY) return 0;
    state.timeOfDay = 1;
    return settleDay();
  }

  reset();
  return {
    state, reset, step, buildPlot, demolishPlot, upgradePlot, hireStaff, fireStaff,
    startGame, nextDay, endDayNow, netWorth, plotCentre,
  };
}
