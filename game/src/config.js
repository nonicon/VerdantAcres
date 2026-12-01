// Verdant Acres — game configuration.
// Every tunable number of the game lives here: the garden layout, the tools,
// the six crops with their schedules and prices, the seasons and the weather.
export const VIEW_WIDTH = 1280;
export const VIEW_HEIGHT = 800;

export const TOP_BAR_HEIGHT = 72;
export const TOOLBAR_HEIGHT = 118;
export const GARDEN_TOP = TOP_BAR_HEIGHT + 18;
export const GARDEN_LEFT = 40;

export const BED_COLS = 5;
export const BED_ROWS = 4;
export const BED_COUNT = BED_COLS * BED_ROWS;
export const BED_WIDTH = 216;
export const BED_HEIGHT = 118;
export const BED_GAP_X = 20;
export const BED_GAP_Y = 16;

export const SEASON_DAYS = 7;
export const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'];
export const SEASON_GOAL_COINS = 40;
export const SEASON_GOAL_BONUS = 25;

export const TOOL_HOE = 'hoe';
export const TOOL_SEEDS = 'seeds';
export const TOOL_WATER = 'water';
export const TOOL_HARVEST = 'harvest';
export const TOOLS = [
  { id: TOOL_HOE, name: 'Hoe', key: '1', hint: 'Till a bed' },
  { id: TOOL_SEEDS, name: 'Seeds', key: '2', hint: 'Plant seeds' },
  { id: TOOL_WATER, name: 'Watering Can', key: '3', hint: 'Water a bed' },
  { id: TOOL_HARVEST, name: 'Harvest', key: '4', hint: 'Pick ripe crops' },
];

// Crops: days to ripen, sale price, seed price, and how fast each one grows
// in each season (1.0 is normal). Tomato loves summer, carrot endures winter.
export const CROPS = [
  {
    id: 'lettuce', name: 'Lettuce', key: '5', days: 2, price: 3, seedPrice: 1,
    leaf: '#7dc242', fruit: '#a8d94e',
    growth: { Spring: 1.2, Summer: 1.0, Autumn: 0.9, Winter: 0.5 },
  },
  {
    id: 'carrot', name: 'Carrot', key: '6', days: 3, price: 6, seedPrice: 1,
    leaf: '#4da34a', fruit: '#e8823a',
    growth: { Spring: 1.0, Summer: 0.9, Autumn: 1.1, Winter: 0.8 },
  },
  {
    id: 'tomato', name: 'Tomato', key: '7', days: 4, price: 12, seedPrice: 2,
    leaf: '#3f8f3a', fruit: '#e23b2e',
    growth: { Spring: 0.9, Summer: 1.5, Autumn: 0.8, Winter: 0.4 },
  },
  {
    id: 'strawberry', name: 'Strawberry', key: '8', days: 4, price: 15, seedPrice: 2,
    leaf: '#3d8b37', fruit: '#ef4d6d',
    growth: { Spring: 1.3, Summer: 1.1, Autumn: 0.7, Winter: 0.3 },
  },
  {
    id: 'corn', name: 'Corn', key: '9', days: 5, price: 18, seedPrice: 2,
    leaf: '#5da244', fruit: '#f2c230',
    growth: { Spring: 0.8, Summer: 1.4, Autumn: 0.9, Winter: 0.3 },
  },
  {
    id: 'pumpkin', name: 'Pumpkin', key: '0', days: 6, price: 32, seedPrice: 3,
    leaf: '#4a8a3c', fruit: '#ef8f1f',
    growth: { Spring: 0.7, Summer: 1.0, Autumn: 1.5, Winter: 0.2 },
  },
];

export const WEATHERS = ['sunny', 'cloudy', 'rainy'];
export const WEATHER_LABEL = { sunny: 'Sunny', cloudy: 'Cloudy', rainy: 'Rainy' };

// Moisture below this stops growth; watering sets a bed to full.
export const MOISTURE_MIN_FOR_GROWTH = 30;
export const MOISTURE_FULL = 100;

export const START_COINS = 30;
export const START_SEEDS = 5;

export const BEST_KEY = 'verdant-acres-best';
