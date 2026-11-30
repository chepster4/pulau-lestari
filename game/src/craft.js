// Pulau Lestari — crafting: resep, biaya, dan menaruh bangunan di dunia.
import { COSTS, FIRE_FUEL_MAX } from './config.js';
import { EVENT_NONE, EVENT_CRAFT } from './world.js';

export const RECIPES = [
  {
    id: 'campfire', key: '1', name: 'Api Unggun', cost: COSTS.campfire,
    desc: 'Hangat + cahaya. Menakuti serigala. Isi kayu dengan E.',
    needs: '5 kayu, 3 batu',
  },
  {
    id: 'shelter', key: '2', name: 'Pondok', cost: COSTS.shelter,
    desc: 'Tidur di sini (S) untuk lompat ke pagi dan pulih.',
    needs: '8 kayu, 4 serat',
  },
  {
    id: 'torch', key: '3', name: 'Obor', cost: COSTS.torch,
    desc: 'Cahaya yang dibawa — tetap hangat di malam hari.',
    needs: '2 kayu, 1 serat',
  },
  {
    id: 'axe', key: '4', name: 'Kapak Tajam', cost: COSTS.axe,
    desc: 'Serangan +50%. Sekali beli, selamanya.',
    needs: '3 kayu, 2 batu',
  },
];

export function canAfford(player, cost) {
  for (const [res, n] of Object.entries(cost)) {
    if ((player.inv[res] || 0) < n) return false;
  }
  return true;
}

function pay(player, cost) {
  for (const [res, n] of Object.entries(cost)) player.inv[res] -= n;
}

// Craft resep `id`. Api/pondok muncul di depan pemain; obor/kapak langsung dipakai.
export function craft(world, id) {
  const p = world.player;
  const recipe = RECIPES.find((r) => r.id === id);
  if (!recipe) return EVENT_NONE;
  if (world.sleeping || world.over || world.won) return EVENT_NONE;
  if (id === 'axe' && p.hasAxe) {
    world.message = 'Kapak sudah tajam.';
    world.messageTimer = 2;
    return EVENT_NONE;
  }
  if (!canAfford(p, recipe.cost)) {
    const missing = Object.entries(recipe.cost)
      .filter(([res, n]) => (p.inv[res] || 0) < n)
      .map(([res, n]) => `${n - (p.inv[res] || 0)} ${res === 'wood' ? 'kayu' : res === 'stone' ? 'batu' : res === 'fiber' ? 'serat' : 'beri'}`)
      .join(', ');
    world.message = `Kurang bahan untuk ${recipe.name}: butuh ${missing} lagi.`;
    world.messageTimer = 3;
    return EVENT_NONE;
  }
  pay(p, recipe.cost);
  if (id === 'campfire') {
    const x = p.x + p.facing * 70;
    const y = p.y + 46;
    world.fires.push({ x, y, fuel: FIRE_FUEL_MAX, flicker: 0 });
    world.message = 'Api unggun menyala! Hangat dan terang — serigala menjauh.';
  } else if (id === 'shelter') {
    const x = p.x + p.facing * 110;
    const y = p.y - 20;
    world.shelters.push({ x, y });
    world.message = 'Pondok berdiri! Tekan S di dekatnya saat malam untuk tidur.';
  } else if (id === 'torch') {
    p.torches += 1;
    world.message = 'Obor menyala di tanganmu — malam tidak lagi sedingin itu.';
  } else if (id === 'axe') {
    p.hasAxe = true;
    world.message = 'Kapak tajam! Seranganmu +50%.';
  }
  world.messageTimer = 3;
  world.stats.crafted += 1;
  return EVENT_CRAFT;
}
