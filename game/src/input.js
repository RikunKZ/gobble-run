// Gobble Run — keyboard and pointer state. `held` is level-triggered,
// `pressed` is edge-triggered and cleared by the game at the end of each frame.

const KEYMAP = {
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
  ArrowUp: 'jump', KeyW: 'jump', Space: 'jump',
  ArrowDown: 'down', KeyS: 'down',
  KeyP: 'pause', KeyM: 'mute', Enter: 'confirm',
};

export class Input {
  constructor(canvas) {
    this.held = new Set();
    this.pressed = new Set();
    this.clicked = false;
    addEventListener('keydown', (e) => {
      const action = KEYMAP[e.code];
      if (!action) return;
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) e.preventDefault();
      if (!e.repeat) this.pressed.add(action);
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
