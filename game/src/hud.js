// Gobble Run — the heads-up display: score, distance, lives, the progress
// bar to the Freedom Gate, the farmer proximity meter, the dash stamina
// bar, the HIDDEN badge, and floating popups.

import { LIVES, PPM, STAGES, STAMINA, TRACK_METERS, VIEW_W } from './config.js';
import { drawTurkey } from './sprites.js';

export class Popups {
  constructor() { this.items = []; }
  add(x, y, text, color = '#fff3cf') {
    this.items.push({ x, y, text, color, t: 0 });
  }
  update(dt) {
    for (const p of this.items) { p.t += dt; p.y -= 34 * dt; }
    this.items = this.items.filter(p => p.t < 1.15);
  }
  draw(ctx) {
    ctx.textAlign = 'center';
    ctx.font = 'bold 21px Georgia, serif';
    for (const p of this.items) {
      ctx.globalAlpha = Math.max(0, 1 - p.t / 1.15);
      ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(70,35,5,0.8)';
      ctx.strokeText(p.text, p.x, p.y);
      ctx.fillStyle = p.color;
      ctx.fillText(p.text, p.x, p.y);
    }
    ctx.globalAlpha = 1;
  }
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(46,26,8,0.72)';
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 10); ctx.fill();
  ctx.strokeStyle = 'rgba(255,220,150,0.5)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 10); ctx.stroke();
}

export function drawHUD(ctx, g, time) {
  const dist = Math.max(0, Math.floor(g.turkey.x / PPM));
  // score + distance, top left
  panel(ctx, 16, 14, 218, 76);
  ctx.fillStyle = '#ffd98a'; ctx.textAlign = 'left';
  ctx.font = 'bold 15px Georgia, serif';
  ctx.fillText('SCORE', 30, 38);
  ctx.font = 'bold 27px Georgia, serif'; ctx.fillStyle = '#fff3cf';
  ctx.fillText(String(Math.floor(g.score)).padStart(6, '0'), 30, 68);
  ctx.font = 'bold 15px Georgia, serif'; ctx.fillStyle = '#ffd98a';
  ctx.fillText('DIST', 140, 38);
  ctx.font = 'bold 27px Georgia, serif'; ctx.fillStyle = '#fff3cf';
  ctx.fillText(`${dist}m`, 140, 68);

  // progress to the gate, top centre, with the three stages
  const barX = 330, barY = 22, barW = 620, barH = 20;
  panel(ctx, barX - 12, 12, barW + 24, 64);
  for (let i = 0; i < STAGES.length; i++) {
    const s = STAGES[i];
    const sx = barX + (s.from / TRACK_METERS) * barW;
    const sw = ((s.to - s.from) / TRACK_METERS) * barW;
    ctx.fillStyle = ['#c97e33', '#b56a24', '#96622f'][i];
    ctx.fillRect(sx, barY, sw - 2, barH);
    ctx.fillStyle = 'rgba(255,243,207,0.92)';
    ctx.font = 'bold 11px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText(['FARMYARD', 'THE FIELDS', 'THE KITCHEN'][i], sx + sw / 2, barY + 14);
  }
  const px = barX + Math.min(1, dist / TRACK_METERS) * barW;
  ctx.fillStyle = '#fff3cf';
  ctx.beginPath(); ctx.moveTo(px, barY - 5); ctx.lineTo(px - 6, barY - 14); ctx.lineTo(px + 6, barY - 14); ctx.closePath(); ctx.fill();
  ctx.font = 'bold 14px Georgia, serif'; ctx.fillStyle = '#ffd98a'; ctx.textAlign = 'center';
  ctx.fillText(g.world.stageOf(g.turkey.x).name, barX + barW / 2, 66);

  // lives as little turkeys, top right
  panel(ctx, VIEW_W - 176, 14, 160, 76);
  ctx.fillStyle = '#ffd98a'; ctx.font = 'bold 13px Georgia, serif'; ctx.textAlign = 'left';
  ctx.fillText('LIVES', VIEW_W - 162, 36);
  for (let i = 0; i < LIVES; i++) {
    ctx.save();
    ctx.translate(VIEW_W - 138 + i * 46, 82);
    ctx.scale(0.42, 0.42);
    if (i >= g.lives) ctx.globalAlpha = 0.22;
    drawTurkey(ctx, 0, 0, { phase: 1.2 });
    ctx.restore();
  }

  // farmer proximity meter, under the score
  const gapM = Math.max(0, (g.turkey.x - g.farmer.x) / PPM);
  const close = gapM < 8 && g.state === 'play';
  panel(ctx, 16, 102, 218, 44);
  ctx.fillStyle = close && Math.sin(time * 10) > 0 ? '#ff5a3c' : '#ffd98a';
  ctx.font = 'bold 15px Georgia, serif'; ctx.textAlign = 'left';
  ctx.fillText(close ? '⚠ FARMER!' : `Farmer ${gapM.toFixed(0)}m behind`, 30, 122);
  ctx.fillStyle = 'rgba(255,243,207,0.25)';
  ctx.fillRect(30, 130, 190, 8);
  ctx.fillStyle = close ? '#ff5a3c' : '#ffb03a';
  ctx.fillRect(30, 130, 190 * Math.max(0, 1 - Math.min(30, gapM) / 30), 8);

  // dash stamina, under the farmer meter: green while it lasts, amber low
  const stam = Math.max(0, Math.min(1, (g.turkey.stamina ?? STAMINA.max) / STAMINA.max));
  panel(ctx, 16, 158, 218, 40);
  ctx.fillStyle = '#ffd98a'; ctx.font = 'bold 13px Georgia, serif'; ctx.textAlign = 'left';
  ctx.fillText(g.turkey.dashing ? '⚡ DASH!' : 'STAMINA', 30, 176);
  ctx.fillStyle = 'rgba(255,243,207,0.25)';
  ctx.fillRect(30, 182, 190, 8);
  ctx.fillStyle = stam > 0.3 ? '#7ed957' : '#ffb03a';
  ctx.fillRect(30, 182, 190 * stam, 8);

  if (g.turkey.hidden) {
    // a pill badge, top centre: the stealth state, readable at a glance
    const label = 'HIDDEN — hold still!';
    ctx.font = 'bold 19px Georgia, serif'; ctx.textAlign = 'center';
    const w = ctx.measureText(label).width + 40;
    ctx.fillStyle = 'rgba(46,64,20,0.85)';
    ctx.beginPath(); ctx.roundRect(VIEW_W / 2 - w / 2, 92, w, 36, 18); ctx.fill();
    ctx.strokeStyle = '#b7d977'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(VIEW_W / 2 - w / 2, 92, w, 36, 18); ctx.stroke();
    ctx.fillStyle = '#e6f5b8';
    ctx.fillText(label, VIEW_W / 2, 117);
  }
  if (g.sound.muted) {
    ctx.font = 'bold 14px Georgia, serif'; ctx.textAlign = 'right';
    ctx.fillStyle = 'rgba(255,243,207,0.8)';
    ctx.fillText('MUTED (M)', VIEW_W - 20, 112);
  }
}
