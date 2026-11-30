// Pulau Lestari — serigala: muncul di tepi pulau saat malam, memburu pemain,
// takut pada cahaya api, kabur saat health-nya rendah.
import { WORLD, WOLF, PLAYER, FIRE_WARM_RADIUS } from './config.js';
import { onIsland, nearestFire, EVENT_NONE, EVENT_HURT, EVENT_WOLF_DIED } from './world.js';
import { mulberry32, range } from './random.js';

let wolfSeed = 12345;

export function spawnWolf(world, player) {
  const rng = mulberry32((wolfSeed += 7919));
  // Muncul di tepi pulau, agak jauh dari pemain.
  let x = 0;
  let y = 0;
  for (let tries = 0; tries < 30; tries += 1) {
    const ang = rng() * Math.PI * 2;
    x = WORLD.width / 2 + Math.cos(ang) * range(rng, 620, 800);
    y = WORLD.height / 2 + Math.sin(ang) * range(rng, 380, 500);
    if (onIsland(x, y) && Math.hypot(x - player.x, y - player.y) > 420) break;
  }
  return {
    x, y,
    health: WOLF.maxHealth,
    attackTimer: 0,
    stagger: 0,
    howlTimer: range(rng, 1, 4),
    howled: false,
    phase: rng() * Math.PI * 2,
    dead: false,
    fleeing: false,
  };
}

export function updateWolves(world, dt, player) {
  let events = EVENT_NONE;
  const { fire, dist: fireDist } = nearestFire(world, player.x, player.y);
  for (const wolf of world.wolves) {
    if (wolf.dead) continue;
    wolf.phase += dt * 6;
    if (wolf.stagger > 0) { wolf.stagger -= dt; continue; }
    if (wolf.attackTimer > 0) wolf.attackTimer -= dt;

    const dPlayer = Math.hypot(player.x - wolf.x, player.y - wolf.y);
    const dFire = fire ? Math.hypot(fire.x - wolf.x, fire.y - wolf.y) : Infinity;
    const fireLit = fire && fire.fuel > 0;

    // Serigala kabur kalau health rendah atau api menyala terang di dekatnya.
    wolf.fleeing = wolf.health < WOLF.maxHealth * 0.35 || (fireLit && dFire < FIRE_WARM_RADIUS * 0.55);

    let tx;
    let ty;
    let speed = WOLF.speed;
    if (wolf.fleeing) {
      // Lari menjauhi pemain.
      const ang = Math.atan2(wolf.y - player.y, wolf.x - player.x);
      tx = wolf.x + Math.cos(ang) * 100;
      ty = wolf.y + Math.sin(ang) * 100;
      speed = WOLF.nightSpeed;
    } else {
      tx = player.x;
      ty = player.y;
      speed = WOLF.nightSpeed;
      // Mengendap: melambat saat sangat dekat api, lalu menerkam.
      if (fireLit && dFire < FIRE_WARM_RADIUS) speed *= 0.55;
    }
    const ang = Math.atan2(ty - wolf.y, tx - wolf.x);
    const nx = wolf.x + Math.cos(ang) * speed * dt;
    const ny = wolf.y + Math.sin(ang) * speed * dt;
    if (onIsland(nx, wolf.y)) wolf.x = nx;
    if (onIsland(wolf.x, ny)) wolf.y = ny;

    // Lolongan pertama tiap serigala (isyarat audio + visual).
    if (!wolf.howled) {
      wolf.howlTimer -= dt;
      if (wolf.howlTimer <= 0) {
        wolf.howled = true;
        world.message = 'Awooo... serigala melolong di kegelapan!';
        world.messageTimer = 2.5;
      }
    }

    // Gigitan saat menempel pemain.
    if (dPlayer < PLAYER.radius + WOLF.radius + 6 && wolf.attackTimer <= 0 && !wolf.fleeing) {
      wolf.attackTimer = WOLF.attackCooldown;
      player.health -= WOLF.damage;
      player.warmth = Math.max(0, player.warmth - 8);
      world.message = `Serigala menggigit! -${WOLF.damage} health. Lawan dengan Spasi!`;
      world.messageTimer = 2.5;
      events |= EVENT_HURT;
    }

    // Serigala yang kabur jauh hilang dari pulau.
    if (wolf.fleeing && dPlayer > 700) wolf.dead = true;
  }
  const before = world.wolves.length;
  world.wolves = world.wolves.filter((w) => !w.dead);
  if (world.wolves.length < before) events |= EVENT_WOLF_DIED;
  return events;
}
