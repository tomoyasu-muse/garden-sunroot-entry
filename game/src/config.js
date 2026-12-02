// Every tuning number, crop, season and colour in one place. The garden is a fixed
// 1280x720 logical area; the renderer scales it to the window, so no rule below depends
// on the screen size.

export const FIELD = { width: 1280, height: 720 };

/** A season lasts 10 days; the whole game is one 30-day season of three seasons. */
export const SEASON_DAYS = 30;
export const DAYS_PER_SEASON = 10;
export const START_GOLD = 60;

/** Layout of the play screen, in logical pixels. */
export const LAYOUT = {
  topBar: { x: 0, y: 0, width: 1280, height: 60 },
  calendar: { x: 0, y: 60, width: 1280, height: 36 },
  seedPanel: { x: 8, y: 104, width: 188, height: 608 },
  harvestPanel: { x: 1084, y: 104, width: 188, height: 608 },
  beds: { x: 204, y: 104, width: 872, height: 608 },
  bedsRows: 4,
  bedsCols: 6,
  bedGapX: 8,
  bedGapY: 10,
};

export const SEASONS = [
  { id: 'spring', name: 'Spring', from: 1, to: 10, sky: ['#bfe6f2', '#eaf7d8'], hill: '#8fbf6f', accent: '#ff8fb3' },
  { id: 'summer', name: 'Summer', from: 11, to: 20, sky: ['#8fd0f2', '#fdf3c0'], hill: '#5da24a', accent: '#ffb62e' },
  { id: 'autumn', name: 'Autumn', from: 21, to: 30, sky: ['#f2c98f', '#fbeecb'], hill: '#c98a3d', accent: '#e2543e' },
];

/**
 * The five crops. Each grows on its own schedule, and the crop whose home season
 * matches the current season sells for double — the choice the whole game turns on:
 * plant the fast crop now, or the slow one the season rewards.
 */
export const CROPS = [
  { id: 'radish', name: 'Ember Radish', short: 'Radish', grow: 2, cost: 4, sell: 9, seedStart: 8, season: 'spring', body: '#e2543e', dark: '#a83226', leaf: '#4d9e4a' },
  { id: 'carrot', name: 'Golden Carrot', short: 'Carrot', grow: 3, cost: 6, sell: 14, seedStart: 6, season: 'spring', body: '#f08a1d', dark: '#b35f0e', leaf: '#57a047' },
  { id: 'tomato', name: 'Lantern Tomato', short: 'Tomato', grow: 4, cost: 9, sell: 22, seedStart: 5, season: 'summer', body: '#e23b2e', dark: '#9c1f16', leaf: '#3f8f3a' },
  { id: 'sunwort', name: 'Sunwort Bloom', short: 'Sunwort', grow: 5, cost: 12, sell: 30, seedStart: 4, season: 'summer', body: '#f7c531', dark: '#c08a12', leaf: '#4c9440' },
  { id: 'pumpkin', name: 'Amber Pumpkin', short: 'Pumpkin', grow: 7, cost: 16, sell: 45, seedStart: 3, season: 'autumn', body: '#ef7d1a', dark: '#a85408', leaf: '#3e7d33' },
];

export const PALETTE = {
  panel: '#fff8e6',
  panelEdge: '#c9a86a',
  ink: '#3a2c18',
  muted: '#8a744e',
  gold: '#b8860b',
  soilDry: '#b98d5f',
  soilMoist: '#8a5f36',
  soilWet: '#6b4423',
  bedWood: '#7d5a33',
  bedWoodDark: '#5f421f',
  grass: '#7cb85c',
  water: '#4db2e8',
  ripeGlow: '#ffe066',
  danger: '#c0392b',
  good: '#2e7d32',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best season score is kept between visits (this browser only). */
export const BEST_KEY = 'sunroot-garden.best';

/** Moisture a plot needs to grow overnight, and what one watering gives it. */
export const MOISTURE = { needed: 40, watered: 100, dryLoss: 45, rain: 100 };

/** Dry nights in a row before a growing crop withers. */
export const WITHER_AFTER_DRY = 2;

/** How many plots weeds may sprout on each night, at most. */
export const WEEDS_PER_NIGHT = 2;

/** A withered crop or a weed pulled by hand leaves this much compost behind. */
export const COMPOST_GOLD = 1;
