// The garden's rules: planting, watering, growth, weather, weeds, withering and
// the season. Pure state and arithmetic — no DOM, no canvas — so the same file runs
// in the browser and in a headless Node simulation.
//
// A crop grows one step per night, but only on a plot wet enough to drink: moisture
// carries between days, so watering today is what grows tomorrow. A plot left dry
// two nights in a row withers. Rain waters every plot for free. Weeds sprout on
// empty plots overnight and must be pulled before anything can grow there.

import {
  CROPS,
  LAYOUT,
  MOISTURE,
  SEASONS,
  SEASON_DAYS,
  START_GOLD,
  WEEDS_PER_NIGHT,
  WITHER_AFTER_DRY,
  COMPOST_GOLD,
} from './config.js';

export const EVENT_NONE = 0;
export const EVENT_SEASON_OVER = 1;

export const PLOT_COUNT = LAYOUT.bedsRows * LAYOUT.bedsCols;

/** The season a day belongs to (1-based day). */
export function seasonForDay(day) {
  for (const s of SEASONS) {
    if (day >= s.from && day <= s.to) return s;
  }
  return SEASONS[SEASONS.length - 1];
}

/** Weather for a day, drawn from the world's seeded random: sunny, cloudy or rain. */
function weatherFor(random) {
  const roll = random();
  if (roll < 0.6) return 'sunny';
  if (roll < 0.82) return 'cloudy';
  return 'rain';
}

/** The price a crop sells for today: double in its home season. */
export function sellPrice(cropIndex, day) {
  const crop = CROPS[cropIndex];
  return crop.season === seasonForDay(day).id ? crop.sell * 2 : crop.sell;
}

/** Growth stage of a plot: 0 sprout, 1 leafy, 2 budding, 3 ripe. */
export function stageOf(plot) {
  if (plot.crop < 0) return -1;
  const crop = CROPS[plot.crop];
  const p = plot.grown / crop.grow;
  if (p >= 1) return 3;
  if (p >= 0.66) return 2;
  if (p >= 0.33) return 1;
  return 0;
}

export function isRipe(plot) {
  return plot.crop >= 0 && stageOf(plot) === 3;
}

/** The rectangle of plot `index`, in logical pixels. */
export function plotRect(index) {
  const beds = LAYOUT.beds;
  const colW = (beds.width - (LAYOUT.bedsCols - 1) * LAYOUT.bedGapX) / LAYOUT.bedsCols;
  const rowH = (beds.height - (LAYOUT.bedsRows - 1) * LAYOUT.bedGapY) / LAYOUT.bedsRows;
  const row = Math.floor(index / LAYOUT.bedsCols);
  const col = index % LAYOUT.bedsCols;
  return {
    x: beds.x + col * (colW + LAYOUT.bedGapX),
    y: beds.y + row * (rowH + LAYOUT.bedGapY),
    width: colW,
    height: rowH,
  };
}

/** Which plot, if any, a logical point falls on. */
export function plotAt(x, y) {
  for (let i = 0; i < PLOT_COUNT; i += 1) {
    const r = plotRect(i);
    if (x >= r.x && x < r.x + r.width && y >= r.y && y < r.y + r.height) return i;
  }
  return -1;
}

function freshPlot() {
  return { crop: -1, grown: 0, moisture: 0, weed: false, withered: false, dry: 0, wobble: 0 };
}

