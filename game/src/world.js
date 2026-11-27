// Simulation: player, farmer/dog AI, hazards, pickups, decoys, collisions.
// No rendering here. Everything is deterministic given the level seed and
// the player's inputs: patrols, knife drops and crate placement all come
// from the seeded RNG, never Math.random.
import { LEVELS, PLAYER, FARMER, DOG, KNIFE, OVEN, DECOY, DINNER_SECONDS } from './config.js';
import { mulberry32, range } from './random.js';

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const angleTo = (a, b) => Math.atan2(b.y - a.y, b.x - a.x);
const normAngle = (a) => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };

function circleRect(cx, cy, r, rect) {
  const nx = clamp(cx, rect.x, rect.x + rect.w), ny = clamp(cy, rect.y, rect.y + rect.h);
  return Math.hypot(cx - nx, cy - ny) < r;
}
function losBlocked(x1, y1, x2, y2, solids) {
  for (const s of solids) {
    // sample the segment; cheap and good enough for vision checks
    for (let t = 0; t <= 1; t += 0.1) {
      const x = x1 + (x2 - x1) * t, y = y1 + (y2 - y1) * t;
      if (x > s.x && x < s.x + s.w && y > s.y && y < s.y + s.h) return true;
    }
  }
  return false;
}

export class World {
  constructor(levelIndex) {
    this.levelIndex = levelIndex;
    this.def = LEVELS[levelIndex];
    this.rng = mulberry32(this.def.seed * 1000 + 7);
    this.time = 0; this.dinnerLeft = DINNER_SECONDS;
    this.score = 0; this.cornEaten = 0; this.feathers = 0;
    this.lives = 3; this.decoys = DECOY.start; this.hasKey = false;
    this.message = ''; this.messageT = 0; this.levelDone = false; this.caughtBy = '';
    this.particles = []; this.floating = [];
    // crates: deterministic interior obstacles, never on start/exit/corn
    this.solids = [...this.def.ovens.map((o) => ({ ...o }))];
    const crates = levelIndex === 0 ? 2 : levelIndex === 4 ? 3 : 4;
    for (let i = 0; i < crates; i++) {
      const w = range(this.rng, 60, 110), h = range(this.rng, 50, 80);
      const x = range(this.rng, 140, 1140 - w), y = range(this.rng, 140, 560 - h);
      if (Math.hypot(x - this.def.start.x, y - this.def.start.y) < 160) continue;
      if (Math.hypot(x - this.def.exit.x, y - this.def.exit.y) < 180) continue;
      this.solids.push({ x, y, w, h, crate: true });
    }
    this.player = {
      x: this.def.start.x, y: this.def.start.y, vx: 0, vy: 0,
      facing: 1, waddle: 0, dashT: 0, dashCd: 0, stamina: PLAYER.staminaMax,
      invuln: 0, hidden: false, moving: false, sneaking: false,
    };
    this.farmers = this.def.farmers.map((f) => ({
      x: f.x, y: f.y, wp: 0, waypoints: f.waypoints, fast: !!f.fast,
      state: 'patrol', stateT: 0, face: 0, loseT: 0, investigate: null, speedMul: f.fast ? 1.18 : 1,
    }));
    this.dogs = this.def.dogs.map((d) => ({
      x: d.x, y: d.y, wp: 0, waypoints: d.waypoints, state: 'patrol', face: 0, loseT: 0,
    }));
    this.corn = this.def.corn.map(([x, y]) => ({ x, y, taken: false, bob: this.rng() * 6 }));
    this.featherItems = this.def.feathers.map(([x, y]) => ({ x, y, taken: false }));
    this.wishItems = this.def.wishbones.map(([x, y]) => ({ x, y, taken: false }));
    this.keyItem = this.def.key ? { x: this.def.key.x, y: this.def.key.y, taken: false } : null;
    this.knives = []; this.knifeT = 1.2;
    this.spinners = this.def.spinners.map((s) => ({ ...s, angle: this.rng() * 6.28, spin: 1.6 + this.rng() }));
    this.decoyItems = [];
    this.alert = 0; // 0 calm, 1 suspicious, 2 chase — highest across enemies
    this.distance = 0;
  }

  say(text, seconds = 2.4) { this.message = text; this.messageT = seconds; }
  addScore(n, x, y, label) { this.score += n; if (x !== undefined) this.floating.push({ x, y, text: label || `+${n}`, t: 1.1 }); }
  burst(x, y, color, n = 10) { for (let i = 0; i < n; i++) this.particles.push({ x, y, vx: range(this.rng, -90, 90), vy: range(this.rng, -120, -20), t: range(this.rng, 0.4, 0.9), color }); }

