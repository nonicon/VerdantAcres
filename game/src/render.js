// Verdant Acres — rendering.
// Everything the player sees, painted on one canvas: the sky and season tint,
// the twenty beds with crops at four growth stages, the watering can in hand,
// the top bar with its season calendar, and the toolbar with tools, seeds and
// the harvest basket. Pure drawing: it never changes the state.
import {
  BED_COLS, BED_COUNT, BED_GAP_X, BED_GAP_Y, BED_HEIGHT, BED_ROWS, BED_WIDTH, CROPS,
  GARDEN_LEFT, GARDEN_TOP, SEASONS, SEASON_DAYS, SEASON_GOAL_BONUS,
  SEASON_GOAL_COINS, TOOLBAR_HEIGHT, TOOL_HARVEST, TOOL_HOE, TOOL_SEEDS,
  TOOL_WATER, TOOLS, TOP_BAR_HEIGHT, VIEW_HEIGHT, VIEW_WIDTH, WEATHER_LABEL,
} from './config.js';
import { basketValue, bedSummary, cropById, seasonName } from './state.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';

const SEASON_SKY = {
  Spring: ['#bfe8a8', '#e8f7d9'],
  Summer: ['#a5dcf0', '#fdf3c8'],
  Autumn: ['#e8c48d', '#f7e3c2'],
  Winter: ['#b9cfe0', '#eef3f7'],
};
const SEASON_GRASS = { Spring: '#79c25e', Summer: '#6fb84a', Autumn: '#b98a3e', Winter: '#9db8a4' };

