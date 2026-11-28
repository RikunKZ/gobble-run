// Gobble Run — tuning constants and the stage table.
// Distances are metres; the world is laid out in pixels at PPM px per metre.

export const VIEW_W = 1280;
export const VIEW_H = 720;
export const GROUND_Y = 622;          // screen y of the ground line
export const PPM = 40;                // pixels per metre
export const TRACK_METERS = 900;      // the Freedom Gate stands at 900 m

export const GRAVITY = 1250;          // px / s^2
export const TURKEY = {
  width: 46,
  height: 56,
  duckHeight: 34,
  maxSpeed: 440,                      // px/s  (11 m/s)
  dashSpeed: 680,                     // px/s while dashing
  accel: 1500,
  jumpVel: 500,
  coyote: 0.09,
};

// Dash: hold Shift, or double-tap →, for a burst of speed. It drains the
// stamina bar; the bar refills while the turkey is not dashing.
export const STAMINA = {
  max: 100,
  drainPerSec: 52,                    // a full bar buys about two seconds of dash
  regenPerSec: 24,
  tapCost: 14,                        // minimum stamina to start a double-tap burst
  tapBurst: 0.45,                     // seconds of dash a double-tap grants
};

export const LUNGE = {
  range: 4.4 * PPM,                   // the farmer lunges when this close
  windup: 0.45,                       // seconds of crouched telegraph ("!")
  burst: 0.38,                        // seconds of lunge speed
  speed: 800,                         // px/s during the lunge
  cooldown: 2.8,                      // seconds before he can lunge again
};

export const FARMER = {
  width: 44,
  height: 96,
  baseSpeed: 415,                     // px/s, a shade under the turkey's top speed
  catchUpSpeed: 500,                  // when far behind
  closeSpeed: 380,                    // when close, so a narrow escape stays fair
  stageBonus: 14,                     // extra px/s per stage reached
  walkSpeed: 180,
  grabRange: 34,
};

export const LIVES = 3;
export const INVULN_SECONDS = 2;
export const CORN_SCORE = 25;
export const GOLDEN_SCORE = 150;
export const CLOSE_SCORE = 50;
export const CLOSE_FARMER_GAP = 15 * PPM;  // near-miss counts when farmer is this close

export const STAGES = [
  {
    id: 'farm', name: 'Stage 1 · Farmyard', from: 0, to: 300,
    sky: ['#ffe9bb', '#ffd08a'], hill: '#e8a860', far: '#d98e4a', ground: '#9c6b34', groundDark: '#7d5225', strip: '#b57f3e',
  },
  {
    id: 'fields', name: 'Stage 2 · The Fields', from: 300, to: 600,
    sky: ['#ffdf9e', '#ffb35c'], hill: '#dd9440', far: '#c97e33', ground: '#8a5a28', groundDark: '#6e4520', strip: '#a06a2e',
  },
  {
    id: 'kitchen', name: 'Stage 3 · The Kitchen', from: 600, to: 900,
    sky: ['#f7e3c2', '#eec27f'], hill: '#caa06a', far: '#b78d55', ground: '#7a4b26', groundDark: '#5f3a1e', strip: '#96622f',
  },
];

export function stageAt(meters) {
  for (const s of STAGES) if (meters >= s.from && meters < s.to) return s;
  return STAGES[STAGES.length - 1];
}
