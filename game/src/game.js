// Gobble Run — the game itself: state machine (title / play / pause /
// caught / escaped), turkey physics, scoring, lives, camera and screens.

import {
  CLOSE_FARMER_GAP, CLOSE_SCORE, CORN_SCORE, GOLDEN_SCORE, GRAVITY, GROUND_Y, INVULN_SECONDS,
  LIVES, PPM, STAMINA, TRACK_METERS, TURKEY, VIEW_W,
} from './config.js';
import { World, ovenState } from './world.js';
import { Farmer } from './farmer.js';
import { drawHUD, Popups } from './hud.js';
import { drawFarmer, drawTurkey, drawTurkeyPeek } from './sprites.js';

const BEST_KEY = 'gobble-run-best';

function loadBest() {
  try { return Number(localStorage.getItem(BEST_KEY)) || 0; } catch { return 0; }
}
function fmtTime(s) {
  const m = Math.floor(s / 60), r = Math.floor(s % 60);
  return `${m}:${String(r).padStart(2, '0')}`;
}

export class Game {
  constructor(canvas, input, sound) {
    this.ctx = canvas.getContext('2d');
    this.input = input;
    this.sound = sound;
    this.state = 'title';
    this.best = loadBest();
    this.frozen = false;      // screenshot scenes set this: render, never update
    this.time = 0;
    this.reset(1);
  }

  reset(seed) {
    this.world = new World(seed);
    this.turkey = {
      x: 3 * PPM, y: 0, vx: 0, vy: 0, w: TURKEY.width, h: TURKEY.height,
      onGround: true, groundLevel: 0, coyoteT: 0, jumpBufT: 0,
      invulnT: 0, boostT: 0, stumbleT: 0, hidden: false, ducking: false,
      phase: 0, lastAirT: 9,
      stamina: STAMINA.max, dashT: 0, dashing: false, wasDashing: false,
    };
    this.farmer = new Farmer();
    this.farmer.reset(this.turkey.x);
    this.lives = LIVES;
    this.score = 0;
    this.corn = 0;
    this.distBest = 0;
    this.runTime = 0;
    this.camX = 0;
    this.shake = 0;
    this.flash = 0;
    this.freezeT = 0;
    this.popups = new Popups();
    this.feathers = [];
    this.leaves = [];
  }

  start() {
    this.reset((Date.now() % 90000) + 7);
    this.state = 'play';
    this.sound.unlock();
    this.sound.gobble();
  }

  saveBest() {
    if (Math.floor(this.score) > this.best) {
      this.best = Math.floor(this.score);
      try { localStorage.setItem(BEST_KEY, String(this.best)); } catch { /* private mode */ }
    }
  }

