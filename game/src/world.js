// The game's rules and state, with no drawing and no browser in it: the
// turkey's run, the farmer chasing behind, the obstacles, knives and
// pickups scrolling in from the right, the distance, score, lives and
// stages. step() advances one fixed step and returns what happened as bit
// flags, so the caller can react without the world knowing about screens
// or sound. Nothing here allocates after createWorld returns.
import {
  DISTANCE_POINTS,
  ESCAPE_DISTANCE,
  FARMER,
  FIELD,
  KNIFE,
  LIVES,
  OBSTACLE,
  PICKUP,
  STAGES,
  TURKEY,
} from './config.js';

export const KIND_FENCE = 0;
export const KIND_HAY = 1;
export const KIND_OVEN = 2;
export const KIND_MUD = 3;
export const KIND_KNIFE_FALL = 4;
export const KIND_KNIFE_THROWN = 5;
export const KIND_CORN = 6;
export const KIND_FEATHER = 7;
export const KIND_PIE = 8;

export const EVENT_HIT = 1;
export const EVENT_CORN = 2;
export const EVENT_FEATHER = 4;
export const EVENT_PIE = 8;
export const EVENT_CAUGHT = 16;
export const EVENT_ESCAPED = 32;
export const EVENT_CLEAR = 64;

/** Pixels of world per metre of distance. */
const PX_PER_METRE = 40;
/** How far the turkey may roam left and right on screen. */
const X_MIN = 140;
const X_MAX = 560;

function overlaps(a, b) {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}

