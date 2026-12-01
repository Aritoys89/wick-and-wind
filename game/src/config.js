// Wick & Wind — tuning constants and the one limited palette.
// Every number that shapes difficulty lives here so waves can be read at a glance.

export const FIELD = { width: 1280, height: 720 };

export const PALETTE = {
  roomTop: '#141a33',
  roomBottom: '#0a0d1e',
  floor: '#1b2140',
  flameCore: '#ffe9a8',
  flameMid: '#ffb347',
  flameEdge: '#ff7a1a',
  ember: '#ffd166',
  emberGlow: '#ff9d2e',
  rain: '#6ec6ff',
  rainDark: '#3d7fc4',
  moth: '#e8dcc8',
  wax: '#f7c948',
  cream: '#f5efe0',
  slate: '#8a93b2',
  dim: '#565f7e',
  danger: '#ff5d5d',
};

// The flame: its radius in pixels is its health, shown by the light it throws.
export const FLAME = {
  radiusStart: 46,
  radiusMax: 64,
  radiusMin: 10,
  drainPerSecond: 1.15,
  drainStepPerWave: 0.12,
  emberGrow: 7,
  rainShrink: 16,
  gustShrink: 0,
  moveSpeed: 460,
  mouseFollow: 14,
};

export const PLAYER = { width: 26, height: 40 };

export const EMBER = { radius: 9, score: 10, fallMin: 90, fallMax: 150 };
export const RAIN = { radius: 7, fallMin: 260, fallMax: 380 };
export const MOTH = { radius: 12, score: 150, speed: 130 };
export const WAX_POOL = { radius: 64, growPerSecond: 9, lifetime: 9 };

export const WAVES = {
  secondsPerWave: 25,
  emberIntervalStart: 0.55,
  emberIntervalStep: 0.05,
  emberIntervalMin: 0.5,
  rainIntervalStart: 1.9,
  rainIntervalMin: 0.7,
  gustEverySeconds: 14,
  gustStrengthStart: 220,
  gustStrengthStep: 34,
  fallSpeedStep: 0.06,
};

export const COMBO = { windowSeconds: 2.2, nearMissRadius: 46, nearMissScore: 25 };

export const STEP = 1 / 60;
export const EVENT_OVER = 1;
export const EVENT_WAVE = 2;
