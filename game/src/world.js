// Pulau Lestari — keadaan dunia: waktu, cuaca, resource, bangunan, serigala.
import {
  WORLD, DAY_LENGTH, NIGHT_START, DUSK_START, WIN_DAYS, HUNGER_DRAIN,
  COLD_DRAIN, FIRE_WARM_RADIUS, SHELTER_HEAL, FIRE_FUEL_MAX, FIRE_FUEL_DRAIN,
  RAIN_FIRE_DRAIN, RESOURCE,
} from './config.js';
import { mulberry32, range } from './random.js';
import { spawnWolf, updateWolves } from './entities.js';

export const EVENT_NONE = 0;
export const EVENT_GATHER = 1;
export const EVENT_CRAFT = 2;
export const EVENT_EAT = 4;
export const EVENT_HURT = 8;
export const EVENT_WOLF_DIED = 16;
export const EVENT_DAY = 32;
export const EVENT_OVER = 64;
export const EVENT_WIN = 128;

const ISLAND = { cx: WORLD.width / 2, cy: WORLD.height / 2, rx: 830, ry: 520 };

export function onIsland(x, y) {
  const dx = (x - ISLAND.cx) / ISLAND.rx;
  const dy = (y - ISLAND.cy) / ISLAND.ry;
  return dx * dx + dy * dy <= 1;
}

export function makeNode(rng, kind, x, y) {
  const def = RESOURCE[kind];
  return { kind, x, y, hitsLeft: def.hits, maxHits: def.hits, amount: def.amount, sway: rng() * Math.PI * 2 };
}

export function createWorld(seed = 1) {
  const rng = mulberry32(seed);
  const world = {
    seed,
    time: 0.08, // pagi hari pertama
    day: 1,
    rain: false,
    rainAmount: 0,
    rainTimer: range(rng, 40, 90),
    nodes: [],
    fires: [],
    shelters: [],
    torches: 0,
    wolves: [],
    wolvesSpawnedTonight: 0,
    player: null, // diisi player.js
    stats: { gathered: 0, crafted: 0, wolvesBeaten: 0, berriesEaten: 0 },
    message: '',
    messageTimer: 0,
    over: false,
    won: false,
    sleeping: false,
    sleepTimer: 0,
  };
  scatterNodes(world, rng);
  return world;
}

function scatterNodes(world, rng) {
  const kinds = ['tree', 'tree', 'tree', 'rock', 'rock', 'bush', 'bush', 'grass', 'grass'];
  for (let i = 0; i < 46; i += 1) {
    let x = 0;
    let y = 0;
    for (let tries = 0; tries < 20; tries += 1) {
      x = range(rng, 90, WORLD.width - 90);
      y = range(rng, 90, WORLD.height - 90);
      if (onIsland(x, y)) break;
    }
    if (!onIsland(x, y)) continue;
    world.nodes.push(makeNode(rng, kinds[i % kinds.length], x, y));
  }
}

export function resetWorld(world, seed = 1) {
  const fresh = createWorld(seed);
  for (const key of Object.keys(fresh)) world[key] = fresh[key];
}

export function isNight(world) {
  return world.time >= NIGHT_START || world.time < 0.02;
}

export function isDusk(world) {
  return world.time >= DUSK_START && world.time < NIGHT_START;
}

// 0 = siang terang, 1 = malam gelap penuh.
export function darkness(world) {
  if (world.time < DUSK_START) return 0;
  if (world.time < NIGHT_START) return (world.time - DUSK_START) / (NIGHT_START - DUSK_START) * 0.55;
  if (world.time < 0.97) return 0.55 + (world.time - NIGHT_START) / (0.97 - NIGHT_START) * 0.45;
  return 1 - (world.time - 0.97) / 0.03 * 0.55;
}

export function nearestFire(world, x, y) {
  let best = null;
  let bestD = Infinity;
  for (const fire of world.fires) {
    if (fire.fuel <= 0) continue;
    const d = Math.hypot(fire.x - x, fire.y - y);
    if (d < bestD) { bestD = d; best = fire; }
  }
  return { fire: best, dist: bestD };
}

export function nearShelter(world, x, y) {
  for (const s of world.shelters) {
    if (Math.hypot(s.x - x, s.y - y) < 110) return s;
  }
  return null;
}