  canSee(e, rangeV, angleV) {
    const p = this.player;
    if (p.hidden || p.invuln > 1.4) return false;
    if (p.sneaking) rangeV *= 0.6; // sneaking shrinks the farmer's vision
    const d = dist(e, p); if (d > rangeV) return false;
    const a = Math.abs(normAngle(angleTo(e, p) - e.face));
    if (a > angleV) return false;
    if (losBlocked(e.x, e.y, p.x, p.y, this.solids)) return false;
    return true;
  }
  hearRadius(e) { return this.player.sneaking ? FARMER.hearSneak : FARMER.hearRun; }

  update(dt, input, sfx) {
    if (this.levelDone || this.lives <= 0) return;
    this.time += dt; this.dinnerLeft -= dt;
    if (this.dinnerLeft <= 0) { this.lives = 0; this.caughtBy = 'Thanksgiving dinner was served on time.'; return; }
    if (this.messageT > 0) this.messageT -= dt;
    const p = this.player;
    if (p.invuln > 0) p.invuln -= dt;
    if (p.dashCd > 0) p.dashCd -= dt;
    p.stamina = clamp(p.stamina + PLAYER.staminaRegen * dt, 0, PLAYER.staminaMax);

    // --- player movement ---
    const ax = input.axis(); p.sneaking = input.sneak();
    p.moving = !!(ax.x || ax.y);
    if (p.dashT > 0) p.dashT -= dt;
    if (input.was(' ') && p.dashCd <= 0 && p.stamina >= PLAYER.staminaDash && p.moving) {
      p.dashT = PLAYER.dashTime; p.dashCd = PLAYER.dashCooldown; p.stamina -= PLAYER.staminaDash;
      sfx.dash(); this.burst(p.x, p.y, '#e8a33c', 8);
    }
    const speed = p.dashT > 0 ? PLAYER.dashSpeed : p.sneaking ? PLAYER.sneakSpeed : PLAYER.speed;
    const nx = p.x + ax.x * speed * dt, ny = p.y + ax.y * speed * dt;
    p.x = clamp(nx, 30, 1250); p.y = clamp(ny, 90, 690);
    if (ax.x) p.facing = ax.x > 0 ? 1 : -1;
    if (p.moving) { p.waddle += dt * (p.sneaking ? 6 : 11); this.distance += speed * dt; }
    for (const s of this.solids) {
      if (circleRect(p.x, p.y, PLAYER.radius, s)) {
        // push out along the smallest penetration axis
        const dx = p.x - clamp(p.x, s.x, s.x + s.w), dy = p.y - clamp(p.y, s.y, s.y + s.h);
        if (Math.abs(dx) > Math.abs(dy)) p.x += dx > 0 ? PLAYER.radius - Math.abs(dx) + 0.5 : -(PLAYER.radius - Math.abs(dx) + 0.5);
        else p.y += dy > 0 ? PLAYER.radius - Math.abs(dy) + 0.5 : -(PLAYER.radius - Math.abs(dy) + 0.5);
      }
    }
    // hiding in a haystack
    p.hidden = this.def.haystacks.some((h) => Math.hypot(p.x - h.x, p.y - h.y) < h.r * 0.75) && !p.moving;

    // --- decoy toss ---
    if (input.was('q') && this.decoys > 0) {
      this.decoys--; sfx.decoy();
      const tx = clamp(p.x + (input.mouse.x ? (input.mouse.x - 640) * 0.4 : p.facing * 160), 60, 1220);
      const ty = clamp(p.y + (input.mouse.y ? (input.mouse.y - 360) * 0.4 : 0), 120, 660);
      this.decoyItems.push({ x: tx, y: ty, t: DECOY.life });
      this.say('Corn decoy tossed — the farmer goes to investigate!');
    }
    if (input.was('e')) { sfx.gobble(); this.burst(p.x, p.y - 20, '#ffffff', 6); for (const f of this.farmers) if (dist(f, p) < 420) { f.investigate = { x: p.x, y: p.y }; f.state = 'suspicious'; f.stateT = 0; } }

    // --- pickups ---
    for (const c of this.corn) if (!c.taken && dist(p, c) < 34) { c.taken = true; this.cornEaten++; this.addScore(10, c.x, c.y); sfx.pickup(); this.burst(c.x, c.y, '#f2c94c', 6); }
    for (const f of this.featherItems) if (!f.taken && dist(p, f) < 34) { f.taken = true; this.feathers++; this.addScore(50, f.x, f.y, '+50 feather'); p.stamina = PLAYER.staminaMax; sfx.feather(); }
    for (const w of this.wishItems) if (!w.taken && dist(p, w) < 34) { w.taken = true; this.lives = Math.min(5, this.lives + 1); this.addScore(30, w.x, w.y, '+1 life'); sfx.pickup(); this.say('Wishbone! +1 life.'); }
    if (this.keyItem && !this.keyItem.taken && dist(p, this.keyItem) < 34) { this.keyItem.taken = true; this.hasKey = true; this.addScore(25, this.keyItem.x, this.keyItem.y, 'Key!'); sfx.feather(); this.say('Brass key found — the gate is open!'); }

    // --- exit ---
    const ex = this.def.exit;
    if (p.x > ex.x - 10 && p.x < ex.x + ex.w + 10 && p.y > ex.y - 10 && p.y < ex.y + ex.h + 10) {
      if (this.cornEaten < this.def.cornNeeded) this.say(`Need ${this.def.cornNeeded - this.cornEaten} more corn before the gate opens.`, 1.2);
      else if (this.def.needKey && !this.hasKey) this.say('The gate is locked — find the brass key!', 1.2);
      else { this.levelDone = true; this.addScore(100 + Math.round(this.dinnerLeft), p.x, p.y, 'Escaped!'); sfx.level(); }
    }

    // --- farmers ---
    let topAlert = 0;
    for (const f of this.farmers) this.updateFarmer(f, dt, sfx, (a) => { topAlert = Math.max(topAlert, a); });
    for (const d of this.dogs) this.updateDog(d, dt, sfx, (a) => { topAlert = Math.max(topAlert, a); });
    this.alert = topAlert;

    // --- falling knives ---
    this.knifeT -= dt;
    if (this.knifeT <= 0 && this.def.knives.length) {
      this.knifeT = KNIFE.interval * (0.8 + this.rng() * 0.5);
      const src = this.def.knives[Math.floor(this.rng() * this.def.knives.length)];
      this.knives.push({ x: clamp(p.x + range(this.rng, -160, 160), 60, 1220), y: -30, vy: KNIFE.fallSpeed + this.levelIndex * 22, rot: range(this.rng, -0.4, 0.4) });
    }
    for (const k of this.knives) { k.y += k.vy * dt; k.rot += dt * 0.6; if (Math.abs(k.x - p.x) < 26 && Math.abs(k.y - p.y) < 34 && p.invuln <= 0) this.hurt('A falling carving knife!', sfx, k); }
    this.knives = this.knives.filter((k) => k.y < 760);
    // --- spinning knives ---
    for (const s of this.spinners) {
      s.angle += s.spin * dt;
      const bx = s.x + Math.cos(s.angle) * 52, by = s.y + Math.sin(s.angle) * 52;
      if (Math.hypot(bx - p.x, by - p.y) < 34 && p.invuln <= 0) this.hurt('A spinning carving knife!', sfx, s);
    }
    // --- oven heat ---
    for (const o of this.def.ovens) {
      const near = p.x > o.x - 42 && p.x < o.x + o.w + 42 && p.y > o.y - 42 && p.y < o.y + o.h + 42;
      if (near && p.invuln <= 0) {
        this.ovenT = (this.ovenT || 0) + dt;
        if (this.ovenT > 0.7) { this.ovenT = 0; this.hurt('The oven is roasting hot!', sfx, o); }
      } else this.ovenT = 0;
    }
    // --- decoys expire, farmer investigates them ---
    for (const d of this.decoyItems) d.t -= dt;
    this.decoyItems = this.decoyItems.filter((d) => d.t > 0);
    // --- particles / floating text ---
    for (const pt of this.particles) { pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.vy += 160 * dt; pt.t -= dt; }
    this.particles = this.particles.filter((pt) => pt.t > 0);
    for (const fl of this.floating) fl.t -= dt;
    this.floating = this.floating.filter((fl) => fl.t > 0);
  }

