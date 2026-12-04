// The star chart and everything on it: sites worth reaching, route costs, scans that answer,
// discoveries that change the next move, and the surfaces a rover can drive.
import { CHART_GOAL, SOL_LIMIT, START, SURFACE, WORLD } from './config.js';
import { createRandom, hashText } from './random.js';

export const SITE_KIND = { STATION: 'station', PLANET: 'planet', RUIN: 'ruin', RIFT: 'rift', BEACON: 'beacon' };

export const SITES = [
  { id: 'hearth', name: 'Hearth Station', kind: SITE_KIND.STATION, x: 350, y: 900, r: 34, color: '#ffd166', trait: 'Refuel, repair, upgrades', discovery: null },
  { id: 'brine', name: 'Brineglass', kind: SITE_KIND.PLANET, x: 920, y: 650, r: 52, color: '#4cc9f0', trait: 'Ocean world · safe current', discovery: 'Safe Current charted — far routes cost 40% less fuel', data: 16, samples: 3 },
  { id: 'verdant', name: 'Verdant Shoal', kind: SITE_KIND.PLANET, x: 1210, y: 330, r: 46, color: '#80ed99', trait: 'Bloom fields · rich samples', discovery: 'Sample Bloom gathered — the shoal feeds the whole chart', data: 14, samples: 5 },
  { id: 'cinder', name: 'Cinder Hollow', kind: SITE_KIND.PLANET, x: 1470, y: 1030, r: 50, color: '#ff8c42', trait: 'Volcanic crust · heat shield', discovery: 'Heat Shield fitted — the Stormglass Rift can be crossed', data: 16, samples: 3 },
  { id: 'archive', name: 'Pale Archive', kind: SITE_KIND.RUIN, x: 1930, y: 690, r: 44, color: '#e0aaff', trait: 'Old ruin · reveals a beacon', discovery: 'Archive decoded — the Far Lantern now shows on the chart', data: 18, samples: 2 },
  { id: 'rift', name: 'Stormglass Rift', kind: SITE_KIND.RIFT, x: 2170, y: 1210, r: 58, color: '#f72585', trait: 'Rift current · storm chart', discovery: 'Storm Chart recovered — two more sols before the Wake Storm', data: 18, samples: 1 },
  { id: 'far', name: 'Far Lantern', kind: SITE_KIND.BEACON, x: 2380, y: 520, r: 40, color: '#ffe66d', trait: 'Beacon · last light', discovery: 'Far Lantern lit — the Ninth Wake is charted', data: 22, samples: 2, lockedBy: 'archive' },
];

export function siteById(id) {
  return SITES.find((site) => site.id === id) ?? SITES[0];
}

export function createWorld(random) {
  const stars = [];
  for (let i = 0; i < 420; i += 1) {
    stars.push({ x: random.range(0, WORLD.width), y: random.range(0, WORLD.height), r: random.range(0.7, 2.4), tw: random.range(0, 6.28) });
  }
  const rocks = [];
  const fields = [{ x: 700, y: 1220 }, { x: 1720, y: 380 }, { x: 2320, y: 920 }];
  for (const field of fields) {
    for (let i = 0; i < 16; i += 1) {
      rocks.push({ x: field.x + random.range(-190, 190), y: field.y + random.range(-150, 150), r: random.range(9, 26), spin: random.range(0, 6.28) });
    }
  }
  const state = {
    mode: 'space',
    time: 0,
    ship: { x: 430, y: 900, vx: 0, vy: 0, angle: 0, fuel: START.fuel, hull: START.hull, maxFuel: START.fuel, maxHull: START.hull, thrusting: false, boosting: false, hurtCooldown: 0 },
    samples: START.samples,
    data: START.data,
    sol: 1,
    solLimit: SOL_LIMIT,
    solTimer: 0,
    charted: 0,
    goal: CHART_GOAL,
    discovered: {},
    scanned: {},
    selectedId: 'brine',
    course: null,
    scanPulse: 0,
    scanCooldown: 0,
    banner: null,
    bannerTimer: 0,
    docked: false,
    surface: null,
    upgrades: { tank: 0, scanner: 0, plating: 0 },
    stars,
    rocks,
    log: [],
    over: false,
    won: false,
    endText: '',
  };
  addLog(state, 'Left Hearth Station. Chart 6 discoveries, then come home.', 'info');
  addLog(state, 'Wake Storm closes the chart in 14 sols.', 'warn');
  return state;
}

