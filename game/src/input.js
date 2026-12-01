// Bloomguard — input. Turns keyboard and mouse into a plain state object
// the simulation reads once per frame: which keys are held, where the
// mouse aims, whether the trigger is down, and the one-frame edges (dash,
// confirm, mute) that must fire exactly once per press. No game logic
// lives here.

export function createInput(canvas) {
  const input = {
    keys: new Set(),
    mouseX: 640,
    mouseY: 180,
    mouseDown: false,
    dashPressed: false,
    confirmPressed: false,
    muted: false,
  };

  // Keys the game claims; the browser must not scroll or act on them.
  const gameKeys = new Set([
    'arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' ',
    'w', 'a', 's', 'd', 'shift',
  ]);

  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    if (gameKeys.has(key)) event.preventDefault();
    if (!event.repeat) {
      if (key === 'shift') input.dashPressed = true;
      if (key === 'enter' || key === ' ') input.confirmPressed = true;
      if (key === 'm') input.muted = !input.muted;
    }
    input.keys.add(key);
  });
  window.addEventListener('keyup', (event) => {
    input.keys.delete(event.key.toLowerCase());
  });
  window.addEventListener('blur', () => {
    input.keys.clear();
    input.mouseDown = false;
  });

  function trackMouse(event) {
    const rect = canvas.getBoundingClientRect();
    input.mouseX = ((event.clientX - rect.left) / rect.width) * canvas.width;
    input.mouseY = ((event.clientY - rect.top) / rect.height) * canvas.height;
  }
  canvas.addEventListener('mousemove', trackMouse);
  canvas.addEventListener('mousedown', (event) => {
    trackMouse(event);
    if (event.button === 2) input.dashPressed = true;
    else {
      input.mouseDown = true;
      input.confirmPressed = true;
    }
  });
  window.addEventListener('mouseup', () => { input.mouseDown = false; });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  // Read-and-clear the one-frame edges, so a press is consumed once.
  input.takeDash = () => {
    const was = input.dashPressed;
    input.dashPressed = false;
    return was;
  };
  input.takeConfirm = () => {
    const was = input.confirmPressed;
    input.confirmPressed = false;
    return was;
  };
  return input;
}

// WASD / arrows as a normalised movement vector.
export function moveVector(input) {
  let x = 0;
  let y = 0;
  if (input.keys.has('a') || input.keys.has('arrowleft')) x -= 1;
  if (input.keys.has('d') || input.keys.has('arrowright')) x += 1;
  if (input.keys.has('w') || input.keys.has('arrowup')) y -= 1;
  if (input.keys.has('s') || input.keys.has('arrowdown')) y += 1;
  if (x !== 0 && y !== 0) {
    x *= Math.SQRT1_2;
    y *= Math.SQRT1_2;
  }
  return { x, y };
}
