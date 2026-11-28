// Gobble Run — every character and prop is drawn here with canvas paths.
// Convention: character functions take the screen position of the feet
// centre; prop functions take the screen position of the ground contact.

function ellipse(ctx, x, y, rx, ry, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
}
function rect(ctx, x, y, w, h, fill) { ctx.fillStyle = fill; ctx.fillRect(x, y, w, h); }
function line(ctx, x1, y1, x2, y2, stroke, width) {
  ctx.strokeStyle = stroke; ctx.lineWidth = width; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
}

// ---------------------------------------------------------------- the turkey
export function drawTurkey(ctx, x, y, o = {}) {
  const phase = o.phase ?? 0;              // run cycle, radians
  const duck = o.duck ?? false;
  const air = o.airborne ?? false;
  const squash = duck ? 0.62 : 1;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, squash);

  // dash streaks: pale speed lines streaming off the tail
  if (o.dash) {
    ctx.strokeStyle = 'rgba(255,246,220,0.55)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    for (let i = 0; i < 4; i++) {
      const sy = -14 - i * 11, len = 34 + ((i * 37) % 26);
      ctx.beginPath(); ctx.moveTo(-30, sy); ctx.lineTo(-30 - len, sy + (i % 2 ? 2 : -1)); ctx.stroke();
    }
  }

  // legs (orange, alternating stride; tucked when airborne)
  const legSwing = air ? 0.35 : Math.sin(phase) * 0.65;
  ctx.strokeStyle = '#e8862e'; ctx.lineWidth = 4; ctx.lineCap = 'round';
  for (const s of [1, -1]) {
    const a = legSwing * s;
    const hipX = -2 + s * 5, hipY = -16;
    const footX = hipX + Math.sin(a) * 15, footY = air ? -4 : Math.max(-1, -Math.cos(a) * 3);
    ctx.beginPath(); ctx.moveTo(hipX, hipY); ctx.lineTo(footX, footY); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(footX, footY); ctx.lineTo(footX + 6, footY); ctx.stroke();
  }

  // tail fan: seven layered feathers, dark at the root, banded, cream-tipped
  for (let i = -3; i <= 3; i++) {
    ctx.save();
    ctx.translate(-17, -36);
    ctx.rotate(-1.04 + i * 0.185);
    ellipse(ctx, -13, 0, 17, 6.8, i % 2 ? '#96622c' : '#7c4a21');
    ellipse(ctx, -19, 0, 8, 6.9, '#5f3a1a');
    ellipse(ctx, -26.5, 0, 4.6, 5.6, '#e8cf8f');
    ctx.restore();
  }

  // body and breast, with scalloped feather rows on the breast
  ellipse(ctx, 0, -30, 27, 20, '#7c4a21');
  ellipse(ctx, 10, -28, 16, 15, '#96622c');
  ctx.strokeStyle = 'rgba(60,36,14,0.5)'; ctx.lineWidth = 1.6;
  for (const [ax, ay] of [[8, -36], [15, -31], [9, -25], [17, -20]]) {
    ctx.beginPath(); ctx.arc(ax, ay, 4.6, 0.25, Math.PI - 0.25); ctx.stroke();
  }

  // wing (flaps hard when airborne), with two feather seams
  const flap = air ? Math.sin(phase * 3) * 0.55 - 0.3 : Math.sin(phase) * 0.12;
  ctx.save();
  ctx.translate(-2, -34); ctx.rotate(flap);
  ellipse(ctx, -4, 4, 15, 8, '#5f3a1a');
  ctx.strokeStyle = 'rgba(230,190,120,0.5)'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(-14, 2); ctx.quadraticCurveTo(-4, 8, 6, 5); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-12, 6); ctx.quadraticCurveTo(-3, 11, 5, 9); ctx.stroke();
  ctx.restore();

  // neck and head, with snood and beak
  line(ctx, 18, -40, 26, -52, '#8fb4c7', 7);
  ellipse(ctx, 29, -56, 10, 9, '#8fb4c7');
  ellipse(ctx, 24, -61, 3.4, 2.6, '#a8c8da');             // crown tuft
  ctx.fillStyle = '#e2483a';               // snood draped over the beak
  ctx.beginPath(); ctx.ellipse(35.5, -49.5, 3.8, 8, 0.5, 0, Math.PI * 2); ctx.fill();
  ellipse(ctx, 33, -44, 2.6, 3.4, '#c23327');              // snood tip
  ctx.fillStyle = '#f2a03c';               // beak
  ctx.beginPath(); ctx.moveTo(36, -58); ctx.lineTo(48, -54); ctx.lineTo(36, -51); ctx.closePath(); ctx.fill();
  ellipse(ctx, 31, -58, 2.9, 2.9, '#1c1410');             // eye…
  ellipse(ctx, 32.1, -59.1, 1.1, 1.1, '#fff6e0');         // …with a highlight
  ctx.restore();
}

