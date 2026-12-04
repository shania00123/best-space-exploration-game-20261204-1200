// Movement you can feel: thrust and drift for the ship, wheels and hazards for the rover,
// and the dock / land / recover decisions that tie the map together.
import { ROVER, SHIP, SURFACE, UPGRADES, WORLD } from './config.js';
import { addLog, applyDiscovery, createSurface, nearestSite, siteById } from './world.js';

export function updateShipDrift(state, drive, dt) {
  const ship = state.ship;
  ship.hurtCooldown = Math.max(0, ship.hurtCooldown - dt);
  ship.thrusting = false;
  ship.boosting = false;
  if (state.docked) {
    ship.vx = 0;
    ship.vy = 0;
    return;
  }
  ship.angle += drive.turn * SHIP.turn * dt;
  let ax = 0;
  let ay = 0;
  if (drive.thrust && ship.fuel > 0) {
    const power = drive.boost ? SHIP.boostThrust : SHIP.thrust;
    ax += Math.cos(ship.angle) * power;
    ay += Math.sin(ship.angle) * power;
    ship.thrusting = true;
    ship.boosting = drive.boost;
    ship.fuel = Math.max(0, ship.fuel - (drive.boost ? SHIP.boostFuelPerSecond : SHIP.fuelPerSecond) * dt);
  }
  if (drive.mouseThrust && ship.fuel > 0) {
    const dx = drive.mouseWorld.x - ship.x;
    const dy = drive.mouseWorld.y - ship.y;
    const len = Math.hypot(dx, dy) || 1;
    ship.angle = Math.atan2(dy, dx);
    ax += (dx / len) * SHIP.thrust;
    ay += (dy / len) * SHIP.thrust;
    ship.thrusting = true;
    ship.fuel = Math.max(0, ship.fuel - SHIP.fuelPerSecond * dt);
  }
  ship.vx += ax * dt;
  ship.vy += ay * dt;
  const damp = drive.brake ? Math.exp(-SHIP.brake * dt) : Math.exp(-SHIP.drift * dt);
  ship.vx *= damp;
  ship.vy *= damp;
  // The Stormglass Rift pushes east; a heat shield turns the push into a tailwind.
  const rift = siteById('rift');
  if (Math.hypot(rift.x - ship.x, rift.y - ship.y) < rift.r + 90) {
    ship.vx += (state.discovered.cinder ? 26 : 52) * dt;
    if (!state.discovered.cinder) hurtShip(state, 4.5 * dt, 'Rift current is tearing at the hull. Fit a heat shield.');
  }
  ship.x = Math.min(WORLD.width - 30, Math.max(30, ship.x + ship.vx * dt));
  ship.y = Math.min(WORLD.height - 30, Math.max(30, ship.y + ship.vy * dt));
  for (const rock of state.rocks) {
    if (Math.hypot(rock.x - ship.x, rock.y - ship.y) < rock.r + SHIP.radius) {
      hurtShip(state, 9, 'Asteroid strike. Drift clear of the field.');
      ship.vx += (ship.x - rock.x) * 1.6;
      ship.vy += (ship.y - rock.y) * 1.6;
    }
  }
}

export function hurtShip(state, amount, message) {
  const ship = state.ship;
  if (ship.hurtCooldown > 0 && amount >= 1) return;
  ship.hull = Math.max(0, ship.hull - amount);
  if (amount >= 1) {
    ship.hurtCooldown = 0.8;
    addLog(state, message, 'warn');
  }
}