export function createWorld(random) {
  const turkey = {
    x: TURKEY.x,
    y: FIELD.groundY - TURKEY.height,
    width: TURKEY.width,
    height: TURKEY.height,
    vy: 0,
    jumps: 0,
    sliding: false,
    slideTimer: 0,
    dashTimer: 0,
    dashCooldown: 0,
    invulnerable: 0,
    onGround: true,
    runPhase: 0,
  };
  const obstacles = [];
  const knives = [];
  const pickups = [];
  for (let i = 0; i < 48; i += 1) {
    obstacles.push({ active: false, kind: KIND_FENCE, x: 0, y: 0, width: 0, height: 0, passed: false });
    knives.push({ active: false, kind: KIND_KNIFE_FALL, x: 0, y: 0, width: 0, height: 0, vx: 0, vy: 0, spin: 0 });
    pickups.push({ active: false, kind: KIND_CORN, x: 0, y: 0, width: 0, height: 0, bob: 0 });
  }
  const state = {
    turkey,
    obstacles,
    knives,
    pickups,
    score: 0,
    distance: 0,
    lives: LIVES,
    gap: FARMER.startGap,
    stage: 0,
    speed: TURKEY.baseSpeed,
    elapsed: 0,
    obstacleTimer: 1.2,
    knifeTimer: 2.0,
    pickupTimer: 1.0,
    inMud: false,
    scrollX: 0,
  };

  function reset() {
    turkey.x = TURKEY.x;
    turkey.y = FIELD.groundY - turkey.height;
    turkey.vy = 0;
    turkey.jumps = 0;
    turkey.sliding = false;
    turkey.slideTimer = 0;
    turkey.dashTimer = 0;
    turkey.dashCooldown = 0;
    turkey.invulnerable = 0;
    turkey.onGround = true;
    turkey.runPhase = 0;
    for (const item of obstacles) item.active = false;
    for (const item of knives) item.active = false;
    for (const item of pickups) item.active = false;
    state.score = 0;
    state.distance = 0;
    state.lives = LIVES;
    state.gap = FARMER.startGap;
    state.stage = 0;
    state.speed = TURKEY.baseSpeed;
    state.elapsed = 0;
    state.obstacleTimer = 1.2;
    state.knifeTimer = 2.0;
    state.pickupTimer = 1.0;
    state.inMud = false;
    state.scrollX = 0;
  }

  function stageIndexFor(distance) {
    for (let i = 0; i < STAGES.length; i += 1) {
      if (distance < STAGES[i].until) return i;
    }
    return STAGES.length - 1;
  }

  function currentSpeed() {
    const bonus = Math.min(
      TURKEY.maxSpeed - TURKEY.baseSpeed,
      TURKEY.speedPer100m * Math.floor(state.distance / 100),
    );
    let speed = TURKEY.baseSpeed + bonus;
    if (state.inMud) speed *= 0.65;
    if (turkey.dashTimer > 0) speed *= TURKEY.dashMultiplier;
    return speed;
  }

  function free(list) {
    for (let i = 0; i < list.length; i += 1) if (!list[i].active) return list[i];
    return null;
  }

  function spawnObstacle() {
    const item = free(obstacles);
    if (item === null) return;
    const roll = random();
    const inKitchen = state.stage >= 1;
    if (inKitchen && roll < 0.3) {
      item.kind = KIND_OVEN;
      item.width = OBSTACLE.ovenWidth;
      item.height = OBSTACLE.ovenHeight;
    } else if (roll < 0.55) {
      item.kind = KIND_FENCE;
      item.width = OBSTACLE.fenceWidth;
      item.height = OBSTACLE.fenceHeight;
    } else if (roll < 0.8) {
      item.kind = KIND_HAY;
      item.width = OBSTACLE.hayWidth;
      item.height = OBSTACLE.hayHeight;
    } else {
      item.kind = KIND_MUD;
      item.width = OBSTACLE.mudWidth;
      item.height = OBSTACLE.mudHeight;
    }
    item.active = true;
    item.x = FIELD.width + 40;
    item.y = FIELD.groundY - item.height;
    item.passed = false;
  }

  function spawnFallingKnife() {
    const item = free(knives);
    if (item === null) return;
    item.active = true;
    item.kind = KIND_KNIFE_FALL;
    item.width = KNIFE.width;
    item.height = KNIFE.height;
    // Falls somewhere across the field, not aimed at the turkey: the
    // player only has to sidestep when one is actually coming down on
    // them, and a jump for a fence never flies straight into one.
    item.x = 150 + random() * (FIELD.width - 210);
    item.y = -item.height;
    item.vx = 0;
    item.vy = KNIFE.speed + KNIFE.speedPer100m * Math.floor(state.distance / 100) + random() * 90;
    item.spin = random() * Math.PI * 2;
  }

  function spawnThrownKnife() {
    const item = free(knives);
    if (item === null) return;
    item.active = true;
    item.kind = KIND_KNIFE_THROWN;
    item.width = KNIFE.width;
    item.height = KNIFE.height;
    item.x = FIELD.width + 40;
    // Flies low, at shin height: jump over it.
    item.y = FIELD.groundY - 26;
    item.vx = -(KNIFE.speed + 120 + KNIFE.speedPer100m * Math.floor(state.distance / 100));
    item.vy = 0;
    item.spin = 0;
  }

  function spawnPickup() {
    const item = free(pickups);
    if (item === null) return;
    const roll = random();
    if (roll < PICKUP.pieChance) {
      item.kind = KIND_PIE;
      item.width = PICKUP.pieSize;
      item.height = PICKUP.pieSize;
      item.y = FIELD.groundY - item.height - 4;
    } else if (roll < PICKUP.pieChance + PICKUP.featherChance) {
      item.kind = KIND_FEATHER;
      item.width = PICKUP.featherSize;
      item.height = PICKUP.featherSize;
      // Floats at jump height: the turkey must leave the ground for it.
      item.y = FIELD.groundY - 150;
    } else {
      item.kind = KIND_CORN;
      item.width = PICKUP.cornSize;
      item.height = PICKUP.cornSize;
      item.y = FIELD.groundY - item.height - 4;
    }
    item.active = true;
    item.x = FIELD.width + 40;
    item.bob = random() * Math.PI * 2;
  }

  /** Queue a jump: the next step spends it (first jump, then one double jump). */
  function queueJump() {
    if (turkey.jumps === 0) {
      turkey.vy = -TURKEY.jumpVelocity;
      turkey.jumps = 1;
      turkey.onGround = false;
      turkey.sliding = false;
      return 'jump';
    }
    if (turkey.jumps === 1) {
      turkey.vy = -TURKEY.doubleJumpVelocity;
      turkey.jumps = 2;
      turkey.sliding = false;
      return 'double';
    }
    return null;
  }

  /** Queue a dash: a short burst that also buys a little distance from the farmer. */
  function queueDash() {
    if (turkey.dashCooldown > 0) return false;
    turkey.dashTimer = TURKEY.dashTime;
    turkey.dashCooldown = TURKEY.dashCooldown;
    return true;
  }

  // A slightly forgiving hitbox: a graze of a few pixels is not a hit.
  function turkeyBox() {
    if (turkey.sliding) {
      return { x: turkey.x + 6, y: FIELD.groundY - 30, width: turkey.width - 12, height: 30 };
    }
    return { x: turkey.x + 6, y: turkey.y + 4, width: turkey.width - 12, height: turkey.height - 6 };
  }

  function hurt(events) {
    state.lives -= 1;
    state.gap = Math.max(FARMER.catchGap, state.gap - FARMER.lungeOnHit);
    turkey.invulnerable = TURKEY.invulnerable;
    let next = events | EVENT_HIT;
    if (state.lives <= 0 || state.gap <= FARMER.catchGap) next |= EVENT_CAUGHT;
    return next;
  }

  /**
   * One fixed step. `move` is -1, 0 or 1 (hang back, hold, sprint) and
   * `slide` is held while the turkey ducks low. With `harmless` set (the
   * title screen's backdrop) things scroll but nothing touches the player
   * and nothing scores.
   */
  function step(dt, move, slide, harmless) {
    let events = 0;
    state.elapsed += dt;
    state.stage = stageIndexFor(state.distance);

    // Horizontal roaming: sprint ahead or hang back from the farmer.
    turkey.x = Math.min(X_MAX, Math.max(X_MIN, turkey.x + move * 420 * dt));
    if (turkey.dashCooldown > 0) turkey.dashCooldown = Math.max(0, turkey.dashCooldown - dt);
    if (turkey.dashTimer > 0) turkey.dashTimer = Math.max(0, turkey.dashTimer - dt);
    if (turkey.invulnerable > 0) turkey.invulnerable = Math.max(0, turkey.invulnerable - dt);

    // Slide: a low duck that lasts a beat, then the turkey pops back up.
    if (slide && turkey.onGround && !turkey.sliding) {
      turkey.sliding = true;
      turkey.slideTimer = 0.55;
    }
    if (turkey.sliding) {
      turkey.slideTimer -= dt;
      if (turkey.slideTimer <= 0 || !turkey.onGround) turkey.sliding = false;
    }

    // Vertical motion.
    if (!turkey.onGround) {
      turkey.vy += TURKEY.gravity * dt;
      turkey.y += turkey.vy * dt;
      if (turkey.y >= FIELD.groundY - turkey.height) {
        turkey.y = FIELD.groundY - turkey.height;
        turkey.vy = 0;
        turkey.jumps = 0;
        turkey.onGround = true;
      }
    }

    const speed = currentSpeed();
    state.speed = speed;
    const advance = (speed * dt) / PX_PER_METRE;
    if (!harmless) {
      state.distance += advance;
      state.score += advance * DISTANCE_POINTS;
    }
    state.scrollX += speed * dt;
    turkey.runPhase += dt * (speed / 34);

    // The farmer: clean running slowly buys room; mud and hits lose it.
    if (!harmless) {
      state.gap = Math.min(FARMER.startGap, state.gap + FARMER.recoverPerSecond * dt);
      if (state.inMud) state.gap = Math.max(FARMER.catchGap, state.gap - FARMER.mudGain * dt);
      if (state.gap <= FARMER.catchGap) return EVENT_CAUGHT;
      if (state.distance >= ESCAPE_DISTANCE) return EVENT_ESCAPED;
    }

    // Spawning.
    state.obstacleTimer -= dt;
    if (state.obstacleTimer <= 0) {
      spawnObstacle();
      const scale = OBSTACLE.intervalScalePer100m ** Math.floor(state.distance / 100);
      state.obstacleTimer += Math.max(OBSTACLE.intervalMin, OBSTACLE.intervalStart * scale) * (0.8 + random() * 0.4);
    }
    state.knifeTimer -= dt;
    if (state.knifeTimer <= 0) {
      if (state.stage >= 1 && random() < 0.45) spawnThrownKnife();
      else spawnFallingKnife();
      const scale = KNIFE.intervalScalePer100m ** Math.floor(state.distance / 100);
      state.knifeTimer += Math.max(KNIFE.intervalMin, KNIFE.intervalStart * scale) * (0.8 + random() * 0.4);
    }
    state.pickupTimer -= dt;
    if (state.pickupTimer <= 0) {
      spawnPickup();
      state.pickupTimer += PICKUP.interval + random() * PICKUP.intervalJitter;
    }

    const box = turkeyBox();
    state.inMud = false;

    for (const item of obstacles) {
      if (!item.active) continue;
      item.x -= speed * dt;
      if (item.x + item.width < 0) {
        item.active = false;
        continue;
      }
      if (harmless) continue;
      if (item.kind === KIND_MUD) {
        if (overlaps(box, item)) state.inMud = true;
        continue;
      }
      if (!item.passed && item.x + item.width < turkey.x) {
        item.passed = true;
        state.score += 2;
        events |= EVENT_CLEAR;
      }
      if (turkey.invulnerable === 0 && overlaps(box, item)) {
        item.active = false;
        events = hurt(events);
        if (events & EVENT_CAUGHT) return events;
      }
    }

    for (const item of knives) {
      if (!item.active) continue;
      if (item.kind === KIND_KNIFE_FALL) {
        item.y += item.vy * dt;
        item.spin += dt * 9;
        if (item.y > FIELD.groundY) {
          item.active = false;
          continue;
        }
      } else {
        item.x += item.vx * dt;
        item.spin += dt * 14;
        if (item.x + item.width < 0) {
          item.active = false;
          continue;
        }
      }
      if (harmless) continue;
      if (turkey.invulnerable === 0 && overlaps(box, item)) {
        item.active = false;
        events = hurt(events);
        if (events & EVENT_CAUGHT) return events;
      }
    }

    for (const item of pickups) {
      if (!item.active) continue;
      item.x -= speed * dt;
      item.bob += dt * 4;
      if (item.x + item.width < 0) {
        item.active = false;
        continue;
      }
      if (harmless) continue;
      if (overlaps(box, item)) {
        item.active = false;
        if (item.kind === KIND_CORN) {
          state.score += PICKUP.cornPoints;
          events |= EVENT_CORN;
        } else if (item.kind === KIND_FEATHER) {
          state.score += PICKUP.featherPoints;
          state.gap = Math.min(FARMER.startGap, state.gap + FARMER.featherGain);
          events |= EVENT_FEATHER;
        } else {
          state.lives = Math.min(LIVES, state.lives + 1);
          events |= EVENT_PIE;
        }
      }
    }

    return events;
  }

  reset();
  return { state, reset, step, queueJump, queueDash, stageIndexFor };
}
