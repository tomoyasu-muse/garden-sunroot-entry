// Boot and the one loop: input is read every frame, the world animates in fixed
// 1/60 s steps, and the renderer paints what is there. The game moves between four
// screens: title, play, paused and season over. Clicks on the garden use the
// world's smart click (plant, water, harvest, pull a weed); clicks on the panels
// pick a seed, buy one, or end the day.
//
// ?seed=N fixes the weather and weeds. ?shot=start|play|harvest|season (with
// &seed=N) stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { BEST_KEY } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_SEASON_OVER, plotAt } from './world.js';
import {
  ACTION_BUY,
  ACTION_CONFIRM,
  ACTION_END_DAY,
  ACTION_MUTE,
  ACTION_PAUSE,
  ACTION_RESTART,
  ACTION_WATER,
  createInput,
} from './input.js';
import { createAudio } from './audio.js';
import {
  SCREEN_OVER,
  SCREEN_PAUSED,
  SCREEN_PLAY,
  SCREEN_TITLE,
  buyButtonRect,
  createRenderer,
  endDayButtonRect,
  seedCardRect,
} from './render.js';
import { stageShot } from './shots.js';

const STEP = 1 / 60;
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function playEventSounds(events) {
  for (const e of events) {
    if (e === 'plant') audio.plant();
    else if (e === 'water') audio.water();
    else if (e === 'harvest') audio.harvest();
    else if (e === 'coin') audio.coin();
    else if (e === 'weed') audio.weed();
    else if (e === 'error') audio.error();
    else if (e === 'day') audio.dayEnd();
    else if (e === 'season') audio.seasonEnd();
  }
}

function inRect(x, y, r) {
  return x >= r.x && x < r.x + r.width && y >= r.y && y < r.y + r.height;
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best, world.score());
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    world.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce('Playing. Day 1 of 30, Spring. Click a plot to plant your first seed.');
  }

  function endSeason() {
    screen = SCREEN_OVER;
    const score = world.score();
    if (score > best) {
      best = score;
      saveBest(best);
    }
    announce(`The season ends. Final score ${score}. Best ${best}.`);
  }

  function endDay() {
    const result = world.endDay();
    playEventSounds(world.takeEvents());
    if (result & EVENT_SEASON_OVER) endSeason();
    else {
      const s = world.state.summary;
      announce(`Night ${s.day}: ${s.grew} crops grew, ${s.ripened} ripened, ${s.weeds} weeds sprouted. Day ${world.state.day} of 30.`);
    }
  }

  function handleClick(click) {
    audio.unlock();
    if (screen === SCREEN_TITLE) {
      startGame();
      return;
    }
    if (screen === SCREEN_OVER) {
      startGame();
      return;
    }
    if (screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      return;
    }
    // Panel buttons first.
    for (let i = 0; i < 5; i += 1) {
      if (inRect(click.x, click.y, seedCardRect(i))) {
        world.state.selectedSeed = i;
        return;
      }
    }
    if (inRect(click.x, click.y, buyButtonRect())) {
      if (world.buySeed(world.state.selectedSeed)) playEventSounds(world.takeEvents());
      else playEventSounds(world.takeEvents());
      return;
    }
    if (inRect(click.x, click.y, endDayButtonRect())) {
      endDay();
      return;
    }
    const plot = plotAt(click.x, click.y);
    if (plot >= 0) {
      world.interactAt(plot);
      playEventSounds(world.takeEvents());
    }
  }

  function handleActions() {
    const actions = input.takeActions();
    const seedPick = input.takeSeedPick();
    if (seedPick >= 0 && screen === SCREEN_PLAY) world.state.selectedSeed = seedPick;
    if (actions & ACTION_MUTE) {
      const muted = audio.toggleMute();
      announce(muted ? 'Muted.' : 'Sound on.');
    }
    if (actions & ACTION_RESTART && (screen === SCREEN_OVER || screen === SCREEN_TITLE)) startGame();
    else if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_OVER)) startGame();
    else if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    } else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Playing.');
    }
    if (screen !== SCREEN_PLAY) return;
    if (actions & ACTION_END_DAY) endDay();
    else if (actions & ACTION_BUY) {
      world.buySeed(world.state.selectedSeed);
      playEventSounds(world.takeEvents());
    } else if (actions & ACTION_WATER) {
      const plot = plotAt(input.mouse.x, input.mouse.y);
      if (plot >= 0) {
        world.waterAt(plot);
        playEventSounds(world.takeEvents());
      }
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    for (const click of input.takeClicks()) handleClick(click);
    handleActions();
    // The gardener follows the pointer.
    world.state.gardener.tx = input.mouse.x;
    world.state.gardener.ty = input.mouse.y + 10;
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY)) {
        world.step(STEP);
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(world.state, screen, best, world.score());
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  // Test hook: the playtest reads the live state through this, nothing else uses it.
  window.__sunroot = { world, get screen() { return screen; }, get best() { return best; } };
  announce('Sunroot Garden. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
