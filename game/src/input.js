// Verdant Acres — input.
// Keyboard and mouse: tool keys 1–4, seed keys 5–0, N ends the day, B sells,
// M mutes, P pauses, Enter starts. Clicking a bed uses the current tool;
// clicking the toolbar picks a tool, a seed, the Sell button or End Day.
import {
  BED_COLS, BED_GAP_X, BED_GAP_Y, BED_HEIGHT, BED_WIDTH, CROPS, GARDEN_LEFT,
  GARDEN_TOP, TOOLBAR_HEIGHT, TOOL_HARVEST, TOOL_HOE, TOOL_SEEDS, TOOL_WATER,
  TOOLS, VIEW_HEIGHT, VIEW_WIDTH,
} from './config.js';

export const ACTION_NONE = 0;
export const ACTION_CONFIRM = 1;
export const ACTION_END_DAY = 2;
export const ACTION_SELL = 4;
export const ACTION_PAUSE = 8;
export const ACTION_MUTE = 16;
export const ACTION_CLICK_BED = 32;

/** The bed under a canvas point, or -1 when the point is not on a bed. */
export function bedAtPoint(x, y) {
  const col = Math.floor((x - GARDEN_LEFT) / (BED_WIDTH + BED_GAP_X));
  const row = Math.floor((y - GARDEN_TOP) / (BED_HEIGHT + BED_GAP_Y));
  if (col < 0 || col >= BED_COLS || row < 0 || row >= 4) return -1;
  const withinX = x - (GARDEN_LEFT + col * (BED_WIDTH + BED_GAP_X)) <= BED_WIDTH;
  const withinY = y - (GARDEN_TOP + row * (BED_HEIGHT + BED_GAP_Y)) <= BED_HEIGHT;
  if (!withinX || !withinY) return -1;
  return row * BED_COLS + col;
}

/** Which toolbar control a canvas point hits, or null. */
function toolbarHit(x, y) {
  const top = VIEW_HEIGHT - TOOLBAR_HEIGHT;
  if (y < top) return null;
  // Tool buttons: 4 buttons, 92 wide, starting at x=24, pitch 104.
  if (y >= top + 16 && y <= top + 78 && x >= 24 && x < 24 + 4 * 104) {
    const index = Math.floor((x - 24) / 104);
    if (x - (24 + index * 104) <= 92) return { kind: 'tool', tool: TOOLS[index].id };
  }
  // Seed slots: 6 slots, 74 wide, starting at x=452, pitch 82.
  if (y >= top + 26 && y <= top + 82 && x >= 452 && x < 452 + 6 * 82) {
    const index = Math.floor((x - 452) / 82);
    if (x - (452 + index * 82) <= 74) return { kind: 'seed', crop: CROPS[index].id };
  }
  // Sell button.
  if (x >= 962 && x <= 1080 && y >= top + 84 && y <= top + 110) return { kind: 'sell' };
  // End Day button.
  if (x >= 1100 && x <= 1256 && y >= top + 16 && y <= top + 78) return { kind: 'endDay' };
  return null;
}

/** Create the input handler for a canvas; it feeds the state and the game loop. */
export function createInput(canvas, state) {
  let actions = ACTION_NONE;
  let clickedBed = -1;
  let clickedToolbar = null;

  function canvasPoint(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * VIEW_WIDTH,
      y: ((event.clientY - rect.top) / rect.height) * VIEW_HEIGHT,
    };
  }

  function selectTool(tool) {
    state.tool = tool;
  }

  function selectSeed(cropId) {
    state.selectedCrop = cropId;
    state.tool = TOOL_SEEDS;
  }

  canvas.addEventListener('pointermove', (event) => {
    const point = canvasPoint(event);
    state.mouse.x = point.x;
    state.mouse.y = point.y;
    state.mouse.inside = true;
    state.hoverBed = bedAtPoint(point.x, point.y);
  });

  canvas.addEventListener('pointerleave', () => {
    state.mouse.inside = false;
    state.hoverBed = -1;
  });

  canvas.addEventListener('pointerdown', (event) => {
    const point = canvasPoint(event);
    state.mouse.x = point.x;
    state.mouse.y = point.y;
    state.mouse.inside = true;
    const hit = toolbarHit(point.x, point.y);
    if (hit) {
      clickedToolbar = hit;
      if (hit.kind === 'tool') selectTool(hit.tool);
      else if (hit.kind === 'seed') selectSeed(hit.crop);
      else if (hit.kind === 'sell') actions |= ACTION_SELL;
      else if (hit.kind === 'endDay') actions |= ACTION_END_DAY;
      return;
    }
    const bed = bedAtPoint(point.x, point.y);
    if (bed >= 0) {
      clickedBed = bed;
      actions |= ACTION_CLICK_BED;
    } else {
      actions |= ACTION_CONFIRM;
    }
  });

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const key = event.key.toLowerCase();
    if (key === 'enter' || key === ' ') {
      actions |= ACTION_CONFIRM;
      event.preventDefault();
    } else if (key === 'n') {
      actions |= ACTION_END_DAY;
    } else if (key === 'b') {
      actions |= ACTION_SELL;
    } else if (key === 'p' || key === 'escape') {
      actions |= ACTION_PAUSE;
    } else if (key === 'm') {
      actions |= ACTION_MUTE;
    } else if (['1', '2', '3', '4'].includes(key)) {
      const tool = TOOLS[Number(key) - 1];
      if (tool) selectTool(tool.id);
    } else {
      const crop = CROPS.find((c) => c.key === key);
      if (crop) selectSeed(crop.id);
    }
  });

  return {
    /** Take and clear the actions queued since the last call. */
    takeActions() {
      const taken = actions;
      actions = ACTION_NONE;
      return taken;
    },
    /** The bed the last click landed on, or -1. */
    takeClickedBed() {
      const bed = clickedBed;
      clickedBed = -1;
      return bed;
    },
    /** The toolbar control the last click landed on, or null. */
    takeClickedToolbar() {
      const hit = clickedToolbar;
      clickedToolbar = null;
      return hit;
    },
    /** Tool and seed selection, for the game loop's sound hooks. */
    get tool() {
      return state.tool;
    },
  };
}

export { TOOL_HARVEST, TOOL_HOE, TOOL_SEEDS, TOOL_WATER };
