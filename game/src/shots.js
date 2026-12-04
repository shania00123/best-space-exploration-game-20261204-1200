// Screenshot scenes behind ?shot=cover|scan|surface|discovery. Each scene is staged through
// the real world functions — discoveries applied, scans recorded, a rover landed — so every
// frame is the game itself at a readable moment, never a mock-up.
import { addLog, applyDiscovery, createSurface, createWorld, siteById } from './world.js';

function placeShip(state, x, y, angle, vx, vy) {
  state.ship.x = x;
  state.ship.y = y;
  state.ship.angle = angle;
  state.ship.vx = vx;
  state.ship.vy = vy;
  state.ship.thrusting = true;
  state.ship.boosting = false;
}

export function stageShot(name, random) {
  const state = createWorld(random);
  state.banner = null;
  state.bannerTimer = 0;
  if (name === 'scan') {
    state.sol = 3;
    applyDiscovery(state, siteById('brine'));
    state.sol = 6;
    applyDiscovery(state, siteById('cinder'));
    state.banner = null;
    state.bannerTimer = 0;
    state.sol = 8;
    state.ship.fuel = 47;
    state.ship.hull = 76;
    placeShip(state, 1960, 1120, -0.15, 70, -18);
    state.selectedId = 'rift';
    state.scanned.rift = true;
    state.scanned.archive = true;
    state.scanPulse = 0.55;
    addLog(state, 'Scan answered: Stormglass Rift — rift current pushes east.', 'scan');
    addLog(state, 'Heat Shield fitted: the rift can be crossed.', 'find');
    return state;
  }
  if (name === 'surface') {
    state.sol = 4;
    applyDiscovery(state, siteById('verdant'));
    state.banner = null;
    state.bannerTimer = 0;
    state.sol = 5;
    state.ship.fuel = 72;
    state.ship.hull = 88;
    state.mode = 'surface';
    state.surface = createSurface(siteById('brine'));
    state.surface.rover.x = 540;
    state.surface.rover.y = 540;
    state.surface.rover.angle = -0.4;
    state.surface.nodes[1].x = 850;
    state.surface.nodes[1].y = 430;
    state.surface.nodes[2].x = 1010;
    state.surface.nodes[2].y = 620;
    state.surface.nodes[0].taken = true;
    state.surface.gathered = 1;
    state.samples += 1;
    state.selectedId = 'brine';
    addLog(state, 'Landed on Brineglass. Gather 3 samples.', 'info');
    addLog(state, 'Sample gathered 1/3 on Brineglass.', 'find');
    return state;
  }
  if (name === 'discovery') {
    state.sol = 3;
    applyDiscovery(state, siteById('brine'));
    state.sol = 5;
    applyDiscovery(state, siteById('verdant'));
    state.sol = 7;
    applyDiscovery(state, siteById('cinder'));
    state.sol = 9;
    applyDiscovery(state, siteById('archive'));
    state.sol = 10;
    state.ship.fuel = 39;
    state.ship.hull = 69;
    placeShip(state, 2180, 560, -0.2, 95, -24);
    state.selectedId = 'far';
    addLog(state, 'Route replanned: Far Lantern, safe current applies.', 'scan');
    return state;
  }
  // Cover: mid-expedition, route plotted, discoveries already changing the next move.
  state.sol = 3;
  applyDiscovery(state, siteById('brine'));
  state.sol = 5;
  applyDiscovery(state, siteById('verdant'));
  state.banner = null;
  state.bannerTimer = 0;
  state.sol = 6;
  state.ship.fuel = 64;
  state.ship.hull = 82;
  placeShip(state, 1080, 820, 0.55, 92, 52);
  state.selectedId = 'cinder';
  state.scanned.cinder = true;
  addLog(state, 'Scan answered: Cinder Hollow — volcanic crust, heat shield.', 'scan');
  return state;
}
