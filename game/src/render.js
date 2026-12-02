// All drawing: the garden, the gardener with the watering can, the seed and
// harvest inventories, the season calendar, and the title / pause / season-end
// screens. Everything is drawn on Canvas 2D from the world state, so a screenshot
// is always a frame of the real game.

import { CROPS, FIELD, FONT, LAYOUT, PALETTE, SEASONS } from './config.js';
import { isRipe, plotRect, seasonForDay, sellPrice, stageOf } from './world.js';

export const SCREEN_TITLE = 0;
export const SCREEN_PLAY = 1;
export const SCREEN_PAUSED = 2;
export const SCREEN_OVER = 3;

const SEED_CARD_H = 96;
const SEED_CARD_GAP = 8;

export function seedCardRect(i) {
  const p = LAYOUT.seedPanel;
  return { x: p.x + 6, y: p.y + 34 + i * (SEED_CARD_H + SEED_CARD_GAP), width: p.width - 12, height: SEED_CARD_H };
}

export function endDayButtonRect() {
  const p = LAYOUT.harvestPanel;
  return { x: p.x + 8, y: p.y + p.height - 58, width: p.width - 16, height: 44 };
}

export function buyButtonRect() {
  const p = LAYOUT.seedPanel;
  return { x: p.x + 8, y: p.y + p.height - 58, width: p.width - 16, height: 44 };
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, s, x, y, size, color, weight, align) {
  ctx.fillStyle = color;
  ctx.font = `${weight || '600'} ${size}px ${FONT}`;
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(s, x, y);
}

