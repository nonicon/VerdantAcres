// Verdant Acres — simulation.
// Every rule of the game: tilling, planting, watering, harvesting, selling,
// and the day cycle that grows crops, moves the weather and turns the seasons.
import {
  BED_COUNT, CROPS, MOISTURE_FULL, MOISTURE_MIN_FOR_GROWTH, SEASON_DAYS,
  SEASON_GOAL_BONUS, SEASON_GOAL_COINS, TOOL_HARVEST, TOOL_HOE, TOOL_SEEDS,
  TOOL_WATER,
} from './config.js';
import { basketValue, createBed, createState, cropById, rollWeather, seasonName } from './state.js';

export const EVENT_NONE = 0;
export const EVENT_PLANT = 1;
export const EVENT_WATER = 2;
export const EVENT_HARVEST = 4;
export const EVENT_SELL = 8;
export const EVENT_DAY = 16;
export const EVENT_SEASON = 32;
export const EVENT_GOAL = 64;
export const EVENT_ERROR = 128;

/** A short-lived message shown above the toolbar. */
export function showMessage(state, text) {
  state.message = text;
  state.messageTimer = 3;
}

/** Add a burst of particles at a garden position. */
export function burst(state, x, y, color, count, speed) {
  for (let i = 0; i < count; i += 1) {
    const angle = state.random() * Math.PI * 2;
    const velocity = (0.4 + state.random() * 0.6) * speed;
    state.particles.push({
      x, y,
      vx: Math.cos(angle) * velocity,
      vy: Math.sin(angle) * velocity - speed * 0.4,
      life: 0.6 + state.random() * 0.5,
      age: 0,
      size: 2 + state.random() * 3,
      color,
    });
  }
}

/** A floating "+3" style label that rises and fades. */
export function floater(state, x, y, text, color) {
  state.floaters.push({ x, y, text, color, age: 0, life: 1.2 });
}

/** The centre of a bed on the canvas, for particles and floaters. */
export function bedCentre(index) {
  const col = index % 5;
  const row = Math.floor(index / 5);
  return {
    x: 40 + col * (216 + 20) + 108,
    y: 90 + row * (118 + 16) + 59,
  };
}

/** Till a wild bed with the hoe. */
export function tillBed(state, index) {
  const bed = state.beds[index];
  if (bed.tilled) return EVENT_NONE;
  bed.tilled = true;
  bed.moisture = 45;
  const at = bedCentre(index);
  burst(state, at.x, at.y, '#8a6a45', 10, 90);
  return EVENT_PLANT;
}

/** Plant the selected crop in a tilled, empty bed. */
export function plantSeed(state, index) {
  const bed = state.beds[index];
  const crop = cropById(state.selectedCrop);
  if (!crop) return EVENT_ERROR;
  if (!bed.tilled) {
    showMessage(state, 'Till the bed with the Hoe first.');
    return EVENT_ERROR;
  }
  if (bed.crop) {
    showMessage(state, 'This bed already has a crop.');
    return EVENT_ERROR;
  }
  if ((state.seeds[crop.id] ?? 0) <= 0) {
    if (state.coins >= crop.seedPrice) {
      state.coins -= crop.seedPrice;
      state.seeds[crop.id] = 1;
      showMessage(state, `Bought 1 ${crop.name} seed for ${crop.seedPrice} coin.`);
    } else {
      showMessage(state, `No ${crop.name} seeds — and not enough coins to buy one.`);
      return EVENT_ERROR;
    }
  }
  state.seeds[crop.id] -= 1;
  bed.crop = crop.id;
  bed.growth = 0;
  state.planted += 1;
  const at = bedCentre(index);
  burst(state, at.x, at.y, crop.leaf, 8, 60);
  return EVENT_PLANT;
}

/** Water a bed: moisture to full, droplets in the air. */
export function waterBed(state, index) {
  const bed = state.beds[index];
  if (!bed.tilled) {
    showMessage(state, 'Nothing to water here — till the bed first.');
    return EVENT_ERROR;
  }
  if (bed.moisture >= MOISTURE_FULL) {
    showMessage(state, 'This soil is already soaked.');
    return EVENT_ERROR;
  }
  bed.moisture = MOISTURE_FULL;
  bed.wateredToday = true;
  const at = bedCentre(index);
  for (let i = 0; i < 14; i += 1) {
    state.particles.push({
      x: at.x - 40 + state.random() * 80,
      y: at.y - 46,
      vx: (state.random() - 0.5) * 20,
      vy: 120 + state.random() * 90,
      life: 0.5 + state.random() * 0.3,
      age: 0,
      size: 2 + state.random() * 2,
      color: '#5db9e8',
    });
  }
  return EVENT_WATER;
}