export function createWorld(random) {
  const state = {
    day: 1,
    gold: START_GOLD,
    seeds: CROPS.map((c) => c.seedStart),
    harvests: CROPS.map(() => 0),
    harvestCount: 0,
    goldEarned: 0,
    earnedToday: 0,
    selectedSeed: 0,
    weather: 'sunny',
    weatherTomorrow: 'cloudy',
    plots: [],
    particles: [],
    floaters: [],
    events: [],
    summary: null,
    summaryTimer: 0,
    seasonOver: false,
    bestStreak: 0,
    streak: 0,
    watering: false,
    waterPlot: -1,
    waterTimer: 0,
    gardener: { x: 640, y: 400, tx: 640, ty: 400 },
    time: 0,
  };

  function reset() {
    state.day = 1;
    state.gold = START_GOLD;
    state.seeds = CROPS.map((c) => c.seedStart);
    state.harvests = CROPS.map(() => 0);
    state.harvestCount = 0;
    state.goldEarned = 0;
    state.earnedToday = 0;
    state.selectedSeed = 0;
    state.weather = 'sunny';
    state.weatherTomorrow = weatherFor(random);
    state.plots = [];
    for (let i = 0; i < PLOT_COUNT; i += 1) {
      const p = freshPlot();
      p.wobble = random() * Math.PI * 2;
      state.plots.push(p);
    }
    state.particles = [];
    state.floaters = [];
    state.events = [];
    state.summary = null;
    state.summaryTimer = 0;
    state.seasonOver = false;
    state.bestStreak = 0;
    state.streak = 0;
    state.watering = false;
    state.waterPlot = -1;
    state.waterTimer = 0;
    state.gardener = { x: 640, y: 400, tx: 640, ty: 400 };
    state.time = 0;
  }

  function burst(x, y, color, n, speed) {
    for (let i = 0; i < n; i += 1) {
      const a = random() * Math.PI * 2;
      const v = speed * (0.4 + random() * 0.8);
      state.particles.push({
        x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 30,
        life: 0.5 + random() * 0.4, age: 0, color, size: 2 + random() * 3,
      });
    }
  }

  function floater(x, y, text, color) {
    state.floaters.push({ x, y, text, color, age: 0, life: 1.4 });
  }

  function plotCentre(i) {
    const r = plotRect(i);
    return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
  }

  /** The smart click: weed, withered crop, ripe harvest, plant, or water — in that order. */
  function interactAt(index) {
    if (index < 0 || index >= PLOT_COUNT) return;
    const plot = state.plots[index];
    const c = plotCentre(index);
    if (plot.weed) {
      plot.weed = false;
      state.gold += COMPOST_GOLD;
      state.events.push('weed');
      burst(c.x, c.y, '#7fae5a', 10, 70);
      floater(c.x, c.y - 20, `+${COMPOST_GOLD} compost`, '#7fae5a');
      return;
    }
    if (plot.withered) {
      plot.withered = false;
      plot.crop = -1;
      plot.grown = 0;
      plot.dry = 0;
      state.gold += COMPOST_GOLD;
      state.events.push('weed');
      burst(c.x, c.y, '#a98a5a', 8, 60);
      floater(c.x, c.y - 20, `+${COMPOST_GOLD} compost`, '#a98a5a');
      return;
    }
    if (isRipe(plot)) {
      harvestAt(index);
      return;
    }
    if (plot.crop < 0) {
      plantAt(index);
      return;
    }
    waterAt(index);
  }

  function plantAt(index) {
    const plot = state.plots[index];
    if (plot.crop >= 0 || plot.weed || plot.withered) return false;
    const seed = state.selectedSeed;
    if (state.seeds[seed] <= 0) {
      state.events.push('error');
      const c = plotCentre(index);
      floater(c.x, c.y - 20, 'No seeds! Press B to buy', '#c0392b');
      return false;
    }
    state.seeds[seed] -= 1;
    plot.crop = seed;
    plot.grown = 0;
    plot.moisture = Math.max(plot.moisture, 30);
    plot.dry = 0;
    state.events.push('plant');
    const c = plotCentre(index);
    burst(c.x, c.y + 20, CROPS[seed].leaf, 10, 60);
    return true;
  }

  function waterAt(index) {
    const plot = state.plots[index];
    if (plot.crop < 0) return false;
    plot.moisture = MOISTURE.watered;
    plot.dry = 0;
    state.watering = true;
    state.waterPlot = index;
    state.waterTimer = 0.45;
    state.events.push('water');
    const c = plotCentre(index);
    burst(c.x, c.y - 10, '#4db2e8', 12, 90);
    return true;
  }

  function harvestAt(index) {
    const plot = state.plots[index];
    if (!isRipe(plot)) return false;
    const crop = CROPS[plot.crop];
    const price = sellPrice(plot.crop, state.day);
    state.harvests[plot.crop] += 1;
    state.harvestCount += 1;
    state.gold += price;
    state.goldEarned += price;
    state.earnedToday += price;
    state.streak += 1;
    if (state.streak > state.bestStreak) state.bestStreak = state.streak;
    const c = plotCentre(index);
    state.events.push('harvest');
    state.events.push('coin');
    burst(c.x, c.y, crop.body, 16, 110);
    burst(c.x, c.y, '#ffe066', 8, 80);
    floater(c.x, c.y - 30, `+${price}g ${crop.short}`, '#b8860b');
    plot.crop = -1;
    plot.grown = 0;
    plot.moisture = 20;
    plot.dry = 0;
    return true;
  }

  function buySeed(index) {
    const crop = CROPS[index];
    if (state.gold < crop.cost) {
      state.events.push('error');
      return false;
    }
    state.gold -= crop.cost;
    state.seeds[index] += 1;
    state.events.push('coin');
    return true;
  }

  /** Harvest every ripe crop at once (H key). */
  function harvestAll() {
    let n = 0;
    for (let i = 0; i < PLOT_COUNT; i += 1) {
      if (isRipe(state.plots[i]) && harvestAt(i)) n += 1;
    }
    return n;
  }

  function endDay() {
    if (state.seasonOver) return EVENT_SEASON_OVER;
    let grew = 0;
    let ripened = 0;
    let withered = 0;
    const rainy = state.weather === 'rain';
    for (const plot of state.plots) {
      if (plot.weed || plot.withered || plot.crop < 0) continue;
      if (rainy) plot.moisture = MOISTURE.rain;
      if (plot.moisture >= MOISTURE.needed) {
        const wasRipe = isRipe(plot);
        plot.grown += 1;
        plot.moisture = Math.max(0, plot.moisture - MOISTURE.dryLoss);
        plot.dry = 0;
        grew += 1;
        if (!wasRipe && isRipe(plot)) ripened += 1;
      } else {
        plot.moisture = 0;
        plot.dry += 1;
        if (plot.dry >= WITHER_AFTER_DRY) {
          plot.withered = true;
          withered += 1;
        }
      }
    }
    // Weeds sprout on empty plots overnight.
    let weeds = 0;
    const empties = [];
    for (let i = 0; i < PLOT_COUNT; i += 1) {
      const p = state.plots[i];
      if (p.crop < 0 && !p.weed && !p.withered) empties.push(i);
    }
    for (let k = 0; k < WEEDS_PER_NIGHT && empties.length > 0; k += 1) {
      if (random() < 0.55) {
        const pick = empties.splice(Math.floor(random() * empties.length), 1)[0];
        state.plots[pick].weed = true;
        weeds += 1;
      }
    }
    if (state.earnedToday === 0) state.streak = 0;
    state.summary = {
      day: state.day, grew, ripened, withered, weeds,
      earned: state.earnedToday, weather: state.weatherTomorrow,
    };
    state.summaryTimer = 3.2;
    state.earnedToday = 0;
    state.weather = state.weatherTomorrow;
    state.weatherTomorrow = weatherFor(random);
    state.events.push('day');
    state.day += 1;
    if (state.day > SEASON_DAYS) {
      state.seasonOver = true;
      state.day = SEASON_DAYS;
      state.events.push('season');
      return EVENT_SEASON_OVER;
    }
    return EVENT_NONE;
  }

  /** Season score: gold earned from harvests plus ten per crop harvested. */
  function score() {
    return state.goldEarned + state.harvestCount * 10;
  }

  function step(dt) {
    state.time += dt;
    if (state.waterTimer > 0) {
      state.waterTimer -= dt;
      if (state.waterTimer <= 0) state.watering = false;
      else if (state.waterPlot >= 0 && random() < 0.5) {
        const c = plotCentre(state.waterPlot);
        state.particles.push({
          x: c.x + 40 + (random() - 0.5) * 20, y: c.y - 46,
          vx: -30 - random() * 40, vy: 120 + random() * 60,
          life: 0.4, age: 0, color: '#4db2e8', size: 2.5,
        });
      }
    }
    if (state.summaryTimer > 0) state.summaryTimer -= dt;
    for (const p of state.particles) {
      p.age += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 160 * dt;
    }
    state.particles = state.particles.filter((p) => p.age < p.life);
    for (const f of state.floaters) f.age += dt;
    state.floaters = state.floaters.filter((f) => f.age < f.life);
    // The gardener drifts toward the pointer.
    const g = state.gardener;
    g.x += (g.tx - g.x) * Math.min(1, dt * 14);
    g.y += (g.ty - g.y) * Math.min(1, dt * 14);
  }

  reset();

  return {
    state,
    reset,
    interactAt,
    plantAt,
    waterAt,
    harvestAt,
    harvestAll,
    buySeed,
    endDay,
    score,
    step,
    takeEvents() {
      return state.events.splice(0, state.events.length);
    },
  };
}