function soilColor(moisture) {
  if (moisture >= 70) return PALETTE.soilWet;
  if (moisture >= 40) return PALETTE.soilMoist;
  return PALETTE.soilDry;
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function fit() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = FIELD.width * dpr;
    canvas.height = FIELD.height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  fit();
  window.addEventListener('resize', fit);

  function drawSky(state) {
    const season = seasonForDay(state.day);
    const g = ctx.createLinearGradient(0, 0, 0, FIELD.height);
    g.addColorStop(0, season.sky[0]);
    g.addColorStop(0.55, season.sky[1]);
    g.addColorStop(1, '#f3e3b0');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    // Sun and drifting clouds.
    const sunX = 1180 - state.day * 4;
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath();
    ctx.arc(sunX, 34, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 3; i += 1) {
      const cx = ((state.time * 6 + i * 420) % 1400) - 60;
      const cy = 18 + i * 16;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 42, 12, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 26, cy + 4, 30, 10, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // Rolling hills behind the beds.
    ctx.fillStyle = season.hill;
    ctx.beginPath();
    ctx.moveTo(0, 108);
    ctx.quadraticCurveTo(320, 82, 640, 104);
    ctx.quadraticCurveTo(960, 124, 1280, 96);
    ctx.lineTo(1280, 112);
    ctx.lineTo(0, 112);
    ctx.closePath();
    ctx.fill();
  }

  function drawTopBar(state, score) {
    const bar = LAYOUT.topBar;
    ctx.fillStyle = 'rgba(58,44,24,0.92)';
    ctx.fillRect(bar.x, bar.y, bar.width, bar.height);
    text(ctx, '☀ SUNROOT GARDEN', 14, 38, 24, '#ffe9a8', '800');
    text(ctx, `🪙 ${state.gold}g`, 300, 38, 20, '#ffd94d', '800');
    text(ctx, `SCORE ${score}`, 430, 38, 20, '#ffffff', '800');
    const season = seasonForDay(state.day);
    text(ctx, `DAY ${state.day}/30 · ${season.name.toUpperCase()}`, 580, 38, 20, '#ffffff', '700');
    const weatherIcon = state.weather === 'rain' ? '🌧 RAIN' : state.weather === 'cloudy' ? '☁ CLOUDY' : '☀ SUNNY';
    text(ctx, weatherIcon, 830, 38, 18, state.weather === 'rain' ? '#7ec8f2' : '#ffe9a8', '700');
    const star = CROPS.find((c) => c.season === season.id);
    text(ctx, `★ ${star.short} x2`, 1010, 38, 18, '#ffb62e', '800');
    text(ctx, 'N: End Day', 1160, 38, 15, '#d8c49a', '600');
  }

  function drawCalendar(state) {
    const cal = LAYOUT.calendar;
    ctx.fillStyle = '#3a2c18';
    ctx.fillRect(cal.x, cal.y, cal.width, cal.height);
    text(ctx, 'SEASON CALENDAR', 12, cal.y + 23, 12, '#ffe9a8', '800');
    const cellW = 36;
    const gap = 1;
    const x0 = 150;
    for (let d = 1; d <= 30; d += 1) {
      const season = seasonForDay(d);
      const x = x0 + (d - 1) * (cellW + gap);
      ctx.fillStyle = d < state.day ? 'rgba(255,255,255,0.25)' : season.id === 'spring' ? '#a8d89a' : season.id === 'summer' ? '#f7d774' : '#e8a05c';
      roundRect(ctx, x, cal.y + 5, cellW, 26, 4);
      ctx.fill();
      if (d === state.day) {
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 3;
        roundRect(ctx, x, cal.y + 5, cellW, 26, 4);
        ctx.stroke();
      }
      text(ctx, String(d), x + cellW / 2, cal.y + 23, 12, d < state.day ? '#e8e0cc' : '#3a2c18', d === state.day ? '800' : '600', 'center');
      if (d === 1) text(ctx, 'SPR', x + 2, cal.y + 3, 8, '#ffe9a8', '700');
      if (d === 11) text(ctx, 'SUM', x + 2, cal.y + 3, 8, '#ffe9a8', '700');
      if (d === 21) text(ctx, 'AUT', x + 2, cal.y + 3, 8, '#ffe9a8', '700');
    }
  }

  function drawSeedPanel(state) {
    const p = LAYOUT.seedPanel;
    ctx.fillStyle = PALETTE.panel;
    roundRect(ctx, p.x, p.y, p.width, p.height, 10);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 2;
    roundRect(ctx, p.x, p.y, p.width, p.height, 10);
    ctx.stroke();
    text(ctx, '🌱 SEEDS  (1–5)', p.x + 10, p.y + 24, 15, PALETTE.ink, '800');
    for (let i = 0; i < CROPS.length; i += 1) {
      const crop = CROPS[i];
      const r = seedCardRect(i);
      const selected = state.selectedSeed === i;
      ctx.fillStyle = selected ? '#fff0b8' : '#ffffff';
      roundRect(ctx, r.x, r.y, r.width, r.height, 8);
      ctx.fill();
      ctx.strokeStyle = selected ? '#e8a400' : '#d8c49a';
      ctx.lineWidth = selected ? 3 : 1.5;
      roundRect(ctx, r.x, r.y, r.width, r.height, 8);
      ctx.stroke();
      drawCropMini(crop, r.x + 30, r.y + 36, 3);
      text(ctx, `${i + 1} ${crop.name}`, r.x + 56, r.y + 22, 14, PALETTE.ink, '800');
      text(ctx, `Grows ${crop.grow}d · Sells ${crop.sell}g`, r.x + 56, r.y + 40, 12, PALETTE.muted, '600');
      const starCrop = CROPS.find((c) => c.season === seasonForDay(state.day).id);
      if (crop === starCrop) {
        text(ctx, '★ SEASON STAR x2', r.x + 56, r.y + 58, 12, '#c07f00', '800');
      } else if (crop.season === seasonForDay(state.day).id) {
        text(ctx, '★ In season x2', r.x + 56, r.y + 58, 12, '#c07f00', '800');
      } else {
        text(ctx, `Sells ${sellPrice(i, state.day)}g`, r.x + 56, r.y + 58, 12, PALETTE.muted, '600');
      }
      text(ctx, `Have: ${state.seeds[i]}`, r.x + 56, r.y + 80, 13, PALETTE.ink, '700');
      text(ctx, `Buy ${crop.cost}g`, r.x + r.width - 10, r.y + 80, 12, state.gold >= crop.cost ? '#2e7d32' : '#c0392b', '700', 'right');
    }
    const b = buyButtonRect();
    ctx.fillStyle = state.gold >= CROPS[state.selectedSeed].cost ? '#2e7d32' : '#9a8a6a';
    roundRect(ctx, b.x, b.y, b.width, b.height, 8);
    ctx.fill();
    text(ctx, `BUY 1 ${CROPS[state.selectedSeed].short} (B)`, b.x + b.width / 2, b.y + 28, 15, '#ffffff', '800', 'center');
  }

  function drawHarvestPanel(state, score) {
    const p = LAYOUT.harvestPanel;
    ctx.fillStyle = PALETTE.panel;
    roundRect(ctx, p.x, p.y, p.width, p.height, 10);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 2;
    roundRect(ctx, p.x, p.y, p.width, p.height, 10);
    ctx.stroke();
    text(ctx, '🧺 HARVEST', p.x + 10, p.y + 24, 15, PALETTE.ink, '800');
    for (let i = 0; i < CROPS.length; i += 1) {
      const crop = CROPS[i];
      const y = p.y + 52 + i * 34;
      drawCropMini(crop, p.x + 24, y + 2, 2);
      text(ctx, crop.short, p.x + 44, y + 10, 14, PALETTE.ink, '700');
      text(ctx, `x ${state.harvests[i]}`, p.x + p.width - 12, y + 10, 14, PALETTE.ink, '800', 'right');
      ctx.fillStyle = '#e8dcc0';
      ctx.fillRect(p.x + 44, y + 16, p.width - 56, 5);
      ctx.fillStyle = crop.body;
      ctx.fillRect(p.x + 44, y + 16, (p.width - 56) * Math.min(1, state.harvests[i] / 12), 5);
    }
    const y0 = p.y + 52 + 5 * 34 + 8;
    ctx.strokeStyle = '#d8c49a';
    ctx.beginPath();
    ctx.moveTo(p.x + 10, y0);
    ctx.lineTo(p.x + p.width - 10, y0);
    ctx.stroke();
    text(ctx, `Harvested: ${state.harvestCount}`, p.x + 10, y0 + 24, 14, PALETTE.ink, '700');
    text(ctx, `Gold earned: ${state.goldEarned}g`, p.x + 10, y0 + 46, 14, PALETTE.ink, '700');
    text(ctx, `Best streak: ${state.bestStreak}`, p.x + 10, y0 + 68, 14, PALETTE.ink, '700');
    text(ctx, `Season score: ${score}`, p.x + 10, y0 + 90, 14, '#b8860b', '800');
    const season = seasonForDay(state.day);
    text(ctx, 'SEASON STAR', p.x + 10, y0 + 122, 12, '#c07f00', '800');
    const star = CROPS.find((c) => c.season === season.id);
    text(ctx, `${star.name} sells`, p.x + 10, y0 + 142, 13, PALETTE.ink, '700');
    text(ctx, `double in ${season.name}!`, p.x + 10, y0 + 162, 13, PALETTE.ink, '700');
    text(ctx, 'HOW TO PLAY', p.x + 10, y0 + 194, 12, PALETTE.muted, '800');
    const tips = [
      'Click a plot: plant,',
      'water, or harvest.',
      'Watered crops grow',
      'overnight. Dry 2 nights',
      '= withered. Rain is free',
      'water! Pull weeds by',
      'clicking them.',
    ];
    tips.forEach((t, i) => text(ctx, t, p.x + 10, y0 + 214 + i * 16, 12, PALETTE.muted, '600'));
    const b = endDayButtonRect();
    ctx.fillStyle = '#e2543e';
    roundRect(ctx, b.x, b.y, b.width, b.height, 8);
    ctx.fill();
    text(ctx, '🌙 END DAY  (N)', b.x + b.width / 2, b.y + 28, 16, '#ffffff', '800', 'center');
  }

  /** A small crop icon for the panels: ripe form of the crop. */
  function drawCropMini(crop, cx, cy, stage) {
    ctx.save();
    ctx.translate(cx, cy);
    if (crop.id === 'radish') {
      ctx.fillStyle = crop.leaf;
      ctx.beginPath(); ctx.ellipse(-5, -8, 4, 8, -0.4, 0, Math.PI * 2); ctx.ellipse(5, -8, 4, 8, 0.4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = crop.body;
      ctx.beginPath(); ctx.arc(0, 2, 9, 0, Math.PI * 2); ctx.fill();
    } else if (crop.id === 'carrot') {
      ctx.fillStyle = crop.leaf;
      ctx.beginPath(); ctx.ellipse(-4, -9, 3, 8, -0.3, 0, Math.PI * 2); ctx.ellipse(4, -9, 3, 8, 0.3, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = crop.body;
      ctx.beginPath(); ctx.moveTo(-6, -2); ctx.lineTo(6, -2); ctx.lineTo(0, 12); ctx.closePath(); ctx.fill();
    } else if (crop.id === 'tomato') {
      ctx.fillStyle = crop.leaf;
      ctx.beginPath(); ctx.arc(0, -4, 8, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = crop.body;
      ctx.beginPath(); ctx.arc(-6, 4, 6, 0, Math.PI * 2); ctx.arc(6, 4, 6, 0, Math.PI * 2); ctx.fill();
    } else if (crop.id === 'sunwort') {
      ctx.fillStyle = crop.leaf;
      ctx.fillRect(-1, -2, 2, 12);
      ctx.fillStyle = crop.body;
      for (let i = 0; i < 8; i += 1) {
        const a = (i / 8) * Math.PI * 2;
        ctx.beginPath(); ctx.ellipse(Math.cos(a) * 8, -6 + Math.sin(a) * 8, 4, 2.5, a, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = '#7a4a12';
      ctx.beginPath(); ctx.arc(0, -6, 5, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.fillStyle = crop.body;
      ctx.beginPath(); ctx.ellipse(0, 3, 11, 8, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = crop.dark;
      ctx.beginPath(); ctx.moveTo(0, -5); ctx.lineTo(0, 10); ctx.moveTo(-5, -3); ctx.quadraticCurveTo(-6, 4, -4, 10); ctx.moveTo(5, -3); ctx.quadraticCurveTo(6, 4, 4, 10); ctx.stroke();
      ctx.fillStyle = crop.leaf;
      ctx.beginPath(); ctx.ellipse(0, -7, 5, 3, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  function drawCrop(plot, rect, time) {
    const cx = rect.x + rect.width / 2;
    const baseY = rect.y + rect.height - 16;
    const crop = CROPS[plot.crop];
    const stage = stageOf(plot);
    const bob = stage === 3 ? Math.sin(time * 3 + plot.wobble) * 2 : 0;
    ctx.save();
    ctx.translate(cx, baseY + bob);
    if (stage === 0) {
      // Sprout: two fresh leaves.
      ctx.fillStyle = '#6fbf5e';
      ctx.beginPath(); ctx.ellipse(-8, -8, 7, 4, -0.5, 0, Math.PI * 2); ctx.ellipse(8, -8, 7, 4, 0.5, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#4d9e4a';
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -8); ctx.stroke();
    } else if (stage === 1) {
      // Leafy bush.
      ctx.fillStyle = crop.leaf;
      for (let i = 0; i < 5; i += 1) {
        const a = -Math.PI / 2 + (i - 2) * 0.45;
        ctx.beginPath(); ctx.ellipse(Math.cos(a) * 14, Math.sin(a) * 16, 9, 5, a, 0, Math.PI * 2); ctx.fill();
      }
    } else if (stage === 2) {
      // Budding: bush with coloured buds.
      ctx.fillStyle = crop.leaf;
      for (let i = 0; i < 5; i += 1) {
        const a = -Math.PI / 2 + (i - 2) * 0.45;
        ctx.beginPath(); ctx.ellipse(Math.cos(a) * 14, Math.sin(a) * 16, 9, 5, a, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = crop.body;
      for (let i = 0; i < 3; i += 1) {
        ctx.beginPath(); ctx.arc(-12 + i * 12, -26 - (i % 2) * 5, 5, 0, Math.PI * 2); ctx.fill();
      }
    } else {
      // Ripe: the full produce, glowing.
      ctx.fillStyle = 'rgba(255,224,102,0.5)';
      ctx.beginPath(); ctx.arc(0, -24, 30 + Math.sin(time * 4 + plot.wobble) * 3, 0, Math.PI * 2); ctx.fill();
      ctx.save();
      ctx.scale(2.2, 2.2);
      drawCropMini(crop, 0, -10, 3);
      ctx.restore();
      text(ctx, '✦', 26, -34, 16, '#fff3b0', '800');
    }
    ctx.restore();
    // Growth progress pips.
    for (let i = 0; i < crop.grow; i += 1) {
      ctx.fillStyle = i < plot.grown ? '#2e7d32' : 'rgba(255,255,255,0.55)';
      ctx.beginPath();
      ctx.arc(rect.x + 14 + i * 12, rect.y + 12, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    if (plot.moisture >= 40) {
      ctx.fillStyle = '#4db2e8';
      ctx.beginPath();
      ctx.moveTo(rect.x + rect.width - 16, rect.y + 18);
      ctx.quadraticCurveTo(rect.x + rect.width - 24, rect.y + 6, rect.x + rect.width - 16, rect.y + 4);
      ctx.quadraticCurveTo(rect.x + rect.width - 8, rect.y + 6, rect.x + rect.width - 16, rect.y + 18);
      ctx.fill();
    } else if (plot.crop >= 0 && stage < 3) {
      ctx.fillStyle = 'rgba(90,60,20,0.7)';
      text(ctx, 'DRY', rect.x + rect.width - 12, rect.y + 18, 10, '#5a3c14', '800', 'right');
    }
  }

  function drawBeds(state) {
    const beds = LAYOUT.beds;
    ctx.fillStyle = 'rgba(125,90,51,0.35)';
    roundRect(ctx, beds.x - 8, beds.y - 8, beds.width + 16, beds.height + 16, 12);
    ctx.fill();
    for (let i = 0; i < state.plots.length; i += 1) {
      const plot = state.plots[i];
      const r = plotRect(i);
      ctx.fillStyle = PALETTE.bedWood;
      roundRect(ctx, r.x - 3, r.y - 3, r.width + 6, r.height + 6, 8);
      ctx.fill();
      ctx.fillStyle = soilColor(plot.moisture);
      roundRect(ctx, r.x, r.y, r.width, r.height, 6);
      ctx.fill();
      // Furrows in the soil.
      ctx.strokeStyle = 'rgba(0,0,0,0.12)';
      ctx.lineWidth = 2;
      for (let f = 1; f <= 3; f += 1) {
        ctx.beginPath();
        ctx.moveTo(r.x + 8, r.y + (r.height / 4) * f);
        ctx.lineTo(r.x + r.width - 8, r.y + (r.height / 4) * f);
        ctx.stroke();
      }
      if (plot.weed) {
        const cx = r.x + r.width / 2;
        const cy = r.y + r.height / 2;
        ctx.strokeStyle = '#3e7d33';
        ctx.lineWidth = 3;
        for (let s = -2; s <= 2; s += 1) {
          ctx.beginPath();
          ctx.moveTo(cx, cy + 14);
          ctx.quadraticCurveTo(cx + s * 8, cy - 6, cx + s * 12, cy - 22 - Math.abs(s) * -2);
          ctx.stroke();
        }
        ctx.fillStyle = '#9b59b6';
        ctx.beginPath(); ctx.arc(cx, cy - 24, 5, 0, Math.PI * 2); ctx.fill();
        text(ctx, 'WEED — click to pull', cx, r.y + 24, 11, '#ffffff', '800', 'center');
      } else if (plot.withered) {
        const cx = r.x + r.width / 2;
        const cy = r.y + r.height / 2;
        ctx.strokeStyle = '#8a6d3b';
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(cx - 14, cy + 12); ctx.quadraticCurveTo(cx - 8, cy - 8, cx - 16, cy - 20); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(cx + 10, cy + 12); ctx.quadraticCurveTo(cx + 14, cy - 4, cx + 6, cy - 18); ctx.stroke();
        text(ctx, 'WITHERED', cx, r.y + 24, 11, '#fff3e0', '800', 'center');
      } else if (plot.crop >= 0) {
        drawCrop(plot, r, state.time);
      } else {
        text(ctx, '+ plant', r.x + r.width / 2, r.y + r.height / 2 + 5, 13, 'rgba(255,255,255,0.6)', '700', 'center');
      }
    }
  }

  function drawGardener(state) {
    const g = state.gardener;
    const watering = state.watering;
    ctx.save();
    ctx.translate(g.x, g.y);
    // Shadow.
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.beginPath(); ctx.ellipse(0, 2, 22, 7, 0, 0, Math.PI * 2); ctx.fill();
    // Body: green apron over a cream shirt.
    ctx.fillStyle = '#f2e3c2';
    ctx.beginPath(); ctx.arc(0, -34, 11, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#3f8f3a';
    roundRect(ctx, -13, -26, 26, 26, 8);
    ctx.fill();
    // Straw hat.
    ctx.fillStyle = '#f2c94c';
    ctx.beginPath(); ctx.ellipse(0, -42, 17, 5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(0, -44, 9, Math.PI, 0); ctx.fill();
    // Eyes.
    ctx.fillStyle = '#3a2c18';
    ctx.beginPath(); ctx.arc(-4, -35, 1.6, 0, Math.PI * 2); ctx.arc(4, -35, 1.6, 0, Math.PI * 2); ctx.fill();
    // Arm + watering can, tilted while watering.
    ctx.strokeStyle = '#f2e3c2';
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(8, -20); ctx.lineTo(24, -12); ctx.stroke();
    ctx.save();
    ctx.translate(30, -8);
    ctx.rotate(watering ? -0.55 : -0.15);
    ctx.fillStyle = '#5b8db8';
    roundRect(ctx, -4, -10, 26, 18, 5);
    ctx.fill();
    ctx.fillStyle = '#7fb3d8';
    ctx.fillRect(18, -4, 14, 4);
    ctx.fillStyle = '#3d6a8c';
    ctx.fillRect(-8, -12, 5, 10);
    ctx.restore();
    if (watering) {
      ctx.fillStyle = '#4db2e8';
      for (let i = 0; i < 5; i += 1) {
        const dy = ((state.time * 260 + i * 22) % 60);
        ctx.beginPath();
        ctx.arc(48 + i * 3, 2 + dy, 2.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
    const label = '💧 watering can in hand';
    ctx.font = `700 11px ${FONT}`;
    const lw = ctx.measureText(label).width;
    ctx.fillStyle = 'rgba(255,248,230,0.92)';
    roundRect(ctx, g.x + 34, g.y - 2, lw + 12, 18, 9);
    ctx.fill();
    text(ctx, label, g.x + 40, g.y + 11, 11, '#3a2c18', '700');
  }

  function drawFloaters(state) {
    for (const f of state.floaters) {
      const a = 1 - f.age / f.life;
      ctx.globalAlpha = a;
      text(ctx, f.text, f.x, f.y - f.age * 34, 15, f.color, '800', 'center');
      ctx.globalAlpha = 1;
    }
    for (const p of state.particles) {
      ctx.globalAlpha = Math.max(0, 1 - p.age / p.life);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  }

  function drawSummary(state) {
    if (!state.summary || state.summaryTimer <= 0) return;
    const s = state.summary;
    const w = 460;
    const h = 92;
    const x = (FIELD.width - w) / 2;
    const y = 120;
    ctx.fillStyle = 'rgba(58,44,24,0.94)';
    roundRect(ctx, x, y, w, h, 10);
    ctx.fill();
    ctx.strokeStyle = '#ffd94d';
    ctx.lineWidth = 2;
    roundRect(ctx, x, y, w, h, 10);
    ctx.stroke();
    text(ctx, `🌙 Night ${s.day} — ${s.grew} crops grew · ${s.ripened} ripened`, x + 20, y + 30, 16, '#ffffff', '700');
    text(ctx, `${s.withered} withered · ${s.weeds} weeds sprouted · +${s.earned}g earned`, x + 20, y + 56, 14, '#ffe9a8', '600');
    text(ctx, `Tomorrow: ${s.weather === 'rain' ? '🌧 rain — free water!' : s.weather}`, x + 20, y + 80, 14, '#7ec8f2', '700');
  }

  function drawTitle(state, best) {
    ctx.fillStyle = 'rgba(40,30,12,0.45)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    const w = 640;
    const h = 430;
    const x = (FIELD.width - w) / 2;
    const y = 110;
    ctx.fillStyle = 'rgba(255,248,230,0.97)';
    roundRect(ctx, x, y, w, h, 16);
    ctx.fill();
    ctx.strokeStyle = '#c9a86a';
    ctx.lineWidth = 3;
    roundRect(ctx, x, y, w, h, 16);
    ctx.stroke();
    text(ctx, '☀ SUNROOT GARDEN', x + w / 2, y + 62, 44, '#3a2c18', '800', 'center');
    text(ctx, 'Grow a garden in 30 days — plant, water, harvest,', x + w / 2, y + 100, 17, '#6a5636', '600', 'center');
    text(ctx, 'and chase the crop each season rewards double.', x + w / 2, y + 124, 17, '#6a5636', '600', 'center');
    const lines = [
      '🖱 Click a plot to plant · water · harvest · pull weeds',
      '🌱 Keys 1–5 pick a seed · B buys a seed · Space waters',
      '🌙 N ends the day — watered crops grow overnight',
      '🌧 Rain waters everything for free · dry 2 nights withers',
      '★ Season star crop sells for DOUBLE in its season',
    ];
    lines.forEach((l, i) => text(ctx, l, x + w / 2, y + 168 + i * 30, 16, '#3a2c18', '600', 'center'));
    text(ctx, 'Click or press Enter to start', x + w / 2, y + 348, 20, '#e2543e', '800', 'center');
    if (best > 0) text(ctx, `Best season score: ${best}`, x + w / 2, y + 382, 15, '#8a744e', '700', 'center');
    else text(ctx, 'Your first season awaits — 24 plots, 5 crops, 3 seasons.', x + w / 2, y + 382, 15, '#8a744e', '700', 'center');
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(40,30,12,0.55)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    text(ctx, 'PAUSED', FIELD.width / 2, FIELD.height / 2 - 10, 54, '#ffffff', '800', 'center');
    text(ctx, 'Press P or click to keep gardening', FIELD.width / 2, FIELD.height / 2 + 34, 18, '#ffe9a8', '600', 'center');
  }

  function drawOver(state, score, best) {
    ctx.fillStyle = 'rgba(40,30,12,0.55)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    const w = 620;
    const h = 400;
    const x = (FIELD.width - w) / 2;
    const y = 140;
    ctx.fillStyle = 'rgba(255,248,230,0.97)';
    roundRect(ctx, x, y, w, h, 16);
    ctx.fill();
    ctx.strokeStyle = '#c9a86a';
    ctx.lineWidth = 3;
    roundRect(ctx, x, y, w, h, 16);
    ctx.stroke();
    text(ctx, '🍂 THE SEASON ENDS', x + w / 2, y + 58, 36, '#3a2c18', '800', 'center');
    text(ctx, 'FINAL SCORE', x + w / 2, y + 108, 16, '#8a744e', '800', 'center');
    text(ctx, String(score), x + w / 2, y + 168, 64, '#b8860b', '800', 'center');
    text(ctx, `Gold earned: ${state.goldEarned}g   ·   Harvested: ${state.harvestCount} crops`, x + w / 2, y + 212, 17, '#3a2c18', '700', 'center');
    text(ctx, `Best harvest streak: ${state.bestStreak}   ·   Best score: ${best}`, x + w / 2, y + 242, 17, '#3a2c18', '700', 'center');
    text(ctx, 'A new season is waiting in the same soil.', x + w / 2, y + 288, 15, '#6a5636', '600', 'center');
    text(ctx, 'Press R or click to play again', x + w / 2, y + 332, 19, '#e2543e', '800', 'center');
  }

  function draw(state, screen, best, score) {
    drawSky(state);
    drawBeds(state);
    drawTopBar(state, score);
    drawCalendar(state);
    drawSeedPanel(state);
    drawHarvestPanel(state, score);
    drawGardener(state);
    drawFloaters(state);
    drawSummary(state);
    if (screen === SCREEN_TITLE) drawTitle(state, best);
    else if (screen === SCREEN_PAUSED) drawPaused();
    else if (screen === SCREEN_OVER) drawOver(state, score, best);
  }

  return { draw, fit };
}
