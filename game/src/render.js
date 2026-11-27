// All drawing: zones, turkey, farmers, dog, hazards, pickups, HUD, minimap,
// title and end screens. Canvas 2D only, no images, no network.
import { FIELD, PALETTE, FONT, DINNER_SECONDS } from './config.js';

export function drawWorld(ctx, world) {
  const def = world.def;
  // sky + ground
  const sky = ctx.createLinearGradient(0, 0, 0, 720);
  sky.addColorStop(0, def.sky); sky.addColorStop(0.55, def.ground); sky.addColorStop(1, def.ground);
  ctx.fillStyle = sky; ctx.fillRect(0, 0, 1280, 720);
  // ground texture: grass tufts / floor boards by zone
  ctx.fillStyle = def.grass; ctx.globalAlpha = 0.5;
  for (let i = 0; i < 46; i++) {
    const x = (i * 173) % 1280, y = 120 + ((i * 97) % 560);
    ctx.fillRect(x, y, 26, 5);
  }
  ctx.globalAlpha = 1;
  // fence top + bottom
  ctx.fillStyle = '#6b4a26';
  ctx.fillRect(0, 84, 1280, 10); ctx.fillRect(0, 700, 1280, 10);
  for (let x = 20; x < 1280; x += 90) { ctx.fillRect(x, 78, 8, 22); ctx.fillRect(x, 694, 8, 22); }
  // crates / solids
  for (const s of world.solids) {
    if (s.crate) { ctx.fillStyle = '#8a6b3f'; ctx.fillRect(s.x, s.y, s.w, s.h); ctx.strokeStyle = '#5d4630'; ctx.lineWidth = 3; ctx.strokeRect(s.x, s.y, s.w, s.h); ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(s.x + s.w, s.y + s.h); ctx.moveTo(s.x + s.w, s.y); ctx.lineTo(s.x, s.y + s.h); ctx.stroke(); }
  }
  // ovens with glow + heat shimmer ring
  for (const o of def.ovens) {
    ctx.fillStyle = PALETTE.oven; ctx.fillRect(o.x, o.y, o.w, o.h);
    ctx.fillStyle = PALETTE.ovenGlow; ctx.fillRect(o.x + 18, o.y + 22, o.w - 36, o.h - 44);
    ctx.strokeStyle = 'rgba(255,122,42,0.55)'; ctx.lineWidth = 6; ctx.strokeRect(o.x - 30, o.y - 30, o.w + 60, o.h + 60);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 15px ' + FONT; ctx.fillText('OVEN — HOT!', o.x + 22, o.y + o.h + 20);
  }
  // haystacks (hide spots)
  for (const h of def.haystacks) {
    ctx.fillStyle = '#d9a441'; ctx.beginPath(); ctx.arc(h.x, h.y, h.r, Math.PI, 0); ctx.fill();
    ctx.strokeStyle = '#a87c22'; ctx.lineWidth = 3;
    for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(h.x + i * 14, h.y - h.r + 8); ctx.lineTo(h.x + i * 18, h.y - 6); ctx.stroke(); }
    ctx.fillStyle = '#fff'; ctx.font = 'bold 13px ' + FONT; ctx.fillText('HIDE', h.x - 18, h.y + 22);
  }
  // exit gate
  const ex = def.exit;
  ctx.fillStyle = world.cornEaten >= def.cornNeeded && (!def.needKey || world.hasKey) ? '#7fae4e' : '#8a8a8a';
  ctx.fillRect(ex.x, ex.y, ex.w, ex.h);
  ctx.fillStyle = '#2e4a2e'; ctx.font = 'bold 16px ' + FONT;
  ctx.fillText(def.id === 5 ? 'PARDON' : 'EXIT', ex.x + 4, ex.y + ex.h / 2 - 4);
  ctx.fillText('GATE', ex.x + 12, ex.y + ex.h / 2 + 16);
  // pickups
  for (const c of world.corn) if (!c.taken) drawCorn(ctx, c.x, c.y + Math.sin(world.time * 3 + c.bob) * 3);
  for (const f of world.featherItems) if (!f.taken) drawFeather(ctx, f.x, f.y);
  for (const w of world.wishItems) if (!w.taken) drawWishbone(ctx, w.x, w.y);
  if (world.keyItem && !world.keyItem.taken) drawKey(ctx, world.keyItem.x, world.keyItem.y);
  // decoys
  for (const d of world.decoyItems) { drawCorn(ctx, d.x, d.y); ctx.fillStyle = '#fff'; ctx.font = 'bold 12px ' + FONT; ctx.fillText('decoy', d.x - 18, d.y - 22); }
  // spinning knives
  for (const s of world.spinners) {
    ctx.strokeStyle = '#c9ced6'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.stroke();
    const bx = s.x + Math.cos(s.angle) * 52, by = s.y + Math.sin(s.angle) * 52;
    drawKnife(ctx, bx, by, s.angle);
  }
  // falling knives
  for (const k of world.knives) drawKnife(ctx, k.x, k.y, k.rot);
  // farmers + vision cones, then dog, then turkey on top
  for (const f of world.farmers) drawFarmer(ctx, f);
  for (const d of world.dogs) drawDog(ctx, d);
  drawTurkey(ctx, world.player, world.time);
  // particles + floating score text
  for (const pt of world.particles) { ctx.globalAlpha = Math.max(0, pt.t); ctx.fillStyle = pt.color; ctx.fillRect(pt.x - 3, pt.y - 3, 6, 6); }
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#fff'; ctx.font = 'bold 16px ' + FONT;
  for (const fl of world.floating) { ctx.globalAlpha = Math.max(0, fl.t); ctx.fillText(fl.text, fl.x - 14, fl.y - 24); }
  ctx.globalAlpha = 1;
  drawHud(ctx, world);
}

