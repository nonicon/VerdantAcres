// Verdant Acres — boot and the one loop.
// Input is read every frame, the simulation advances in fixed 1/60 s steps,
// and the renderer paints what is there. The game moves between three
// screens: title, play and paused.
//
// ?seed=N fixes the weather and particle pattern. ?shot=cover|planting|
// harvest|autumn (with &seed=N) stages that scene instead of running the
// loop, paints it twice and sets window.__shotReady for a screenshot.
import { BEST_KEY } from './config.js';
import { createState } from './state.js';
import {
  advanceDay, EVENT_DAY, EVENT_ERROR, EVENT_GOAL, EVENT_HARVEST,
  EVENT_PLANT, EVENT_SEASON, EVENT_SELL, EVENT_WATER, resetGame,
  sellBasket, stepParticles, useToolOnBed,
} from './sim.js';
import {
  ACTION_CLICK_BED, ACTION_CONFIRM, ACTION_END_DAY, ACTION_MUTE,
  ACTION_PAUSE, ACTION_SELL, createInput,
} from './input.js';
import { createAudio } from './audio.js';
import { createRenderer, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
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
    // Storage can be off (private windows): the best score lasts this visit only.
  }
}

/** A staged screenshot scene: paint twice, then signal readiness. */
function runShot(name) {
  const scene = stageShot(name, seed);
  let painted = 0;
  function paint() {
    renderer.draw(scene.state, scene.screen, scene.best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

/** The interactive game. */
function runGame() {
  const state = createState(seed);
  const input = createInput(canvas, state);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let last = performance.now();

  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    resetGame(state);
    state.started = true;
    screen = SCREEN_PLAY;
    audio.unlock();
    announce('Playing. Till a bed with the Hoe, then plant seeds.');
  }

  function endDay() {
    const events = advanceDay(state);
    audio.sfx.day();
    if (events & EVENT_SEASON) audio.sfx.season();
    announce(`Day ${state.seasonDay} of ${['Spring', 'Summer', 'Autumn', 'Winter'][state.seasonIndex]}. Weather: ${state.weather}.`);
  }

  function playSoundFor(events) {
    if (events & EVENT_HARVEST) audio.sfx.harvest();
    else if (events & EVENT_WATER) audio.sfx.water();
    else if (events & EVENT_PLANT) audio.sfx.plant();
    else if (events & EVENT_SELL) audio.sfx.sell();
    else if (events & EVENT_GOAL) audio.sfx.goal();
    else if (events & EVENT_ERROR) audio.sfx.error();
    else if (events & EVENT_DAY) audio.sfx.day();
    else if (events & EVENT_SEASON) audio.sfx.season();
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_MUTE) {
      audio.setMuted(!audio.muted);
      state.muted = audio.muted;
      announce(audio.muted ? 'Sound off.' : 'Sound on.');
    }
    if (screen === SCREEN_TITLE) {
      if (actions & ACTION_CONFIRM) startGame();
      return;
    }
    if (actions & ACTION_PAUSE) {
      screen = screen === SCREEN_PAUSED ? SCREEN_PLAY : SCREEN_PAUSED;
      announce(screen === SCREEN_PAUSED ? 'Paused.' : 'Playing.');
      return;
    }
    if (screen === SCREEN_PAUSED) return;
    if (actions & ACTION_CLICK_BED) {
      const bed = input.takeClickedBed();
      if (bed >= 0) {
        audio.unlock();
        playSoundFor(useToolOnBed(state, bed));
      }
    }
    if (actions & ACTION_END_DAY) {
      audio.unlock();
      endDay();
    }
    if (actions & ACTION_SELL) {
      audio.unlock();
      playSoundFor(sellBasket(state));
    }
    if (actions & ACTION_CONFIRM) audio.unlock();
    if (state.totalEarned > best) {
      best = state.totalEarned;
      saveBest(best);
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    state.animTime = now;
    const dt = Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === SCREEN_PLAY) stepParticles(state, dt);
    renderer.draw(state, screen, best);
  }

  // Leaving the tab pauses a running game rather than letting a day pass unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Verdant Acres. Press Enter or click to play.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