  hurt(text, sfx, src) {
    const p = this.player;
    this.lives--; p.invuln = PLAYER.invulnerable; sfx.hurt();
    this.burst(p.x, p.y, '#e5534b', 12); this.say(text, 2);
    if (this.lives <= 0) this.caughtBy = text + ' Tom did not make it to the Pardon Gate.';
  }

  updateFarmer(f, dt, sfx, setAlert) {
    const p = this.player;
    const seen = this.canSee(f, FARMER.visionRange, FARMER.visionAngle);
    const heard = !p.hidden && p.moving && !p.sneaking && dist(f, p) < this.hearRadius(f);
    const decoy = this.decoyItems.find((d) => dist(f, d) < DECOY.lureRadius);
    if (seen || heard) { if (f.state !== 'chase') sfx.alarm(); f.state = 'chase'; f.loseT = 0; }
    else if (decoy && f.state !== 'chase') { f.state = 'suspicious'; f.investigate = { x: decoy.x, y: decoy.y }; }
    else if (f.investigate && f.state === 'suspicious' && dist(f, f.investigate) < 30) { f.investigate = null; f.state = 'search'; f.stateT = 0; }

    let speed = FARMER.patrolSpeed * f.speedMul, target = null;
    if (f.state === 'chase') {
      setAlert(2); speed = FARMER.chaseSpeed * f.speedMul;
      // A hidden player is not tracked: the farmer goes to the last place
      // he actually saw or heard Tom, and cannot lunge at a hidden bird.
      if (seen || heard) f.lastKnown = { x: p.x, y: p.y };
      target = (seen || heard) ? p : (f.lastKnown || p);
      f.chaseT = (f.chaseT || 0) + dt;
      if (f.chaseT > 5) { f.state = 'search'; f.stateT = 0; f.loseT = 0; f.chaseT = 0; }
      if (!seen && !heard) { f.loseT += dt; if (f.loseT > FARMER.loseSight) { f.state = 'search'; f.stateT = 0; f.loseT = 0; f.chaseT = 0; } }
      if ((seen || heard) && dist(f, p) < FARMER.lungeRange && p.invuln <= 0) { this.hurt('The farmer caught Tom by the tail feathers!', sfx, f); if (this.lives <= 0) sfx.lose(); return; }
    } else if (f.state === 'suspicious') {
      setAlert(1); speed = FARMER.suspiciousSpeed * f.speedMul; target = f.investigate || p;
    } else if (f.state === 'search') {
      // Walk back to the patrol route, away from the hiding spot, so a
      // hidden turkey gets a real chance to slip away.
      setAlert(1); speed = FARMER.patrolSpeed * f.speedMul; f.stateT += dt;
      const wp = f.waypoints[f.wp]; target = { x: wp[0], y: wp[1] };
      if (dist(f, target) < 20 || f.stateT > FARMER.searchTime) { f.state = 'patrol'; f.stateT = 0; }
    } else {
      const wp = f.waypoints[f.wp]; target = { x: wp[0], y: wp[1] };
      if (dist(f, target) < 14) f.wp = (f.wp + 1) % f.waypoints.length;
    }
    if (target) {
      const a = angleTo(f, target); f.face = a;
      f.x += Math.cos(a) * speed * dt; f.y += Math.sin(a) * speed * dt;
      f.x = clamp(f.x, 40, 1240); f.y = clamp(f.y, 110, 690);
    }
  }

