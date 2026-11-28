// Keyboard and mouse. Held keys walk and jump; the pointer aims at a cell; the left button digs and
// the right one places, held or tapped; 1 to 3 choose the block. One-shot presses (start, pause,
// restart, flip, mute) are queued as bit flags and taken once by the loop.

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_RESTART = 4;
export const ACTION_FLIP = 8;
export const ACTION_MUTE = 16;

export function createInput(canvas, view) {
  const held = new Set();
  const mouse = { x: view.width / 2, y: view.height / 2, left: false, right: false };
  let actions = 0;
  let slot = -1;

  /** The drawn area of the canvas, which object-fit may letterbox inside its box. */
  function toView(clientX, clientY) {
    const box = canvas.getBoundingClientRect();
    const scale = Math.min(box.width / view.width, box.height / view.height) || 1;
    const ox = box.left + (box.width - view.width * scale) / 2;
    const oy = box.top + (box.height - view.height * scale) / 2;
    mouse.x = Math.max(0, Math.min(view.width, (clientX - ox) / scale));
    mouse.y = Math.max(0, Math.min(view.height, (clientY - oy) / scale));
  }

  window.addEventListener('keydown', (event) => {
    if (event.repeat) {
      if (event.code.startsWith('Arrow') || event.code === 'Space') event.preventDefault();
      return;
    }
    if (event.code === 'Enter') actions |= ACTION_CONFIRM;
    if (event.code === 'KeyP' || event.code === 'Escape') actions |= ACTION_PAUSE;
    if (event.code === 'KeyR') actions |= ACTION_RESTART;
    if (event.code === 'KeyF') actions |= ACTION_FLIP;
    if (event.code === 'KeyM') actions |= ACTION_MUTE;
    if (/^Digit[1-3]$/.test(event.code)) slot = Number(event.code.slice(5)) - 1;
    held.add(event.code);
    if (event.code.startsWith('Arrow') || event.code === 'Space') event.preventDefault();
  });
  window.addEventListener('keyup', (event) => held.delete(event.code));
  window.addEventListener('blur', () => {
    held.clear();
    mouse.left = false;
    mouse.right = false;
  });

  canvas.addEventListener('contextmenu', (event) => event.preventDefault());
  canvas.addEventListener('pointermove', (event) => toView(event.clientX, event.clientY));
  canvas.addEventListener('pointerdown', (event) => {
    toView(event.clientX, event.clientY);
    if (event.button === 0) mouse.left = true;
    if (event.button === 2) mouse.right = true;
    actions |= ACTION_CONFIRM;
  });
  // Released anywhere, so a drag off the canvas never leaves a button held down.
  window.addEventListener('pointerup', (event) => {
    if (event.button === 0) mouse.left = false;
    if (event.button === 2) mouse.right = false;
  });
  window.addEventListener('pointercancel', () => {
    mouse.left = false;
    mouse.right = false;
  });

  return {
    mouse,
    move() {
      const left = held.has('KeyA') || held.has('ArrowLeft');
      const right = held.has('KeyD') || held.has('ArrowRight');
      return (right ? 1 : 0) - (left ? 1 : 0);
    },
    jump() {
      return held.has('KeyW') || held.has('ArrowUp') || held.has('Space');
    },
    takeSlot() {
      const taken = slot;
      slot = -1;
      return taken;
    },
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
