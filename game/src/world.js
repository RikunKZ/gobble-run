// Gobble Run — the track: three stages of obstacles, pickups and dangers,
// built deterministically from a seed, plus background/world drawing and
// the solid-body collision the turkey runs against.

import { GROUND_Y, PPM, STAGES, TRACK_METERS, VIEW_W, stageAt } from './config.js';
import { makeRng } from './random.js';
import * as S from './sprites.js';

const OVEN_CYCLE = 3.6; // seconds: idle, glow, burst, cool

// The last stretch before the Freedom Gate is an outdoor clearing: the
// kitchen gives way to meadow, so the escape ends under an open sky.
const GATE_CLEARING_FROM = TRACK_METERS - 12;
const MEADOW = { ...STAGES[1], id: 'fields' };
export function stageAtVisual(meters) {
  return meters >= GATE_CLEARING_FROM ? MEADOW : stageAt(meters);
}

export function ovenState(oven, time) {
  const t = ((time + oven.phase) % OVEN_CYCLE + OVEN_CYCLE) % OVEN_CYCLE;
  if (t < 2.0) return { heat: t / 2 * 0.5, burst: 0 };
  if (t < 2.5) return { heat: 0.5 + (t - 2) / 0.5 * 0.5, burst: 0 };
  if (t < 3.4) return { heat: 1, burst: Math.min(1, (t - 2.5) / 0.18) };
  return { heat: 0.4, burst: 0 };
}

export class World {
  constructor(seed) {
    const rng = makeRng(seed);
    this.solids = [];     // {kind, x, w, h, passed}
    this.haystacks = [];  // {x, w, h}
    this.muds = [];       // {x, w}
    this.ovens = [];      // {x, w, h, phase}
    this.knives = [];     // {x, state, y, wait}
    this.corns = [];      // {x, y, taken, golden}
    this.bgFar = [];      // {kind, x, s}
    this.bgMid = [];
    this.decor = [];      // ground-level dressing {kind, x, s, text}
    this.clouds = [];     // {x, y, s}
    this.birds = [];      // {x, y, phase}
    this.gateX = TRACK_METERS * PPM;
    this.build(rng);
  }