/** Harvest a ripe crop into the basket. */
export function harvestBed(state, index) {
  const bed = state.beds[index];
  if (!bed.crop) return EVENT_NONE;
  const crop = cropById(bed.crop);
  if (bed.growth < crop.days) {
    showMessage(state, `${crop.name} is not ripe yet — give it another day.`);
    return EVENT_ERROR;
  }
  state.basket[crop.id] = (state.basket[crop.id] ?? 0) + 1;
  state.basketCount += 1;
  state.harvested += 1;
  const at = bedCentre(index);
  burst(state, at.x, at.y, crop.fruit, 14, 110);
  floater(state, at.x, at.y - 30, `+1 ${crop.name}`, '#ffffff');
  state.beds[index] = createBed();
  state.beds[index].tilled = true;
  state.beds[index].moisture = 45;
  return EVENT_HARVEST;
}

/** Sell everything in the basket for coins. */
export function sellBasket(state) {
  const value = basketValue(state);
  if (value <= 0) {
    showMessage(state, 'The basket is empty — harvest ripe crops first.');
    return EVENT_ERROR;
  }
  state.coins += value;
  state.totalEarned += value;
  state.seasonEarned += value;
  state.basket = {};
  state.basketCount = 0;
  showMessage(state, `Sold the harvest for ${value} coins!`);
  let events = EVENT_SELL;
  if (!state.goalMet && state.seasonEarned >= SEASON_GOAL_COINS) {
    state.goalMet = true;
    state.coins += SEASON_GOAL_BONUS;
    state.totalEarned += SEASON_GOAL_BONUS;
    showMessage(state, `Season goal met! Bonus +${SEASON_GOAL_BONUS} coins.`);
    events |= EVENT_GOAL;
  }
  return events;
}

/** Apply the selected tool to a bed. Returns an event bitmask. */
export function useToolOnBed(state, index) {
  if (index < 0 || index >= BED_COUNT) return EVENT_NONE;
  if (state.tool === TOOL_HOE) return tillBed(state, index);
  if (state.tool === TOOL_SEEDS) return plantSeed(state, index);
  if (state.tool === TOOL_WATER) return waterBed(state, index);
  if (state.tool === TOOL_HARVEST) return harvestBed(state, index);
  return EVENT_NONE;
}

/** Grow every crop one day, using moisture and the season's growth factor. */
function growCrops(state) {
  const season = seasonName(state);
  for (const bed of state.beds) {
    if (!bed.crop) continue;
    const crop = cropById(bed.crop);
    const factor = crop.growth[season] ?? 1;
    if (bed.moisture >= MOISTURE_MIN_FOR_GROWTH) {
      bed.growth = Math.min(crop.days, bed.growth + factor);
    }
    bed.wateredToday = false;
  }
}

/** Dry the soil overnight; rain soaks every bed instead. */
function updateMoisture(state) {
  for (const bed of state.beds) {
    if (!bed.tilled) continue;
    if (state.weather === 'rainy') {
      bed.moisture = MOISTURE_FULL;
    } else if (state.weather === 'sunny') {
      bed.moisture = Math.max(0, bed.moisture - 35);
    } else {
      bed.moisture = Math.max(0, bed.moisture - 20);
    }
  }
}

/** End the day: grow, weather, moisture, and maybe a new season. */
export function advanceDay(state) {
  growCrops(state);
  updateMoisture(state);
  state.weather = state.weatherTomorrow;
  state.weatherTomorrow = rollWeather(state.random, state.seasonIndex);
  state.day += 1;
  state.seasonDay += 1;
  state.dayFlash = 1;
  let events = EVENT_DAY;
  if (state.seasonDay > SEASON_DAYS) {
    state.seasonDay = 1;
    state.seasonIndex = (state.seasonIndex + 1) % 4;
    state.seasonEarned = 0;
    state.goalMet = false;
    events |= EVENT_SEASON;
    showMessage(state, `${seasonName(state)} has arrived — new season, new goal!`);
  } else {
    showMessage(state, `Day ${state.seasonDay} of ${seasonName(state)} — ${state.weather === 'rainy' ? 'rain waters every bed!' : 'a fresh morning.'}`);
  }
  return events;
}

/** Move particles and floaters forward by dt seconds. */
export function stepParticles(state, dt) {
  for (const particle of state.particles) {
    particle.age += dt;
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.vy += 160 * dt;
  }
  state.particles = state.particles.filter((p) => p.age < p.life);
  for (const item of state.floaters) {
    item.age += dt;
    item.y -= 34 * dt;
  }
  state.floaters = state.floaters.filter((f) => f.age < f.life);
  if (state.messageTimer > 0) state.messageTimer -= dt;
  if (state.dayFlash > 0) state.dayFlash = Math.max(0, state.dayFlash - dt * 1.5);
}

/** Reset the whole game to a fresh Spring morning, in place. */
export function resetGame(state) {
  const replacement = createState(state.seed);
  for (const key of Object.keys(replacement)) state[key] = replacement[key];
}