  // ------------------------------------------------------------- updating
  update(rawDt) {
    if (this.input.hit('mute')) this.sound.toggleMute();
    if (this.frozen) return;

    if (this.state === 'title') {
      this.time += rawDt;
      this.updateLeaves(rawDt);
      if (this.input.hit('confirm')) this.start();
      return;
    }
    if (this.state === 'pause') {
      if (this.input.hit('pause') || this.input.hit('confirm')) this.state = 'play';
      return;
    }
    if (this.state === 'caught' || this.state === 'escaped') {
      this.time += rawDt;
      this.updateLeaves(rawDt);
      this.updateFeathers(rawDt);
      if (this.input.hit('confirm')) this.start();
      return;
    }
    if (this.input.hit('pause')) { this.state = 'pause'; return; }

    let dt = rawDt;
    if (this.freezeT > 0) { this.freezeT -= rawDt; dt = rawDt * 0.22; }  // slow-mo on a hit
    this.time += dt;
    this.runTime += dt;
    const t = this.turkey;
    const world = this.world;

    // --- turkey movement
    const stack = world.haystackAt(t);
    t.ducking = this.input.down('down') && t.onGround;
    t.hidden = t.ducking && !!stack;
    const inMud = world.inMud(t);

    // --- dashing: Shift held, or the burst a double-tap → grants. It
    // drains stamina; stamina refills while the turkey is not dashing.
    if (this.input.hit('dash') && t.stamina > STAMINA.tapCost && !t.hidden) t.dashT = STAMINA.tapBurst;
    t.dashT = Math.max(0, t.dashT - dt);
    const dashHeld = this.input.down('dash') || t.dashT > 0;
    t.dashing = dashHeld && t.stamina > 0 && !t.hidden && !t.ducking && !inMud;
    if (t.dashing) {
      t.stamina = Math.max(0, t.stamina - STAMINA.drainPerSec * dt);
      if (!t.wasDashing) this.sound.dash();
    } else {
      t.stamina = Math.min(STAMINA.max, t.stamina + STAMINA.regenPerSec * dt);
    }
    t.wasDashing = t.dashing;

    const maxSpeed = (t.dashing ? TURKEY.dashSpeed : TURKEY.maxSpeed)
      * (inMud ? 0.45 : 1) * (t.boostT > 0 ? 1.3 : 1);
    let dir = 0;
    if (!t.hidden) {
      if (this.input.down('left')) dir -= 1;
      if (this.input.down('right')) dir += 1;
      if (t.dashing) dir = Math.max(dir, 1);   // a dash always surges forward
    }
    const accel = TURKEY.accel * (inMud ? 0.55 : 1);
    if (dir !== 0) t.vx += dir * accel * dt;
    else {
      const drag = 1900 * dt;
      t.vx = Math.abs(t.vx) <= drag ? 0 : t.vx - Math.sign(t.vx) * drag;
    }
    t.vx = Math.max(-maxSpeed * 0.7, Math.min(maxSpeed, t.vx));
    t.x += t.vx * dt;
    if (t.x < 50) { t.x = 50; t.vx = Math.max(0, t.vx); }

    // --- jumping, with a little coyote time and input buffering
    if (this.input.hit('jump')) t.jumpBufT = 0.12;
    else t.jumpBufT = Math.max(0, t.jumpBufT - dt);
    if (t.jumpBufT > 0 && (t.onGround || t.coyoteT > 0) && !t.ducking && !t.hidden) {
      t.vy = TURKEY.jumpVel;
      t.onGround = false;
      t.coyoteT = 0;
      t.jumpBufT = 0;
      this.sound.jump();
    }
    const prevFeet = t.y;
    t.vy -= GRAVITY * dt;
    t.y += t.vy * dt;
    const stumbled = world.collideSolids(t, prevFeet);
    if (t.y <= t.groundLevel) {
      t.y = t.groundLevel; t.vy = 0;
      if (!t.onGround) { t.onGround = true; }
      t.coyoteT = TURKEY.coyote;
      t.lastAirT = 0;
    } else {
      if (t.onGround) t.coyoteT = TURKEY.coyote;
      t.onGround = false;
      t.lastAirT += dt;
    }
    if (!t.onGround) t.coyoteT -= dt;
    t.phase += Math.abs(t.vx) * dt * 0.055;
    if (stumbled && t.stumbleT <= 0) {
      t.vx *= 0.2;
      t.stumbleT = 0.55;
      this.shake = Math.max(this.shake, 5);
      this.sound.stumble();
    }

    // --- near-miss bonuses: clear an obstacle with the farmer breathing down your neck
    const gap = t.x - this.farmer.x;
    for (const s of world.solids) {
      if (s.passed || t.x - t.w / 2 <= s.x + s.w) continue;
      s.passed = true;
      if (gap < CLOSE_FARMER_GAP && gap > 0 && t.lastAirT < 0.55) {
        this.score += CLOSE_SCORE;
        this.popups.add(t.x - this.camX, 300, `+${CLOSE_SCORE} CLOSE!`, '#ffd34d');
        this.sound.closeCall();
      }
    }

    // --- corn pickups (a rare golden cob is worth six ordinary ones)
    for (const c of world.corns) {
      if (c.taken || Math.abs(c.x - t.x) > 34) continue;
      if (Math.abs((t.y + 18) - c.y) < 46) {
        c.taken = true;
        this.corn++;
        if (c.golden) {
          this.score += GOLDEN_SCORE;
          this.popups.add(t.x - this.camX, 320, `+${GOLDEN_SCORE} GOLDEN!`, '#ffd94d');
          this.sound.goldenCorn();
        } else {
          this.score += CORN_SCORE;
          this.popups.add(t.x - this.camX, 330, `+${CORN_SCORE}`, '#ffe066');
          this.sound.corn();
        }
      }
    }

    // --- world dangers (knives) and oven flames
    for (const ev of world.update(dt, t, this.time)) {
      if (ev.type === 'knife-fall') this.sound.knifeWhistle();
      else if (ev.type === 'knife-land') this.sound.knifeThunk();
      else if (ev.type === 'knife-hit') { this.sound.knifeThunk(); this.loseLife('SLICED!'); }
    }
    for (const ov of world.ovens) {
      const st = ovenState(ov, this.time);
      if (st.burst > 0 && !ov.wasBurst) this.sound.flame();
      ov.wasBurst = st.burst > 0;
      if (st.burst > 0.4 && t.invulnT <= 0) {
        const flameL = ov.x - 92 * st.burst, flameR = ov.x + 4;
        if (t.x + t.w / 2 > flameL && t.x - t.w / 2 < flameR && t.y < 72) this.loseLife('TOASTED!');
      }
    }

    // --- the farmer
    const stageIndex = Math.min(2, Math.floor(t.x / PPM / 300));
    this.farmer.update(dt, t, stageIndex);
    for (const ev of this.farmer.events.splice(0)) {
      if (ev === 'grab') this.loseLife('CAUGHT!');
      else if (ev === 'spotted') {
        this.popups.add(t.x - this.camX, 260, 'SPOTTED!', '#ff8a5c');
        this.sound.gobble();
      } else if (ev === 'lunge-warn') {
        this.sound.alert();
      } else if (ev === 'lunge-missed') {
        this.score += CLOSE_SCORE;
        this.popups.add(t.x - this.camX, 285, `+${CLOSE_SCORE} CLOSE!`, '#ffd34d');
        this.sound.closeCall();
      }
    }

    // --- timers, score, camera
    t.invulnT = Math.max(0, t.invulnT - dt);
    t.boostT = Math.max(0, t.boostT - dt);
    t.stumbleT = Math.max(0, t.stumbleT - dt);
    const dist = t.x / PPM;
    if (dist > this.distBest) { this.score += dist - this.distBest; this.distBest = dist; }
    this.camX = Math.max(0, t.x - 400);
    this.shake = Math.max(0, this.shake - 40 * dt);
    this.flash = Math.max(0, this.flash - 1.8 * dt);
    this.popups.update(dt);
    this.updateFeathers(dt);
    this.updateLeaves(dt);
    this.sound.tickBass(dt, Math.abs(t.vx) > 30);

    if (t.x >= world.gateX) {
      this.state = 'escaped';
      this.saveBest();
      this.sound.escaped();
    }
  }

