// Gobble Run — the farmer: chases, searches haystacks, grabs.
// States: chase -> (turkey hides) -> search -> look -> walkpast -> gone ->
// return (re-enters from behind). If the turkey shows itself while he is
// searching nearby, it is SPOTTED and the chase is back on.

import { FARMER, PPM, TURKEY } from './config.js';

export class Farmer {
  constructor() {
    this.x = -14 * PPM;
    this.vx = 0;
    this.state = 'chase';
    this.phase = 0;          // run cycle
    this.facing = 1;
    this.lastSeenX = 0;
    this.unseenT = 0;        // how long the turkey has been out of sight
    this.stateT = 0;         // time in the current state
    this.stunT = 0;
    this.windedT = 0;        // slower for a while after losing the trail
    this.events = [];        // 'spotted' etc., drained by the game each frame
  }

  reset(turkeyX) {
    this.x = turkeyX - 14 * PPM;
    this.vx = 0;
    this.state = 'chase';
    this.unseenT = 0;
    this.stateT = 0;
    this.stunT = 0;
    this.windedT = 0;
    this.events = [];
  }

  knockBack() {
    this.x -= 5 * PPM;
    this.stunT = 0.9;
    if (this.state !== 'chase') this.state = 'chase';
  }

  get confused() { return this.state === 'look'; }

  update(dt, turkey, stageIndex) {
    this.stateT += dt;
    if (this.stunT > 0) this.stunT -= dt;
    if (this.windedT > 0) this.windedT -= dt;
    const gap = turkey.x - this.x;               // > 0: farmer behind
    const seesTurkey = !turkey.hidden;
    if (seesTurkey) { this.lastSeenX = turkey.x; this.unseenT = 0; }
    else this.unseenT += dt;

    let target = 0;
    switch (this.state) {
      case 'chase': {
        if (turkey.hidden && this.unseenT > 0.45) {
          this.state = 'search'; this.stateT = 0;
          break;
        }
        const bonus = stageIndex * FARMER.stageBonus;
        if (gap > 20 * PPM) target = FARMER.catchUpSpeed + bonus;
        else if (gap > 8 * PPM) target = FARMER.baseSpeed + bonus;
        else target = FARMER.closeSpeed + bonus * 0.5;
        if (this.windedT > 0) target *= 0.82;
        if (turkey.boostT > 0) target = Math.max(target, TURKEY.maxSpeed * 0.98);
        this.facing = 1;
        break;
      }
      case 'search': { // run to where the turkey was last seen
        const d = this.lastSeenX - this.x;
        if (Math.abs(d) < 14) { this.state = 'look'; this.stateT = 0; target = 0; }
        else { target = Math.sign(d) * FARMER.catchUpSpeed * 0.9; this.facing = Math.sign(d); }
        if (seesTurkey && Math.abs(gap) < 17 * PPM) this.spotted();
        break;
      }
      case 'look': { // pause, scan left and right, "?" overhead
        target = 0;
        this.facing = Math.sin(this.stateT * 2.4) > 0 ? 1 : -1;
        if (seesTurkey && Math.abs(gap) < 17 * PPM) this.spotted();
        else if (this.stateT > 2) { this.state = 'walkpast'; this.stateT = 0; }
        break;
      }
      case 'walkpast': { // stroll on past the haystack, none the wiser
        target = FARMER.walkSpeed;
        this.facing = 1;
        if (seesTurkey && gap < -2 * PPM && gap > -13 * PPM && turkey.vx > 60) this.spotted();
        if (this.stateT > 3.2 || gap < -13 * PPM) { this.state = 'gone'; this.stateT = 0; }
        break;
      }
      case 'gone': { // lost the trail entirely; he will circle back later
        target = FARMER.walkSpeed * 1.4;
        this.facing = 1;
        if (this.stateT > 2.4) {
          this.x = turkey.x - 21 * PPM;
          this.state = 'return'; this.stateT = 0;
          this.windedT = 2.2;
        }
        break;
      }
      case 'return': {
        target = FARMER.baseSpeed * 0.9;
        this.facing = 1;
        if (this.stateT > 1.2) { this.state = 'chase'; this.stateT = 0; }
        if (turkey.hidden) { this.state = 'search'; this.stateT = 0; }
        break;
      }
    }

    if (this.stunT > 0) target = 0;
    const accel = target > this.vx ? 620 : 1400;
    this.vx += Math.sign(target - this.vx) * Math.min(Math.abs(target - this.vx), accel * dt);
    this.x += this.vx * dt;
    if (this.x < -20 * PPM) this.x = -20 * PPM;
    this.phase += Math.abs(this.vx) * dt * 0.045;

    // the grab: contact with a turkey that is not hidden away
    if (this.state === 'chase' || this.state === 'return') {
      if (Math.abs(gap) < FARMER.grabRange && turkey.y < 42 && !turkey.hidden && turkey.invulnT <= 0) {
        this.events.push('grab');
      }
    }
  }

  spotted() {
    if (this.state !== 'chase') {
      this.state = 'chase';
      this.stateT = 0;
      this.events.push('spotted');
    }
  }
}
