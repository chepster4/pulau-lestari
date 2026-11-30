// Pulau Lestari — semua angka penyeimbang game di satu tempat.
export const VIEW = { width: 1280, height: 720 };
export const WORLD = { width: 1800, height: 1200 };

// Satu hari penuh (siang + malam) dalam detik waktu nyata.
export const DAY_LENGTH = 150;
export const NIGHT_START = 0.62; // fraksi hari saat malam mulai (senja 0.58-0.62)
export const DUSK_START = 0.55;
export const WIN_DAYS = 5;

export const PLAYER = {
  radius: 18,
  speed: 205,
  gatherRange: 78,
  attackRange: 92,
  attackDamage: 34,
  attackCooldown: 0.45,
  maxHealth: 100,
  maxHunger: 100,
  maxWarmth: 100,
};

export const WOLF = {
  radius: 17,
  speed: 148,
  nightSpeed: 172,
  damage: 12,
  attackCooldown: 1.1,
  maxHealth: 70,
  spawnPerNight: 3,
};

export const HUNGER_DRAIN = 100 / 260; // lapar habis ~260 detik tanpa makan
export const BERRY_FOOD = 26;
export const COLD_DRAIN = 7; // health/detik di malam tanpa api
export const FIRE_WARM_RADIUS = 260;
export const SHELTER_HEAL = 6; // health/detik saat tidur di pondok

export const COSTS = {
  campfire: { wood: 5, stone: 3 },
  shelter: { wood: 8, fiber: 4 },
  torch: { wood: 2, fiber: 1 },
  axe: { wood: 3, stone: 2 },
};
export const FIRE_FUEL_MAX = 100;
export const FIRE_FUEL_DRAIN = 100 / 240; // api menyala ~240 detik per isi penuh
export const RAIN_FIRE_DRAIN = 2.2; // pengali saat hujan

export const RESOURCE = {
  tree: { yield: 'wood', amount: 3, hits: 3, color: '#2f7a3d', label: 'Pohon' },
  rock: { yield: 'stone', amount: 2, hits: 3, color: '#8a8f98', label: 'Batu' },
  bush: { yield: 'berry', amount: 3, hits: 2, color: '#b03040', label: 'Semak Beri' },
  grass: { yield: 'fiber', amount: 2, hits: 1, color: '#c9a94f', label: 'Rumput Serat' },
};

export const KEYS = {
  up: ['KeyW', 'ArrowUp'],
  down: ['KeyS', 'ArrowDown'],
  left: ['KeyA', 'ArrowLeft'],
  right: ['KeyD', 'ArrowRight'],
};
