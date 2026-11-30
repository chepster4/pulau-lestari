// Pulau Lestari — HUD: bar health/lapar/hangat, jam siang-malam, inventory, menu craft.
import { VIEW, DAY_LENGTH, WIN_DAYS, NIGHT_START } from './config.js';
import { isNight, isDusk, darkness } from './world.js';
import { RECIPES, canAfford } from './craft.js';

function bar(ctx, x, y, w, h, frac, fill, label, text) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  roundRect(ctx, x - 2, y - 2, w + 4, h + 4, 6);
  ctx.fill();
  ctx.fillStyle = '#222';
  roundRect(ctx, x, y, w, h, 4);
  ctx.fill();
  ctx.fillStyle = fill;
  roundRect(ctx, x, y, Math.max(0, w * Math.min(1, Math.max(0, frac))), h, 4);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + 8, y + h / 2 + 0.5);
  ctx.textAlign = 'right';
  ctx.fillText(text, x + w - 8, y + h / 2 + 0.5);
  ctx.textAlign = 'left';
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function clockText(world) {
  const mins = Math.floor(world.time * 24 * 60);
  const hh = String(Math.floor(mins / 60)).padStart(2, '0');
  const mm = String(mins % 60).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function drawHud(ctx, world, ui) {
  const p = world.player;
  const night = isNight(world);
  const dusk = isDusk(world);

  // Panel atas kiri: hari + jam + cuaca.
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  roundRect(ctx, 14, 12, 250, 64, 10);
  ctx.fill();
  ctx.fillStyle = '#ffd970';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText(`HARI ${world.day} / ${WIN_DAYS}`, 26, 34);
  ctx.fillStyle = '#fff';
  ctx.font = '16px system-ui, sans-serif';
  const phase = night ? '🌙 Malam' : dusk ? '🌇 Senja' : '☀️ Siang';
  ctx.fillText(`${phase}  ${clockText(world)}${world.rain ? '  🌧 Hujan' : ''}`, 26, 58);

  // Bar status kiri atas.
  const bx = 14;
  let by = 88;
  bar(ctx, bx, by, 250, 22, p.health / p.maxHealth, p.health > 30 ? '#e5484d' : '#ff0000', '❤ Health', `${Math.ceil(p.health)}`);
  by += 30;
  bar(ctx, bx, by, 250, 22, p.hunger / p.maxHunger, '#f5a623', '🍖 Lapar', `${Math.ceil(p.hunger)}`);
  by += 30;
  bar(ctx, bx, by, 250, 22, p.warmth / p.maxWarmth, '#4da6ff', '🔥 Hangat', `${Math.ceil(p.warmth)}`);

  // Sasaran di atas kanan.
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  roundRect(ctx, VIEW.width - 314, 12, 300, 64, 10);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText('🎯 Bertahan 5 hari di pulau', VIEW.width - 300, 34);
  ctx.font = '14px system-ui, sans-serif';
  ctx.fillStyle = '#cfe8c0';
  const goal = world.fires.length === 0
    ? 'Bangun Api Unggun (Q → 1)'
    : world.shelters.length === 0
      ? 'Bangun Pondok (Q → 2), lalu tidur (S)'
      : night
        ? 'Malam! Dekati api atau lawan serigala'
        : 'Kumpulkan kayu, batu, beri, serat';
  ctx.fillText(goal, VIEW.width - 300, 58);

  // Inventory bawah tengah.
  const items = [
    ['🪵', 'Kayu', p.inv.wood],
    ['🪨', 'Batu', p.inv.stone],
    ['🫐', 'Beri', p.inv.berry],
    ['🌾', 'Serat', p.inv.fiber],
  ];
  const slotW = 92;
  const totalW = items.length * slotW + (items.length - 1) * 8;
  let ix = (VIEW.width - totalW) / 2;
  const iy = VIEW.height - 104;
  ctx.font = 'bold 15px system-ui, sans-serif';
  for (const [icon, name, count] of items) {
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    roundRect(ctx, ix, iy, slotW, 52, 10);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'center';
    ctx.fillText(`${icon} ${count}`, ix + slotW / 2, iy + 20);
    ctx.fillStyle = '#cfe8c0';
    ctx.font = '13px system-ui, sans-serif';
    ctx.fillText(name, ix + slotW / 2, iy + 40);
    ctx.font = 'bold 15px system-ui, sans-serif';
    ix += slotW + 8;
  }
  ctx.textAlign = 'left';
  if (p.torches > 0) {
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    roundRect(ctx, ix + 4, iy, 60, 52, 10);
    ctx.fill();
    ctx.fillStyle = '#ffd970';
    ctx.textAlign = 'center';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillText(`🔥×${p.torches}`, ix + 34, iy + 20);
    ctx.fillStyle = '#cfe8c0';
    ctx.font = '13px system-ui, sans-serif';
    ctx.fillText('Obor', ix + 34, iy + 40);
    ctx.textAlign = 'left';
  }

  // Menu craft (Q).
  if (ui.craftOpen) {
    const mw = 430;
    const mh = 44 + RECIPES.length * 62;
    const mx = (VIEW.width - mw) / 2;
    const my = 120;
    ctx.fillStyle = 'rgba(8,20,14,0.92)';
    roundRect(ctx, mx, my, mw, mh, 12);
    ctx.fill();
    ctx.strokeStyle = '#7fb069';
    ctx.lineWidth = 2;
    roundRect(ctx, mx, my, mw, mh, 12);
    ctx.stroke();
    ctx.fillStyle = '#ffd970';
    ctx.font = 'bold 19px system-ui, sans-serif';
    ctx.fillText('🔨 CRAFTING  (tekan 1-4, Q untuk tutup)', mx + 18, my + 28);
    let ry = my + 52;
    for (const r of RECIPES) {
      const afford = canAfford(p, r.cost);
      ctx.fillStyle = afford ? '#ffffff' : '#8a8a8a';
      ctx.font = 'bold 16px system-ui, sans-serif';
      ctx.fillText(`[${r.key}] ${r.name}  —  ${r.needs}`, mx + 18, ry);
      ctx.fillStyle = '#cfe8c0';
      ctx.font = '14px system-ui, sans-serif';
      ctx.fillText(r.desc, mx + 18, ry + 20);
      if (r.id === 'axe' && p.hasAxe) {
        ctx.fillStyle = '#7fb069';
        ctx.fillText('✓ sudah dibuat', mx + mw - 130, ry);
      }
      ry += 62;
    }
  }

  // Pesan dunia (tengah, di atas inventory).
  if (world.message) {
    ctx.font = 'bold 16px system-ui, sans-serif';
    const w = ctx.measureText(world.message).width + 28;
    ctx.fillStyle = 'rgba(0,0,0,0.65)';
    roundRect(ctx, (VIEW.width - w) / 2, VIEW.height - 168, w, 34, 8);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'center';
    ctx.fillText(world.message, VIEW.width / 2, VIEW.height - 150);
    ctx.textAlign = 'left';
  }

  // Bantuan tombol (kiri bawah).
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  roundRect(ctx, 14, VIEW.height - 40, 560, 28, 8);
  ctx.fill();
  ctx.fillStyle = '#e8e8e8';
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText('WASD gerak  •  E kumpul / isi api  •  Spasi serang  •  F makan beri  •  Q craft  •  S tidur  •  M suara', 24, VIEW.height - 22);
}