export function stepWorld(world, dt, input) {
  if (world.over || world.won) return EVENT_NONE;
  let events = EVENT_NONE;
  const p = world.player;

  // Tidur di pondok: lompat ke pagi, pulihkan health, lapar bertambah.
  if (world.sleeping) {
    world.sleepTimer -= dt;
    p.health = Math.min(p.maxHealth, p.health + SHELTER_HEAL * dt);
    p.hunger = Math.max(0, p.hunger - HUNGER_DRAIN * 2 * dt);
    if (world.sleepTimer <= 0) {
      world.sleeping = false;
      world.time = 0.08;
      world.day += 1;
      world.wolves = [];
      world.wolvesSpawnedTonight = 0;
      events |= EVENT_DAY;
    }
    return events;
  }

  // Waktu berjalan; ganti hari saat fajar.
  const prevTime = world.time;
  world.time += dt / DAY_LENGTH;
  if (world.time >= 1) {
    world.time -= 1;
    world.day += 1;
    world.wolvesSpawnedTonight = 0;
    events |= EVENT_DAY;
    if (world.day > WIN_DAYS) {
      world.won = true;
      return events | EVENT_WIN;
    }
  }

  // Cuaca: hujan datang dan pergi; hujan memadamkan api lebih cepat.
  world.rainTimer -= dt;
  if (world.rainTimer <= 0) {
    world.rain = !world.rain;
    world.rainTimer = world.rain ? range(Math.random, 18, 35) : range(Math.random, 50, 110);
    world.rainAmount = world.rain ? 1 : 0;
    world.message = world.rain ? 'Hujan turun — api cepat padam, cari tempat berteduh!' : 'Hujan reda.';
    world.messageTimer = 3;
  }

  // Api unggun: bahan bakar habis, hujan mempercepat.
  for (const fire of world.fires) {
    if (fire.fuel > 0) {
      fire.fuel -= FIRE_FUEL_DRAIN * dt * (world.rain ? RAIN_FIRE_DRAIN : 1);
      fire.flicker = Math.random();
      if (fire.fuel <= 0) {
        fire.fuel = 0;
        world.message = 'Api unggun padam! Tambah kayu (tekan E di dekat api).';
        world.messageTimer = 3;
      }
    }
  }

  // Lapar: terus turun; kalau 0, health ikut turun.
  p.hunger = Math.max(0, p.hunger - HUNGER_DRAIN * dt);
  if (p.hunger <= 0) {
    p.health -= 3 * dt;
    events |= EVENT_HURT;
  }

  // Dingin: malam tanpa api/shelter/obor menggerogoti health.
  const night = isNight(world);
  const { dist } = nearestFire(world, p.x, p.y);
  const warm = dist < FIRE_WARM_RADIUS || p.torches > 0 || nearShelter(world, p.x, p.y) !== null;
  if (night && !warm) {
    p.health -= COLD_DRAIN * dt;
    p.warmth = Math.max(0, p.warmth - 12 * dt);
    events |= EVENT_HURT;
  } else if (warm) {
    p.warmth = Math.min(p.maxWarmth, p.warmth + 20 * dt);
    if (!night) p.health = Math.min(p.maxHealth, p.health + 1.2 * dt);
  }

  // Serigala: muncul tiap malam, makin banyak tiap hari.
  if (night && world.wolvesSpawnedTonight < Math.min(2 + world.day, 6)) {
    world.wolvesSpawnedTonight += 1;
    world.wolves.push(spawnWolf(world, p));
    if (world.wolvesSpawnedTonight === 1) {
      world.message = 'Malam tiba — serigala mengintai! Dekati api atau lawan dengan kapak (Spasi).';
      world.messageTimer = 4;
    }
  }
  events |= updateWolves(world, dt, p);

  if (p.health <= 0) {
    p.health = 0;
    world.over = true;
    return events | EVENT_OVER;
  }

  // Resource tumbuh lagi pelan-pelan supaya pulau tidak habis.
  if (world.nodes.length < 46 && Math.random() < dt * 0.02) {
    const rng = mulberry32((world.seed * 7919 + world.nodes.length * 131 + Math.floor(world.time * 1000)) >>> 0);
    const kinds = ['tree', 'rock', 'bush', 'grass'];
    const kind = kinds[Math.floor(rng() * kinds.length)];
    let x = 0;
    let y = 0;
    for (let tries = 0; tries < 12; tries += 1) {
      x = range(rng, 90, WORLD.width - 90);
      y = range(rng, 90, WORLD.height - 90);
      if (onIsland(x, y)) break;
    }
    if (onIsland(x, y)) world.nodes.push(makeNode(rng, kind, x, y));
  }

  if (world.messageTimer > 0) {
    world.messageTimer -= dt;
    if (world.messageTimer <= 0) world.message = '';
  }
  return events;
}

export { ISLAND, FIRE_FUEL_MAX };
