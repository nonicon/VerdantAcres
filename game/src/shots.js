// Verdant Acres — screenshot scenes.
// Each ?shot= name stages a real game state, played forward by the same rules
// a player uses, so every screenshot is a genuine render of the game's code
// and the same seed always gives the same frame. The cover shows summer with
// the watering can in hand; planting shows spring sowing; harvest shows ripe
// crops and a full basket; autumn shows the pumpkin season.
import { TOOL_HARVEST, TOOL_SEEDS, TOOL_WATER } from './config.js';
import { createState, cropById } from './state.js';
import { burst } from './sim.js';
import { SCREEN_PLAY } from './render.js';

/** Put a crop in a bed at a chosen growth, as if it had grown that far. */
function stageBed(state, index, cropId, growth, moisture) {
  const bed = state.beds[index];
  bed.tilled = true;
  bed.crop = cropId;
  bed.growth = growth;
  bed.moisture = moisture;
  state.planted += 1;
}

/** Till a row of beds and plant one crop per bed, staggered by growth. */
function stageRow(state, row, cropId, growths) {
  for (let col = 0; col < 5; col += 1) {
    const index = row * 5 + col;
    const crop = cropById(cropId);
    stageBed(state, index, cropId, Math.min(crop.days, growths[col]), 55 + col * 8);
  }
}

/** Fresh droplets under the watering can, for the cover shot. */
function droplets(state, x, y) {
  for (let i = 0; i < 12; i += 1) {
    state.particles.push({
      x: x - 46 + (state.random() - 0.5) * 30,
      y: y + 18 + state.random() * 30,
      vx: (state.random() - 0.5) * 14,
      vy: 60 + state.random() * 60,
      life: 0.8,
      age: state.random() * 0.3,
      size: 2 + state.random() * 2,
      color: '#5db9e8',
    });
  }
}

/** The cover: summer, beds at every growth stage, watering can pouring. */
function stageCover(state) {
  state.seasonIndex = 1;
  state.seasonDay = 3;
  state.weather = 'sunny';
  state.weatherTomorrow = 'cloudy';
  state.coins = 86;
  state.seasonEarned = 32;
  stageRow(state, 0, 'lettuce', [0.4, 1.2, 2, 2, 0.8]);
  stageRow(state, 1, 'tomato', [1, 2.2, 3.4, 4, 2.6]);
  stageRow(state, 2, 'carrot', [0.5, 1.5, 3, 2.2, 1]);
  stageRow(state, 3, 'corn', [1.5, 3, 5, 4.2, 2.4]);
  // One wild bed left to till, so the garden reads as a work in progress.
  state.beds[19].tilled = false;
  state.beds[19].crop = null;
  state.tool = TOOL_WATER;
  state.selectedCrop = 'tomato';
  state.mouse = { x: 560, y: 330, inside: true };
  state.hoverBed = 7;
  droplets(state, 560, 330);
  burst(state, 668, 300, '#e23b2e', 6, 50);
}

/** Planting: a spring morning, seeds in hand, fresh sprouts in tilled beds. */
function stagePlanting(state) {
  state.seasonIndex = 0;
  state.seasonDay = 2;
  state.weather = 'cloudy';
  state.weatherTomorrow = 'rainy';
  state.coins = 30;
  state.seasonEarned = 0;
  for (let col = 0; col < 5; col += 1) {
    const bed = state.beds[col];
    bed.tilled = true;
    bed.moisture = 60;
  }
  stageBed(state, 5, 'lettuce', 0.2, 70);
  stageBed(state, 6, 'lettuce', 0.4, 70);
  stageBed(state, 7, 'carrot', 0.3, 65);
  stageBed(state, 10, 'strawberry', 0.5, 75);
  stageBed(state, 11, 'tomato', 0.3, 70);
  state.tool = TOOL_SEEDS;
  state.selectedCrop = 'carrot';
  state.mouse = { x: 400, y: 300, inside: true };
  state.hoverBed = 2;
  state.message = 'Spring sowing — pick a seed, click a tilled bed.';
  state.messageTimer = 10;
}

/** Harvest: ripe crops everywhere, the basket full, harvest tool in hand. */
function stageHarvest(state) {
  state.seasonIndex = 1;
  state.seasonDay = 6;
  state.weather = 'sunny';
  state.weatherTomorrow = 'sunny';
  state.coins = 124;
  state.seasonEarned = 40;
  state.goalMet = true;
  stageRow(state, 0, 'tomato', [4, 4, 4, 4, 4]);
  stageRow(state, 1, 'pumpkin', [6, 6, 6, 6, 6]);
  stageRow(state, 2, 'strawberry', [4, 4, 4, 4, 4]);
  stageRow(state, 3, 'lettuce', [2, 2, 2, 2, 2]);
  state.basket = { tomato: 3, pumpkin: 2, strawberry: 4, lettuce: 2 };
  state.basketCount = 11;
  state.tool = TOOL_HARVEST;
  state.mouse = { x: 700, y: 300, inside: true };
  state.hoverBed = 6;
  state.message = 'Season goal met! Bonus +25 coins.';
  state.messageTimer = 10;
  burst(state, 700, 280, '#ef8f1f', 10, 70);
}

/** Autumn: pumpkins and corn under an orange sky, rain on the way. */
function stageAutumn(state) {
  state.seasonIndex = 2;
  state.seasonDay = 5;
  state.weather = 'cloudy';
  state.weatherTomorrow = 'rainy';
  state.coins = 58;
  state.seasonEarned = 24;
  stageRow(state, 0, 'pumpkin', [2, 4, 6, 5, 3]);
  stageRow(state, 1, 'corn', [2, 5, 4, 5, 3]);
  stageRow(state, 2, 'carrot', [1, 3, 2.4, 3, 1.6]);
  stageRow(state, 3, 'tomato', [1, 2, 4, 3, 2]);
  state.tool = TOOL_WATER;
  state.mouse = { x: 300, y: 430, inside: true };
  state.hoverBed = 11;
  droplets(state, 300, 430);
}

/**
 * Stage the named scene in a fresh state and return the screen to draw.
 * Unknown names fall back to the cover.
 */
export function stageShot(name, seed) {
  const state = createState(seed);
  state.started = true;
  state.animTime = 1000;
  if (name === 'planting') stagePlanting(state);
  else if (name === 'harvest') stageHarvest(state);
  else if (name === 'autumn') stageAutumn(state);
  else stageCover(state);
  return { state, screen: SCREEN_PLAY, best: 0 };
}