export function addLog(state, text, kind = 'info') {
  state.log.push({ text, kind, sol: state.sol });
  if (state.log.length > 7) state.log.shift();
}

export function showBanner(state, title, text) {
  state.banner = { title, text };
  state.bannerTimer = 4.2;
}

export function distanceToSite(state, site) {
  return Math.hypot(site.x - state.ship.x, site.y - state.ship.y);
}

export function routeCost(state, site) {
  const dist = distanceToSite(state, site);
  const current = state.discovered.brine ? 0.6 : 1;
  return {
    dist: Math.round(dist),
    fuel: Math.max(1, Math.ceil((dist / 38) * current)),
    sols: Math.max(1, Math.ceil(dist / 560)),
  };
}

export function siteVisible(state, site) {
  if (!site.lockedBy) return true;
  return Boolean(state.discovered[site.lockedBy]);
}

export function nearestSite(state, maxDist) {
  let best = null;
  let bestDist = maxDist;
  for (const site of SITES) {
    if (!siteVisible(state, site)) continue;
    const dist = distanceToSite(state, site);
    if (dist < bestDist) {
      best = site;
      bestDist = dist;
    }
  }
  return best;
}

export function scannerRange(state) {
  return 420 + state.upgrades.scanner * 140;
}

export function scanSites(state) {
  const range = scannerRange(state);
  let answered = 0;
  for (const site of SITES) {
    if (!siteVisible(state, site)) continue;
    if (distanceToSite(state, site) <= range && !state.scanned[site.id]) {
      state.scanned[site.id] = true;
      answered += 1;
      addLog(state, `Scan answered: ${site.name} — ${site.trait}.`, 'scan');
    }
  }
  if (answered === 0) addLog(state, 'Scan answered: nothing new in range. Move closer.', 'scan');
  return answered;
}

export function applyDiscovery(state, site) {
  if (!site.discovery || state.discovered[site.id]) return false;
  state.discovered[site.id] = true;
  state.scanned[site.id] = true;
  state.charted += 1;
  state.data += site.data ?? 10;
  state.samples += site.samples ?? 1;
  if (site.id === 'rift') state.solLimit += 2;
  addLog(state, `Discovery: ${site.discovery}.`, 'find');
  showBanner(state, `Discovery ${state.charted}/${state.goal}`, site.discovery);
  return true;
}

export function createSurface(site) {
  const random = createRandom(hashText(site.id));
  const nodes = [];
  for (let i = 0; i < 3; i += 1) {
    nodes.push({ x: random.range(240, SURFACE.width - 160), y: random.range(140, SURFACE.height - 140), taken: false });
  }
  const hazards = [];
  for (let i = 0; i < 5; i += 1) {
    hazards.push({ x: random.range(200, SURFACE.width - 160), y: random.range(120, SURFACE.height - 120), r: random.range(26, 44), phase: random.range(0, 6.28) });
  }
  const craters = [];
  for (let i = 0; i < 26; i += 1) {
    craters.push({ x: random.range(40, SURFACE.width - 40), y: random.range(40, SURFACE.height - 40), r: random.range(12, 54) });
  }
  return {
    siteId: site.id,
    rover: { x: 130, y: SURFACE.height / 2, angle: 0, hurtCooldown: 0 },
    lander: { x: 110, y: SURFACE.height / 2 },
    nodes,
    hazards,
    craters,
    gathered: 0,
  };
}

export function objectiveText(state) {
  if (state.won) return 'Chart complete — the Ninth Wake is home.';
  if (state.over) return state.endText;
  if (state.charted >= state.goal) return 'Chart complete — dock at Hearth Station.';
  return `Chart ${state.charted}/${state.goal} discoveries · storm in ${Math.max(0, state.solLimit - state.sol + 1)} sols`;
}