  updateDog(d, dt, sfx, setAlert) {
    const p = this.player;
    const seen = this.canSee(d, DOG.visionRange, DOG.visionAngle);
    if (seen) { if (d.state !== 'chase') sfx.alarm(); d.state = 'chase'; d.loseT = 0; setAlert(2); }
    let speed = DOG.patrolSpeed, target = null;
    if (d.state === 'chase') {
      speed = DOG.chaseSpeed; target = p;
      if (!seen) { d.loseT += dt; if (d.loseT > 2) d.state = 'patrol'; }
      if (seen && dist(d, p) < DOG.lungeRange && p.invuln <= 0) { this.hurt('The farm dog pinned Tom down!', sfx, d); if (this.lives <= 0) sfx.lose(); return; }
      // barking pulls the farmers in
      for (const f of this.farmers) if (dist(f, d) < DOG.barkRange && f.state === 'patrol') { f.state = 'suspicious'; f.investigate = { x: p.x, y: p.y }; }
    } else {
      const wp = d.waypoints[d.wp]; target = { x: wp[0], y: wp[1] };
      if (dist(d, target) < 14) d.wp = (d.wp + 1) % d.waypoints.length;
    }
    if (target) {
      const a = angleTo(d, target); d.face = a;
      d.x += Math.cos(a) * speed * dt; d.y += Math.sin(a) * speed * dt;
    }
  }
}
export { DINNER_SECONDS };
