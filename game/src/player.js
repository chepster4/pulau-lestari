// Pulau Lestari — pemain: gerak, kumpul resource, makan, serang, tidur.
import { WORLD, PLAYER, BERRY_FOOD, FIRE_FUEL_MAX } from './config.js';
import { onIsland, nearestFire, nearShelter, EVENT_NONE, EVENT_GATHER, EVENT_EAT, EVENT_HURT } from './world.js';
import { RESOURCE } from './config.js';

export function createPlayer() {
  return {
    x: WORLD.width / 2,
    y: WORLD.height / 2 + 60,
    vx: 0,
    vy: 0,
    facing: 1, // 1 kanan, -1 kiri
    health: PLAYER.maxHealth,
    maxHealth: PLAYER.maxHealth,
    hunger: PLAYER.maxHunger,
    maxHunger: PLAYER.maxHunger,
    warmth: PLAYER.maxWarmth,
    maxWarmth: PLAYER.maxWarmth,
    inv: { wood: 0, stone: 0, berry: 0, fiber: 0 },
    torches: 0,
    hasAxe: false,
    attackTimer: 0,
    attackAnim: 0,
    gatherAnim: 0,
    moving: false,
    walkPhase: 0,
  };
}

export function movePlayer(world, dt, input) {
  const p = world.player;
  if (world.sleeping || world.over || world.won) return;
  let dx = 0;
  let dy = 0;
  if (input.left) dx -= 1;
  if (input.right) dx += 1;
  if (input.up) dy -= 1;
  if (input.down) dy += 1;
  const len = Math.hypot(dx, dy) || 1;
  dx /= len;
  dy /= len;
  p.moving = dx !== 0 || dy !== 0;
  if (dx !== 0) p.facing = dx > 0 ? 1 : -1;
  const nx = p.x + dx * PLAYER.speed * dt;
  const ny = p.y + dy * PLAYER.speed * dt;
  if (onIsland(nx, p.y)) p.x = nx;
  if (onIsland(p.x, ny)) p.y = ny;
  p.x = Math.max(40, Math.min(WORLD.width - 40, p.x));
  p.y = Math.max(40, Math.min(WORLD.height - 40, p.y));
  if (p.moving) p.walkPhase += dt * 11;
  if (p.attackTimer > 0) p.attackTimer -= dt;
  if (p.attackAnim > 0) p.attackAnim -= dt;
  if (p.gatherAnim > 0) p.gatherAnim -= dt;
}

export function nearestNode(world, maxDist = PLAYER.gatherRange) {
  const p = world.player;
  let best = null;
  let bestD = Infinity;
  for (const node of world.nodes) {
    const d = Math.hypot(node.x - p.x, node.y - p.y);
    if (d < bestD && d < maxDist + 30) { bestD = d; best = node; }
  }
  return { node: best, dist: bestD };
}

// E: kumpulkan resource terdekat, atau isi bahan bakar api bila dekat api.
export function gather(world) {
  const p = world.player;
  if (world.sleeping || world.over || world.won) return EVENT_NONE;
  const { fire, dist } = nearestFire(world, p.x, p.y);
  if (fire && dist < 90 && p.inv.wood > 0) {
    fire.fuel = Math.min(FIRE_FUEL_MAX, fire.fuel + 35);
    p.inv.wood -= 1;
    world.message = 'Kayu ditambahkan ke api — api menyala lagi!';
    world.messageTimer = 2.5;
    return EVENT_GATHER;
  }
  const { node, dist: nd } = nearestNode(world);
  if (!node || nd > PLAYER.gatherRange + 30) {
    world.message = 'Tidak ada yang bisa dikumpulkan di sini. Cari pohon, batu, semak beri, atau rumput.';
    world.messageTimer = 2.5;
    return EVENT_NONE;
  }
  p.gatherAnim = 0.35;
  node.hitsLeft -= 1;
  const def = RESOURCE[node.kind];
  if (node.hitsLeft <= 0) {
    p.inv[def.yield] += def.amount;
    world.stats.gathered += def.amount;
    world.nodes.splice(world.nodes.indexOf(node), 1);
    world.message = `+${def.amount} ${def.yield === 'wood' ? 'kayu' : def.yield === 'stone' ? 'batu' : def.yield === 'berry' ? 'beri' : 'serat'}!`;
    world.messageTimer = 2;
  } else {
    world.message = `${def.label} — ${node.hitsLeft} pukulan lagi.`;
    world.messageTimer = 1.2;
  }
  return EVENT_GATHER;
}

// F: makan beri untuk mengisi lapar.
export function eatBerry(world) {
  const p = world.player;
  if (p.inv.berry <= 0) {
    world.message = 'Tidak ada beri. Kumpulkan dari semak beri merah.';
    world.messageTimer = 2.5;
    return EVENT_NONE;
  }
  if (p.hunger >= p.maxHunger) {
    world.message = 'Sudah kenyang.';
    world.messageTimer = 1.5;
    return EVENT_NONE;
  }
  p.inv.berry -= 1;
  p.hunger = Math.min(p.maxHunger, p.hunger + BERRY_FOOD);
  p.health = Math.min(p.maxHealth, p.health + 4);
  world.stats.berriesEaten += 1;
  world.message = `Makan beri (+${BERRY_FOOD} lapar).`;
  world.messageTimer = 2;
  return EVENT_EAT;
}

// Spasi: ayunkan kapak — melukai serigala di depan.
export function attack(world) {
  const p = world.player;
  if (p.attackTimer > 0 || world.sleeping || world.over || world.won) return EVENT_NONE;
  p.attackTimer = PLAYER.attackCooldown;
  p.attackAnim = 0.3;
  let hit = false;
  for (const wolf of world.wolves) {
    const d = Math.hypot(wolf.x - p.x, wolf.y - p.y);
    const inFront = (wolf.x - p.x) * p.facing > -20;
    if (d < PLAYER.attackRange && inFront) {
      wolf.health -= PLAYER.attackDamage * (p.hasAxe ? 1.5 : 1);
      const push = 130;
      const ang = Math.atan2(wolf.y - p.y, wolf.x - p.x);
      wolf.x += Math.cos(ang) * push * 0.12;
      wolf.y += Math.sin(ang) * push * 0.12;
      wolf.stagger = 0.5;
      hit = true;
      if (wolf.health <= 0) {
        wolf.dead = true;
        world.stats.wolvesBeaten += 1;
      }
    }
  }
  world.wolves = world.wolves.filter((w) => !w.dead);
  if (hit) {
    world.message = world.wolves.length === 0 && world.stats.wolvesBeaten > 0 ? 'Serigala kabur!' : 'Kena!';
    world.messageTimer = 1.5;
  }
  return hit ? EVENT_HURT : EVENT_NONE;
}

// S: tidur di pondok (hanya malam, dekat pondok) — lompat ke pagi.
export function sleep(world) {
  const p = world.player;
  if (world.sleeping) return EVENT_NONE;
  const shelter = nearShelter(world, p.x, p.y);
  if (!shelter) {
    world.message = 'Tidur butuh pondok. Bangun pondok dulu (Q → Pondok), lalu tekan S di dekatnya.';
    world.messageTimer = 3;
    return EVENT_NONE;
  }
  world.sleeping = true;
  world.sleepTimer = 2.5;
  world.message = 'Tidur nyenyak di pondok... pagi akan segera tiba.';
  world.messageTimer = 2.5;
  return EVENT_NONE;
}
