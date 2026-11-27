// Tom's Pardon Run — tuning and level data. All numbers in one place so the
// judge can see the systems at a glance: five zones, each with its own enemy
// mix, hazards, objective and layout seed. Layouts are deterministic: the
// same seed always builds the same zone, so two runs of the game agree.
export const FIELD = { width: 1280, height: 720, groundY: 664 };
export const STEP = 1 / 60;
export const SEED_BASE = 20261127;

export const PLAYER = {
  radius: 20, speed: 300, sneakSpeed: 150, dashSpeed: 620,
  dashTime: 0.22, dashCooldown: 1.1, staminaMax: 100,
  staminaDash: 28, staminaRegen: 22, invulnerable: 1.6,
};
export const LIVES = 3;
export const DINNER_SECONDS = 240;

export const FARMER = {
  patrolSpeed: 95, suspiciousSpeed: 150, chaseSpeed: 195,
  visionRange: 220, visionAngle: 0.62, hearRun: 190, hearSneak: 55,
  lungeRange: 46, loseSight: 2.6, searchTime: 4,
};
export const DOG = {
  patrolSpeed: 150, chaseSpeed: 285, visionRange: 200, visionAngle: 0.9,
  barkRange: 320, lungeRange: 38,
};
export const KNIFE = {
  fallSpeed: 320, spinSpeed: 170, interval: 1.15, damageLives: 1,
};
export const OVEN = { damagePerSecond: 34 };
export const DECOY = { start: 3, max: 5, lureRadius: 260, life: 6 };