export function updateRover(state, drive, dt) {
  const surface = state.surface;
  if (!surface) return;
  const rover = surface.rover;
  rover.hurtCooldown = Math.max(0, rover.hurtCooldown - dt);
  let mx = 0;
  let my = 0;
  if (drive.roverUp) my -= 1;
  if (drive.roverDown) my += 1;
  if (drive.roverLeft) mx -= 1;
  if (drive.roverRight) mx += 1;
  if (mx !== 0 || my !== 0) {
    const len = Math.hypot(mx, my);
    rover.angle = Math.atan2(my, mx);
    rover.x = Math.min(SURFACE.width - 24, Math.max(24, rover.x + (mx / len) * ROVER.speed * dt));
    rover.y = Math.min(SURFACE.height - 24, Math.max(24, rover.y + (my / len) * ROVER.speed * dt));
  }
  for (const node of surface.nodes) {
    if (!node.taken && Math.hypot(node.x - rover.x, node.y - rover.y) < 34) {
      node.taken = true;
      surface.gathered += 1;
      state.samples += 1;
      addLog(state, `Sample gathered ${surface.gathered}/3 on ${siteById(surface.siteId).name}.`, 'find');
      if (surface.gathered >= 3) applyDiscovery(state, siteById(surface.siteId));
    }
  }
  for (const hazard of surface.hazards) {
    if (Math.hypot(hazard.x - rover.x, hazard.y - rover.y) < hazard.r + ROVER.radius && rover.hurtCooldown <= 0) {
      rover.hurtCooldown = 1;
      state.ship.hull = Math.max(0, state.ship.hull - 6);
      addLog(state, 'Surface hazard scorched the rover. Hull -6.', 'warn');
    }
  }
}

export function interact(state) {
  if (state.mode === 'surface') {
    const surface = state.surface;
    if (Math.hypot(surface.lander.x - surface.rover.x, surface.lander.y - surface.rover.y) < 70) {
      state.mode = 'space';
      state.surface = null;
      addLog(state, 'Rover recovered. Samples secured aboard Lantern.', 'info');
      return 'lift';
    }
    addLog(state, 'Return to the lander to lift off.', 'info');
    return 'none';
  }
  if (state.docked) {
    state.docked = false;
    addLog(state, 'Undocked from Hearth Station.', 'info');
    return 'undock';
  }
  const site = nearestSite(state, 150);
  if (!site) {
    addLog(state, 'Nothing in reach. Fly to a planet, site, or station.', 'info');
    return 'none';
  }
  state.selectedId = site.id;
  if (site.kind === 'station') {
    state.docked = true;
    state.ship.fuel = state.ship.maxFuel;
    addLog(state, 'Docked at Hearth Station. Tank filled.', 'info');
    if (state.charted >= state.goal) {
      state.won = true;
      state.over = true;
      state.endText = 'The completed chart is home.';
    }
    return 'dock';
  }
  if (site.kind === 'planet' || site.kind === 'ruin') {
    state.mode = 'surface';
    state.surface = createSurface(site);
    addLog(state, `Landed on ${site.name}. Gather 3 samples.`, 'info');
    return 'land';
  }
  if (site.kind === 'rift' && !state.discovered.cinder) {
    hurtShip(state, 12, 'The rift rejects the ship. Chart Cinder Hollow first.');
    return 'blocked';
  }
  applyDiscovery(state, site);
  return 'recover';
}

export function buyUpgrade(state, index) {
  const upgrade = UPGRADES[index];
  if (!upgrade || !state.docked) return false;
  if (state.data < upgrade.cost) {
    addLog(state, `${upgrade.name} needs ${upgrade.cost} Data.`, 'warn');
    return false;
  }
  state.data -= upgrade.cost;
  state.upgrades[upgrade.id] += 1;
  if (upgrade.id === 'tank') {
    state.ship.maxFuel += 30;
    state.ship.fuel = state.ship.maxFuel;
  }
  if (upgrade.id === 'plating') {
    state.ship.maxHull += 25;
    state.ship.hull = state.ship.maxHull;
  }
  addLog(state, `${upgrade.name} fitted: ${upgrade.text}.`, 'find');
  return true;
}

export function repairAtStation(state) {
  if (!state.docked) return false;
  if (state.ship.hull >= state.ship.maxHull) return false;
  if (state.data < 5) {
    addLog(state, 'Repair needs 5 Data.', 'warn');
    return false;
  }
  state.data -= 5;
  state.ship.hull = Math.min(state.ship.maxHull, state.ship.hull + 25);
  addLog(state, 'Hull patched +25.', 'info');
  return true;
}
