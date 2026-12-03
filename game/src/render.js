// Lantern Row — canvas renderer: dusk plaza, stalls, customers, staff, lantern light.
import { STAGE, PLOT, GATE, BUILDINGS } from './config.js';
import { plotCentre } from './state.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_SUMMARY = 'summary';
export const SCREEN_WON = 'won';
export const SCREEN_LOST = 'lost';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  canvas.width = STAGE.width;
  canvas.height = STAGE.height;

  function drawSky(t) {
    const g = ctx.createLinearGradient(0, 0, 0, STAGE.height);
    g.addColorStop(0, '#1b1440');
    g.addColorStop(0.45, '#4a2b6b');
    g.addColorStop(0.75, '#8a4b6e');
    g.addColorStop(1, '#c96f4a');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, STAGE.width, STAGE.height);
    // Stars.
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    for (let i = 0; i < 40; i += 1) {
      const x = (i * 317) % STAGE.width;
      const y = (i * 173) % 120;
      const tw = 0.4 + 0.6 * Math.abs(Math.sin(t * 0.7 + i));
      ctx.globalAlpha = tw * 0.8;
      ctx.fillRect(x, y, 2, 2);
    }
    ctx.globalAlpha = 1;
    // Low moon.
    ctx.fillStyle = '#f5e6c8';
    ctx.beginPath();
    ctx.arc(1120, 62, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(245,230,200,0.25)';
    ctx.beginPath();
    ctx.arc(1120, 62, 44, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawGround() {
    // Plaza cobbles.
    ctx.fillStyle = '#5d4a68';
    ctx.fillRect(0, 130, STAGE.width, STAGE.height - 130);
    ctx.strokeStyle = 'rgba(0,0,0,0.18)';
    ctx.lineWidth = 1;
    for (let y = 150; y < STAGE.height; y += 34) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(STAGE.width, y);
      ctx.stroke();
    }
    for (let x = 0; x < STAGE.width; x += 46) {
      ctx.beginPath();
      ctx.moveTo(x, 130);
      ctx.lineTo(x, STAGE.height);
      ctx.stroke();
    }
    // Warm pool of light in the middle of the square.
    const g = ctx.createRadialGradient(640, 380, 40, 640, 380, 520);
    g.addColorStop(0, 'rgba(255,190,90,0.20)');
    g.addColorStop(1, 'rgba(255,190,90,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 130, STAGE.width, STAGE.height - 130);
    // Gate at the bottom, labelled at the left where the build bar never covers it.
    ctx.fillStyle = '#3a2b4d';
    ctx.fillRect(GATE.x - 90, 676, 180, 44);
    ctx.fillStyle = '#f2b705';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('— GATE —', 12, 700);
  }

  function drawLanternStrings(t) {
    // Two strings of paper lanterns across the sky, swaying gently.
    for (const [y0, count] of [[64, 9], [108, 11]]) {
      ctx.strokeStyle = 'rgba(20,10,30,0.8)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, y0 - 24);
      ctx.quadraticCurveTo(640, y0 + 26, STAGE.width, y0 - 24);
      ctx.stroke();
      for (let i = 0; i < count; i += 1) {
        const x = ((i + 0.5) / count) * STAGE.width;
        const sag = 26 * Math.sin((Math.PI * (i + 0.5)) / count);
        const y = y0 - 24 + sag + 8;
        const sway = Math.sin(t * 0.9 + i * 1.3) * 3;
        const hue = ['#ff5a4e', '#f2b705', '#ff8c42', '#e56b8c'][i % 4];
        ctx.fillStyle = hue;
        ctx.globalAlpha = 0.28;
        ctx.beginPath();
        ctx.arc(x + sway, y, 20, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.beginPath();
        ctx.ellipse(x + sway, y, 9, 12, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(0,0,0,0.35)';
        ctx.fillRect(x + sway - 4, y - 14, 8, 3);
        ctx.fillRect(x + sway - 4, y + 11, 8, 3);
      }
    }
  }

  function drawPlot(i, plot, t, selected) {
    const c = plotCentre(i);
    const x = c.x - PLOT.w / 2;
    const y = c.y - PLOT.h / 2;
    if (!plot.type) {
      ctx.save();
      ctx.setLineDash([8, 7]);
      ctx.strokeStyle = selected ? '#ffd94d' : 'rgba(255,255,255,0.45)';
      ctx.lineWidth = selected ? 3 : 2;
      roundRect(ctx, x, y, PLOT.w, PLOT.h, 12);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.font = 'bold 26px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('+', c.x, c.y + 4);
      ctx.font = '12px system-ui, sans-serif';
      ctx.fillText('empty plot', c.x, c.y + 26);
      ctx.restore();
      return;
    }
    const b = BUILDINGS[plot.type];
    // Stall base.
    ctx.fillStyle = 'rgba(0,0,0,0.30)';
    roundRect(ctx, x + 4, y + 10, PLOT.w, PLOT.h, 12);
    ctx.fill();
    ctx.fillStyle = '#6b4a2f';
    roundRect(ctx, x + 8, y + 34, PLOT.w - 16, PLOT.h - 44, 8);
    ctx.fill();
    // Counter.
    ctx.fillStyle = '#8a5a3b';
    roundRect(ctx, x + 8, y + PLOT.h - 34, PLOT.w - 16, 24, 6);
    ctx.fill();
    // Awning.
    ctx.fillStyle = b.roof;
    ctx.beginPath();
    ctx.moveTo(x + 2, y + 36);
    ctx.lineTo(x + PLOT.w - 2, y + 36);
    ctx.lineTo(x + PLOT.w - 10, y + 6);
    ctx.lineTo(x + 10, y + 6);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = b.colour;
    for (let s = 0; s < 5; s += 1) {
      const sx = x + 12 + s * ((PLOT.w - 24) / 5);
      ctx.fillRect(sx, y + 36, (PLOT.w - 24) / 10, 10);
    }
    // Stall sign.
    ctx.fillStyle = '#2a1a33';
    roundRect(ctx, c.x - 52, y - 2, 104, 20, 10);
    ctx.fill();
    ctx.fillStyle = '#ffe9a8';
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(plot.level ? `${b.short.toUpperCase()} ★` : b.short.toUpperCase(), c.x, y + 12);
    // Type dressing.
    drawDressing(plot.type, x, y, t);
    // Staff behind the counter.
    if (plot.staff) drawFigure(c.x - 30, y + PLOT.h - 40, '#f5f0e6', 0, true);
    // Serve progress ring over the counter.
    if (plot.serving && plot.serveTimer > 0) {
      const total = BUILDINGS[plot.type].serve * (plot.level ? 0.75 : 1) * (plot.staff ? 0.5 : 1);
      const frac = 1 - Math.max(0, plot.serveTimer) / total;
      ctx.strokeStyle = 'rgba(255,255,255,0.35)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(c.x + 52, y + PLOT.h - 22, 11, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = '#7CFC98';
      ctx.beginPath();
      ctx.arc(c.x + 52, y + PLOT.h - 22, 11, -Math.PI / 2, -Math.PI / 2 + frac * Math.PI * 2);
      ctx.stroke();
    }
    // Selection ring.
    if (selected) {
      ctx.strokeStyle = '#ffd94d';
      ctx.lineWidth = 3;
      roundRect(ctx, x - 3, y - 3, PLOT.w + 6, PLOT.h + 6, 14);
      ctx.stroke();
    }
  }

  function drawDressing(type, x, y, t) {
    const cx = x + PLOT.w / 2;
    const cy = y + 62;
    ctx.save();
    if (type === 'noodle') {
      ctx.fillStyle = '#3a3a3a';
      ctx.beginPath();
      ctx.ellipse(cx, cy + 12, 34, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f7d774';
      ctx.beginPath();
      ctx.ellipse(cx, cy + 9, 28, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      // Steam.
      ctx.strokeStyle = 'rgba(255,255,255,0.65)';
      ctx.lineWidth = 2;
      for (let s = -1; s <= 1; s += 1) {
        ctx.beginPath();
        ctx.moveTo(cx + s * 12, cy - 2);
        ctx.quadraticCurveTo(cx + s * 12 + Math.sin(t * 2 + s) * 5, cy - 14, cx + s * 12, cy - 24);
        ctx.stroke();
      }
    } else if (type === 'sweet') {
      const cols = ['#ff5a4e', '#f2b705', '#4d96ff', '#7b2fbe'];
      for (let s = 0; s < 4; s += 1) {
        ctx.fillStyle = cols[s];
        ctx.beginPath();
        ctx.arc(cx - 36 + s * 24, cy + 8, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.5)';
        ctx.beginPath();
        ctx.arc(cx - 39 + s * 24, cy + 5, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (type === 'toy') {
      ctx.fillStyle = '#ff5a4e';
      ctx.beginPath();
      ctx.moveTo(cx, cy - 14);
      ctx.lineTo(cx + 18, cy + 8);
      ctx.lineTo(cx - 18, cy + 8);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.7)';
      ctx.beginPath();
      ctx.moveTo(cx, cy + 8);
      ctx.lineTo(cx + 8, cy + 22);
      ctx.stroke();
      ctx.fillStyle = '#4d96ff';
      ctx.beginPath();
      ctx.arc(cx + 34, cy + 10, 9, 0, Math.PI * 2);
      ctx.fill();
    } else if (type === 'tea') {
      ctx.fillStyle = '#2e933c';
      ctx.beginPath();
      ctx.ellipse(cx, cy + 10, 22, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(cx - 4, cy - 12, 8, 12);
      ctx.strokeStyle = '#2e933c';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(cx + 22, cy + 4, 8, -Math.PI / 2, Math.PI / 2);
      ctx.stroke();
      ctx.fillStyle = '#f5e6c8';
      for (let s = -1; s <= 1; s += 1) {
        ctx.fillRect(cx + s * 18 - 4, cy + 14, 8, 6);
      }
    } else if (type === 'lantern') {
      for (let s = -1; s <= 1; s += 1) {
        const lx = cx + s * 30;
        const glow = 0.7 + 0.3 * Math.sin(t * 2 + s * 2);
        ctx.fillStyle = `rgba(242,183,5,${0.25 * glow})`;
        ctx.beginPath();
        ctx.arc(lx, cy + 6, 20, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#f2b705';
        ctx.beginPath();
        ctx.ellipse(lx, cy + 6, 8, 11, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (type === 'stage') {
      ctx.fillStyle = '#7b2fbe';
      ctx.fillRect(cx - 52, cy + 12, 104, 10);
      drawFigure(cx, cy + 2, '#ffd94d', t, false);
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 16px system-ui, sans-serif';
      ctx.fillText('♪', cx - 34, cy - 6 + Math.sin(t * 3) * 3);
      ctx.fillText('♫', cx + 30, cy - 10 + Math.cos(t * 2.4) * 3);
    }
    ctx.restore();
  }

  function drawFigure(x, y, shirt, t, staff) {
    const bob = staff ? 0 : Math.sin(t * 8 + x) * 1.5;
    ctx.fillStyle = '#f2c89b';
    ctx.beginPath();
    ctx.arc(x, y - 14 + bob, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = shirt;
    ctx.beginPath();
    ctx.moveTo(x - 7, y + 6 + bob);
    ctx.lineTo(x - 6, y - 8 + bob);
    ctx.lineTo(x + 6, y - 8 + bob);
    ctx.lineTo(x + 7, y + 6 + bob);
    ctx.closePath();
    ctx.fill();
    if (staff) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(x - 6, y - 6 + bob, 12, 9);
    }
  }

  function drawCustomers(state, t) {
    const sorted = [...state.customers].sort((a, b) => a.y - b.y);
    for (const c of sorted) {
      drawFigure(c.x, c.y, c.shirt, c.bob, false);
      if (c.critic) {
        ctx.strokeStyle = '#ffd94d';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(c.x, c.y - 14, 11, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = '#ffd94d';
        ctx.font = 'bold 11px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('★', c.x, c.y - 26);
      }
      if (c.mode === 'queue') {
        const frac = Math.min(1, c.wait / c.patience);
        if (frac > 0.45) {
          ctx.fillStyle = 'rgba(0,0,0,0.5)';
          ctx.fillRect(c.x - 12, c.y - 32, 24, 4);
          ctx.fillStyle = frac > 0.8 ? '#f87171' : '#f2b705';
          ctx.fillRect(c.x - 12, c.y - 32, 24 * frac, 4);
        }
      }
    }
  }

  function drawFloaters(state) {
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    for (const f of state.floaters) {
      ctx.globalAlpha = Math.min(1, f.life);
      ctx.fillStyle = f.colour;
      ctx.fillText(f.text, f.x, f.y - (1.4 - f.life) * 30);
    }
    ctx.globalAlpha = 1;
  }

  function draw(state, screen, t) {
    drawSky(t);
    drawGround();
    const selected = window.__selectedPlot ?? -1;
    for (let i = 0; i < state.plots.length; i += 1) {
      drawPlot(i, state.plots[i], t, i === selected);
    }
    drawCustomers(state, t);
    drawFloaters(state);
    drawLanternStrings(t);
  }

  return { draw };
}