  loseLife(word) {
    const t = this.turkey;
    if (t.invulnT > 0 || this.state !== 'play') return;
    this.lives--;
    this.burstFeathers(t.x, t.y + 40);
    this.shake = 15;
    this.flash = 0.6;
    this.freezeT = 0.32;
    this.sound.hit();
    if (this.lives <= 0) {
      this.state = 'caught';
      this.saveBest();
      this.sound.caught();
      return;
    }
    this.popups.add(t.x - this.camX, 250, word, '#ff7a5c');
    t.invulnT = INVULN_SECONDS;
    t.boostT = 1.1;
    t.vx = Math.max(t.vx, TURKEY.maxSpeed * 0.85);
    this.farmer.knockBack();
  }

  // ------------------------------------------------------------- particles
  burstFeathers(x, y) {
    for (let i = 0; i < 16; i++) {
      const a = Math.random() * Math.PI * 2, sp = 60 + Math.random() * 190;
      this.feathers.push({ x, y, vx: Math.cos(a) * sp, vy: Math.abs(Math.sin(a) * sp) + 60, t: 0, rot: Math.random() * 3 });
    }
  }
  updateFeathers(dt) {
    for (const f of this.feathers) {
      f.t += dt; f.x += f.vx * dt; f.y += f.vy * dt; f.vy -= 300 * dt; f.vx *= (1 - 1.6 * dt); f.rot += dt * 4;
    }
    this.feathers = this.feathers.filter(f => f.t < 1.1 && f.y > -10);
  }
  updateLeaves(dt) {
    if (Math.random() < dt * 6) {
      this.leaves.push({ x: Math.random() * (VIEW_W + 60), y: -12, vx: -22 - Math.random() * 26, vy: 26 + Math.random() * 30, rot: 0, vr: (Math.random() - 0.5) * 3, hue: Math.random() });
    }
    for (const l of this.leaves) {
      l.x += (l.vx + Math.sin(this.time * 1.7 + l.rot) * 12) * dt;
      l.y += l.vy * dt; l.rot += l.vr * dt;
    }
    this.leaves = this.leaves.filter(l => l.y < 740 && l.x > -70);
  }

