// Boot and the one loop: fixed-step simulation, screens for title, play, pause, and the end,
// click-to-plot routes, scans that answer, landings, docking, and the storm timer.
import { BEST_KEY, SHIP, SOL_SECONDS, STEP } from './config.js';
import { createRandom } from './random.js';
import { addLog, createWorld, nearestSite, scanSites, siteById, SITES, siteVisible } from './world.js';
import { buyUpgrade, interact, repairAtStation, updateRover, updateShipDrift } from './ship.js';
import { ACTION_CONFIRM, ACTION_INTERACT, ACTION_PAUSE, ACTION_REPAIR, ACTION_SCAN, ACTION_UPGRADE_1, ACTION_UPGRADE_2, ACTION_UPGRADE_3, createInput } from './input.js';
import { cameraFor, createRenderer, SCREEN_END, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { createAudio } from './audio.js';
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
let state = createWorld(createRandom(seed));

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
    // Storage can be off; the best chart then lasts this visit only.
  }
}

function runShot(name) {
  state = stageShot(name, createRandom(seed));
  let painted = 0;
  function paint() {
    renderer.draw(state, SCREEN_PLAY, state.charted);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas, (x, y) => {
    const cam = cameraFor(state);
    return { x: x + cam.x, y: y + cam.y };
  });
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();
  let lastBanner = '';

  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    state = createWorld(createRandom(seed));
    accumulator = 0;
    screen = SCREEN_PLAY;
    audio.playClick();
    announce('Playing. Chart six discoveries and return to Hearth Station.');
  }

  function endGame(won, text) {
    state.won = won;
    state.over = true;
    state.endText = text;
    screen = SCREEN_END;
    if (state.charted > best) {
      best = state.charted;
      saveBest(best);
    }
    announce(text);
  }

  function plotClick(click) {
    if (!click || state.mode !== 'space') return;
    let chosen = null;
    for (const site of SITES) {
      if (!siteVisible(state, site)) continue;
      if (Math.hypot(site.x - click.world.x, site.y - click.world.y) < 110) chosen = site;
    }
    if (chosen) {
      state.selectedId = chosen.id;
      state.course = { x: chosen.x, y: chosen.y };
      addLog(state, `Route plotted to ${chosen.name}.`, 'scan');
      audio.playClick();
    } else {
      state.course = { ...click.world };
    }
  }

  function handleActions() {
    const actions = input.takeActions();
    const click = input.takeClick();
    if (screen === SCREEN_PLAY) plotClick(click);
    if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_END)) {
      startGame();
      return;
    }
    if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
      return;
    }
    if ((actions & ACTION_PAUSE || actions & ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Playing.');
      return;
    }
    if (screen !== SCREEN_PLAY) return;
    if (actions & ACTION_SCAN && state.mode === 'space' && state.scanCooldown <= 0) {
      state.ship.fuel = Math.max(0, state.ship.fuel - SHIP.scanFuel);
      state.scanPulse = 0.02;
      state.scanCooldown = 1.2;
      scanSites(state);
      audio.playScan();
    }
    if (actions & ACTION_INTERACT) {
      const before = state.charted;
      const result = interact(state);
      if (state.charted > before) audio.playDiscovery();
      else audio.playClick();
      if (result === 'dock' && state.won) endGame(true, 'The completed chart is home.');
    }
    if (actions & ACTION_UPGRADE_1) buyUpgrade(state, 0);
    if (actions & ACTION_UPGRADE_2) buyUpgrade(state, 1);
    if (actions & ACTION_UPGRADE_3) buyUpgrade(state, 2);
    if (actions & ACTION_REPAIR) repairAtStation(state);
  }

  function step() {
    state.time += STEP;
    state.scanCooldown = Math.max(0, state.scanCooldown - STEP);
    if (state.scanPulse > 0) {
      state.scanPulse += STEP * 0.55;
      if (state.scanPulse > 1) state.scanPulse = 0;
    }
    if (state.bannerTimer > 0) {
      state.bannerTimer -= STEP;
      if (state.banner && state.banner.title !== lastBanner) {
        lastBanner = state.banner.title;
        announce(`${state.banner.title}: ${state.banner.text}`);
      }
    }
    if (screen !== SCREEN_PLAY) return;
    state.solTimer += STEP;
    if (state.solTimer >= SOL_SECONDS) {
      state.solTimer = 0;
      state.sol += 1;
      addLog(state, `Sol ${state.sol} begins. Storm in ${Math.max(0, state.solLimit - state.sol + 1)} sols.`, 'warn');
    }
    const drive = input.drive();
    const hullBefore = state.ship.hull;
    if (state.mode === 'surface') updateRover(state, drive, STEP);
    else updateShipDrift(state, drive, STEP);
    if (state.ship.hull < hullBefore) audio.playHit();
    const near = state.mode === 'space' ? nearestSite(state, 150) : null;
    if (near && !state.docked) state.selectedId = near.id;
    if (state.ship.hull <= 0) endGame(false, 'Lantern broke apart. The chart drifts unfinished.');
    else if (state.sol > state.solLimit) endGame(false, 'The Wake Storm closed the chart.');
    else if (state.mode === 'space' && !state.docked && state.ship.fuel <= 0) endGame(false, 'Out of fuel. Lantern drifts beyond the chart.');
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    while (accumulator >= STEP) {
      step();
      accumulator -= STEP;
    }
    renderer.draw(state, screen, best);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Lantern Drift. Press Enter or click to launch.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
