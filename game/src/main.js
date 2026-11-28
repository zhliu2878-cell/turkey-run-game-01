// Boot and the one loop: input is read every frame, the world advances in
// fixed 1/60 s steps (several in a slow frame, none in a fast one), and the
// renderer paints what is there. The game moves between five screens:
// title, play, paused, caught and escaped.
//
// ?seed=N fixes the run's random pattern. ?shot=start|play|kitchen|escaped
// (with &seed=N) stages that scene instead of running the loop, paints it
// twice and sets window.__shotReady for a screenshot.
import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_CAUGHT, EVENT_CORN, EVENT_ESCAPED, EVENT_FEATHER, EVENT_HIT, EVENT_PIE } from './world.js';
import {
  ACTION_CONFIRM,
  ACTION_DASH,
  ACTION_JUMP,
  ACTION_MUTE,
  ACTION_PAUSE,
  createInput,
} from './input.js';
import { createRenderer, SCREEN_ESCAPED, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';
import { sfx } from './audio.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);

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
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best, false);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();
  let wasSliding = false;

  // Screen readers (and anyone watching the page's text) hear the screen changes and each hit.
  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    world.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    sfx.unlock();
    sfx.gobble();
    announce('Playing. Three lives. Outrun the farmer 1000 metres to the forest.');
  }

  function endRun(escaped) {
    screen = escaped ? SCREEN_ESCAPED : SCREEN_OVER;
    if (world.state.score > best) {
      best = Math.floor(world.state.score);
      saveBest(best);
    }
    if (escaped) {
      sfx.escaped();
      announce(`Escaped! Score ${Math.floor(world.state.score)}. Best ${best}.`);
    } else {
      sfx.caught();
      announce(`Caught after ${Math.floor(world.state.distance)} metres. Score ${Math.floor(world.state.score)}. Best ${best}.`);
    }
  }

  function handleEvents(events) {
    if (events & EVENT_HIT) {
      sfx.hit();
      announce(`Hit! ${world.state.lives} lives left. The farmer is closer.`);
    }
    if (events & EVENT_CORN) sfx.corn();
    if (events & EVENT_FEATHER) sfx.feather();
    if (events & EVENT_PIE) sfx.pie();
    if (events & EVENT_ESCAPED) endRun(true);
    else if (events & EVENT_CAUGHT) endRun(false);
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const elapsed = Math.min(MAX_FRAME, (now - last) / 1000);
    last = now;

    for (const action of input.takeActions()) {
      if (action === ACTION_MUTE) {
        const muted = sfx.toggleMute();
        announce(muted ? 'Sound off.' : 'Sound on.');
        continue;
      }
      if (screen === SCREEN_TITLE) {
        if (action === ACTION_JUMP || action === ACTION_CONFIRM) {
          sfx.click();
          startGame();
        }
        continue;
      }
      if (screen === SCREEN_OVER || screen === SCREEN_ESCAPED) {
        if (action === ACTION_JUMP || action === ACTION_CONFIRM) {
          sfx.click();
          startGame();
        }
        continue;
      }
      if (screen === SCREEN_PAUSED) {
        if (action === ACTION_PAUSE || action === ACTION_CONFIRM || action === ACTION_JUMP) {
          screen = SCREEN_PLAY;
          announce('Playing.');
        }
        continue;
      }
      // SCREEN_PLAY
      if (action === ACTION_JUMP) {
        const jumped = world.queueJump();
        if (jumped === 'jump') sfx.jump();
        else if (jumped === 'double') sfx.doubleJump();
      } else if (action === ACTION_DASH) {
        if (world.queueDash()) sfx.dash();
      } else if (action === ACTION_PAUSE) {
        screen = SCREEN_PAUSED;
        announce('Paused.');
      }
    }

    if (screen === SCREEN_PLAY) {
      accumulator += elapsed;
      while (accumulator >= STEP) {
        accumulator -= STEP;
        const sliding = input.slide();
        if (sliding && !wasSliding) sfx.slide();
        wasSliding = sliding;
        const events = world.step(STEP, input.move(), sliding, false);
        handleEvents(events);
        if (screen !== SCREEN_PLAY) break;
      }
    } else if (screen === SCREEN_TITLE) {
      // The title's backdrop: the farm scrolls on, harmlessly.
      accumulator += elapsed;
      while (accumulator >= STEP) {
        accumulator -= STEP;
        world.step(STEP, 0, false, true);
      }
    }

    renderer.draw(world.state, screen, best, sfx.isMuted());
  }

  requestAnimationFrame(frame);
}

if (shot !== null) runShot(shot);
else runGame();