  build(rng) {
    const M = PPM;
    const solid = (kind, m, w, h) => this.solids.push({ kind, x: m * M, w, h, passed: false });
    const cornRow = (m, n, lift = 0) => {
      for (let i = 0; i < n; i++) this.corns.push({ x: (m + i * 1.1) * M, y: lift, taken: false });
    };

    // ---- Stage 1 · Farmyard: fences, bales, pumpkins
    let m = 14;
    const kinds1 = [['fence', 70, 64], ['bale', 76, 58], ['pumpkin', 54, 40]];
    while (m < 292) {
      const [kind, w, h] = rng.pick(kinds1);
      solid(kind, m, w, h);
      if (rng.chance(0.55)) cornRow(m + rng.range(3, 7), rng.int(2, 3), rng.chance(0.5) ? 58 : 0);
      m += rng.range(15, 24);
    }
    // ---- Stage 2 · The Fields: haystacks to hide in, mud, scarecrows
    m = 312;
    while (m < 592) {
      const roll = rng.next();
      if (roll < 0.34) {
        this.haystacks.push({ x: m * M, w: 132, h: 98 });
        m += rng.range(10, 14);
      } else if (roll < 0.55) {
        this.muds.push({ x: m * M, w: rng.range(130, 190) });
        m += rng.range(9, 13);
      } else if (roll < 0.78) {
        solid('scarecrow', m, 34, 108);
        m += rng.range(13, 19);
      } else {
        solid('bale', m, 76, 58);
        m += rng.range(13, 19);
      }
      if (rng.chance(0.5)) cornRow(m + rng.range(2, 5), rng.int(2, 3), rng.chance(0.4) ? 58 : 0);
    }
    if (!this.haystacks.some(s => s.x < 340 * M)) this.haystacks.unshift({ x: 318 * M, w: 132, h: 98 });
    // ---- Stage 3 · The Kitchen: counters, ovens, falling knives
    m = 614;
    while (m < 884) {
      const roll = rng.next();
      if (roll < 0.38) {
        this.ovens.push({ x: m * M, w: 112, h: 122, phase: rng.range(0, OVEN_CYCLE) });
        m += rng.range(15, 21);
      } else if (roll < 0.66) {
        solid('counter', m, 124, 78);
        m += rng.range(13, 18);
      } else {
        this.knives.push({ x: m * M, state: 'idle', y: 0, wait: 0 });
        m += rng.range(11, 16);
      }
      if (rng.chance(0.45)) cornRow(m + rng.range(2, 5), 2, rng.chance(0.5) ? 58 : 0);
    }

    // ---- golden corn: a few of the ordinary cobs are rare golden ones
    for (const c of this.corns) if (rng.chance(0.07)) c.golden = true;
    if (!this.corns.some(c => c.golden)) {
      const mid = this.corns[Math.floor(this.corns.length / 2)];
      if (mid) mid.golden = true;
    }

    // ---- background dressing, world-anchored for parallax
    this.bgFar.push({ kind: 'barn', x: 22 * M, s: 1 });
    this.bgFar.push({ kind: 'windmill', x: 372 * M, s: 1 });
    for (let x = 120; x < 880; x += rng.range(26, 44)) {
      if (x > 600) this.bgFar.push({ kind: rng.pick(['cabinet', 'pan', 'shelf', 'utensils']), x: x * M, s: rng.range(0.8, 1.15) });
      else this.bgFar.push({ kind: 'tree', x: x * M, s: rng.range(0.8, 1.3) });
    }
    for (let x = 26; x < 895; x += rng.range(24, 44)) {
      if (x < 600 && rng.chance(0.6)) this.bgMid.push({ kind: 'fencebit', x: x * M, s: 1 });
      else if (x >= 600) this.bgMid.push({ kind: 'cabinetLow', x: x * M, s: rng.range(0.7, 1) });
    }

    // ---- ground-level dressing every few metres, so no screen is bare
    const outdoorKinds = ['crate', 'barrel', 'pumpkins', 'cornrow', 'grass'];
    for (let x = 9; x < 892; x += rng.range(7.5, 13)) {
      if (x > 600) {
        if (rng.chance(0.55)) this.decor.push({ kind: rng.pick(['crate', 'barrel']), x: x * M, s: rng.range(0.85, 1.15) });
      } else {
        this.decor.push({ kind: rng.pick(outdoorKinds), x: x * M, s: rng.range(0.8, 1.2) });
      }
    }
    this.decor.push({ kind: 'sign', x: 10 * M, s: 1, text: 'FARMYARD' });
    this.decor.push({ kind: 'sign', x: 305 * M, s: 1, text: 'THE FIELDS' });
    this.decor.push({ kind: 'sign', x: 605 * M, s: 1, text: 'THE KITCHEN' });
    this.decor.push({ kind: 'sign', x: 852 * M, s: 1, text: 'FREEDOM →' });

    // ---- clouds and birds for the outdoor sky
    for (let x = 0; x < 620; x += rng.range(30, 58)) {
      this.clouds.push({ x: x * M, y: rng.range(46, 168), s: rng.range(0.75, 1.55) });
    }
    for (let i = 0; i < 7; i++) {
      this.birds.push({ x: rng.range(30, 560) * M, y: rng.range(70, 190), phase: rng.range(0, 6) });
    }
  }

  // ------------------------------------------------------------- queries
  stageOf(xPx) { return stageAt(xPx / PPM); }

  haystackAt(t) {
    return this.haystacks.find(s => t.x > s.x + 14 && t.x < s.x + s.w - 14) ?? null;
  }
  inMud(t) {
    return t.y <= 0.5 && this.muds.some(z => t.x > z.x && t.x < z.x + z.w);
  }

  // Move the turkey against the solid obstacles; returns a solid it stumbled
  // into this frame, or null. Landing on tops is handled here too.
  collideSolids(t, prevFeet) {
    t.groundLevel = 0;
    let stumbled = null;
    for (const s of this.solids) {
      if (t.x + t.w / 2 <= s.x || t.x - t.w / 2 >= s.x + s.w) continue;
      if (t.y >= s.h || t.y + t.h <= 0) continue;
      if (prevFeet >= s.h - 16 && t.vy <= 0) {
        t.y = s.h; t.vy = 0; t.groundLevel = s.h; t.onGround = true;
      } else if (t.x < s.x + s.w / 2) {
        t.x = s.x - t.w / 2 - 0.5;
        if (t.vx > 0) { t.vx = 0; stumbled = s; }
      }
    }
    for (const ov of this.ovens) { // ovens are solid blocks too
      if (t.x + t.w / 2 <= ov.x || t.x - t.w / 2 >= ov.x + ov.w) continue;
      if (t.y >= ov.h || t.y + t.h <= 0) continue;
      if (prevFeet >= ov.h - 16 && t.vy <= 0) {
        t.y = ov.h; t.vy = 0; t.groundLevel = ov.h; t.onGround = true;
      } else if (t.x < ov.x + ov.w / 2) {
        t.x = ov.x - t.w / 2 - 0.5;
        if (t.vx > 0) t.vx = 0;
      }
    }
    return stumbled;
  }

