// Keyboard and pointer input. Held keys steer the turkey every frame;
// jump, dash and confirm are edge-triggered: each press is queued once
// and the game loop takes it. Pointer down on the canvas counts as jump
// (and as confirm on the menus).
export const ACTION_CONFIRM = 'confirm';
export const ACTION_JUMP = 'jump';
export const ACTION_DASH = 'dash';
export const ACTION_PAUSE = 'pause';
export const ACTION_MUTE = 'mute';

const JUMP_KEYS = new Set(['Space', 'ArrowUp', 'KeyW']);
const SLIDE_KEYS = new Set(['ArrowDown', 'KeyS']);
const LEFT_KEYS = new Set(['ArrowLeft', 'KeyA']);
const RIGHT_KEYS = new Set(['ArrowRight', 'KeyD']);
const DASH_KEYS = new Set(['ShiftLeft', 'ShiftRight', 'KeyX']);
const PAUSE_KEYS = new Set(['KeyP', 'Escape']);
const CONFIRM_KEYS = new Set(['Enter', 'KeyR']);

export function createInput(canvas) {
  const held = new Set();
  const queue = [];

  function onKeyDown(event) {
    if (event.repeat) return;
    if (
      JUMP_KEYS.has(event.code) ||
      SLIDE_KEYS.has(event.code) ||
      LEFT_KEYS.has(event.code) ||
      RIGHT_KEYS.has(event.code) ||
      DASH_KEYS.has(event.code) ||
      CONFIRM_KEYS.has(event.code)
    ) {
      event.preventDefault();
    }
    held.add(event.code);
    if (JUMP_KEYS.has(event.code)) queue.push(ACTION_JUMP);
    else if (DASH_KEYS.has(event.code)) queue.push(ACTION_DASH);
    else if (PAUSE_KEYS.has(event.code)) queue.push(ACTION_PAUSE);
    else if (CONFIRM_KEYS.has(event.code)) queue.push(ACTION_CONFIRM);
    else if (event.code === 'KeyM') queue.push(ACTION_MUTE);
  }

  function onKeyUp(event) {
    held.delete(event.code);
  }

  function onPointerDown(event) {
    event.preventDefault();
    queue.push(ACTION_JUMP);
  }

  function onBlur() {
    held.clear();
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  canvas.addEventListener('pointerdown', onPointerDown);

  function has(keys) {
    for (const code of keys) if (held.has(code)) return true;
    return false;
  }

  return {
    /** -1 hang back, 0 hold, 1 sprint. */
    move() {
      const left = has(LEFT_KEYS) ? -1 : 0;
      const right = has(RIGHT_KEYS) ? 1 : 0;
      return left + right;
    },
    slide() {
      return has(SLIDE_KEYS);
    },
    /** Take each queued action once, in the order it was pressed. */
    takeActions() {
      return queue.splice(0, queue.length);
    },
  };
}
