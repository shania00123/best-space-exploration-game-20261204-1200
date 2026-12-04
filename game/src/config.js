// Sizes, tuning, and palette for Lantern Drift. One place for every number the other files share.
export const VIEW = { width: 1280, height: 720 };
export const WORLD = { width: 2800, height: 1800 };
export const SURFACE = { width: 1600, height: 1000 };
export const STEP = 1 / 60;
export const SOL_SECONDS = 18;
export const SOL_LIMIT = 14;
export const CHART_GOAL = 6;
export const BEST_KEY = 'lantern-drift-best-chart';

export const SHIP = {
  thrust: 150,
  boostThrust: 260,
  turn: 2.6,
  drift: 0.12,
  brake: 1.8,
  fuelPerSecond: 1.15,
  boostFuelPerSecond: 3.1,
  scanFuel: 0.6,
  radius: 16,
};

export const ROVER = { speed: 190, radius: 13 };

export const START = { fuel: 100, hull: 100, samples: 0, data: 12 };

export const UPGRADES = [
  { id: 'tank', name: 'Long Tank', cost: 20, text: '+30 max fuel' },
  { id: 'scanner', name: 'Wide Scanner', cost: 15, text: '+140 scan range' },
  { id: 'plating', name: 'Hull Plating', cost: 15, text: '+25 max hull' },
];

export const PALETTE = {
  ink: '#eef3ff',
  dim: '#a9b8d8',
  panel: 'rgba(8, 13, 28, 0.88)',
  panelEdge: '#3d5a8f',
  accent: '#ffd166',
  good: '#7bf1a8',
  warn: '#ffb703',
  danger: '#ff6b6b',
  route: '#8be9fd',
  log: '#cfe3ff',
};
