// Gobble Dash — every tuning number and colour in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it
// to the window, so no rule below depends on the screen size.
export const FIELD = { width: 1280, height: 720, groundY: 612 };

/** The simulation's fixed step, in seconds: 60 updates a second. */
export const STEP = 1 / 60;

/** The turkey: a side view runner. x is fixed on screen; the world scrolls. */
export const TURKEY = {
  x: 300,
  width: 64,
  height: 58,
  /** Pixels per second the world scrolls at the start of a run. */
  baseSpeed: 300,
  /** Extra scroll speed per 100 m run, up to maxSpeed. */
  speedPer100m: 26,
  maxSpeed: 560,
  jumpVelocity: 950,
  doubleJumpVelocity: 800,
  gravity: 1800,
  /** Seconds of mercy after a hit during which nothing else can hurt. */
  invulnerable: 1.6,
  /** Dash: burst speed multiplier and how long it lasts. */
  dashMultiplier: 1.9,
  dashTime: 0.45,
  dashCooldown: 2.2,
};

export const LIVES = 3;

/** The farmer: how far behind the turkey he starts, in pixels, and how the gap moves. */
export const FARMER = {
  startGap: 210,
  /** Gap he closes, in pixels, when the turkey is hit. */
  lungeOnHit: 60,
  /** Gap he closes per second while the turkey wades through mud. */
  mudGain: 55,
  /** Gap the turkey regains per second while running clean. */
  recoverPerSecond: 14,
  /** Gap a golden feather buys back. */
  featherGain: 46,
  catchGap: 26,
};

export const OBSTACLE = {
  fenceWidth: 34,
  fenceHeight: 74,
  hayWidth: 66,
  hayHeight: 58,
  ovenWidth: 92,
  ovenHeight: 96,
  mudWidth: 120,
  mudHeight: 14,
  /** Seconds between obstacle spawns at the start; shrinks as the run goes on. */
  intervalStart: 1.35,
  intervalMin: 0.65,
  intervalScalePer100m: 0.94,
};

export const KNIFE = {
  width: 46,
  height: 14,
  /** Knives arc in from the right at head height; this is their base speed. */
  speed: 430,
  speedPer100m: 18,
  /** Seconds between thrown knives at the start; shrinks with distance. */
  intervalStart: 2.6,
  intervalMin: 1.1,
  intervalScalePer100m: 0.96,
  /** How high above the ground a thrown knife flies (turkey head height). */
  flyHeight: 96,
};

export const PICKUP = {
  cornSize: 26,
  cornPoints: 10,
  featherSize: 30,
  featherPoints: 25,
  pieSize: 30,
  /** Seconds between pickups; corn is common, feathers and pie are rarer. */
  interval: 1.5,
  intervalJitter: 0.9,
  featherChance: 0.2,
  pieChance: 0.07,
};

/** Stages of the escape, by distance in metres. */
export const STAGES = [
  { name: 'Farmyard', until: 300, ground: '#7a9a4e', sky: ['#ffd98a', '#ff9e5e'] },
  { name: 'Kitchen', until: 650, ground: '#8a6a4a', sky: ['#ffb36b', '#e2603f'] },
  { name: 'Forest', until: 1000, ground: '#4e7a3e', sky: ['#a8d8a0', '#5e9e6a'] },
];

/** Reaching this distance means the turkey got away. */
export const ESCAPE_DISTANCE = 1000;

/** Points per metre run. */
export const DISTANCE_POINTS = 1;

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'gobble-dash.best';

export const PALETTE = {
  skyFarm: ['#ffe3a1', '#ffab63'],
  skyKitchen: ['#ffc27a', '#e2603f'],
  skyForest: ['#b5e0a8', '#5e9e6a'],
  sun: '#fff3c4',
  cloud: 'rgba(255,255,255,0.85)',
  hillFar: '#c98d5a',
  hillNear: '#a86f3e',
  barn: '#b8442c',
  barnRoof: '#7e2a1a',
  tree: '#3e6b2f',
  treeTrunk: '#6b4423',
  groundFarm: '#7a9a4e',
  groundKitchen: '#8a6a4a',
  groundForest: '#4e7a3e',
  dirt: '#8a6a42',
  turkeyBody: '#8a5230',
  turkeyWing: '#6e3f22',
  tail: ['#b85c28', '#d2691e', '#e8a33c', '#c94f32'],
  head: '#e8eef5',
  beak: '#f2a93b',
  wattle: '#e5534b',
  leg: '#f2a93b',
  farmerShirt: '#4a6fa5',
  farmerOveralls: '#3a5a8a',
  farmerSkin: '#e8b88a',
  farmerHat: '#d8c25a',
  oven: '#5a5f6a',
  ovenGlow: '#ff7a2f',
  knife: '#d7dce3',
  knifeHandle: '#4a2c14',
  corn: '#f2c94c',
  feather: '#ffd94a',
  pie: '#e88a4a',
  mud: '#6b4a2a',
  fence: '#8a6a42',
  hay: '#d8a83c',
  panel: 'rgba(30, 20, 10, 0.72)',
  text: '#fff6e0',
  muted: '#d8c9a8',
  danger: '#ff5a3c',
  good: '#7ee081',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