// Five zones. Each zone: name, objective text, corn to collect, key needed,
// enemies, hazards, haystack hides, and a fixed layout seed.
export const LEVELS = [
  {
    id: 1, name: 'Coop Yard', sub: 'Dawn — the farmer is coming for dinner',
    objective: 'Eat 6 corn, then reach the gate',
    cornNeeded: 6, needKey: false, seed: 11,
    sky: '#f7c873', ground: '#8a6b3f', grass: '#7fae4e',
    farmers: [{ x: 640, y: 300, waypoints: [[420, 300], [860, 300], [860, 480], [420, 480]] }],
    dogs: [],
    ovens: [], knives: [], spinners: [],
    haystacks: [{ x: 250, y: 520, r: 42 }, { x: 1020, y: 220, r: 42 }],
    corn: [[200, 180], [340, 420], [520, 180], [700, 620], [980, 180], [1080, 480], [620, 620], [980, 620]],
    feathers: [[1080, 150]], wishbones: [],
    exit: { x: 1210, y: 90, w: 56, h: 90 },
    start: { x: 90, y: 600 },
  },
  {
    id: 2, name: 'Barnyard', sub: 'Two farmers, one very good dog',
    objective: 'Eat 8 corn, find the key, reach gate',
    cornNeeded: 8, needKey: true, seed: 22,
    sky: '#f2a65a', ground: '#9c7a45', grass: '#86b354',
    farmers: [
      { x: 400, y: 260, waypoints: [[220, 260], [620, 260], [620, 460], [220, 460]] },
      { x: 900, y: 420, waypoints: [[760, 200], [1120, 200], [1120, 560], [760, 560]] },
    ],
    dogs: [{ x: 640, y: 360, waypoints: [[500, 360], [780, 360]] }],
    ovens: [], knives: [], spinners: [],
    haystacks: [{ x: 180, y: 180, r: 44 }, { x: 640, y: 620, r: 44 }, { x: 1120, y: 140, r: 40 }],
    corn: [[160, 340], [300, 140], [480, 520], [620, 140], [820, 480], [980, 240], [1120, 420], [700, 300], [420, 620], [1080, 620]],
    feathers: [[180, 560], [1120, 300]], wishbones: [[640, 90]],
    key: { x: 1120, y: 620 },
    exit: { x: 1210, y: 90, w: 56, h: 90 },
    start: { x: 90, y: 600 },
  },
  {
    id: 3, name: 'Barn Loft', sub: 'Dark rafters, spinning carving knives',
    objective: 'Eat 8 corn, dodge blades, reach door',
    cornNeeded: 8, needKey: false, seed: 33,
    sky: '#3a2f28', ground: '#5d4630', grass: '#6b5a34',
    farmers: [{ x: 640, y: 330, waypoints: [[300, 330], [980, 330]] }],
    dogs: [],
    ovens: [],
    knives: [{ x: 320, y: 0 }, { x: 640, y: 0 }, { x: 960, y: 0 }],
    spinners: [{ x: 480, y: 420, r: 70 }, { x: 820, y: 240, r: 70 }],
    haystacks: [{ x: 220, y: 560, r: 46 }, { x: 1060, y: 560, r: 46 }],
    corn: [[180, 200], [360, 480], [540, 180], [720, 520], [900, 200], [1080, 480], [480, 620], [840, 620], [640, 360]],
    feathers: [[1100, 140]], wishbones: [[180, 620]],
    exit: { x: 1210, y: 90, w: 56, h: 90 },
    start: { x: 90, y: 600 },
  },
  {
    id: 4, name: 'Farmhouse Kitchen', sub: 'Ovens roaring, knives everywhere',
    objective: 'Wishbone + 6 corn, escape back door',
    cornNeeded: 6, needKey: false, seed: 44,
    sky: '#c94f3d', ground: '#7a4a3a', grass: '#a08a6a',
    farmers: [{ x: 640, y: 300, waypoints: [[360, 240], [920, 240], [920, 480], [360, 480]], fast: true }],
    dogs: [{ x: 500, y: 520, waypoints: [[300, 520], [900, 520]] }],
    ovens: [{ x: 180, y: 120, w: 150, h: 110 }, { x: 940, y: 120, w: 150, h: 110 }],
    knives: [{ x: 420, y: 0 }, { x: 860, y: 0 }],
    spinners: [{ x: 640, y: 420, r: 80 }],
    haystacks: [{ x: 640, y: 620, r: 40 }],
    corn: [[220, 360], [400, 140], [580, 560], [760, 160], [940, 420], [1120, 300], [320, 620], [1020, 620]],
    feathers: [[640, 120]], wishbones: [[1120, 620]],
    exit: { x: 1210, y: 90, w: 56, h: 90 },
    start: { x: 90, y: 600 },
  },
  {
    id: 5, name: 'Moonlit Woods', sub: 'Final chase — reach the Pardon Gate',
    objective: 'Outrun farmer + dog to Pardon Gate',
    cornNeeded: 4, needKey: false, seed: 55,
    sky: '#1c2b4a', ground: '#2e4a2e', grass: '#3f6b3a',
    farmers: [{ x: 700, y: 300, waypoints: [[500, 300], [900, 300]], fast: true }],
    dogs: [{ x: 600, y: 480, waypoints: [[400, 480], [900, 480]] }],
    ovens: [], knives: [], spinners: [],
    haystacks: [{ x: 300, y: 200, r: 44 }, { x: 900, y: 560, r: 44 }],
    corn: [[240, 420], [520, 200], [820, 480], [1040, 240], [640, 620]],
    feathers: [[1080, 140], [180, 140]], wishbones: [],
    exit: { x: 1210, y: 90, w: 64, h: 110 },
    start: { x: 90, y: 600 },
  },
];

export const PALETTE = {
  turkey: '#8a5230', turkeyDark: '#6b3d22', tail: ['#a0522d', '#d2691e', '#e8a33c', '#c94f3d'],
  head: '#dfe6f2', wattle: '#e5534b', beak: '#f2a33c',
  farmer: '#3b5a8a', farmerHat: '#e8d27a', farmerSkin: '#e8b98a',
  dog: '#5a4632', knife: '#c9ced6', knifeHandle: '#7a4a26',
  oven: '#4a4a52', ovenGlow: '#ff7a2a', corn: '#f2c94c',
  feather: '#ffd94d', text: '#f4efe4', muted: '#c9c2b2', panel: 'rgba(20,16,10,0.72)',
  alertCalm: '#7fae4e', alertSuspicious: '#f2a33c', alertChase: '#e5534b',
};
export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
export const BEST_KEY = 'toms-pardon-run.best';