  // Advance ovens' knives; reports events the game turns into sound & hits.
  update(dt, t, time) {
    const events = [];
    for (const k of this.knives) {
      if (k.state === 'idle') {
        if (t.x > k.x - 6.5 * PPM && t.x < k.x + 2 * PPM && k.wait <= 0) {
          k.state = 'falling'; k.y = 470;
          events.push({ type: 'knife-fall', knife: k });
        }
      } else if (k.state === 'falling') {
        k.y -= 950 * dt;
        if (Math.abs(t.x - k.x) < 26 && t.y < 120 && k.y < 150) {
          events.push({ type: 'knife-hit', knife: k });
          k.state = 'stuck'; k.y = 84; k.wait = 1.1;
        } else if (k.y <= 84) {
          k.state = 'stuck'; k.y = 84; k.wait = 1.1;
          events.push({ type: 'knife-land', knife: k });
        }
      } else if (k.state === 'stuck') {
        k.wait -= dt;
        if (k.wait <= 0) { k.state = 'idle'; k.wait = 2.5; }
      }
      if (k.wait > 0 && k.state === 'idle') k.wait -= dt;
    }
    return events;
  }

  // ------------------------------------------------------------- drawing
  drawBackground(ctx, camX, time) {
    const centre = stageAtVisual((camX + VIEW_W / 2) / PPM);
    const grad = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
    grad.addColorStop(0, centre.sky[0]);
    grad.addColorStop(1, centre.sky[1]);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, VIEW_W, GROUND_Y + 2);
    // the sun, low and golden, with a soft halo (not in the kitchen)
    if (centre.id !== 'kitchen') {
      const sunX = 1080 - camX * 0.02 % 60, sunY = 100;
      const halo = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 130);
      halo.addColorStop(0, 'rgba(255,226,150,0.75)');
      halo.addColorStop(0.35, 'rgba(255,214,110,0.28)');
      halo.addColorStop(1, 'rgba(255,214,110,0)');
      ctx.fillStyle = halo;
      ctx.fillRect(sunX - 130, sunY - 130, 260, 260);
      ctx.fillStyle = '#ffda78';
      ctx.beginPath(); ctx.arc(sunX, sunY, 42, 0, Math.PI * 2); ctx.fill();
      // soft clouds drifting far behind everything (parallax 0.1)
      for (const c of this.clouds) {
        const sx = c.x - camX * 0.1 + Math.sin(time * 0.05 + c.y) * 6;
        if (sx < -140 || sx > VIEW_W + 140) continue;
        S.drawCloud(ctx, sx, c.y, c.s);
      }
      // birds crossing the sky
      for (const b of this.birds) {
        const sx = b.x - camX * 0.16 - time * 9;
        const wrapped = ((sx % (VIEW_W + 240)) + VIEW_W + 240) % (VIEW_W + 240) - 120;
        S.drawBird(ctx, wrapped, b.y + Math.sin(time * 0.9 + b.phase) * 7, time * 7 + b.phase);
      }
    }

    if (centre.id === 'kitchen') {
      // kitchen wall: a full grid of warm tiles, a dado line, a picture rail
      ctx.fillStyle = 'rgba(196,158,102,0.42)';
      ctx.fillRect(0, 96, VIEW_W, GROUND_Y - 96);
      ctx.strokeStyle = 'rgba(120,82,40,0.30)'; ctx.lineWidth = 2;
      const off = -(camX * 0.3) % 84;
      for (let x = off; x < VIEW_W; x += 84) { ctx.beginPath(); ctx.moveTo(x, 96); ctx.lineTo(x, GROUND_Y); ctx.stroke(); }
      const offY = 96;
      for (let y = offY; y < GROUND_Y; y += 62) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(VIEW_W, y); ctx.stroke(); }
      ctx.strokeStyle = 'rgba(90,58,26,0.55)';
      ctx.beginPath(); ctx.moveTo(0, 384); ctx.lineTo(VIEW_W, 384); ctx.stroke();
      ctx.fillStyle = 'rgba(120,82,40,0.35)';
      ctx.fillRect(0, 92, VIEW_W, 5);
      // wall dressing on a fixed rhythm (parallax 0.3, hashed by index so
      // the same shelf stands anywhere): no stretch of wall is ever bare
      const wallKinds = ['shelf', 'utensils', 'window', 'pan', 'shelf', 'utensils'];
      const wallI0 = Math.floor((camX * 0.3 - 200) / 330);
      for (let i = wallI0; i < wallI0 + 6; i++) {
        const sx = i * 330 + Math.sin(i * 7.31) * 30 - camX * 0.3;
        if (sx < -220 || sx > VIEW_W + 60) continue;
        const kind = wallKinds[((i % wallKinds.length) + wallKinds.length) % wallKinds.length];
        if (kind === 'shelf') S.drawShelf(ctx, sx, 150, 150);
        else if (kind === 'utensils') S.drawUtensilRail(ctx, sx, 138, 170);
        else if (kind === 'window') S.drawWindow(ctx, sx + 16, 128);
        else S.drawHangingPan(ctx, sx + 60, 132, 1.15);
      }
    } else {
      // a tree line along the horizon, behind the hills (parallax 0.22);
      // indices are hashed so the same trees stand anywhere on the track
      const treeI0 = Math.floor((camX * 0.22 - 160) / 97);
      for (let i = treeI0; i < treeI0 + 18; i++) {
        const wx = i * 97 + Math.sin(i * 12.9898) * 26;
        const sx = wx - camX * 0.22;
        if (sx < -90 || sx > VIEW_W + 90) continue;
        const s = 0.5 + (Math.sin(i * 78.233) * 0.5 + 0.5) * 0.35;
        S.drawTree(ctx, sx, 512 + Math.sin(i * 3.7) * 8, s);
      }
      // rolling hills, two parallax bands
      for (const [par, col, base, amp] of [[0.18, centre.hill, 452, 26], [0.34, centre.far, 512, 20]]) {
        ctx.fillStyle = col;
        ctx.beginPath(); ctx.moveTo(0, GROUND_Y);
        for (let sx = 0; sx <= VIEW_W; sx += 32) {
          const wx = sx + camX * par;
          ctx.lineTo(sx, base + Math.sin(wx * 0.006) * amp + Math.sin(wx * 0.0016) * amp * 0.7);
        }
        ctx.lineTo(VIEW_W, GROUND_Y); ctx.closePath(); ctx.fill();
      }
    }
    // far props (parallax 0.45); outdoor pieces stay outdoors, kitchen
    // pieces stay in the kitchen, whatever the parallax does at the seams
    const outdoor = centre.id !== 'kitchen';
    for (const p of this.bgFar) {
      const isOutdoor = p.kind === 'barn' || p.kind === 'windmill' || p.kind === 'tree';
      if (isOutdoor !== outdoor) continue;
      const sx = p.x - camX * 0.45;
      if (sx < -260 || sx > VIEW_W + 120) continue;
      if (p.kind === 'barn') S.drawBarn(ctx, sx, GROUND_Y - 60);
      else if (p.kind === 'windmill') S.drawWindmill(ctx, sx, GROUND_Y - 40, time);
      else if (p.kind === 'tree') S.drawTree(ctx, sx, GROUND_Y - 56, p.s);
      else if (p.kind === 'cabinet') S.drawCabinet(ctx, sx, 330, 120 * p.s);
      else if (p.kind === 'pan') S.drawHangingPan(ctx, sx, 322, p.s);
      else if (p.kind === 'shelf') S.drawShelf(ctx, sx, 168, 150 * p.s);
      else if (p.kind === 'utensils') S.drawUtensilRail(ctx, sx, 148, 170 * p.s);
    }
    // mid props (parallax 0.7)
    for (const p of this.bgMid) {
      const sx = p.x - camX * 0.7;
      if (sx < -200 || sx > VIEW_W + 60) continue;
      if (p.kind === 'fencebit') S.drawFence(ctx, sx, GROUND_Y - 26, 120, 40);
      else S.drawCabinet(ctx, sx, GROUND_Y - 62, 104 * p.s);
    }
  }

  drawGroundAndProps(ctx, camX, time) {
    // ground band, in stage segments so the surface changes at 300 m / 600 m
    const x0 = Math.max(0, Math.floor(camX / PPM) - 2);
    const x1 = Math.min(TRACK_METERS + 30, Math.ceil((camX + VIEW_W) / PPM) + 2);
    for (let mtr = x0; mtr < x1; mtr++) {
      const st = stageAtVisual(mtr);
      const sx = mtr * PPM - camX;
      ctx.fillStyle = (mtr % 2 === 0) ? st.ground : st.groundDark;
      ctx.fillRect(sx, GROUND_Y, PPM + 1, 720 - GROUND_Y);
      if (st.id === 'kitchen') {
        // a checkered kitchen floor under a glossy top strip
        ctx.fillStyle = st.strip;
        ctx.fillRect(sx, GROUND_Y, PPM + 1, 7);
        for (let row = 0; row < 3; row++) {
          for (let col = 0; col < 2; col++) {
            if ((mtr * 2 + col + row) % 2 === 0) continue;
            ctx.fillStyle = 'rgba(255,230,180,0.13)';
            ctx.fillRect(sx + col * 20, GROUND_Y + 14 + row * 27, 20, 27);
          }
        }
      } else {
        // plank seams and knots outdoors, plus grass and stones by metre hash
        ctx.fillStyle = st.strip;
        ctx.fillRect(sx + 6, GROUND_Y + 12 + (mtr % 3) * 22, 20, 5);
        ctx.fillStyle = 'rgba(60,32,8,0.35)';
        ctx.fillRect(sx, GROUND_Y + 56, PPM + 1, 3);
        const h1 = Math.abs(Math.sin(mtr * 12.9898) * 43758.5453) % 1;
        if (h1 < 0.62) S.drawGrassTuft(ctx, sx + 6 + h1 * 26, GROUND_Y + 2, 0.9 + h1 * 0.5, st.id === 'fields' ? '#8a7a2a' : '#75852e');
        if (h1 > 0.78) {
          ctx.fillStyle = 'rgba(210,190,160,0.5)';
          ctx.beginPath(); ctx.ellipse(sx + 10 + h1 * 18, GROUND_Y + 30 + h1 * 30, 5, 3, 0, 0, Math.PI * 2); ctx.fill();
        }
      }
    }
    ctx.fillStyle = 'rgba(60,32,8,0.85)';
    ctx.fillRect(0, GROUND_Y - 2, VIEW_W, 3);
    // ground-level dressing: crates, barrels, pumpkin patches, corn rows, signs
    for (const d of this.decor) {
      const sx = d.x - camX;
      if (sx < -200 || sx > VIEW_W + 60) continue;
      if (d.kind === 'crate') S.drawCrate(ctx, sx, GROUND_Y, d.s);
      else if (d.kind === 'barrel') S.drawBarrel(ctx, sx, GROUND_Y, d.s);
      else if (d.kind === 'pumpkins') {
        S.drawPumpkin(ctx, sx, GROUND_Y, 54 * d.s);
        S.drawPumpkin(ctx, sx + 44 * d.s, GROUND_Y, 40 * d.s);
        S.drawPumpkin(ctx, sx + 20 * d.s, GROUND_Y, 32 * d.s);
      } else if (d.kind === 'cornrow') S.drawCornStalks(ctx, sx, GROUND_Y, d.s);
      else if (d.kind === 'grass') {
        S.drawGrassTuft(ctx, sx, GROUND_Y + 2, 1.3 * d.s);
        S.drawGrassTuft(ctx, sx + 26, GROUND_Y + 2, d.s);
      } else if (d.kind === 'sign') S.drawSignPost(ctx, sx, GROUND_Y, d.text);
    }
    // distance signs every 100 m
    ctx.font = 'bold 13px Georgia, serif'; ctx.textAlign = 'center';
    for (let mtr = 100; mtr < TRACK_METERS; mtr += 100) {
      const sx = mtr * PPM - camX;
      if (sx < -40 || sx > VIEW_W + 40) continue;
      ctx.fillStyle = '#7a5a30'; ctx.fillRect(sx - 3, GROUND_Y - 44, 6, 44);
      ctx.fillStyle = '#f3e2c7'; ctx.fillRect(sx - 24, GROUND_Y - 66, 48, 24);
      ctx.fillStyle = '#5d3a12'; ctx.fillText(`${mtr}m`, sx, GROUND_Y - 49);
    }
    // mud puddles
    for (const z of this.muds) {
      const sx = z.x - camX;
      if (sx < -220 || sx > VIEW_W + 40) continue;
      ctx.fillStyle = '#4c3319';
      ctx.beginPath(); ctx.ellipse(sx + z.w / 2, GROUND_Y + 9, z.w / 2, 10, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(140,100,50,0.7)';
      ctx.beginPath(); ctx.ellipse(sx + z.w / 2 - 12, GROUND_Y + 7, z.w / 4, 4.5, 0, 0, Math.PI * 2); ctx.fill();
    }
    // corn pickups (bobbing gently); golden ones glow and sparkle
    for (const c of this.corns) {
      if (c.taken) continue;
      const sx = c.x - camX;
      if (sx < -30 || sx > VIEW_W + 30) continue;
      const cy = GROUND_Y - 14 - c.y - Math.sin(time * 3 + c.x * 0.05) * 3;
      if (c.golden) S.drawGoldenCorn(ctx, sx, cy, time);
      else S.drawCorn(ctx, sx, cy);
    }
    // haystacks behind the turkey
    for (const s of this.haystacks) {
      const sx = s.x - camX;
      if (sx < -180 || sx > VIEW_W + 40) continue;
      S.drawHaystackBack(ctx, sx, GROUND_Y, s.w, s.h);
    }
    // solids and ovens
    for (const s of this.solids) {
      const sx = s.x - camX;
      if (sx < -180 || sx > VIEW_W + 60) continue;
      if (s.kind === 'fence') S.drawFence(ctx, sx, GROUND_Y, s.w, s.h);
      else if (s.kind === 'bale') S.drawHayBale(ctx, sx, GROUND_Y, s.w, s.h);
      else if (s.kind === 'pumpkin') S.drawPumpkin(ctx, sx, GROUND_Y, s.w);
      else if (s.kind === 'scarecrow') S.drawScarecrow(ctx, sx, GROUND_Y, s.h);
      else if (s.kind === 'counter') S.drawCounter(ctx, sx, GROUND_Y, s.w, s.h);
    }
    for (const ov of this.ovens) {
      const sx = ov.x - camX;
      if (sx < -260 || sx > VIEW_W + 60) continue;
      const st = ovenState(ov, time);
      S.drawOven(ctx, sx, GROUND_Y, ov.w, ov.h, st.heat, st.burst, time);
      S.drawOvenSmoke(ctx, sx + 18, GROUND_Y - ov.h - 12, time, ov.phase * 0.27);
    }
    // falling knives and their warning shadows
    for (const k of this.knives) {
      const sx = k.x - camX;
      if (sx < -40 || sx > VIEW_W + 40) continue;
      if (k.state === 'falling') {
        const grow = 1 - Math.max(0, k.y - 84) / 390;
        ctx.fillStyle = `rgba(40,20,5,${0.18 + 0.4 * grow})`;
        ctx.beginPath(); ctx.ellipse(sx, GROUND_Y + 8, 8 + 20 * grow, 5 + 3 * grow, 0, 0, Math.PI * 2); ctx.fill();
        S.drawKnife(ctx, sx, GROUND_Y - k.y + 84);
      } else if (k.state === 'stuck') {
        S.drawKnife(ctx, sx, GROUND_Y + 6);
      } else {
        // a faint glint high above hints where a knife waits
        ctx.fillStyle = 'rgba(60,35,10,0.5)';
        ctx.beginPath(); ctx.ellipse(sx, GROUND_Y + 8, 7, 3.5, 0, 0, Math.PI * 2); ctx.fill();
      }
    }
    // the Freedom Gate
    const gx = this.gateX - camX;
    if (gx > -220 && gx < VIEW_W + 220) S.drawGate(ctx, gx, GROUND_Y, time);
  }

  drawHaystackFronts(ctx, camX) {
    for (const s of this.haystacks) {
      const sx = s.x - camX;
      if (sx < -180 || sx > VIEW_W + 40) continue;
      S.drawHaystackFront(ctx, sx, GROUND_Y, s.w, s.h);
    }
  }
}
