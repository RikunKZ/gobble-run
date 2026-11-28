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

  // tail fan: five feathers fanned up behind the body
  for (let i = -2; i <= 2; i++) {
    ctx.save();
    ctx.translate(-17, -36);
    ctx.rotate(-1.02 + i * 0.23);
    ellipse(ctx, -12, 0, 16, 6.5, i % 2 ? '#96622c' : '#7c4a21');
    ellipse(ctx, -22, 0, 5, 5.5, '#d9a83f');
    ctx.restore();
  }

  // body and breast
  ellipse(ctx, 0, -30, 27, 20, '#7c4a21');
  ellipse(ctx, 10, -28, 16, 15, '#96622c');

  // wing (flaps hard when airborne)
  const flap = air ? Math.sin(phase * 3) * 0.55 - 0.3 : Math.sin(phase) * 0.12;
  ctx.save();
  ctx.translate(-2, -34); ctx.rotate(flap);
  ellipse(ctx, -4, 4, 15, 8, '#5f3a1a');
  ctx.restore();

  // neck and head, with snood and beak
  line(ctx, 18, -40, 26, -52, '#8fb4c7', 7);
  ellipse(ctx, 29, -56, 10, 9, '#8fb4c7');
  ctx.fillStyle = '#e2483a';               // snood draped over the beak
  ctx.beginPath(); ctx.ellipse(35, -50, 3.4, 7, 0.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f2a03c';               // beak
  ctx.beginPath(); ctx.moveTo(36, -58); ctx.lineTo(47, -54); ctx.lineTo(36, -51); ctx.closePath(); ctx.fill();
  ellipse(ctx, 31, -58, 2.1, 2.1, '#1c1410'); // eye
  ctx.restore();
}

// ---------------------------------------------------------------- the farmer
export function drawFarmer(ctx, x, y, o = {}) {
  const phase = o.phase ?? 0;
  const facing = o.facing ?? 1;
  const run = o.run ?? true;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(facing, 1);

  // legs in blue overalls, black boots, alternating stride
  const swing = run ? Math.sin(phase) * 13 : 0;
  for (const s of [1, -1]) {
    const hipX = s * 6, footX = hipX + swing * s, footY = run ? -Math.abs(Math.cos(phase)) * 4 * (s > 0 ? 1 : 0.4) : 0;
    line(ctx, hipX, -46, footX, footY - 8, '#33549e', 10);
    rect(ctx, footX - 3, footY - 8, 15, 8, '#2b2119');
  }
  // torso: overalls bib over a red plaid shirt
  rect(ctx, -15, -88, 30, 44, '#33549e');
  rect(ctx, -19, -92, 38, 20, '#b03a2e');
  ctx.strokeStyle = 'rgba(70,16,10,0.55)'; ctx.lineWidth = 2;
  for (const gx of [-10, 0, 10]) { ctx.beginPath(); ctx.moveTo(gx, -92); ctx.lineTo(gx, -72); ctx.stroke(); }
  ctx.beginPath(); ctx.moveTo(-19, -82); ctx.lineTo(19, -82); ctx.stroke();
  rect(ctx, -4, -88, 8, 10, '#d9a83f');    // buckle

  // back arm swings; front arm holds the big carving fork up
  const armSwing = run ? Math.sin(phase) * 10 : 3;
  line(ctx, -14, -84, -20 - armSwing * 0.4, -58 + armSwing * 0.3, '#b03a2e', 8);
  line(ctx, 14, -84, 26, -64, '#b03a2e', 8);
  line(ctx, 26, -64, 40, -88, '#8a6a42', 4);            // fork handle
  ctx.strokeStyle = '#cfd6dd'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(40, -88); ctx.lineTo(52, -100); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(44, -84); ctx.lineTo(56, -96); ctx.stroke();

  // head and straw hat
  ellipse(ctx, 2, -102, 11, 12, '#e8b08a');
  ellipse(ctx, 10, -100, 3, 2.4, '#d99a6c');            // nose
  ellipse(ctx, 6, -104, 1.8, 1.8, '#1c1410');           // eye
  ellipse(ctx, 0, -112, 20, 5, '#d9a94f');              // brim
  ellipse(ctx, 0, -117, 11, 7, '#e3b959');              // crown

  if (o.confused) { // the "?" of a farmer who has lost the trail
    ctx.scale(facing, 1);
    ctx.fillStyle = '#fff7e0';
    ctx.beginPath(); ctx.ellipse(16, -136, 13, 12, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#8a4a16';
    ctx.font = 'bold 17px Georgia, serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('?', 16, -135);
  }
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
