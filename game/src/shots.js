// Gobble Run — deterministic screenshot scenes. With ?shot=<name>&seed=<n>
// the game poses a fixed scene rendered by its own code, so the maker's
// screenshots are real frames of the game: title, farm, kitchen, escaped.

import { PPM } from './config.js';

function scatterLeaves(game, seedLeaves) {
  game.leaves = seedLeaves.map(([x, y, hue]) => ({ x, y, vx: -30, vy: 30, rot: x * 0.01, vr: 1, hue }));
}

export function applyShot(game) {
  const params = new URLSearchParams(location.search);
  const shot = params.get('shot');
  if (!shot) return false;
  const seed = Number(params.get('seed')) || 1;
  game.reset(seed);
  game.frozen = true;
  game.time = 2.05;
  scatterLeaves(game, [[300, 120, 0.1], [700, 80, 0.5], [1020, 200, 0.9], [520, 300, 0.3], [150, 240, 0.7]]);

  if (shot === 'title') {
    game.state = 'title';
    return true;
  }
  if (shot === 'farm') {
    // pose the turkey a stride before a fence it is about to hurdle
    const t = game.turkey;
    const fence = game.world.solids.find(s => s.kind === 'fence' && s.x > 90 * PPM);
    t.x = (fence ? fence.x : 126 * PPM) - 3 * PPM;
    t.vx = 400;
    t.phase = 2.3;
    game.farmer.x = t.x - 6.5 * PPM;
    game.farmer.state = 'chase';
    game.farmer.phase = 1.2;
    game.distBest = Math.floor(t.x / PPM);
    game.score = 1100 + game.distBest;
    game.corn = 7;
    game.runTime = 41;
    game.camX = t.x - 400;
    game.state = 'play';
    return true;
  }
  if (shot === 'kitchen') {
    // find a falling-knife spot with an oven in the same frame
    let knife = null, oven = null;
    for (const k of game.world.knives) {
      const ov = game.world.ovens.find(o => Math.abs(o.x - k.x) < 26 * PPM);
      if (ov) { knife = k; oven = ov; break; }
      if (!knife) knife = k;
    }
    const t = game.turkey;
    t.x = knife.x - 3.4 * PPM;
    t.vx = 410;
    t.phase = 4.1;
    knife.state = 'falling';
    knife.y = 255;
    if (oven) {
      // pose the clock so this oven is mid-burst (its cycle window is 2.5–3.4 s)
      game.time = ((2.95 - oven.phase) % 3.6 + 3.6) % 3.6;
    }
    game.farmer.x = t.x - 9 * PPM;
    game.farmer.state = 'chase';
    game.farmer.phase = 0.6;
    game.score = 5214;
    game.distBest = Math.floor(t.x / PPM);
    game.corn = 19;
    game.lives = 2;
    game.runTime = 88;
    game.camX = t.x - 400;
    game.state = 'play';
    return true;
  }
  if (shot === 'escaped') {
    game.score = 9340;
    game.corn = 27;
    game.lives = 2;
    game.runTime = 96;
    game.distBest = 900;
    game.best = Math.max(game.best, 9340);
    game.state = 'escaped';
    return true;
  }
  return false;
}
