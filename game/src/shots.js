// The screenshot scenes behind ?shot=start|play|harvest|season. Each one stages a
// real world with the game's own rules — planted crops at several growth stages,
// watered and dry soil, weeds, harvests already in the basket — so every frame is
// what a short game really looks like, and the same seed always gives the same frame.

import { CROPS } from './config.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

/** Plant a crop at a plot with a chosen growth stage and moisture. */
function stagePlot(world, index, crop, grown, moisture) {
  const plot = world.state.plots[index];
  plot.crop = crop;
  plot.grown = grown;
  plot.moisture = moisture;
  plot.weed = false;
  plot.withered = false;
  plot.dry = 0;
}

function stageWeed(world, index) {
  const plot = world.state.plots[index];
  plot.crop = -1;
  plot.weed = true;
}

function stageWithered(world, index, crop) {
  const plot = world.state.plots[index];
  plot.crop = crop;
  plot.grown = 1;
  plot.moisture = 0;
  plot.dry = 2;
  plot.withered = true;
}

/** A garden with every stage on show: sprouts, leafy, budding and ripe, across crops. */
function mixedGarden(world) {
  // Row 1: radishes at every stage.
  stagePlot(world, 0, 0, 0, 90);
  stagePlot(world, 1, 0, 1, 80);
  stagePlot(world, 2, 0, 1, 30);
  stagePlot(world, 3, 0, 2, 95);
  stagePlot(world, 4, 0, 2, 60);
  stagePlot(world, 5, 0, 1, 0);
  // Row 2: carrots and tomatoes, mid-growth.
  stagePlot(world, 6, 1, 1, 85);
  stagePlot(world, 7, 1, 2, 70);
  stagePlot(world, 8, 1, 3, 90);
  stagePlot(world, 9, 2, 1, 80);
  stagePlot(world, 10, 2, 2, 40);
  stagePlot(world, 11, 2, 3, 75);
  // Row 3: sunworts and a pumpkin patch.
  stagePlot(world, 12, 3, 2, 88);
  stagePlot(world, 13, 3, 4, 65);
  stagePlot(world, 14, 3, 5, 92);
  stagePlot(world, 15, 4, 3, 70);
  stagePlot(world, 16, 4, 5, 55);
  stagePlot(world, 17, 4, 6, 80);
  // Row 4: ripe crops, a weed and a withered plant for texture.
  stagePlot(world, 18, 0, 2, 90);
  stagePlot(world, 19, 1, 3, 85);
  stagePlot(world, 20, 2, 4, 95);
  stagePlot(world, 21, 3, 5, 90);
  stageWeed(world, 22);
  stageWithered(world, 23, 1);
}

function placeGardener(world, plotIndex) {
  const beds = { x: 204, y: 104, width: 872, height: 608 };
  const colW = (beds.width - 5 * 8) / 6;
  const rowH = (beds.height - 3 * 10) / 4;
  const row = Math.floor(plotIndex / 6);
  const col = plotIndex % 6;
  const x = beds.x + col * (colW + 8) + colW / 2;
  const y = beds.y + row * (rowH + 10) + rowH + 58;
  world.state.gardener.x = x;
  world.state.gardener.y = y;
  world.state.gardener.tx = x;
  world.state.gardener.ty = y;
}

function setBasket(world, day, gold, goldEarned, harvests, weather) {
  world.state.day = day;
  world.state.gold = gold;
  world.state.goldEarned = goldEarned;
  world.state.weather = weather;
  world.state.harvests = harvests.slice();
  world.state.harvestCount = harvests.reduce((a, b) => a + b, 0);
  world.state.seeds = CROPS.map((c) => c.seedStart);
}

/**
 * Set `world` to the named scene (start, play, harvest or season; any other name is
 * start) and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'harvest' && name !== 'season') {
    mixedGarden(world);
    setBasket(world, 6, 84, 46, [3, 2, 1, 0, 0], 'sunny');
    placeGardener(world, 9);
    for (let i = 0; i < 30; i += 1) world.step(1 / 60);
    return { screen: SCREEN_TITLE, best: 486 };
  }
  if (name === 'play') {
    mixedGarden(world);
    setBasket(world, 14, 132, 148, [6, 4, 3, 1, 0], 'sunny');
    world.state.selectedSeed = 2;
    // The gardener is mid-water on a tomato bed: can tilted, droplets falling.
    world.state.watering = true;
    world.state.waterPlot = 10;
    world.state.waterTimer = 0.4;
    placeGardener(world, 10);
    for (let i = 0; i < 30; i += 1) world.step(1 / 60);
    world.state.watering = true;
    world.state.waterPlot = 10;
    world.state.waterTimer = 0.4;
    return { screen: SCREEN_PLAY, best: 486 };
  }
  if (name === 'harvest') {
    // A late-summer morning: most beds ripe, baskets full.
    for (let i = 0; i < 24; i += 1) {
      const crop = [0, 1, 2, 3, 4][i % 5];
      stagePlot(world, i, crop, CROPS[crop].grow, 85);
    }
    stageWeed(world, 22);
    setBasket(world, 19, 342, 410, [11, 8, 6, 4, 2], 'cloudy');
    world.state.selectedSeed = 4;
    placeGardener(world, 20);
    world.state.floaters.push({ x: 640, y: 300, text: '+44g Pumpkin', color: '#b8860b', age: 0.2, life: 1.4 });
    world.state.floaters.push({ x: 420, y: 380, text: '+28g Carrot', color: '#b8860b', age: 0.5, life: 1.4 });
    for (let i = 0; i < 30; i += 1) world.step(1 / 60);
    return { screen: SCREEN_PLAY, best: 486 };
  }
  // season: late autumn, day 28, golden light, the last beds ripening.
  mixedGarden(world);
  setBasket(world, 28, 518, 640, [14, 11, 9, 7, 5], 'sunny');
  world.state.selectedSeed = 4;
  world.state.summary = { day: 27, grew: 7, ripened: 3, withered: 1, weeds: 1, earned: 96, weather: 'sunny' };
  world.state.summaryTimer = 3.2;
  placeGardener(world, 16);
  for (let i = 0; i < 30; i += 1) world.step(1 / 60);
  world.state.summaryTimer = 3.2;
  return { screen: SCREEN_PLAY, best: 486 };
}