// A turkey hiding in a haystack: only the tail tip and a wary head peek out
// above the straw. Drawn at the haystack mouth, feet on the ground line,
// over the haystack's front strands so the peek reads at a glance.
export function drawTurkeyPeek(ctx, x, y, o = {}) {
  const phase = o.phase ?? 0;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1.22, 1.22);
  // tail tip poking up at the back
  for (let i = -1; i <= 1; i++) {
    ctx.save();
    ctx.translate(-15, -30);
    ctx.rotate(-1.0 + i * 0.22 + Math.sin(phase * 0.7) * 0.03);
    ellipse(ctx, -11, 0, 14, 5.8, i % 2 ? '#96622c' : '#7c4a21');
    ellipse(ctx, -21, 0, 4.2, 5, '#e8cf8f');
    ctx.restore();
  }
  // head on a low neck, eyes darting
  line(ctx, 10, -14, 18, -30, '#8fb4c7', 7);
  ellipse(ctx, 22, -34, 10, 9, '#8fb4c7');
  ellipse(ctx, 17, -39, 3.6, 2.8, '#a8c8da');
  ctx.fillStyle = '#e2483a';
  ctx.beginPath(); ctx.ellipse(29, -28.5, 3.5, 7.2, 0.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f2a03c';
  ctx.beginPath(); ctx.moveTo(30, -36); ctx.lineTo(41, -32); ctx.lineTo(30, -29.5); ctx.closePath(); ctx.fill();
  ellipse(ctx, 24.5, -36, 2.9, 2.9, '#1c1410');
  ellipse(ctx, 25.5, -37, 1.1, 1.1, '#fff6e0');
  ctx.restore();
}

