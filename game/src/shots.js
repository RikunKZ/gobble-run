// Gobble Run — deterministic screenshot scenes. With ?shot=<name>&seed=<n>
// the game poses a fixed scene rendered by its own code, so the maker's
// screenshots are real frames of the game: title, hiding, kitchen, escaped.
// The body gets the "shotmode" class so the canvas fills the window exactly
// and the capture is the game's own 1280x720 frame, nothing else.

import { PPM, STAMINA } from './config.js';

function scatterLeaves(game, seedLeaves) {
  game.leaves = seedLeaves.map(([x, y, hue]) => ({ x, y, vx: -30, vy: 30, rot: x * 0.01, vr: 1, hue }));
}

export function applyShot(game) {
  const params = new URLSearchParams(location.search);
  const shot = params.get('shot');
  if (!shot) return false;
  document.body.classList.add('shotmode');
  const seed = Number(params.get('seed')) || 1;
  game.reset(seed);
  game.frozen = true;
  game.time = 2.05;
  scatterLeaves(game, [[300, 120, 0.1], [700, 80, 0.5], [1020, 200, 0.9], [520, 300, 0.3], [150, 240, 0.7]]);

  if (shot === 'title') {
    game.state = 'title';
    return true;
  }
  if (shot === 'hiding') {
    // the stealth showcase: turkey tucked into a haystack in the Fields,
    // only eyes and tail tip showing, while the farmer searches beside it
    const stack = game.world.haystacks.find(s => s.x >= 300 * PPM) ?? game.world.haystacks[0];
    const t = game.turkey;
    t.x = stack.x + stack.w / 2;
    t.ducking = true;
    t.hidden = true;
    t.stamina = STAMINA.max * 0.82;
    game.farmer.x = stack.x + stack.w + 1.1 * PPM;
    game.farmer.state = 'look';
    game.farmer.stateT = 0.4;
    game.farmer.facing = -1;
    game.farmer.phase = 0.8;
    game.distBest = Math.floor(t.x / PPM);
    game.score = 2350 + game.distBest;
    game.corn = 11;
    game.lives = 3;
    game.runTime = 57;
    game.camX = t.x - 520;
    game.state = 'play';
    return true;
  }
  if (shot === 'kitchen') {
    // find a falling-knife spot with an oven in the same frame; the turkey
    // is mid-dash beneath the knife, stamina bar partly drained
    let knife = null, oven = null;
    for (const k of game.world.knives) {
      const ov = game.world.ovens.find(o => Math.abs(o.x - k.x) < 26 * PPM);
      if (ov) { knife = k; oven = ov; break; }
      if (!knife) knife = k;
    }
    const t = game.turkey;
    t.x = knife.x - 3.4 * PPM;
    t.vx = 640;
    t.phase = 4.1;
    t.dashing = true;
    t.stamina = STAMINA.max * 0.44;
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
