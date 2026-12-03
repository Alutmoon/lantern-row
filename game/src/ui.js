// Lantern Row — DOM layer: HUD, build bar, plot panel, overlays. Canvas stays the scene.
import {
  BUILDINGS, BUILD_ORDER, TOTAL_DAYS, WIN_NET_WORTH, UPGRADE_COST, STAFF_WAGE,
} from './config.js';
import { PHASE_PLAY, PHASE_SUMMARY, PHASE_WON, PHASE_LOST } from './state.js';

export function createUI(world, audio, hooks) {
  const $ = (id) => document.getElementById(id);
  const state = world.state;
  let selected = -1;
  let pendingType = null;
  let lastSummaryDay = 0;

  // ---- Build bar ----
  const bar = $('buildbar');
  for (const key of BUILD_ORDER) {
    const b = BUILDINGS[key];
    const card = document.createElement('button');
    card.className = 'build-card';
    card.id = `build-${key}`;
    card.innerHTML = `<span class="bc-name">${b.name}</span>` +
      `<span class="bc-cost">$${b.price}</span>` +
      `<span class="bc-info">${b.ticket ? `$${b.ticket} / sale · ${b.serve}s` : 'draws +45% visitors'}</span>` +
      `<span class="bc-desc">${b.desc}</span>`;
    card.addEventListener('click', () => {
      if (state.phase !== PHASE_PLAY) return;
      if (selected >= 0 && !state.plots[selected].type) {
        const err = world.buildPlot(selected, key);
        if (err) { flash(err, true); audio.error(); }
        else { audio.build(); pendingType = null; }
      } else {
        pendingType = pendingType === key ? null : key;
        flash(pendingType ? `${b.name} selected — click an empty plot.` : 'Build cancelled.');
        audio.click();
      }
      refresh();
    });
    bar.appendChild(card);
  }

  // ---- Top bar buttons ----
  $('btn-speed').addEventListener('click', () => { hooks.cycleSpeed(); audio.click(); });
  $('btn-pause').addEventListener('click', () => { hooks.togglePause(); audio.click(); });
  $('btn-endday').addEventListener('click', () => {
    if (state.phase !== PHASE_PLAY) return;
    world.endDayNow();
    audio.dayEnd();
    refresh();
  });
  $('btn-sound').addEventListener('click', () => {
    const on = audio.toggle();
    $('btn-sound').textContent = on ? 'Sound' : 'Muted';
    if (on) audio.click();
  });
  $('btn-help').addEventListener('click', () => { $('overlay-help').classList.remove('hidden'); audio.click(); });
  $('help-close').addEventListener('click', () => { $('overlay-help').classList.add('hidden'); audio.click(); });

  // ---- Overlays ----
  $('btn-start').addEventListener('click', () => {
    audio.build();
    hooks.startGame();
  });
  $('btn-nextday').addEventListener('click', () => {
    audio.click();
    world.nextDay();
    refresh();
  });
  $('btn-again').addEventListener('click', () => {
    audio.click();
    hooks.startGame();
  });
  $('btn-title-again').addEventListener('click', () => {
    audio.click();
    hooks.toTitle();
  });

  // ---- Plot panel ----
  $('panel-close').addEventListener('click', () => { setSelected(-1); audio.click(); });
  $('panel-upgrade').addEventListener('click', () => {
    const err = world.upgradePlot(selected);
    if (err) { flash(err, true); audio.error(); } else audio.build();
    refresh();
  });
  $('panel-hire').addEventListener('click', () => {
    const err = world.hireStaff(selected);
    if (err) { flash(err, true); audio.error(); } else audio.coin();
    refresh();
  });
  $('panel-fire').addEventListener('click', () => {
    const err = world.fireStaff(selected);
    if (err) { flash(err, true); audio.error(); } else audio.click();
    refresh();
  });
  $('panel-demolish').addEventListener('click', () => {
    const err = world.demolishPlot(selected);
    if (err) { flash(err, true); audio.error(); } else { audio.build(); setSelected(-1); }
    refresh();
  });

  function flash(text, isError) {
    const t = $('toast');
    t.textContent = text;
    t.classList.toggle('error', !!isError);
    t.classList.remove('hidden');
    clearTimeout(flash._timer);
    flash._timer = setTimeout(() => t.classList.add('hidden'), 3200);
  }

  function setSelected(i) {
    selected = i;
    window.__selectedPlot = i;
    if (i >= 0 && pendingType && state.phase === PHASE_PLAY && !state.plots[i].type) {
      const err = world.buildPlot(i, pendingType);
      if (err) { flash(err, true); audio.error(); }
      else { audio.build(); pendingType = null; }
    }
    refresh();
  }

  function refresh() {
    // HUD numbers.
    $('hud-money').textContent = `$${state.cash}`;
    $('hud-day').textContent = `Day ${state.day} / ${TOTAL_DAYS}`;
    $('hud-fame').textContent = `★ ${Math.round(state.fame)}`;
    $('hud-served').textContent = `${state.stats.served} served`;
    $('hud-worth').textContent = `Worth $${world.netWorth()} / $${WIN_NET_WORTH}`;
    $('hud-event').textContent = state.phase === PHASE_PLAY ? state.event.name : '';
    const dayFrac = state.phase === PHASE_PLAY ? state.timeOfDay : 0;
    $('daybar-fill').style.width = `${Math.round(dayFrac * 100)}%`;
    $('btn-speed').textContent = `${hooks.speed()}x`;
    $('btn-pause').textContent = hooks.paused() ? 'Resume' : 'Pause';

    // Build cards: affordable highlight, pending highlight.
    for (const key of BUILD_ORDER) {
      const card = $(`build-${key}`);
      const b = BUILDINGS[key];
      card.classList.toggle('cant', state.cash < b.price || state.phase !== PHASE_PLAY);
      card.classList.toggle('pending', pendingType === key);
    }

    // Plot panel.
    const panel = $('panel');
    if (selected < 0 || state.phase === 'title') {
      panel.classList.add('hidden');
    } else {
      const p = state.plots[selected];
      panel.classList.remove('hidden');
      if (!p.type) {
        $('panel-title').textContent = `Plot ${selected + 1} — empty`;
        $('panel-body').innerHTML = 'Pick a stall below to build here. Demolishing refunds 30% of the build cost.';
        $('panel-actions').classList.add('hidden');
      } else {
        const b = BUILDINGS[p.type];
        $('panel-title').textContent = `${b.name}${p.level ? ' ★ LV2' : ''}`;
        const ticket = Math.round(b.ticket * (p.level ? 1.6 : 1));
        $('panel-body').innerHTML =
          `<div>Ticket: <b>$${ticket}</b> per sale · serves in <b>${(b.serve * (p.level ? 0.75 : 1) * (p.staff ? 0.5 : 1)).toFixed(1)}s</b></div>` +
          `<div>Queue: <b>${p.queue.length}</b> waiting · Staff: <b>${p.staff ? '1 hand ($' + STAFF_WAGE + '/day)' : 'none'}</b></div>` +
          `<div>Upkeep: <b>$${b.upkeep}/day</b> · Appeal: <b>${b.appeal}x</b></div>`;
        $('panel-actions').classList.remove('hidden');
        $('panel-upgrade').disabled = p.level >= 1 || p.type === 'stage' || state.cash < UPGRADE_COST;
        $('panel-upgrade').textContent = p.level >= 1 ? 'Max level' : `Upgrade ($${UPGRADE_COST})`;
        $('panel-hire').disabled = !!p.staff || p.type === 'stage';
        $('panel-fire').disabled = !p.staff;
        $('panel-hire').textContent = `Hire hand ($${STAFF_WAGE}/day)`;
      }
    }

    // Overlays by phase.
    $('overlay-title').classList.toggle('hidden', state.phase !== 'title');
    const summary = $('overlay-summary');
    if (state.phase === PHASE_SUMMARY && state.summary) {
      if (lastSummaryDay !== state.summary.day) {
        lastSummaryDay = state.summary.day;
        fillSummary(state.summary);
        audio.dayEnd();
      }
      summary.classList.remove('hidden');
    } else {
      summary.classList.add('hidden');
    }
    const end = $('overlay-end');
    if (state.phase === PHASE_WON || state.phase === PHASE_LOST) {
      end.classList.remove('hidden');
      fillEnd();
    } else {
      end.classList.add('hidden');
    }
    if (state.message) flash(state.message, false);
  }

  function moneyRow(label, value, cls) {
    return `<div class="srow ${cls || ''}"><span>${label}</span><span>${value}</span></div>`;
  }

  function fillSummary(s) {
    $('summary-title').textContent = `Day ${s.day} — books closed`;
    $('summary-body').innerHTML =
      moneyRow('Sales', `+$${s.revenue}`) +
      moneyRow('Tips', `+$${s.tips}`) +
      moneyRow('Wages', `-$${s.wages}`) +
      moneyRow('Rent + upkeep', `-$${s.rent + s.upkeep}`) +
      moneyRow(`Customers served: ${s.served} · walked off: ${s.lost}`, '') +
      moneyRow('Profit', `${s.profit >= 0 ? '+' : ''}$${s.profit}`, s.profit >= 0 ? 'good' : 'bad') +
      moneyRow('Cash now', `$${s.cash}`) +
      moneyRow('Net worth', `$${s.netWorth} / $${WIN_NET_WORTH} by Day ${TOTAL_DAYS}`);
  }

  function fillEnd() {
    const won = state.phase === PHASE_WON;
    $('end-title').textContent = won ? 'Lantern Row is yours!' : 'The Row goes dark…';
    $('end-body').innerHTML = won
      ? `<p>You reached <b>$${world.netWorth()}</b> net worth — the night market's finest row of stalls, and the town's favourite evening out.</p>`
      : `<p>${state.cash < 0 ? 'Bankrupt — the books would not balance.' : `Day ${TOTAL_DAYS} ended at <b>$${world.netWorth()}</b> net worth, short of the $${WIN_NET_WORTH} goal.`} The lanterns dim, but the Row remembers its traders.</p>` +
        `<p>Days played: <b>${state.day}</b> · Customers served: <b>${state.total.served}</b> · Total revenue: <b>$${state.total.revenue}</b> · Stalls built: <b>${state.total.built}</b></p>`;
    $('btn-again').textContent = won ? 'Play again' : 'Try again';
  }

  function setBest(best) {
    $('best-line').textContent = best > 0 ? `Best net worth so far: $${best}` : 'No market run yet — make the Row shine.';
  }

  return { refresh, setSelected, getSelected: () => selected, flash, setBest };
}
