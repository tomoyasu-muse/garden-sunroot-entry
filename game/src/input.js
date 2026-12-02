// Keyboard and pointer input. One-shot presses (start, pause, end the day, buy a
// seed) are queued as bit flags and taken once by the loop, so a press between two
// frames is never lost and never counted twice. The pointer position is kept in the
// game's logical 1280x720 coordinates, so the gardener can follow the mouse.

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_END_DAY = 4;
export const ACTION_BUY = 8;
export const ACTION_MUTE = 16;
export const ACTION_RESTART = 32;
export const ACTION_WATER = 64;

const CONFIRM = new Set(['Space', 'Enter']);
const PAUSE = new Set(['KeyP', 'Escape']);
const SEED_KEYS = ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5'];

export function createInput(canvas) {
  let actions = 0;
  let seedPick = -1;
  const mouse = { x: 640, y: 400, inside: false, down: false };
  const clicks = [];

  function toLogical(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * 1280,
      y: ((event.clientY - rect.top) / rect.height) * 720,
    };
  }

  window.addEventListener('keydown', (event) => {
    if (SEED_KEYS.includes(event.code)) {
      if (!event.repeat) seedPick = SEED_KEYS.indexOf(event.code);
    } else if (CONFIRM.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else if (PAUSE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else if (event.code === 'KeyN') {
      if (!event.repeat) actions |= ACTION_END_DAY;
    } else if (event.code === 'KeyB') {
      if (!event.repeat) actions |= ACTION_BUY;
    } else if (event.code === 'KeyM') {
      if (!event.repeat) actions |= ACTION_MUTE;
    } else if (event.code === 'KeyR') {
      if (!event.repeat) actions |= ACTION_RESTART;
    } else if (event.code === 'KeyW') {
      if (!event.repeat) actions |= ACTION_WATER;
    } else {
      return;
    }
    event.preventDefault();
  });
  window.addEventListener('blur', () => {
    mouse.down = false;
  });
  canvas.addEventListener('pointermove', (event) => {
    const p = toLogical(event);
    mouse.x = p.x;
    mouse.y = p.y;
    mouse.inside = true;
  });
  canvas.addEventListener('pointerdown', (event) => {
    const p = toLogical(event);
    mouse.x = p.x;
    mouse.y = p.y;
    mouse.inside = true;
    mouse.down = true;
    clicks.push({ x: p.x, y: p.y, button: event.button });
    event.preventDefault();
  });
  window.addEventListener('pointerup', () => {
    mouse.down = false;
  });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  return {
    mouse,
    /** Clicks since the last call, in logical coordinates, oldest first. */
    takeClicks() {
      return clicks.splice(0, clicks.length);
    },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    /** The seed number key pressed since the last call, or -1. */
    takeSeedPick() {
      const picked = seedPick;
      seedPick = -1;
      return picked;
    },
  };
}
