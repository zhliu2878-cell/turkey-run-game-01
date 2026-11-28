// Staged scenes for the screenshots: each one builds a fixed, readable
// moment of the game — the title, a farmyard run, the kitchen stage, and
// the escape — then the renderer paints it twice and the page sets
// window.__shotReady. The scenes run the real simulation with the run's
// seed, so every shot is the game itself, not a mock-up.
import { FIELD, STEP } from './config.js';
import {
  KIND_CORN,
  KIND_FEATHER,
  KIND_FENCE,
  KIND_HAY,
  KIND_KNIFE_FALL,
  KIND_KNIFE_THROWN,
  KIND_OVEN,
} from './world.js';
import { SCREEN_ESCAPED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

function stepMany(world, seconds) {
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i += 1) world.step(STEP, 0, false, false);
}

function placeObstacle(world, kind, x) {
  const item = world.state.obstacles.find((o) => !o.active);
  if (!item) return;
  const sizes = {
    [KIND_FENCE]: [34, 74],
    [KIND_HAY]: [66, 58],
    [KIND_OVEN]: [92, 96],
  };
  const [width, height] = sizes[kind] ?? [34, 74];
  item.active = true;
  item.kind = kind;
  item.width = width;
  item.height = height;
  item.x = x;
  item.y = FIELD.groundY - height;
  item.passed = false;
}

function placeKnife(world, kind, x, y) {
  const item = world.state.knives.find((k) => !k.active);
  if (!item) return;
  item.active = true;
  item.kind = kind;
  item.width = 46;
  item.height = 14;
  item.x = x;
  item.y = y;
  item.vx = kind === KIND_KNIFE_THROWN ? -550 : 0;
  item.vy = kind === KIND_KNIFE_FALL ? 430 : 0;
  item.spin = 0.7;
}

function placePickup(world, kind, x, y) {
  const item = world.state.pickups.find((p) => !p.active);
  if (!item) return;
  item.active = true;
  item.kind = kind;
  item.width = 26;
  item.height = 26;
  item.x = x;
  item.y = y;
  item.bob = 0;
}

export function stageShot(name, world) {
  world.reset();
  const state = world.state;
  if (name === 'start') {
    // Title backdrop: the turkey mid-stride, the farmer closing in, a
    // fence and corn ahead so the scene reads as a chase at a glance.
    stepMany(world, 2.5);
    placeObstacle(world, KIND_FENCE, 760);
    placeObstacle(world, KIND_HAY, 1020);
    placePickup(world, KIND_CORN, 640, FIELD.groundY - 30);
    placePickup(world, KIND_FEATHER, 900, FIELD.groundY - 150);
    placeKnife(world, KIND_KNIFE_FALL, 560, 120);
    state.gap = 150;
    state.score = 0;
    state.lives = 3;
    state.turkey.invulnerable = 0;
    return { screen: SCREEN_TITLE, best: 1250 };
  }
  if (name === 'kitchen') {
    // Kitchen stage: an oven glowing ahead, a thrown knife to jump, the
    // farmer nearer than on the farmyard, score and distance mid-run.
    state.distance = 420;
    stepMany(world, 4.5);
    state.distance = 430;
    placeObstacle(world, KIND_OVEN, 820);
    placeObstacle(world, KIND_FENCE, 1080);
    placeKnife(world, KIND_KNIFE_THROWN, 700, FIELD.groundY - 26);
    placeKnife(world, KIND_KNIFE_FALL, 480, 90);
    placePickup(world, KIND_CORN, 620, FIELD.groundY - 30);
    state.gap = 150;
    state.score = 512;
    state.lives = 3;
    state.turkey.invulnerable = 0;
    return { screen: SCREEN_PLAY, best: 1250 };
  }
  if (name === 'escaped') {
    // The win: the forest, the farmer left far behind, the turkey free.
    state.distance = 1000;
    stepMany(world, 1.5);
    state.distance = 1000;
    state.gap = 210;
    state.score = 1480;
    state.lives = 3;
    state.turkey.invulnerable = 0;
    return { screen: SCREEN_ESCAPED, best: 1480 };
  }
  // 'play': a farmyard run in full swing.
  stepMany(world, 6);
  placeObstacle(world, KIND_FENCE, 780);
  placeObstacle(world, KIND_HAY, 1050);
  placeKnife(world, KIND_KNIFE_FALL, 620, 140);
  placePickup(world, KIND_CORN, 660, FIELD.groundY - 30);
  placePickup(world, KIND_FEATHER, 950, FIELD.groundY - 150);
  state.score = 187;
  state.gap = 170;
  state.lives = 3;
  state.turkey.invulnerable = 0;
  return { screen: SCREEN_PLAY, best: 1250 };
}
