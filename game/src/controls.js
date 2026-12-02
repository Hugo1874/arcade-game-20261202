// Keyboard and mouse, read once per frame. Movement keys are held state;
// action keys (Enter, M, P, dash) are edge-triggered and consumed by the
// game, so one press is one action even if the key is held.

const MOVE_KEYS = {
  KeyW: [0, -1],
  ArrowUp: [0, -1],
  KeyS: [0, 1],
  ArrowDown: [0, 1],
  KeyA: [-1, 0],
  ArrowLeft: [-1, 0],
  KeyD: [1, 0],
  ArrowRight: [1, 0],
};

export class Controls {
  constructor(canvas) {
    this.canvas = canvas;
    this.keys = new Set();
    this.pressed = new Set();
    this.mouse = { x: 0, y: 0, down: false, rightDown: false, moved: false };
    this.onFirstGesture = null; // called once, to wake the audio bank.
    this._gestured = false;
    this._attach();
  }

  _attach() {
    const wake = () => {
      if (!this._gestured) {
        this._gestured = true;
        this.onFirstGesture?.();
      }
    };
    window.addEventListener('keydown', (e) => {
      if (e.code in MOVE_KEYS || e.code === 'Space') e.preventDefault();
      if (!e.repeat) this.pressed.add(e.code);
      this.keys.add(e.code);
      wake();
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.code));
    window.addEventListener('blur', () => {
      this.keys.clear();
      this.mouse.down = false;
      this.mouse.rightDown = false;
    });
    this.canvas.addEventListener('pointerdown', (e) => {
      wake();
      this._trackMouse(e);
      if (e.button === 0) this.mouse.down = true;
      if (e.button === 2) this.mouse.rightDown = true;
    });
    window.addEventListener('pointerup', (e) => {
      if (e.button === 0) this.mouse.down = false;
      if (e.button === 2) this.mouse.rightDown = false;
    });
    this.canvas.addEventListener('pointermove', (e) => this._trackMouse(e));
    this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  _trackMouse(e) {
    const rect = this.canvas.getBoundingClientRect();
    this.mouse.x = ((e.clientX - rect.left) / rect.width) * this.canvas.width;
    this.mouse.y = ((e.clientY - rect.top) / rect.height) * this.canvas.height;
    this.mouse.moved = true;
  }

  // The swim direction from held keys, normalised.
  axis() {
    let x = 0;
    let y = 0;
    for (const code of this.keys) {
      const d = MOVE_KEYS[code];
      if (d) {
        x += d[0];
        y += d[1];
      }
    }
    if (x !== 0 && y !== 0) {
      const inv = 1 / Math.hypot(x, y);
      x *= inv;
      y *= inv;
    }
    return { x, y };
  }

  firing() {
    return this.mouse.down || this.keys.has('Space');
  }

  dashing() {
    return this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || this.mouse.rightDown;
  }

  // True once per physical press; the game calls it each frame.
  wasPressed(code) {
    return this.pressed.has(code);
  }

  // The game calls this at the end of each frame so presses do not linger.
  endFrame() {
    this.pressed.clear();
  }
}