/** Create the renderer for a canvas element. */
export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = VIEW_WIDTH * dpr;
  canvas.height = VIEW_HEIGHT * dpr;
  ctx.scale(dpr, dpr);

  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function text(str, x, y, size, color, weight, align) {
    ctx.font = `${weight || '600'} ${size}px "Trebuchet MS", "Segoe UI", sans-serif`;
    ctx.fillStyle = color;
    ctx.textAlign = align || 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(str, x, y);
  }

  function bedRect(index) {
    const col = index % BED_COLS;
    const row = Math.floor(index / BED_COLS);
    return {
      x: GARDEN_LEFT + col * (BED_WIDTH + BED_GAP_X),
      y: GARDEN_TOP + row * (BED_HEIGHT + BED_GAP_Y),
      w: BED_WIDTH,
      h: BED_HEIGHT,
    };
  }

  /** The growth stage of a bed's crop: 0 sprout, 1 growing, 2 nearly ripe, 3 ripe. */
  function growthStage(bed) {
    const crop = cropById(bed.crop);
    if (!crop) return -1;
    if (bed.growth >= crop.days) return 3;
    return Math.min(2, Math.floor((bed.growth / crop.days) * 3));
  }

  function drawLeaf(x, y, size, color, tilt) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(tilt);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(0, 0, size, size * 0.45, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawFruit(x, y, radius, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath();
    ctx.arc(x - radius * 0.3, y - radius * 0.3, radius * 0.3, 0, Math.PI * 2);
    ctx.fill();
  }

  /** One crop plant, drawn at a bed's centre, sized by its growth stage. */
  function drawCrop(bed, cx, cy) {
    const crop = cropById(bed.crop);
    const stage = growthStage(bed);
    const ground = cy + 34;
    if (stage === 0) {
      // A sprout: two small leaves on a short stem.
      ctx.strokeStyle = crop.leaf;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(cx, ground);
      ctx.lineTo(cx, ground - 16);
      ctx.stroke();
      drawLeaf(cx - 7, ground - 16, 8, crop.leaf, -0.5);
      drawLeaf(cx + 7, ground - 16, 8, crop.leaf, 0.5);
      return;
    }
    if (crop.id === 'corn') {
      // Tall stalks with a yellow cob.
      for (const dx of [-16, 0, 16]) {
        const height = stage === 1 ? 34 : stage === 2 ? 52 : 66;
        ctx.strokeStyle = crop.leaf;
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(cx + dx, ground);
        ctx.lineTo(cx + dx, ground - height);
        ctx.stroke();
        drawLeaf(cx + dx - 10, ground - height * 0.6, 12, crop.leaf, -0.6);
        drawLeaf(cx + dx + 10, ground - height * 0.7, 12, crop.leaf, 0.6);
        if (stage === 3) {
          ctx.fillStyle = crop.fruit;
          ctx.beginPath();
          ctx.ellipse(cx + dx + 6, ground - height * 0.45, 7, 12, 0.3, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      return;
    }
    if (crop.id === 'pumpkin') {
      // A wide vine with one big pumpkin when ripe.
      ctx.strokeStyle = crop.leaf;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(cx - 40, ground);
      ctx.quadraticCurveTo(cx, ground - 18, cx + 40, ground);
      ctx.stroke();
      for (const dx of [-28, 0, 28]) drawLeaf(cx + dx, ground - 10, 11, crop.leaf, dx / 40);
      if (stage >= 2) {
        const r = stage === 3 ? 26 : 16;
        drawFruit(cx, ground - r + 6, r, crop.fruit);
        ctx.strokeStyle = '#b25f0e';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(cx, ground - r * 2 + 8);
        ctx.lineTo(cx, ground - r * 2 - 4);
        ctx.stroke();
      }
      return;
    }
    // Leafy crops: a bush that fills out, then shows its fruit.
    const spread = stage === 1 ? 18 : stage === 2 ? 30 : 40;
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 4;
    for (const dx of [-spread * 0.5, 0, spread * 0.5]) {
      ctx.beginPath();
      ctx.moveTo(cx + dx, ground);
      ctx.lineTo(cx + dx, ground - (stage === 1 ? 18 : 30));
      ctx.stroke();
    }
    for (const dx of [-spread, -spread * 0.4, spread * 0.4, spread]) {
      drawLeaf(cx + dx, ground - (stage === 1 ? 16 : 26), stage === 1 ? 10 : 15, crop.leaf, dx / spread);
    }
    if (stage === 3) {
      const fruitCount = crop.id === 'lettuce' ? 1 : 3;
      for (let i = 0; i < fruitCount; i += 1) {
        const fx = cx + (i - (fruitCount - 1) / 2) * 22;
        const fy = ground - 26 - (i % 2) * 8;
        drawFruit(fx, fy, crop.id === 'lettuce' ? 16 : 9, crop.fruit);
      }
      if (crop.id === 'lettuce') {
        ctx.fillStyle = crop.fruit;
        ctx.beginPath();
        ctx.arc(cx, ground - 12, 18, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  /** One garden bed: soil, furrows, moisture tint, crop and hover highlight. */
  function drawBed(state, index) {
    const bed = state.beds[index];
    const rect = bedRect(index);
    const hovered = state.hoverBed === index;
    roundRect(rect.x, rect.y, rect.w, rect.h, 12);
    if (!bed.tilled) {
      ctx.fillStyle = '#8fae62';
      ctx.fill();
      // Wild grass tufts.
      ctx.strokeStyle = '#6d9a45';
      ctx.lineWidth = 2;
      for (let i = 0; i < 6; i += 1) {
        const gx = rect.x + 24 + i * 32;
        const gy = rect.y + 30 + (i % 2) * 44;
        ctx.beginPath();
        ctx.moveTo(gx, gy);
        ctx.lineTo(gx - 4, gy - 12);
        ctx.moveTo(gx, gy);
        ctx.lineTo(gx + 4, gy - 13);
        ctx.stroke();
      }
    } else {
      ctx.fillStyle = bed.moisture > 70 ? '#5d4126' : bed.moisture > 35 ? '#7a5732' : '#96683c';
      ctx.fill();
      // Furrows.
      ctx.strokeStyle = 'rgba(0,0,0,0.18)';
      ctx.lineWidth = 4;
      for (let i = 1; i < 4; i += 1) {
        const fy = rect.y + (rect.h / 4) * i;
        ctx.beginPath();
        ctx.moveTo(rect.x + 10, fy);
        ctx.lineTo(rect.x + rect.w - 10, fy);
        ctx.stroke();
      }
      // Moisture bar along the bottom edge.
      ctx.fillStyle = 'rgba(0,0,0,0.25)';
      roundRect(rect.x + 10, rect.y + rect.h - 14, rect.w - 20, 7, 3);
      ctx.fill();
      ctx.fillStyle = '#5db9e8';
      roundRect(rect.x + 10, rect.y + rect.h - 14, (rect.w - 20) * (bed.moisture / 100), 7, 3);
      ctx.fill();
      if (bed.crop) {
        drawCrop(bed, rect.x + rect.w / 2, rect.y + rect.h / 2 - 6);
        if (bed.growth >= cropById(bed.crop).days) {
          // A ripe crop sparkles.
          ctx.fillStyle = '#ffe066';
          text('★ ripe', rect.x + rect.w - 12, rect.y + 16, 13, '#ffe066', '700', 'right');
        }
      }
    }
    if (hovered) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      roundRect(rect.x - 2, rect.y - 2, rect.w + 4, rect.h + 4, 14);
      ctx.stroke();
    }
  }

  /** The watering can held at the mouse, with droplets when it pours. */
  function drawWateringCan(state) {
    if (state.tool !== TOOL_WATER || !state.mouse.inside) return;
    const x = state.mouse.x;
    const y = state.mouse.y;
    ctx.save();
    ctx.translate(x, y);
    // Can body.
    ctx.fillStyle = '#3f7d9e';
    roundRect(-26, -14, 52, 30, 8);
    ctx.fill();
    ctx.fillStyle = '#356b88';
    ctx.fillRect(-26, 2, 52, 14);
    // Handle.
    ctx.strokeStyle = '#356b88';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(28, 2, 12, -Math.PI / 2, Math.PI / 2);
    ctx.stroke();
    // Spout pouring down-left.
    ctx.strokeStyle = '#3f7d9e';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(-26, -4);
    ctx.lineTo(-44, 8);
    ctx.stroke();
    ctx.fillStyle = '#5db9e8';
    ctx.beginPath();
    ctx.arc(-46, 10, 5, 0, Math.PI * 2);
    ctx.fill();
    // Droplets falling from the spout; the phase comes from the state's
    // animation clock, so a staged screenshot is the same every time.
    const now = state.animTime / 240;
    for (let i = 0; i < 5; i += 1) {
      const dropY = 18 + ((now * 40 + i * 17) % 42);
      ctx.fillStyle = 'rgba(93,185,232,0.85)';
      ctx.beginPath();
      ctx.arc(-46 + Math.sin(i * 2.4) * 5, dropY, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawSun(x, y) {
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath();
    ctx.arc(x, y, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffd94d';
    ctx.lineWidth = 4;
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(a) * 26, y + Math.sin(a) * 26);
      ctx.lineTo(x + Math.cos(a) * 34, y + Math.sin(a) * 34);
      ctx.stroke();
    }
  }

  function drawCloud(x, y, scale, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, 16 * scale, 0, Math.PI * 2);
    ctx.arc(x + 18 * scale, y - 6 * scale, 13 * scale, 0, Math.PI * 2);
    ctx.arc(x + 36 * scale, y, 15 * scale, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawWeatherIcon(weather, x, y) {
    if (weather === 'sunny') drawSun(x, y);
    else if (weather === 'cloudy') drawCloud(x - 18, y, 0.9, '#ffffff');
    else {
      drawCloud(x - 18, y - 6, 0.9, '#8fa8bd');
      ctx.strokeStyle = '#5db9e8';
      ctx.lineWidth = 3;
      for (let i = 0; i < 3; i += 1) {
        ctx.beginPath();
        ctx.moveTo(x - 14 + i * 12, y + 12);
        ctx.lineTo(x - 18 + i * 12, y + 22);
        ctx.stroke();
      }
    }
  }

  /** The top bar: title, season calendar, weather, coins and the season goal. */
  function drawTopBar(state) {
    ctx.fillStyle = 'rgba(30, 48, 32, 0.92)';
    ctx.fillRect(0, 0, VIEW_WIDTH, TOP_BAR_HEIGHT);
    text('🌱 Verdant Acres', 24, 24, 26, '#eaf7d9', '800');
    text('a little garden game', 24, 52, 13, '#b8d9a0', '600');

    // Season calendar: 4 seasons x 7 days, current day ringed.
    const calX = 330;
    const calY = 14;
    const cell = 15;
    text('Season calendar', calX, calY + 6, 11, '#cfe8b8', '700');
    for (let s = 0; s < 4; s += 1) {
      for (let d = 0; d < SEASON_DAYS; d += 1) {
        const cx = calX + (s * SEASON_DAYS + d) * (cell + 3);
        const cy = calY + 22;
        const isCurrent = s === state.seasonIndex && d === state.seasonDay - 1;
        const isPast = s < state.seasonIndex || (s === state.seasonIndex && d < state.seasonDay - 1);
        ctx.fillStyle = isCurrent ? '#ffe066' : isPast ? '#5f8f4d' : ['#8fce6e', '#f2c230', '#d98a3d', '#9db8d6'][s];
        roundRect(cx, cy, cell, cell, 3);
        ctx.fill();
        if (isCurrent) {
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 2;
          roundRect(cx - 2, cy - 2, cell + 4, cell + 4, 4);
          ctx.stroke();
        }
      }
      text(SEASONS[s].slice(0, 3), calX + s * SEASON_DAYS * (cell + 3) + 28, calY + 46, 10, '#cfe8b8', '700', 'center');
    }

    // Weather today and the forecast.
    const wx = 880;
    drawWeatherIcon(state.weather, wx + 12, 26);
    text(WEATHER_LABEL[state.weather], wx + 38, 26, 14, '#ffffff', '700');
    text(`tomorrow: ${WEATHER_LABEL[state.weatherTomorrow]}`, wx + 38, 46, 11, '#b8d9a0', '600');

    // Coins.
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath();
    ctx.arc(1052, 26, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8a6a00';
    text('¢', 1052, 27, 15, '#8a6a00', '800', 'center');
    text(`${state.coins}`, 1073, 27, 20, '#ffffff', '800');
    text('coins', 1073, 48, 11, '#b8d9a0', '600');

    // Season goal progress, tucked against the right edge.
    const goalX = 1268;
    text(`Season goal: ${Math.min(state.seasonEarned, SEASON_GOAL_COINS)}/${SEASON_GOAL_COINS}`, goalX, 18, 11, '#cfe8b8', '700', 'right');
    ctx.fillStyle = 'rgba(255,255,255,0.2)';
    roundRect(goalX - 90, 28, 90, 10, 5);
    ctx.fill();
    ctx.fillStyle = state.goalMet ? '#ffe066' : '#7dc242';
    roundRect(goalX - 90, 28, 90 * Math.min(1, state.seasonEarned / SEASON_GOAL_COINS), 10, 5);
    ctx.fill();
    text(state.goalMet ? `Goal met! +${SEASON_GOAL_BONUS}` : 'earn for a bonus', goalX, 50, 11, '#ffe066', '700', 'right');
  }

  /** The toolbar: tools, seed pouch, basket and the End Day button. */
  function drawToolbar(state) {
    const top = VIEW_HEIGHT - TOOLBAR_HEIGHT;
    ctx.fillStyle = 'rgba(30, 48, 32, 0.94)';
    ctx.fillRect(0, top, VIEW_WIDTH, TOOLBAR_HEIGHT);
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fillRect(0, top, VIEW_WIDTH, 2);

    // Tool buttons.
    let x = 24;
    for (const tool of TOOLS) {
      const selected = state.tool === tool.id;
      ctx.fillStyle = selected ? '#ffe066' : 'rgba(255,255,255,0.12)';
      roundRect(x, top + 16, 92, 62, 10);
      ctx.fill();
      if (selected) {
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        roundRect(x, top + 16, 92, 62, 10);
        ctx.stroke();
      }
      const icon = { hoe: '⛏', seeds: '🌱', water: '🚿', harvest: '🧺' }[tool.id];
      text(icon, x + 46, top + 36, 22, '#ffffff', '700', 'center');
      text(`${tool.key} ${tool.name}`, x + 46, top + 62, 12, selected ? '#3a2f00' : '#ffffff', '700', 'center');
      x += 104;
    }
    text('Tools — click a bed, or press 1–4', 24, top + 96, 12, '#b8d9a0', '600');

    // Seed pouch: six crops, click to select, click again to buy when empty.
    const seedX = 452;
    text('Seed pouch — press 5–0 to pick a crop', seedX, top + 12, 12, '#cfe8b8', '700');
    let sx = seedX;
    for (const crop of CROPS) {
      const selected = state.tool === TOOL_SEEDS && state.selectedCrop === crop.id;
      ctx.fillStyle = selected ? '#ffe066' : 'rgba(255,255,255,0.12)';
      roundRect(sx, top + 26, 74, 56, 9);
      ctx.fill();
      if (selected) {
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        roundRect(sx, top + 26, 74, 56, 9);
        ctx.stroke();
      }
      drawFruit(sx + 37, top + 46, 9, crop.fruit);
      text(`${crop.key} ${crop.name}`, sx + 37, top + 66, 10, selected ? '#3a2f00' : '#ffffff', '700', 'center');
      text(`×${state.seeds[crop.id] ?? 0} · ${crop.seedPrice}¢`, sx + 37, top + 76, 10, selected ? '#5a4a00' : '#d9ecd0', '600', 'center');
      sx += 82;
    }

    // Harvest basket and the Sell button.
    const basketX = 962;
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    roundRect(basketX, top + 16, 118, 62, 10);
    ctx.fill();
    text('🧺 Basket', basketX + 59, top + 34, 13, '#ffffff', '700', 'center');
    const value = basketValue(state);
    text(`${state.basketCount} items · ${value}¢`, basketX + 59, top + 56, 12, '#ffe066', '700', 'center');
    ctx.fillStyle = value > 0 ? '#7dc242' : 'rgba(255,255,255,0.18)';
    roundRect(basketX, top + 84, 118, 26, 8);
    ctx.fill();
    text('Sell (B)', basketX + 59, top + 97, 13, '#ffffff', '800', 'center');

    // End Day button.
    ctx.fillStyle = '#e8823a';
    roundRect(1100, top + 16, 156, 62, 10);
    ctx.fill();
    text('🌙 End Day', 1178, top + 40, 16, '#ffffff', '800', 'center');
    text('grow & change weather (N)', 1178, top + 60, 11, '#ffe9d6', '600', 'center');
    text(`Day ${state.seasonDay} of ${seasonName(state)}`, 1178, top + 97, 12, '#b8d9a0', '600', 'center');
  }

  /** Rain streaks over the garden while it rains. */
  function drawRain(state) {
    const now = state.animTime / 1000;
    ctx.strokeStyle = 'rgba(120,180,230,0.5)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 40; i += 1) {
      const rx = ((i * 97 + now * 220) % 1300) - 10;
      const ry = ((i * 173 + now * 420) % 700) + 70;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 6, ry + 16);
      ctx.stroke();
    }
  }

  function drawParticles(state) {
    for (const p of state.particles) {
      ctx.globalAlpha = Math.max(0, 1 - p.age / p.life);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    for (const f of state.floaters) {
      ctx.globalAlpha = Math.max(0, 1 - f.age / f.life);
      text(f.text, f.x, f.y, 15, f.color, '800', 'center');
    }
    ctx.globalAlpha = 1;
  }

  function drawMessage(state) {
    if (state.messageTimer <= 0 || !state.message) return;
    ctx.globalAlpha = Math.min(1, state.messageTimer);
    text(state.message, VIEW_WIDTH / 2, VIEW_HEIGHT - TOOLBAR_HEIGHT - 8, 15, '#ffffff', '700', 'center');
    ctx.globalAlpha = 1;
  }

  function drawHoverTip(state) {
    if (state.hoverBed < 0 || !state.mouse.inside) return;
    const summary = bedSummary(state, state.hoverBed);
    const width = ctx.measureText(summary).width + 24;
    const x = Math.min(VIEW_WIDTH - width - 8, Math.max(8, state.mouse.x + 16));
    const y = Math.min(VIEW_HEIGHT - TOOLBAR_HEIGHT - 40, state.mouse.y + 18);
    ctx.fillStyle = 'rgba(20, 32, 22, 0.92)';
    roundRect(x, y, width, 26, 7);
    ctx.fill();
    text(summary, x + 12, y + 14, 12, '#ffffff', '600');
  }

  function drawTitle(state, best) {
    // A soft garden backdrop behind the title.
    ctx.fillStyle = 'rgba(20, 40, 24, 0.45)';
    ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
    text('🌱 Verdant Acres', VIEW_WIDTH / 2, 220, 64, '#ffffff', '800', 'center');
    text('Grow a garden through four seasons', VIEW_WIDTH / 2, 280, 22, '#d9ecd0', '600', 'center');
    text('Till the beds · plant seeds · water them · harvest and sell', VIEW_WIDTH / 2, 330, 18, '#ffe066', '700', 'center');
    text('Keys 1–4 choose a tool, 5–0 choose a crop, N ends the day, B sells the basket', VIEW_WIDTH / 2, 366, 15, '#ffffff', '600', 'center');
    text('Meet the season goal of 40 coins to earn a 25-coin bonus', VIEW_WIDTH / 2, 392, 15, '#ffffff', '600', 'center');
    ctx.fillStyle = '#ffe066';
    roundRect(VIEW_WIDTH / 2 - 190, 440, 380, 56, 12);
    ctx.fill();
    text('Press Enter or click to play', VIEW_WIDTH / 2, 469, 20, '#3a2f00', '800', 'center');
    if (best > 0) text(`Best harvest so far: ${best} coins`, VIEW_WIDTH / 2, 530, 15, '#d9ecd0', '700', 'center');
    text('Rain waters every bed · tomatoes love summer · carrots endure winter', VIEW_WIDTH / 2, 580, 14, '#b8d9a0', '600', 'center');
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(20, 40, 24, 0.55)';
    ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
    text('Paused', VIEW_WIDTH / 2, VIEW_HEIGHT / 2 - 10, 44, '#ffffff', '800', 'center');
    text('Press P or Esc to keep gardening', VIEW_WIDTH / 2, VIEW_HEIGHT / 2 + 34, 16, '#d9ecd0', '600', 'center');
  }

  /** Paint one frame of the game. */
  function draw(state, screen, best) {
    const season = seasonName(state);
    const sky = SEASON_SKY[season];
    const gradient = ctx.createLinearGradient(0, 0, 0, VIEW_HEIGHT);
    gradient.addColorStop(0, sky[0]);
    gradient.addColorStop(1, sky[1]);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);

    // Garden lawn.
    ctx.fillStyle = SEASON_GRASS[season];
    ctx.fillRect(0, TOP_BAR_HEIGHT, VIEW_WIDTH, VIEW_HEIGHT - TOP_BAR_HEIGHT - TOOLBAR_HEIGHT);

    // A drifting sun or clouds in the sky strip behind the top bar's edge.
    if (state.weather === 'sunny') drawSun(1220, 130);
    else if (state.weather === 'cloudy') drawCloud(1160, 120, 1.1, 'rgba(255,255,255,0.85)');

    for (let i = 0; i < BED_COUNT; i += 1) drawBed(state, i);
    drawParticles(state);
    drawWateringCan(state);
    if (state.weather === 'rainy') drawRain(state);
    drawTopBar(state);
    drawToolbar(state);
    drawMessage(state);
    if (screen === SCREEN_PLAY) drawHoverTip(state);
    if (state.dayFlash > 0) {
      ctx.fillStyle = `rgba(255,255,255,${state.dayFlash * 0.35})`;
      ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
    }
    if (screen === SCREEN_TITLE) drawTitle(state, best);
    else if (screen === SCREEN_PAUSED) drawPaused();
  }

  return { draw, bedRect };
}
