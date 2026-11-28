// Gobble Run — boot: canvas, input, sound, the game, and the frame loop.

import { Input } from './input.js';
import { SoundKit } from './audio.js';
import { Game } from './game.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const input = new Input(canvas);
const sound = new SoundKit();
input.anyGesture = () => sound.unlock();

const game = new Game(canvas, input, sound);
applyShot(game);

let last = performance.now();
function frame(now) {
  const dt = Math.min(1 / 30, Math.max(0, (now - last) / 1000));
  last = now;
  game.update(dt);
  game.render();
  input.endFrame();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
