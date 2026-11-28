// Gobble Run — keyboard and pointer state. `held` is level-triggered,
// `pressed` is edge-triggered and cleared by the game at the end of each frame.

const KEYMAP = {
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
  ArrowUp: 'jump', KeyW: 'jump', Space: 'jump',
  ArrowDown: 'down', KeyS: 'down',
  ShiftLeft: 'dash', ShiftRight: 'dash',
  KeyP: 'pause', KeyM: 'mute', Enter: 'confirm',
};

const DOUBLE_TAP_SECONDS = 0.28;

export class Input {
  constructor(canvas) {
    this.held = new Set();
    this.pressed = new Set();
    this.clicked = false;
    this.lastRightTap = -9;   // for double-tap → dashing
    addEventListener('keydown', (e) => {
      const action = KEYMAP[e.code];
      if (!action) return;
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) e.preventDefault();
      if (!e.repeat) {
        this.pressed.add(action);
        if (action === 'right') {
          // a second → tap in quick succession is also a dash
          const now = performance.now() / 1000;
          if (now - this.lastRightTap < DOUBLE_TAP_SECONDS) this.pressed.add('dash');
          this.lastRightTap = now;
        }
      }
      this.held.add(action);
      this.anyGesture?.();
    });
    addEventListener('keyup', (e) => {
      const action = KEYMAP[e.code];
      if (action) this.held.delete(action);
    });
    canvas.addEventListener('pointerdown', () => {
      this.clicked = true;
      this.pressed.add('confirm');
      this.anyGesture?.();
    });
  }
  down(action) { return this.held.has(action); }
  hit(action) { return this.pressed.has(action); }
  endFrame() { this.pressed.clear(); this.clicked = false; }
}
