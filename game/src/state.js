// Verdant Acres — game state.
// A state is plain data: the garden beds, the season clock, the weather, the
// player's coins, seed pouch and harvest basket, and the particle effects.
// Nothing here draws or listens; sim.js changes it, render.js reads it.
import {
  BED_COUNT, CROPS, SEASON_DAYS, START_COINS, START_SEEDS, TOOL_HOE, WEATHERS,
} from './config.js';

/** A tiny seeded random generator (mulberry32) so shots are reproducible. */
export function createRandom(seed) {
  let value = seed >>> 0;
  return function next() {
    value = (value + 0x6d2b79f5) >>> 0;
    let t = value;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** One garden bed: tilled or wild, its crop, growth and soil moisture. */
export function createBed() {
  return { tilled: false, crop: null, growth: 0, moisture: 40, wateredToday: false };
}

/** A fresh game: an empty garden on Spring day 1, sunny, pouch full of seeds. */
export function createState(seed) {
  const random = createRandom(seed);
  const seeds = {};
  for (const crop of CROPS) seeds[crop.id] = START_SEEDS;
  return {
    seed,
    random,
    day: 1,
    seasonIndex: 0,
    seasonDay: 1,
    weather: 'sunny',
    weatherTomorrow: 'sunny',
    coins: START_COINS,
    seeds,
    basket: {},
    basketCount: 0,
    seasonEarned: 0,
    goalMet: false,
    totalEarned: 0,
    harvested: 0,
    planted: 0,
    beds: Array.from({ length: BED_COUNT }, () => createBed()),
    tool: TOOL_HOE,
    selectedCrop: CROPS[0].id,
    hoverBed: -1,
    mouse: { x: -100, y: -100, inside: false },
    particles: [],
    floaters: [],
    message: '',
    messageTimer: 0,
    dayFlash: 0,
    animTime: 0,
    muted: false,
    started: false,
    paused: false,
  };
}

/** The name of the current season. */
export function seasonName(state) {
  return ['Spring', 'Summer', 'Autumn', 'Winter'][state.seasonIndex];
}

/** Pick tomorrow's weather, weighted toward the season's character. */
export function rollWeather(random, seasonIndex) {
  const roll = random();
  // Winter is cloudier, summer sunnier; rain visits every season.
  const rainChance = seasonIndex === 3 ? 0.22 : 0.28;
  const sunnyChance = seasonIndex === 1 ? 0.55 : seasonIndex === 3 ? 0.3 : 0.45;
  if (roll < rainChance) return 'rainy';
  if (roll < rainChance + sunnyChance) return 'sunny';
  return 'cloudy';
}

/** A readable summary of one bed, for the hover tooltip. */
export function bedSummary(state, index) {
  const bed = state.beds[index];
  if (!bed.tilled) return 'Wild grass — till it with the Hoe.';
  if (!bed.crop) return 'Tilled soil — plant seeds here.';
  const crop = CROPS.find((c) => c.id === bed.crop);
  const stage = Math.min(3, Math.floor((bed.growth / crop.days) * 4));
  const stageName = ['Sprout', 'Growing', 'Almost ripe', 'Ripe!'][stage];
  const ripe = bed.growth >= crop.days;
  return ripe
    ? `${crop.name} is ripe — harvest it for ${crop.price} coins.`
    : `${crop.name}: ${stageName} (${Math.floor(bed.growth)}/${crop.days} days). Moisture ${Math.round(bed.moisture)}%.`;
}

/** How many seeds of a crop the pouch holds. */
export function seedCount(state, cropId) {
  return state.seeds[cropId] ?? 0;
}

/** The crop object for an id, or null. */
export function cropById(cropId) {
  return CROPS.find((c) => c.id === cropId) ?? null;
}

/** The total value of the harvest basket, in coins. */
export function basketValue(state) {
  let total = 0;
  for (const crop of CROPS) total += (state.basket[crop.id] ?? 0) * crop.price;
  return total;
}

/** Day number inside the current season, 1..7. */
export function seasonDayOf(state) {
  return state.seasonDay;
}

/** Total days played, counting across seasons. */
export function totalDays(state) {
  return state.seasonIndex * SEASON_DAYS + state.seasonDay;
}

/** The weather roll for the next day, stored so the forecast can show it. */
export function forecastWeather(state) {
  return state.weatherTomorrow;
}

export { WEATHERS };