// a thought bubble over the farmer's head: "?" when he has lost the trail,
// "!" in the heartbeat before he lunges
function drawMark(ctx, facing, mark) {
  ctx.scale(facing, 1);
  ctx.fillStyle = '#fff7e0';
  ctx.beginPath(); ctx.ellipse(16, -140, 13, 12, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(6, -126, 5, 4.4, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = mark === '!' ? '#d93a1e' : '#8a4a16';
  ctx.font = 'bold 17px Georgia, serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(mark, 16, -139);
}

// the farmer's butterfly net: a hoop on a pole, mesh drawn as a loose lattice
function drawNet(ctx, hx, hy, ang) {
  ctx.save();
  ctx.translate(hx, hy); ctx.rotate(ang);
  line(ctx, 0, 0, 26, -6, '#8a6a42', 4);
  ctx.strokeStyle = '#9aa4ac'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.ellipse(44, -8, 19, 15, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = 'rgba(230,238,242,0.65)'; ctx.lineWidth = 1;
  for (const off of [-11, -4, 4, 11]) {
    ctx.beginPath(); ctx.moveTo(44 + off, -22); ctx.lineTo(44 + off * 0.7, 6); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(26, -8 + off * 0.8); ctx.lineTo(62, -8 + off * 0.8); ctx.stroke();
  }
  ctx.restore();
}

// ---------------------------------------------------------------- the farmer
export function drawFarmer(ctx, x, y, o = {}) {
  const phase = o.phase ?? 0;
  const facing = o.facing ?? 1;
  const run = o.run ?? true;
  const crouch = o.crouch ?? false;       // lunge telegraph: coiled low
  const lunge = o.lunge ?? false;         // mid-lunge: stretched out, arms first
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(facing, 1);
  if (crouch) { ctx.translate(4, 10); ctx.scale(1.04, 0.88); }
  if (lunge) { ctx.translate(10, 2); ctx.rotate(0.13); }

  // legs in blue overalls, black boots, alternating stride
  const swing = run ? Math.sin(phase) * 13 : 0;
  for (const s of [1, -1]) {
    const hipX = s * 6, footX = hipX + swing * s, footY = run ? -Math.abs(Math.cos(phase)) * 4 * (s > 0 ? 1 : 0.4) : 0;
    line(ctx, hipX, -46, footX, footY - 8, '#33549e', 10);
    rect(ctx, footX - 3, footY - 8, 15, 8, '#2b2119');
  }
  // torso: overalls bib over a red plaid shirt (full cross-hatch)
  rect(ctx, -19, -94, 38, 24, '#b03a2e');
  ctx.strokeStyle = 'rgba(70,16,10,0.55)'; ctx.lineWidth = 2;
  for (const gx of [-13, -4, 5, 14]) { ctx.beginPath(); ctx.moveTo(gx, -94); ctx.lineTo(gx, -70); ctx.stroke(); }
  for (const gy of [-88, -80, -74]) { ctx.beginPath(); ctx.moveTo(-19, gy); ctx.lineTo(19, gy); ctx.stroke(); }
  rect(ctx, -15, -88, 30, 44, '#33549e');
  rect(ctx, -15, -88, 5, 12, '#b03a2e'); rect(ctx, 10, -88, 5, 12, '#b03a2e'); // straps
  rect(ctx, -4, -88, 8, 10, '#d9a83f');    // buckle

  // back arm swings the net; front arm holds the big carving fork up —
  // in a lunge both arms shoot forward, fork first
  const armSwing = run ? Math.sin(phase) * 10 : 3;
  if (lunge) {
    line(ctx, -14, -84, 16, -76, '#b03a2e', 8);
    drawNet(ctx, 16, -76, -0.5);
    line(ctx, 14, -84, 34, -70, '#b03a2e', 8);
    line(ctx, 34, -70, 48, -92, '#8a6a42', 4);
    ctx.strokeStyle = '#cfd6dd'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(48, -92); ctx.lineTo(60, -104); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(52, -88); ctx.lineTo(64, -100); ctx.stroke();
  } else {
    line(ctx, -14, -84, -22 - armSwing * 0.4, -56 + armSwing * 0.3, '#b03a2e', 8);
    drawNet(ctx, -22 - armSwing * 0.4, -56 + armSwing * 0.3, crouch ? -0.9 : -0.35);
    line(ctx, 14, -84, 26, -64, '#b03a2e', 8);
    line(ctx, 26, -64, 40, -88, '#8a6a42', 4);            // fork handle
    ctx.strokeStyle = '#cfd6dd'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(40, -88); ctx.lineTo(52, -100); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(44, -84); ctx.lineTo(56, -96); ctx.stroke();
  }

  // head and straw hat: a determined face — angled brow, gritted teeth
  ellipse(ctx, 2, -102, 11, 12, '#e8b08a');
  ellipse(ctx, 10, -100, 3, 2.4, '#d99a6c');            // nose
  ellipse(ctx, 6, -104, 1.9, 1.9, '#1c1410');           // eye
  ctx.strokeStyle = '#5d3a12'; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(1, -109); ctx.lineTo(10, -106.5); ctx.stroke();  // brow, slanted down
  ctx.strokeStyle = '#8a4a2a';
  ctx.beginPath(); ctx.moveTo(3, -94.5); ctx.lineTo(11, -94.5); ctx.stroke();  // mouth line
  ctx.strokeStyle = 'rgba(93,58,18,0.7)'; ctx.lineWidth = 1;
  for (const tx of [5.5, 8.5]) { ctx.beginPath(); ctx.moveTo(tx, -96.5); ctx.lineTo(tx, -92.5); ctx.stroke(); } // teeth
  ellipse(ctx, 0, -112, 20, 5, '#d9a94f');              // brim
  ellipse(ctx, 0, -117, 11, 7, '#e3b959');              // crown

  const mark = o.mark ?? (o.confused ? '?' : null);
  if (mark) drawMark(ctx, facing, mark);
  ctx.restore();
}

// ------------------------------------------------------------------- props
export function drawFence(ctx, x, groundY, w = 70, h = 64) {
  rect(ctx, x, groundY - h, 7, h, '#a4763f');
  rect(ctx, x + w - 7, groundY - h, 7, h, '#a4763f');
  rect(ctx, x - 4, groundY - h + 10, w + 8, 9, '#bd8c4c');
  rect(ctx, x - 4, groundY - 24, w + 8, 9, '#bd8c4c');
}

export function drawHayBale(ctx, x, groundY, w = 76, h = 58) {
  ctx.fillStyle = '#d9a83f';
  ctx.beginPath(); ctx.roundRect(x, groundY - h, w, h, 14); ctx.fill();
  ctx.strokeStyle = '#b5822a'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(x + w / 2, groundY - h / 2, w * 0.3, h * 0.3, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(x + w / 2, groundY - h / 2, w * 0.16, h * 0.16, 0, 0, Math.PI * 2); ctx.stroke();
  rect(ctx, x + 8, groundY - h, 5, h, '#96622c');
  rect(ctx, x + w - 13, groundY - h, 5, h, '#96622c');
}

export function drawPumpkin(ctx, x, groundY, w = 54) {
  const h = w * 0.74;
  ellipse(ctx, x + w / 2, groundY - h / 2, w / 2, h / 2, '#e07b26');
  ctx.strokeStyle = '#b85c14'; ctx.lineWidth = 2;
  for (const f of [-0.55, 0, 0.55]) {
    ctx.beginPath(); ctx.ellipse(x + w / 2, groundY - h / 2, w / 2 * Math.abs(f) + 4, h / 2, 0, 0, Math.PI * 2); ctx.stroke();
  }
  rect(ctx, x + w / 2 - 3, groundY - h - 5, 6, 9, '#5d7a2e');
}

export function drawHaystackBack(ctx, x, groundY, w = 132, h = 98) {
  ctx.fillStyle = '#c99334';
  ctx.beginPath();
  ctx.moveTo(x, groundY);
  ctx.quadraticCurveTo(x + w / 2, groundY - h * 1.7, x + w, groundY);
  ctx.closePath(); ctx.fill();
  // dark mouth the turkey ducks into
  ctx.fillStyle = '#6e4d16';
  ctx.beginPath();
  ctx.moveTo(x + w * 0.3, groundY);
  ctx.quadraticCurveTo(x + w / 2, groundY - h * 0.78, x + w * 0.7, groundY);
  ctx.closePath(); ctx.fill();
}

export function drawHaystackFront(ctx, x, groundY, w = 132, h = 98) {
  // strands spilling over the mouth, drawn after the turkey so it can hide
  ctx.strokeStyle = '#e0aa44'; ctx.lineWidth = 3; ctx.lineCap = 'round';
  for (let i = 0; i < 9; i++) {
    const sx = x + w * (0.3 + i * 0.05);
    ctx.beginPath(); ctx.moveTo(sx, groundY - h * (0.42 + (i % 3) * 0.1));
    ctx.quadraticCurveTo(sx + 4, groundY - h * 0.2, sx - 2, groundY - 2);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(150,98,44,0.8)'; ctx.lineWidth = 2;
  for (let i = 0; i < 12; i++) {
    const sx = x + 8 + i * (w - 16) / 11;
    ctx.beginPath(); ctx.moveTo(sx, groundY - h * 0.75 + (i % 4) * 6);
    ctx.lineTo(sx + 7, groundY - h * 0.45);
    ctx.stroke();
  }
}

export function drawScarecrow(ctx, x, groundY, h = 108) {
  const cx = x + 17;
  line(ctx, cx, groundY, cx, groundY - h, '#7a5a30', 6);
  line(ctx, cx - 26, groundY - h + 26, cx + 26, groundY - h + 20, '#7a5a30', 5);
  rect(ctx, cx - 13, groundY - h + 18, 26, 34, '#5d7a9e');
  ellipse(ctx, cx, groundY - h + 4, 13, 12, '#e07b26');   // pumpkin head
  ellipse(ctx, cx - 5, groundY - h + 2, 2, 2.6, '#3a2410');
  ellipse(ctx, cx + 5, groundY - h + 2, 2, 2.6, '#3a2410');
  ctx.fillStyle = '#3a2410';
  ctx.beginPath(); ctx.moveTo(cx - 6, groundY - h + 10); ctx.lineTo(cx + 6, groundY - h + 10); ctx.lineTo(cx, groundY - h + 5); ctx.closePath(); ctx.fill();
  ellipse(ctx, cx, groundY - h - 6, 17, 4.5, '#d9a94f');  // hat brim
}

export function drawCounter(ctx, x, groundY, w = 124, h = 78) {
  rect(ctx, x, groundY - h, w, h, '#8a5a30');
  rect(ctx, x - 5, groundY - h - 8, w + 10, 10, '#c9a06a');
  rect(ctx, x + 10, groundY - h + 14, w - 20, h - 26, '#744a24');
  ctx.strokeStyle = '#5f3a1a'; ctx.lineWidth = 2;
  ctx.strokeRect(x + 16, groundY - h + 20, w / 2 - 24, h - 38);
  ctx.strokeRect(x + w / 2 + 8, groundY - h + 20, w / 2 - 24, h - 38);
}

export function drawOven(ctx, x, groundY, w = 112, h = 122, heat = 0, burst = 0, flick = 0) {
  // body
  ctx.fillStyle = '#4c4c55';
  ctx.beginPath(); ctx.roundRect(x, groundY - h, w, h, 8); ctx.fill();
  rect(ctx, x + 10, groundY - h - 12, 16, 14, '#3a3a42');  // chimney
  // door with a window that glows as the oven heats
  ctx.fillStyle = '#2e2e35';
  ctx.beginPath(); ctx.roundRect(x + 14, groundY - h + 26, w - 28, h - 44, 6); ctx.fill();
  const glow = heat > 0 ? (0.35 + 0.65 * heat) : 0;
  ctx.fillStyle = `rgba(255, ${Math.floor(110 + 60 * glow)}, 30, ${0.25 + 0.75 * glow})`;
  ctx.beginPath(); ctx.roundRect(x + 22, groundY - h + 36, w - 44, 34, 4); ctx.fill();
  for (let i = 0; i < 3; i++) ellipse(ctx, x + 22 + i * 26, groundY - h + 12, 5, 5, '#cfd6dd');
  if (burst > 0) {
    // flame tongues bursting out of the door, toward the turkey (to the left)
    const reach = 96 * burst;
    for (let i = 0; i < 6; i++) {
      const fy = groundY - 12 - i * 11 - Math.sin(flick * 9 + i * 1.7) * 4;
      const len = reach * (0.65 + 0.35 * Math.sin(flick * 13 + i * 2.3));
      ctx.fillStyle = i % 2 ? '#ffb03a' : '#ff7a26';
      ctx.beginPath();
      ctx.moveTo(x + 6, fy - 8);
      ctx.quadraticCurveTo(x + 6 - len * 0.6, fy - 12, x + 6 - len, fy);
      ctx.quadraticCurveTo(x + 6 - len * 0.6, fy + 10, x + 6, fy + 7);
      ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,220,120,0.85)';
    ctx.beginPath(); ctx.ellipse(x - reach * 0.4, groundY - 34, reach * 0.34, 20, 0, 0, Math.PI * 2); ctx.fill();
  }
}

export function drawKnife(ctx, cx, tipY) {
  // a carving knife pointing down, tip at (cx, tipY)
  ctx.fillStyle = '#d7dee5';
  ctx.beginPath();
  ctx.moveTo(cx - 7, tipY - 64);
  ctx.lineTo(cx + 7, tipY - 64);
  ctx.lineTo(cx + 2, tipY - 6);
  ctx.lineTo(cx, tipY);
  ctx.lineTo(cx - 4, tipY - 8);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#6e4520';
  ctx.beginPath(); ctx.roundRect(cx - 5, tipY - 84, 10, 22, 4); ctx.fill();
}

export function drawCorn(ctx, x, y) {
  ctx.save();
  ctx.translate(x, y); ctx.rotate(-0.5);
  ellipse(ctx, 0, 0, 13, 6.5, '#f2c53d');
  ctx.fillStyle = '#d9a41f';
  for (const dx of [-7, 0, 7]) for (const dy of [-3, 2]) ellipse(ctx, dx, dy, 1.6, 1.6, '#d9a41f');
  ctx.fillStyle = '#5d7a2e';
  ctx.beginPath(); ctx.moveTo(-12, 2); ctx.quadraticCurveTo(-20, 10, -13, 13); ctx.quadraticCurveTo(-8, 6, -8, 1); ctx.closePath(); ctx.fill();
  ctx.restore();
}

export function drawGate(ctx, x, groundY, time) {
  // sun rays behind the gate
  ctx.save();
  ctx.translate(x + 55, groundY - 120);
  for (let i = 0; i < 8; i++) {
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = 'rgba(255,205,90,0.35)';
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(150, -9); ctx.lineTo(150, 9); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  ellipse(ctx, x + 55, groundY - 120, 40, 40, '#ffd95e');
  rect(ctx, x, groundY - 150, 10, 150, '#7a5a30');
  rect(ctx, x + 100, groundY - 150, 10, 150, '#7a5a30');
  rect(ctx, x - 4, groundY - 152, 118, 10, '#8a6a3a');
  rect(ctx, x - 4, groundY - 104, 118, 8, '#8a6a3a');
  ctx.fillStyle = '#5d3a12';
  ctx.font = 'bold 17px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText('FREEDOM', x + 55, groundY - 160 - Math.sin(time * 2) * 2);
}

// ------------------------------------------------------- background pieces
export function drawBarn(ctx, x, groundY) {
  rect(ctx, x, groundY - 130, 170, 130, '#b03a2e');
  ctx.fillStyle = '#7e2a20';
  ctx.beginPath(); ctx.moveTo(x - 12, groundY - 130); ctx.lineTo(x + 85, groundY - 185); ctx.lineTo(x + 182, groundY - 130); ctx.closePath(); ctx.fill();
  rect(ctx, x + 58, groundY - 78, 54, 78, '#8e2f24');
  ctx.strokeStyle = '#f3e2c7'; ctx.lineWidth = 4;
  ctx.strokeRect(x + 62, groundY - 74, 46, 70);
  ctx.beginPath(); ctx.moveTo(x + 62, groundY - 74); ctx.lineTo(x + 108, groundY - 4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 108, groundY - 74); ctx.lineTo(x + 62, groundY - 4); ctx.stroke();
  rect(ctx, x + 70, groundY - 122, 30, 26, '#f7d9a0');
}

export function drawWindmill(ctx, x, groundY, time) {
  ctx.strokeStyle = '#8a6a42'; ctx.lineWidth = 9;
  ctx.beginPath(); ctx.moveTo(x - 22, groundY); ctx.lineTo(x, groundY - 190); ctx.lineTo(x + 22, groundY); ctx.stroke();
  ctx.save();
  ctx.translate(x, groundY - 190); ctx.rotate(time * 0.25);
  ctx.fillStyle = '#e8dcc2';
  for (let i = 0; i < 4; i++) {
    ctx.rotate(Math.PI / 2);
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(52, -10); ctx.lineTo(58, 6); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  ellipse(ctx, x, groundY - 190, 7, 7, '#6e4d16');
}

export function drawTree(ctx, x, groundY, s = 1) {
  rect(ctx, x - 5 * s, groundY - 62 * s, 10 * s, 62 * s, '#6e4520');
  ellipse(ctx, x, groundY - 88 * s, 34 * s, 26 * s, '#d97c2e');
  ellipse(ctx, x - 22 * s, groundY - 70 * s, 22 * s, 17 * s, '#c25e24');
  ellipse(ctx, x + 22 * s, groundY - 72 * s, 22 * s, 16 * s, '#e89a3c');
}

export function drawCabinet(ctx, x, y, w = 120) {
  rect(ctx, x, y, w, 62, '#8a5a30');
  rect(ctx, x + 6, y + 6, w / 2 - 12, 50, '#744a24');
  rect(ctx, x + w / 2 + 6, y + 6, w / 2 - 12, 50, '#744a24');
  ellipse(ctx, x + w / 2 - 14, y + 32, 3, 3, '#d9a83f');
  ellipse(ctx, x + w / 2 + 14, y + 32, 3, 3, '#d9a83f');
}

export function drawHangingPan(ctx, x, y, s = 1) {
  line(ctx, x, y, x, y + 16 * s, '#55555e', 2);
  ellipse(ctx, x, y + 30 * s, 13 * s, 15 * s, '#6d6d78');
  ellipse(ctx, x, y + 28 * s, 9 * s, 11 * s, '#8b8b96');
}

// ------------------------------------------------------- sky & dressing
export function drawCloud(ctx, x, y, s = 1) {
  // warm amber underside first, so the cloud reads against the pale sky,
  // then the cream top puffs
  ellipse(ctx, x, y + 6 * s, 46 * s, 15 * s, 'rgba(238,178,105,0.55)');
  ellipse(ctx, x - 26 * s, y + 9 * s, 27 * s, 11 * s, 'rgba(238,178,105,0.45)');
  ellipse(ctx, x + 28 * s, y + 8 * s, 31 * s, 12 * s, 'rgba(238,178,105,0.5)');
  ellipse(ctx, x, y, 44 * s, 15 * s, 'rgba(255,250,236,0.92)');
  ellipse(ctx, x - 26 * s, y + 4 * s, 26 * s, 11 * s, 'rgba(255,250,236,0.85)');
  ellipse(ctx, x + 28 * s, y + 3 * s, 30 * s, 12 * s, 'rgba(255,250,236,0.88)');
  ellipse(ctx, x + 2 * s, y - 9 * s, 24 * s, 12 * s, 'rgba(255,253,244,0.95)');
}

export function drawBird(ctx, x, y, flap) {
  ctx.strokeStyle = 'rgba(90,55,25,0.75)'; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
  const w = 7 + Math.sin(flap) * 3;
  ctx.beginPath(); ctx.moveTo(x - 9, y); ctx.quadraticCurveTo(x - 4, y - w, x, y); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 4, y - w, x + 9, y); ctx.stroke();
}

export function drawCrate(ctx, x, groundY, s = 1) {
  const w = 46 * s, h = 42 * s;
  rect(ctx, x, groundY - h, w, h, '#a97c46');
  ctx.strokeStyle = '#7d5225'; ctx.lineWidth = 3;
  ctx.strokeRect(x + 2, groundY - h + 2, w - 4, h - 4);
  ctx.beginPath(); ctx.moveTo(x + 3, groundY - h + 3); ctx.lineTo(x + w - 3, groundY - 3); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + w - 3, groundY - h + 3); ctx.lineTo(x + 3, groundY - 3); ctx.stroke();
}

export function drawBarrel(ctx, x, groundY, s = 1) {
  const w = 40 * s, h = 52 * s;
  ctx.fillStyle = '#8a5a30';
  ctx.beginPath();
  ctx.moveTo(x + 4 * s, groundY); ctx.lineTo(x + 2 * s, groundY - h * 0.5);
  ctx.lineTo(x + 4 * s, groundY - h); ctx.lineTo(x + w - 4 * s, groundY - h);
  ctx.lineTo(x + w - 2 * s, groundY - h * 0.5); ctx.lineTo(x + w - 4 * s, groundY);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#4c4c55'; ctx.lineWidth = 3;
  for (const f of [0.22, 0.72]) {
    ctx.beginPath(); ctx.moveTo(x + 2 * s, groundY - h * f); ctx.lineTo(x + w - 2 * s, groundY - h * f); ctx.stroke();
  }
}

export function drawCornStalks(ctx, x, groundY, s = 1) {
  ctx.strokeStyle = '#7a8a2e'; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
  for (const off of [-12, 0, 12]) {
    const bx = x + off * s, top = groundY - (64 + (off + 12) * 1.6) * s;
    ctx.beginPath(); ctx.moveTo(bx, groundY); ctx.quadraticCurveTo(bx + 3 * s, groundY - 34 * s, bx, top); ctx.stroke();
    ctx.fillStyle = '#8fa538';
    for (const f of [0.45, 0.7]) {
      ctx.beginPath(); ctx.ellipse(bx - 8 * s, groundY - (64 * f) * s, 10 * s, 3.6 * s, -0.6, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(bx + 8 * s, groundY - (52 * f) * s, 10 * s, 3.6 * s, 0.6, 0, Math.PI * 2); ctx.fill();
    }
    ellipse(ctx, bx + 3 * s, top + 12 * s, 4.4 * s, 8 * s, '#f2c53d');  // a ripe ear
  }
}

export function drawSignPost(ctx, x, groundY, text) {
  rect(ctx, x - 3, groundY - 74, 6, 74, '#7a5a30');
  ctx.fillStyle = '#a4763f';
  ctx.beginPath();
  ctx.moveTo(x - 30, groundY - 74); ctx.lineTo(x + 34, groundY - 74); ctx.lineTo(x + 44, groundY - 63);
  ctx.lineTo(x + 34, groundY - 52); ctx.lineTo(x - 30, groundY - 52);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#3d2410';
  ctx.font = 'bold 12.5px Georgia, serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(text, x + 4, groundY - 62);
  ctx.textBaseline = 'alphabetic';
}

export function drawGrassTuft(ctx, x, groundY, s = 1, col = '#7d8a30') {
  ctx.strokeStyle = col; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
  for (const off of [-6, -2, 2, 6]) {
    ctx.beginPath(); ctx.moveTo(x + off * s, groundY);
    ctx.quadraticCurveTo(x + off * 1.7 * s, groundY - 8 * s, x + off * 2.1 * s, groundY - 13 * s);
    ctx.stroke();
  }
}

export function drawShelf(ctx, x, y, w = 150) {
  rect(ctx, x, y + 34, w, 7, '#6e4520');
  rect(ctx, x + 8, y + 41, 6, 12, '#54340f');
  rect(ctx, x + w - 14, y + 41, 6, 12, '#54340f');
  const jars = [[16, '#c96a2e'], [44, '#7a8a2e'], [72, '#d9a83f'], [102, '#a83a2a'], [126, '#5d7a9e']];
  for (const [off, col] of jars) {
    if (off > w - 24) continue;
    rect(ctx, x + off, y + 10, 20, 24, col);
    rect(ctx, x + off + 3, y + 4, 14, 7, '#54340f');
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.fillRect(x + off + 3, y + 13, 5, 18);
  }
}

// a kitchen window: through it, the fields the turkey is running for
export function drawWindow(ctx, x, y, w = 128, h = 116) {
  ctx.save();
  ctx.beginPath(); ctx.rect(x + 7, y + 7, w - 14, h - 14); ctx.clip();
  const grad = ctx.createLinearGradient(0, y, 0, y + h);
  grad.addColorStop(0, '#ffe9bb');
  grad.addColorStop(1, '#ffb35c');
  ctx.fillStyle = grad;
  ctx.fillRect(x, y, w, h);
  ellipse(ctx, x + w - 32, y + 30, 13, 13, '#ffda78');
  ctx.fillStyle = '#dd9440';
  ctx.beginPath(); ctx.moveTo(x, y + h);
  for (let sx = 0; sx <= w; sx += 16) ctx.lineTo(x + sx, y + h - 26 + Math.sin(sx * 0.11) * 7);
  ctx.lineTo(x + w, y + h); ctx.closePath(); ctx.fill();
  drawTree(ctx, x + 30, y + h - 8, 0.5);
  ctx.restore();
  ctx.strokeStyle = '#6e4520'; ctx.lineWidth = 7;
  ctx.strokeRect(x + 3, y + 3, w - 6, h - 6);
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(x + w / 2, y + 4); ctx.lineTo(x + w / 2, y + h - 4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 4, y + h / 2); ctx.lineTo(x + w - 4, y + h / 2); ctx.stroke();
  rect(ctx, x - 4, y + h - 2, w + 8, 7, '#54340f');   // sill
}

export function drawUtensilRail(ctx, x, y, w = 170) {
  rect(ctx, x, y, w, 5, '#54340f');
  const tools = ['spoon', 'ladle', 'whisk', 'fork'];
  for (let i = 0; i < 4; i++) {
    const tx = x + 22 + i * (w - 34) / 3;
    line(ctx, tx, y + 5, tx, y + 16, '#55555e', 2);
    if (tools[i] === 'spoon') ellipse(ctx, tx, y + 26, 5.5, 8, '#9aa4ac');
    else if (tools[i] === 'ladle') { line(ctx, tx, y + 16, tx, y + 26, '#9aa4ac', 2.4); ellipse(ctx, tx, y + 31, 6.5, 5, '#9aa4ac'); }
    else if (tools[i] === 'whisk') {
      ctx.strokeStyle = '#9aa4ac'; ctx.lineWidth = 1.4;
      for (const dx of [-4, 0, 4]) { ctx.beginPath(); ctx.moveTo(tx, y + 16); ctx.quadraticCurveTo(tx + dx, y + 26, tx, y + 34); ctx.stroke(); }
    } else {
      ctx.strokeStyle = '#9aa4ac'; ctx.lineWidth = 1.8;
      for (const dx of [-3.4, 0, 3.4]) { ctx.beginPath(); ctx.moveTo(tx + dx, y + 18); ctx.lineTo(tx + dx, y + 30); ctx.stroke(); }
      ctx.beginPath(); ctx.moveTo(tx - 3.4, y + 30); ctx.lineTo(tx + 3.4, y + 30); ctx.stroke();
    }
  }
}

// a rare golden cob: brighter kernels, a warm glow, four-point sparkles
export function drawGoldenCorn(ctx, x, y, time) {
  const glow = ctx.createRadialGradient(x, y, 2, x, y, 30);
  glow.addColorStop(0, 'rgba(255,214,90,0.55)');
  glow.addColorStop(1, 'rgba(255,214,90,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(x - 30, y - 30, 60, 60);
  ctx.save();
  ctx.translate(x, y); ctx.rotate(-0.5);
  ellipse(ctx, 0, 0, 14.5, 7.2, '#ffd94d');
  ctx.fillStyle = '#e8a91f';
  for (const dx of [-8, 0, 8]) for (const dy of [-3.4, 2.4]) ellipse(ctx, dx, dy, 1.8, 1.8, '#e8a91f');
  ctx.fillStyle = '#6d942f';
  ctx.beginPath(); ctx.moveTo(-13, 2); ctx.quadraticCurveTo(-22, 11, -14, 14); ctx.quadraticCurveTo(-9, 6, -9, 1); ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.fillStyle = 'rgba(255,240,180,0.95)';
  for (let i = 0; i < 3; i++) {
    const a = time * 2.2 + i * 2.1;
    const sx = x + Math.cos(a) * 17, sy = y - 8 + Math.sin(a * 1.3) * 9;
    const r = 3.4 + Math.sin(time * 5 + i * 1.9) * 1.2;
    ctx.beginPath();
    ctx.moveTo(sx, sy - r); ctx.lineTo(sx + r * 0.32, sy - r * 0.32); ctx.lineTo(sx + r, sy);
    ctx.lineTo(sx + r * 0.32, sy + r * 0.32); ctx.lineTo(sx, sy + r); ctx.lineTo(sx - r * 0.32, sy + r * 0.32);
    ctx.lineTo(sx - r, sy); ctx.lineTo(sx - r * 0.32, sy - r * 0.32);
    ctx.closePath(); ctx.fill();
  }
}

// chimney smoke for a kitchen oven: soft puffs rising and drifting right,
// a pure function of time so screenshot scenes stay deterministic
export function drawOvenSmoke(ctx, x, topY, time, phase = 0) {
  for (let i = 0; i < 4; i++) {
    const f = ((time * 0.32 + phase + i * 0.25) % 1 + 1) % 1;
    const sx = x + f * 26 + Math.sin(f * 9 + phase * 7) * 5;
    const sy = topY - 6 - f * 64;
    ctx.fillStyle = `rgba(235,230,224,${0.34 * (1 - f)})`;
    ctx.beginPath(); ctx.arc(sx, sy, 5 + f * 11, 0, Math.PI * 2); ctx.fill();
  }
}
