// Tom's Pardon Run — entry point. States: title → play → level-clear →
// escaped / caught. Fixed 60 Hz steps, deterministic seeded zones.
// ?shot=start|play|kitchen|end renders a fixed frame for screenshots.
import { FIELD, STEP, LEVELS, BEST_KEY } from './config.js';
import { World } from './world.js';
import { drawWorld, drawTitle, drawEnd } from './render.js';
import { Input } from './input.js';
import { Sfx } from './audio.js';

const canvas = document.getElementById('game');
const statusEl = document.getElementById('status');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const seedParam = Number(params.get('seed') || '0');

function resize() {
  canvas.width = 1280; canvas.height = 720;
  const scale = Math.min(window.innerWidth / 1280, window.innerHeight / 720);
  canvas.style.width = `${1280 * scale}px`; canvas.style.height = `${720 * scale}px`;
}
window.addEventListener('resize', resize); resize();

const input = new Input(canvas);
const sfx = new Sfx();
let best = 0;
try { best = Number(localStorage.getItem(BEST_KEY) || '0') || 0; } catch { best = 0; }

let state = 'title'; // title | play | levelclear | escaped | caught
let levelIndex = 0;
let world = new World(0);
let totalScore = 0;
let paused = false;
let clearT = 0;
let statusText = '';

function setStatus(t) { statusText = t; if (statusEl) statusEl.textContent = t; }

function startGame() {
  sfx.ensure(); levelIndex = 0; totalScore = 0;
  world = new World(0); state = 'play'; paused = false;
  world.say('Zone 1/5 — Coop Yard. Eat 6 corn, reach the gate!', 3);
  setStatus('Playing Tom\'s Pardon Run, zone 1 of 5.');
}
function nextLevel() {
  totalScore += world.score;
  levelIndex++;
  if (levelIndex >= LEVELS.length) { state = 'escaped'; sfx.win(); setStatus('Escaped! Tom was pardoned.'); return; }
  world = new World(levelIndex); state = 'play';
  world.say(`Zone ${levelIndex + 1}/5 — ${world.def.name}. ${world.def.objective}`, 3);
  setStatus(`Zone ${levelIndex + 1} of 5: ${world.def.name}.`);
}
function endRun(won, reason) {
  totalScore += world.score;
  if (totalScore > best) { best = totalScore; try { localStorage.setItem(BEST_KEY, String(best)); } catch { /* offline storage may be unavailable */ } }
  state = won ? 'escaped' : 'caught';
  if (won) sfx.win(); else sfx.lose();
  setStatus(won ? 'Escaped! Tom was pardoned.' : `Caught. ${reason || ''}`);
}

// Screenshot modes: render a fixed, rich frame with no input needed.
function applyShot() {
  if (!shot) return;
  if (shot === 'start') { state = 'title'; return; }
  if (shot === 'play') {
    state = 'play'; levelIndex = 1; world = new World(1);
    world.cornEaten = 5; world.score = 1240; world.decoys = 2; world.feathers = 1;
    world.player.x = 620; world.player.y = 380; world.player.moving = true;
    world.farmers[0].x = 760; world.farmers[0].y = 360; world.farmers[0].state = 'chase'; world.farmers[0].face = Math.PI;
    world.alert = 2; world.say('The farmer spotted you — dash for the haystack!', 9);
    world.dinnerLeft = 187; return;
  }
  if (shot === 'kitchen') {
    state = 'play'; levelIndex = 3; world = new World(3);
    world.cornEaten = 4; world.score = 2680; world.decoys = 1; world.lives = 2;
    world.player.x = 640; world.player.y = 520;
    world.farmers[0].x = 500; world.farmers[0].y = 300; world.farmers[0].state = 'suspicious'; world.farmers[0].face = 0.6;
    world.alert = 1; world.dinnerLeft = 96; world.say('The ovens are roaring — stay clear of the heat!', 9); return;
  }
  if (shot === 'end') { state = 'escaped'; totalScore = 4120; best = Math.max(best, 4120); return; }
  if (shot === 'woods') {
    state = 'play'; levelIndex = 4; world = new World(4);
    world.cornEaten = 3; world.score = 3560; world.decoys = 0; world.lives = 2;
    world.player.x = 980; world.player.y = 420; world.farmers[0].state = 'chase'; world.alert = 2;
    world.dinnerLeft = 41; world.say('Almost there — the Pardon Gate is ahead!', 9);
  }
}
applyShot();

let last = performance.now(); let acc = 0;
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000); last = now;
  // global keys
  if (input.was('m')) { sfx.muted = !sfx.muted; }
  if (input.was('enter') || input.was('click')) {
    sfx.ensure();
    if (state === 'title') startGame();
    else if (state === 'levelclear') nextLevel();
    else if (state === 'escaped' || state === 'caught') startGame();
  }
  if (input.was('r') && state !== 'title') startGame();
  if (input.was('p') && state === 'play') paused = !paused;

  if (state === 'play' && !paused && !shot) {
    acc += dt;
    let steps = 0;
    while (acc >= STEP && steps < 5) { world.update(STEP, input, sfx); acc -= STEP; steps++; }
    if (world.levelDone) { state = 'levelclear'; clearT = 0; sfx.level(); }
    if (world.lives <= 0) endRun(false, world.caughtBy);
  }
  if (state === 'levelclear') {
    clearT += dt;
    if (clearT > 1.6) nextLevel();
  }

  // draw
  ctx.clearRect(0, 0, 1280, 720);
  if (state === 'title') drawTitle(ctx, best);
  else if (state === 'escaped') drawEnd(ctx, true, totalScore, best, '', LEVELS[LEVELS.length - 1].name);
  else if (state === 'caught') drawEnd(ctx, false, totalScore, best, world.caughtBy, world.def.name);
  else {
    drawWorld(ctx, world);
    if (state === 'levelclear') {
      ctx.fillStyle = 'rgba(20,16,10,0.7)'; ctx.fillRect(340, 280, 600, 120);
      ctx.fillStyle = '#ffd94d'; ctx.font = 'bold 34px system-ui, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(`Zone ${world.def.id} clear!  +${100 + Math.round(world.dinnerLeft)}`, 640, 330);
      ctx.fillStyle = '#f4efe4'; ctx.font = '20px system-ui, sans-serif';
      ctx.fillText(`Next: ${LEVELS[Math.min(levelIndex + 1, 4)].name}`, 640, 372); ctx.textAlign = 'left';
    }
    if (paused) {
      ctx.fillStyle = 'rgba(20,16,10,0.7)'; ctx.fillRect(440, 300, 400, 90);
      ctx.fillStyle = '#fff'; ctx.font = 'bold 32px system-ui, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('PAUSED — press P', 640, 355); ctx.textAlign = 'left';
    }
  }
  input.endFrame();
  requestAnimationFrame(frame);
}
if (shot) {
  // single rich frame for the screenshot, then keep rendering so the
  // capture sees a settled canvas
  requestAnimationFrame(frame);
} else {
  setStatus('Tom\'s Pardon Run. Press Enter to start.');
  requestAnimationFrame(frame);
}
export { FIELD, seedParam };
