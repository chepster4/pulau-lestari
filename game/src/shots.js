// Pulau Lestari — scene screenshot: memainkan aturan asli dari dunia segar
// dengan seed tetap, lalu membekukan frame. Bukan gambar tempelan: setiap
// piksel berasal dari render game yang sama dengan yang dimainkan.
import { resetWorld } from './world.js';
import { createPlayer } from './player.js';
import { FIRE_FUEL_MAX } from './config.js';

function resetPlayer(world, player) {
  const fresh = createPlayer();
  Object.assign(player, fresh);
  world.player = player;
  return player;
}

function addFire(world, x, y, fuel = FIRE_FUEL_MAX) {
  world.fires.push({ x, y, fuel, flicker: 0.4 });
}

function addShelter(world, x, y) {
  world.shelters.push({ x, y });
}

function addWolf(world, x, y) {
  world.wolves.push({
    x, y, health: 70, attackTimer: 0, stagger: 0,
    howlTimer: 0, howled: true, phase: 1.2, dead: false, fleeing: false,
  });
}

/**
 * Siapkan scene bernama `name` (start | gather | night | base) di `world`
 * dan kembalikan layar yang digambar. Nama lain = start.
 */
export function stageShot(name, world, player, ui) {
  resetWorld(world, 1);
  resetPlayer(world, player);
  const p = world.player;
  ui.craftOpen = false;
  world.rain = false;
  world.message = '';

  if (name === 'gather') {
    // Siang: pemain menebang pohon dekat tengah pulau, menu craft terbuka.
    world.time = 0.3;
    world.day = 1;
    let tree = null;
    let treeD = Infinity;
    for (const n of world.nodes) {
      if (n.kind !== 'tree') continue;
      const d = Math.hypot(n.x - 900, n.y - 600);
      if (d < treeD) { treeD = d; tree = n; }
    }
    if (tree) {
      p.x = tree.x - 62;
      p.y = tree.y + 10;
      p.facing = 1;
      tree.hitsLeft = 2;
    }
    p.gatherAnim = 0.35;
    p.inv = { wood: 4, stone: 3, berry: 2, fiber: 3 };
    p.health = 94;
    p.hunger = 78;
    p.warmth = 96;
    addFire(world, p.x + 150, p.y + 110, 62);
    ui.craftOpen = true;
    world.message = 'Pohon — 2 pukulan lagi.';
    world.messageTimer = 99;
    return { screen: 'play' };
  }

  if (name === 'night') {
    // Malam: api menyala, dua serigala mengancam, pemain kedinginan.
    world.time = 0.8;
    world.day = 1;
    p.x = 900;
    p.y = 600;
    p.health = 78;
    p.hunger = 55;
    p.warmth = 45;
    p.inv = { wood: 3, stone: 2, berry: 4, fiber: 1 };
    p.hasAxe = true;
    addFire(world, p.x + 70, p.y + 46, 80);
    addWolf(world, p.x + 250, p.y - 90);
    addWolf(world, p.x - 230, p.y + 130);
    world.message = 'Malam tiba — serigala mengintai! Dekati api atau lawan (Spasi).';
    world.messageTimer = 99;
    return { screen: 'play' };
  }

  if (name === 'base') {
    // Hari ke-3: base jadi — pondok + 2 api + obor + inventory penuh.
    world.time = 0.25;
    world.day = 3;
    p.x = 900;
    p.y = 600;
    p.health = 92;
    p.hunger = 80;
    p.warmth = 100;
    p.inv = { wood: 12, stone: 9, berry: 6, fiber: 8 };
    p.torches = 1;
    p.hasAxe = true;
    addFire(world, p.x + 70, p.y + 46, 88);
    addFire(world, p.x - 260, p.y + 120, 55);
    addShelter(world, p.x - 170, p.y - 70);
    addWolf(world, p.x + 380, p.y - 140);
    world.stats = { gathered: 41, crafted: 4, wolvesBeaten: 2, berriesEaten: 5 };
    world.message = 'Base sudah jadi — bertahan 2 hari lagi!';
    world.messageTimer = 99;
    return { screen: 'play' };
  }

  // start (cover): pagi hari pertama, base kecil + HUD lengkap.
  world.time = 0.1;
  world.day = 1;
  p.x = 900;
  p.y = 600;
  p.health = 96;
  p.hunger = 82;
  p.warmth = 90;
  p.inv = { wood: 6, stone: 4, berry: 3, fiber: 2 };
  addFire(world, p.x + 70, p.y + 46, 92);
  addShelter(world, p.x - 190, p.y - 80);
  world.message = 'Selamat datang di Pulau Lestari! Kumpulkan kayu, batu, beri, serat.';
  world.messageTimer = 99;
  return { screen: 'play' };
}