function drawCorn(ctx, x, y) {
  ctx.fillStyle = PALETTE.corn; ctx.beginPath(); ctx.ellipse(x, y, 13, 8, 0.5, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#a87c22'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x - 8, y - 4); ctx.lineTo(x + 8, y + 4); ctx.stroke();
  ctx.fillStyle = '#7fae4e'; ctx.fillRect(x - 14, y + 2, 8, 4);
}
function drawFeather(ctx, x, y) {
  ctx.fillStyle = PALETTE.feather; ctx.beginPath(); ctx.ellipse(x, y, 7, 16, 0.4, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#a87c22'; ctx.beginPath(); ctx.moveTo(x, y - 14); ctx.lineTo(x + 4, y + 16); ctx.stroke();
}
function drawWishbone(ctx, x, y) {
  ctx.strokeStyle = '#f4efe4'; ctx.lineWidth = 5; ctx.beginPath();
  ctx.moveTo(x - 12, y - 10); ctx.lineTo(x, y + 10); ctx.lineTo(x + 12, y - 10); ctx.stroke();
}
function drawKey(ctx, x, y) {
  ctx.strokeStyle = '#ffd94d'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(x, y, 9, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 8, y + 6); ctx.lineTo(x + 20, y + 16); ctx.stroke();
}
function drawKnife(ctx, x, y, rot) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
  ctx.fillStyle = PALETTE.knife; ctx.beginPath(); ctx.moveTo(0, -18); ctx.lineTo(10, 6); ctx.lineTo(0, 14); ctx.lineTo(-10, 6); ctx.closePath(); ctx.fill();
  ctx.fillStyle = PALETTE.knifeHandle; ctx.fillRect(-4, 12, 8, 12);
  ctx.restore();
}
function drawFarmer(ctx, f) {
  // vision cone
  const col = f.state === 'chase' ? 'rgba(229,83,75,0.28)' : f.state === 'patrol' ? 'rgba(242,163,60,0.16)' : 'rgba(242,163,60,0.26)';
  ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(f.x, f.y);
  ctx.arc(f.x, f.y, 260, f.face - 0.62, f.face + 0.62); ctx.closePath(); ctx.fill();
  // body
  ctx.fillStyle = PALETTE.farmer; ctx.fillRect(f.x - 16, f.y - 8, 32, 40);
  ctx.fillStyle = PALETTE.farmerSkin; ctx.beginPath(); ctx.arc(f.x, f.y - 18, 13, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = PALETTE.farmerHat; ctx.fillRect(f.x - 18, f.y - 30, 36, 7); ctx.fillRect(f.x - 10, f.y - 42, 20, 14);
  ctx.fillStyle = '#fff'; ctx.font = 'bold 12px ' + FONT;
  ctx.fillText(f.state === 'chase' ? '!' : f.state === 'patrol' ? '' : '?', f.x - 4, f.y - 48);
}
function drawDog(ctx, d) {
  ctx.fillStyle = PALETTE.dog; ctx.beginPath(); ctx.ellipse(d.x, d.y, 22, 12, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(d.x + 20, d.y - 6, 9, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e5534b'; ctx.fillRect(d.x - 4, d.y - 14, 14, 4);
  if (d.state === 'chase') { ctx.fillStyle = '#fff'; ctx.font = 'bold 13px ' + FONT; ctx.fillText('WOOF!', d.x - 18, d.y - 24); }
}
function drawTurkey(ctx, p, time) {
  if (p.invuln > 0 && Math.floor(time * 12) % 2 === 0) return; // blink while invulnerable
  const bob = p.moving ? Math.sin(p.waddle) * 3 : Math.sin(time * 2) * 1.5;
  ctx.save(); ctx.translate(p.x, p.y + bob * 0.3);
  // tail fan
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = PALETTE.tail[i % PALETTE.tail.length];
    ctx.save(); ctx.rotate(-p.facing * (0.9 - i * 0.45)); ctx.beginPath(); ctx.ellipse(-p.facing * 22, 0, 16, 7, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  }
  // body
  ctx.fillStyle = PALETTE.turkey; ctx.beginPath(); ctx.ellipse(0, 0, 22, 17, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = PALETTE.turkeyDark; ctx.beginPath(); ctx.ellipse(-4, 6, 12, 8, 0, 0, Math.PI * 2); ctx.fill();
  // head + wattle + beak
  const hx = p.facing * 20;
  ctx.fillStyle = PALETTE.head; ctx.beginPath(); ctx.arc(hx, -16, 10, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = PALETTE.wattle; ctx.beginPath(); ctx.ellipse(hx + p.facing * 3, -6, 4, 7, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = PALETTE.beak; ctx.beginPath(); ctx.moveTo(hx + p.facing * 8, -18); ctx.lineTo(hx + p.facing * 18, -14); ctx.lineTo(hx + p.facing * 8, -11); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(hx + p.facing * 4, -19, 2, 0, Math.PI * 2); ctx.fill();
  // legs
  ctx.strokeStyle = '#f2a33c'; ctx.lineWidth = 3;
  const step = p.moving ? Math.sin(p.waddle) * 6 : 0;
  ctx.beginPath(); ctx.moveTo(-6, 14); ctx.lineTo(-6 + step, 24); ctx.moveTo(6, 14); ctx.lineTo(6 - step, 24); ctx.stroke();
  ctx.restore();
  if (p.hidden) { ctx.fillStyle = '#fff'; ctx.font = 'bold 13px ' + FONT; ctx.fillText('HIDDEN', p.x - 26, p.y - 38); }
}

export function drawHud(ctx, world) {
  const def = world.def;
  ctx.fillStyle = PALETTE.panel; ctx.fillRect(10, 10, 560, 64);
  ctx.fillStyle = PALETTE.text; ctx.font = 'bold 20px ' + FONT;
  ctx.fillText(`SCORE ${world.score}`, 22, 36);
  ctx.font = '16px ' + FONT;
  ctx.fillText(`🌽 ${world.cornEaten}/${def.cornNeeded}`, 190, 36);
  ctx.fillText(`🪶 ${world.feathers}`, 300, 36);
  ctx.fillText(`🎯 ${world.decoys} decoy (Q)`, 360, 36);
  ctx.font = 'bold 14px ' + FONT;
  ctx.fillText(`Zone ${def.id}/5 — ${def.name}`, 22, 60);
  ctx.fillText(def.objective, 225, 60);
  // lives hearts
  ctx.font = '20px ' + FONT;
  let hearts = ''; for (let i = 0; i < Math.max(0, world.lives); i++) hearts += '♥';
  ctx.fillStyle = '#e5534b'; ctx.fillText(hearts || '—', 580, 36);
  // stamina bar
  ctx.fillStyle = '#222'; ctx.fillRect(580, 48, 120, 10);
  ctx.fillStyle = '#7fae4e'; ctx.fillRect(580, 48, 120 * (world.player.stamina / 100), 10);
  ctx.fillStyle = PALETTE.text; ctx.font = '11px ' + FONT; ctx.fillText('STAMINA', 580, 70);
  // dinner countdown + alert
  const mins = Math.floor(Math.max(0, world.dinnerLeft) / 60), secs = Math.floor(Math.max(0, world.dinnerLeft) % 60);
  ctx.fillStyle = PALETTE.panel; ctx.fillRect(730, 10, 250, 64);
  ctx.fillStyle = world.dinnerLeft < 45 ? '#e5534b' : PALETTE.text; ctx.font = 'bold 20px ' + FONT;
  ctx.fillText(`🍗 DINNER ${mins}:${String(secs).padStart(2, '0')}`, 742, 36);
  const alertLabel = world.alert === 2 ? '⚠ CHASED!' : world.alert === 1 ? '👀 SUSPICIOUS' : '✓ calm';
  ctx.fillStyle = world.alert === 2 ? '#e5534b' : world.alert === 1 ? '#f2a33c' : '#7fae4e';
  ctx.font = 'bold 16px ' + FONT; ctx.fillText(alertLabel, 742, 60);
  // minimap
  ctx.fillStyle = PALETTE.panel; ctx.fillRect(1000, 10, 270, 64);
  ctx.fillStyle = '#7fae4e'; ctx.fillRect(1004, 14, 262, 56);
  const mx = (x) => 1004 + (x / 1280) * 262, my = (y) => 14 + (y / 720) * 56;
  ctx.fillStyle = '#e5534b'; for (const f of world.farmers) ctx.fillRect(mx(f.x) - 3, my(f.y) - 3, 6, 6);
  ctx.fillStyle = '#5a4632'; for (const d of world.dogs) ctx.fillRect(mx(d.x) - 2, my(d.y) - 2, 4, 4);
  ctx.fillStyle = '#f2c94c'; for (const c of world.corn) if (!c.taken) ctx.fillRect(mx(c.x) - 1, my(c.y) - 1, 3, 3);
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(mx(world.player.x), my(world.player.y), 4, 0, Math.PI * 2); ctx.fill();
  // message banner
  if (world.messageT > 0 && world.message) {
    ctx.fillStyle = PALETTE.panel; const w = ctx.measureText(world.message).width + 30;
    ctx.fillRect(640 - w / 2, 108, w, 32);
    ctx.fillStyle = '#ffe9a8'; ctx.font = 'bold 16px ' + FONT; ctx.fillText(world.message, 640 - w / 2 + 15, 130);
  }
  // controls hint
  ctx.fillStyle = 'rgba(20,16,10,0.6)'; ctx.fillRect(10, 686, 700, 26);
  ctx.fillStyle = PALETTE.muted; ctx.font = '13px ' + FONT;
  ctx.fillText('WASD/arrows move · Shift sneak · Space dash · Q corn decoy · E gobble · P pause · M mute · R restart', 18, 704);
}

export function drawTitle(ctx, best) {
  ctx.fillStyle = '#2b1d12'; ctx.fillRect(0, 0, 1280, 720);
  // sunset farm backdrop
  const g = ctx.createLinearGradient(0, 0, 0, 720); g.addColorStop(0, '#f7c873'); g.addColorStop(0.6, '#c94f3d'); g.addColorStop(1, '#5d4630');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 1280, 720);
  ctx.fillStyle = '#3f6b3a'; ctx.fillRect(0, 560, 1280, 160);
  // Tom, on the right of the panel so the text stays readable
  for (let i = 0; i < 5; i++) { ctx.fillStyle = PALETTE.tail[i % 4]; ctx.save(); ctx.translate(1010, 470); ctx.rotate(-0.8 + i * 0.4); ctx.beginPath(); ctx.ellipse(-62, 0, 62, 24, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
  ctx.fillStyle = '#8a5230'; ctx.beginPath(); ctx.ellipse(1060, 480, 110, 80, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#dfe6f2'; ctx.beginPath(); ctx.arc(1150, 410, 36, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e5534b'; ctx.beginPath(); ctx.ellipse(1162, 448, 11, 20, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f2a33c'; ctx.beginPath(); ctx.moveTo(1182, 405); ctx.lineTo(1216, 416); ctx.lineTo(1182, 424); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(1160, 402, 4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#1c1410'; ctx.font = 'bold 64px ' + FONT; ctx.textAlign = 'center';
  ctx.fillText("TOM'S PARDON RUN", 640, 130);
  ctx.font = 'bold 30px ' + FONT; ctx.fillStyle = '#fff';
  ctx.fillText('A turkey’s great escape — five zones to freedom', 640, 180);
  ctx.font = '19px ' + FONT; ctx.fillStyle = '#ffe9a8';
  ctx.fillText('Thanksgiving dinner is in 4 minutes. The farmer, his dog, the ovens', 640, 240);
  ctx.fillText('and the carving knives all disagree about your future.', 640, 268);
  ctx.fillStyle = 'rgba(20,16,10,0.72)'; ctx.fillRect(340, 300, 600, 190);
  ctx.fillStyle = '#f4efe4'; ctx.font = '18px ' + FONT; ctx.textAlign = 'left';
  const lines = ['STEALTH — stay out of the farmer’s vision cone, hide in haystacks', 'TOOLS — Q tosses a corn decoy, Space dashes, Shift sneaks, E gobbles', 'SURVIVE — ovens burn, knives fall and spin, the dog barks for help', 'ESCAPE — eat the corn, find the key, reach the gate in every zone'];
  lines.forEach((l, i) => ctx.fillText('•  ' + l, 360, 332 + i * 34));
  ctx.textAlign = 'center'; ctx.fillStyle = '#ffd94d'; ctx.font = 'bold 26px ' + FONT;
  ctx.fillText('Press ENTER or click to start  ·  Best score: ' + (best || 0), 640, 540);
  ctx.fillStyle = '#f4efe4'; ctx.font = '16px ' + FONT;
  ctx.fillText('WASD / arrows move · Shift sneak · Space dash · Q decoy · E gobble · P pause · M mute', 640, 580);
  ctx.textAlign = 'left';
}

export function drawEnd(ctx, won, score, best, caughtBy, levelName) {
  ctx.fillStyle = won ? '#1c3a24' : '#3a1410'; ctx.fillRect(0, 0, 1280, 720);
  ctx.fillStyle = '#f4efe4'; ctx.font = 'bold 58px ' + FONT; ctx.textAlign = 'center';
  ctx.fillText(won ? 'PARDONED! 🦃' : 'CAUGHT!', 640, 200);
  ctx.font = '26px ' + FONT; ctx.fillStyle = '#ffe9a8';
  ctx.fillText(won ? 'Tom reached the Pardon Gate — no Thanksgiving dinner this year.' : (caughtBy || 'The farmer wins this round.'), 640, 260);
  ctx.fillStyle = '#f4efe4'; ctx.font = 'bold 30px ' + FONT;
  ctx.fillText(`Score ${score}  ·  Best ${best}`, 640, 340);
  ctx.font = '20px ' + FONT; ctx.fillText(`Last zone: ${levelName}`, 640, 390);
  ctx.fillStyle = '#ffd94d'; ctx.font = 'bold 24px ' + FONT;
  ctx.fillText('Press R or ENTER to run again', 640, 470);
  ctx.textAlign = 'left';
}
export { FIELD };