  // ------------------------------------------------------------- rendering
  render() {
    const ctx = this.ctx;
    ctx.save();
    if (this.shake > 0.3) ctx.translate((Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake * 0.6);
    if (this.state === 'title') this.renderTitle(ctx);
    else if (this.state === 'escaped') this.renderEscaped(ctx);
    else this.renderPlay(ctx);
    ctx.restore();
    if (this.flash > 0) {
      ctx.fillStyle = `rgba(205, 44, 18, ${this.flash * 0.45})`;
      ctx.fillRect(0, 0, VIEW_W, 720);
    }
  }

  renderPlay(ctx) {
    const t = this.turkey;
    this.world.drawBackground(ctx, this.camX, this.time);
    this.world.drawGroundAndProps(ctx, this.camX, this.time);
    // the farmer
    const fsx = this.farmer.x - this.camX;
    if (fsx > -90 && fsx < VIEW_W + 90) {
      drawFarmer(ctx, fsx, GROUND_Y, {
        phase: this.farmer.phase, facing: this.farmer.facing,
        run: Math.abs(this.farmer.vx) > 24,
        mark: this.farmer.mark,
        crouch: this.farmer.lungePhase === 'windup',
        lunge: this.farmer.lungePhase === 'lunge',
      });
    }
    // the turkey (blinking while invulnerable)
    const tsx = t.x - this.camX;
    ctx.save();
    if (t.invulnT > 0 && Math.floor(this.time * 14) % 2 === 0) ctx.globalAlpha = 0.35;
    if (!t.hidden) drawTurkey(ctx, tsx, GROUND_Y - t.y, { phase: t.phase, duck: t.ducking, airborne: !t.onGround, dash: t.dashing });
    ctx.restore();
    this.world.drawHaystackFronts(ctx, this.camX);
    // hidden in a haystack, only a tail tip and a wary head peek out,
    // drawn over the straw so the hiding reads at a glance
    if (t.hidden) drawTurkeyPeek(ctx, tsx, GROUND_Y - t.y, { phase: t.phase });
    this.drawParticles(ctx);
    drawHUD(ctx, this, this.time);
    this.popups.draw(ctx);
    if (this.state === 'pause') this.renderPause(ctx);
    if (this.state === 'caught') this.renderCaught(ctx);
  }

  drawParticles(ctx) {
    for (const f of this.feathers) {
      const sx = f.x - this.camX, sy = GROUND_Y - f.y;
      ctx.save();
      ctx.translate(sx, sy); ctx.rotate(f.rot);
      ctx.globalAlpha = Math.max(0, 1 - f.t / 1.1);
      ctx.fillStyle = '#f3e6cf';
      ctx.beginPath(); ctx.ellipse(0, 0, 7, 3.4, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
    ctx.globalAlpha = 1;
    for (const l of this.leaves) {
      ctx.save();
      ctx.translate(l.x, l.y); ctx.rotate(l.rot);
      ctx.fillStyle = ['#d97c2e', '#c25e24', '#e8a83c'][Math.floor(l.hue * 3)];
      ctx.beginPath(); ctx.ellipse(0, 0, 6, 3, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
  }

  // ------------------------------------------------------------- screens
  panel(ctx, x, y, w, h, alpha = 0.88) {
    ctx.fillStyle = `rgba(43, 24, 7, ${alpha})`;
    ctx.beginPath(); ctx.roundRect(x, y, w, h, 16); ctx.fill();
    ctx.strokeStyle = '#ffb03a'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.roundRect(x, y, w, h, 16); ctx.stroke();
  }

  renderTitle(ctx) {
    this.world.drawBackground(ctx, 0, this.time);
    this.world.drawGroundAndProps(ctx, 0, this.time);
    drawFarmer(ctx, 210, GROUND_Y, { phase: this.time * 9, run: true });
    drawTurkey(ctx, 330, GROUND_Y, { phase: this.time * 11 });
    this.drawParticles(ctx);
    this.panel(ctx, 390, 58, 660, 470);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffb03a';
    ctx.font = 'bold 84px Georgia, serif';
    ctx.fillText('GOBBLE RUN', 720, 168);
    ctx.fillStyle = '#fff3cf';
    ctx.font = 'italic 27px Georgia, serif';
    ctx.fillText('The Great Turkey Escape', 720, 210);
    ctx.save();
    ctx.translate(592, 352); ctx.scale(1.35, 1.35);
    drawTurkey(ctx, 0, 0, { phase: this.time * 11 });
    ctx.restore();
    ctx.save();
    ctx.translate(842, 352); ctx.scale(1.02, 1.02);
    drawFarmer(ctx, 0, 0, { phase: this.time * 9, run: true });
    ctx.restore();
    ctx.fillStyle = '#ffd98a';
    ctx.font = 'bold 25px Georgia, serif';
    if (Math.sin(this.time * 3.2) > -0.35) ctx.fillText('Click or press Enter to run!', 720, 428);
    ctx.fillStyle = '#f3e2c7';
    ctx.font = '19px Georgia, serif';
    ctx.fillText('← → or A/D move · ↑ / W / Space jump · ↓ / S duck & hide in haystacks', 720, 466);
    ctx.fillText('Shift or double-tap → to DASH · P pause · M mute · Freedom Gate at 900 m!', 720, 494);
    if (this.best > 0) {
      ctx.fillStyle = '#ffd98a';
      ctx.font = 'bold 19px Georgia, serif';
      ctx.fillText(`Best score: ${this.best}`, 720, 556);
    }
  }

  renderCaught(ctx) {
    ctx.fillStyle = 'rgba(30, 10, 4, 0.55)';
    ctx.fillRect(0, 0, VIEW_W, 720);
    this.panel(ctx, 340, 190, 600, 330);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ff7a5c';
    ctx.font = 'bold 72px Georgia, serif';
    ctx.fillText('CAUGHT!', 640, 292);
    ctx.fillStyle = '#fff3cf';
    ctx.font = 'italic 24px Georgia, serif';
    ctx.fillText('The farmer got his dinner…', 640, 336);
    ctx.font = '22px Georgia, serif';
    ctx.fillText(`Score ${Math.floor(this.score)} · Distance ${Math.floor(this.distBest)} m · Corn ${this.corn}`, 640, 392);
    ctx.fillText(`Best score: ${this.best}`, 640, 428);
    ctx.fillStyle = '#ffd98a';
    ctx.font = 'bold 23px Georgia, serif';
    if (Math.sin(this.time * 3.2) > -0.35) ctx.fillText('Press Enter to run again', 640, 482);
  }

  renderEscaped(ctx) {
    const gateCam = this.world.gateX - 760;
    this.world.drawBackground(ctx, gateCam, this.time);
    this.world.drawGroundAndProps(ctx, gateCam, this.time);
    drawTurkey(ctx, this.world.gateX - gateCam + 40, GROUND_Y, { phase: this.time * 4, airborne: false });
    this.drawParticles(ctx);
    this.panel(ctx, 330, 120, 620, 350);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd34d';
    ctx.font = 'bold 70px Georgia, serif';
    ctx.fillText('ESCAPED!', 640, 224);
    ctx.fillStyle = '#fff3cf';
    ctx.font = 'italic 26px Georgia, serif';
    ctx.fillText('Free as a bird!', 640, 268);
    ctx.font = '23px Georgia, serif';
    ctx.fillText(`Score ${Math.floor(this.score)} · Time ${fmtTime(this.runTime)} · Corn ${this.corn}`, 640, 326);
    ctx.fillText(`Distance ${TRACK_METERS} m · Lives left ${this.lives}`, 640, 362);
    ctx.fillText(`Best score: ${this.best}`, 640, 398);
    ctx.fillStyle = '#ffd98a';
    ctx.font = 'bold 23px Georgia, serif';
    if (Math.sin(this.time * 3.2) > -0.35) ctx.fillText('Press Enter to run again', 640, 444);
  }

  renderPause(ctx) {
    ctx.fillStyle = 'rgba(30, 16, 4, 0.5)';
    ctx.fillRect(0, 0, VIEW_W, 720);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff3cf';
    ctx.font = 'bold 56px Georgia, serif';
    ctx.fillText('PAUSED', 640, 330);
    ctx.font = '22px Georgia, serif';
    ctx.fillText('Press P to keep running', 640, 372);
  }
}
