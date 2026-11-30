// Pulau Lestari — render canvas: pulau, resource, bangunan, pemain, serigala,
// siklus siang-malam, hujan, dan layar judul / menang / kalah.
import { VIEW, WORLD, PLAYER, WOLF, RESOURCE, WIN_DAYS } from './config.js';
import { ISLAND, isNight, isDusk, darkness } from './world.js';
import { roundRect } from './hud.js';

function camera(world) {
  const p = world.player;
  const x = Math.max(0, Math.min(WORLD.width - VIEW.width, p.x - VIEW.width / 2));
  const y = Math.max(0, Math.min(WORLD.height - VIEW.height, p.y - VIEW.height / 2));
  return { x, y };
}

function drawTree(ctx, node) {
  const sway = Math.sin(node.sway + node.x * 0.01) * 3;
  ctx.fillStyle = '#6b4423';
  ctx.fillRect(node.x - 5, node.y - 8, 10, 26);
  ctx.fillStyle = node.hitsLeft < node.maxHits ? '#3f8f4f' : '#2f7a3d';
  ctx.beginPath();
  ctx.arc(node.x + sway, node.y - 26, 26, 0, Math.PI * 2);
  ctx.arc(node.x - 16 + sway, node.y - 10, 18, 0, Math.PI * 2);
  ctx.arc(node.x + 16 + sway, node.y - 10, 18, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.beginPath();
  ctx.arc(node.x - 8 + sway, node.y - 34, 9, 0, Math.PI * 2);
  ctx.fill();
}

function drawRock(ctx, node) {
  ctx.fillStyle = '#7d838d';
  ctx.beginPath();
  ctx.moveTo(node.x - 24, node.y + 12);
  ctx.lineTo(node.x - 14, node.y - 16);
  ctx.lineTo(node.x + 8, node.y - 20);
  ctx.lineTo(node.x + 24, node.y + 4);
  ctx.lineTo(node.x + 14, node.y + 14);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#9aa0aa';
  ctx.beginPath();
  ctx.moveTo(node.x - 14, node.y - 16);
  ctx.lineTo(node.x + 8, node.y - 20);
  ctx.lineTo(node.x + 2, node.y - 2);
  ctx.closePath();
  ctx.fill();
}

function drawBush(ctx, node) {
  ctx.fillStyle = '#2c6e35';
  ctx.beginPath();
  ctx.arc(node.x - 12, node.y, 16, 0, Math.PI * 2);
  ctx.arc(node.x + 12, node.y - 4, 17, 0, Math.PI * 2);
  ctx.arc(node.x, node.y - 12, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d23b4e';
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * Math.PI * 2 + node.sway;
    ctx.beginPath();
    ctx.arc(node.x + Math.cos(a) * 13, node.y - 4 + Math.sin(a) * 9, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawGrass(ctx, node) {
  ctx.strokeStyle = '#c9a94f';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  for (let i = -2; i <= 2; i += 1) {
    ctx.beginPath();
    ctx.moveTo(node.x + i * 7, node.y + 8);
    ctx.quadraticCurveTo(node.x + i * 7 + 4, node.y - 8, node.x + i * 9, node.y - 18 - Math.abs(i) * -2);
    ctx.stroke();
  }
}

function drawFire(ctx, fire, t) {
  // Lingkaran batu.
  ctx.fillStyle = '#6f6f6f';
  for (let i = 0; i < 7; i += 1) {
    const a = (i / 7) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(fire.x + Math.cos(a) * 26, fire.y + Math.sin(a) * 12, 7, 0, Math.PI * 2);
    ctx.fill();
  }
  if (fire.fuel <= 0) {
    ctx.fillStyle = '#333';
    ctx.beginPath();
    ctx.arc(fire.x, fire.y, 10, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  // Cahaya api.
  const glow = ctx.createRadialGradient(fire.x, fire.y, 8, fire.x, fire.y, 150 + fire.flicker * 30);
  glow.addColorStop(0, 'rgba(255,170,40,0.5)');
  glow.addColorStop(1, 'rgba(255,170,40,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(fire.x, fire.y, 180, 0, Math.PI * 2);
  ctx.fill();
  // Api berkobar.
  const fl = 1 + fire.flicker * 0.25 + Math.sin(t * 9) * 0.08;
  ctx.fillStyle = '#ff7a1a';
  ctx.beginPath();
  ctx.moveTo(fire.x - 14, fire.y + 6);
  ctx.quadraticCurveTo(fire.x - 10, fire.y - 26 * fl, fire.x, fire.y - 34 * fl);
  ctx.quadraticCurveTo(fire.x + 10, fire.y - 26 * fl, fire.x + 14, fire.y + 6);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffd23e';
  ctx.beginPath();
  ctx.moveTo(fire.x - 8, fire.y + 6);
  ctx.quadraticCurveTo(fire.x - 5, fire.y - 14 * fl, fire.x, fire.y - 20 * fl);
  ctx.quadraticCurveTo(fire.x + 5, fire.y - 14 * fl, fire.x + 8, fire.y + 6);
  ctx.closePath();
  ctx.fill();
  // Kayu bakar bersilang.
  ctx.strokeStyle = '#5a3a1e';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(fire.x - 16, fire.y + 8);
  ctx.lineTo(fire.x + 16, fire.y - 4);
  ctx.moveTo(fire.x + 16, fire.y + 8);
  ctx.lineTo(fire.x - 16, fire.y - 4);
  ctx.stroke();
}

function drawShelter(ctx, s) {
  ctx.fillStyle = '#8a6b3f';
  ctx.beginPath();
  ctx.moveTo(s.x - 52, s.y + 30);
  ctx.lineTo(s.x, s.y - 44);
  ctx.lineTo(s.x + 52, s.y + 30);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#6b4f2a';
  ctx.beginPath();
  ctx.moveTo(s.x - 52, s.y + 30);
  ctx.lineTo(s.x, s.y - 44);
  ctx.lineTo(s.x, s.y + 30);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#3a2a12';
  ctx.beginPath();
  ctx.moveTo(s.x - 14, s.y + 30);
  ctx.lineTo(s.x - 14, s.y + 2);
  ctx.lineTo(s.x + 14, s.y + 2);
  ctx.lineTo(s.x + 14, s.y + 30);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#c9a94f';
  ctx.lineWidth = 3;
  for (let i = -2; i <= 2; i += 1) {
    ctx.beginPath();
    ctx.moveTo(s.x + i * 20 - 8, s.y - 18 + Math.abs(i) * 8);
    ctx.lineTo(s.x + i * 20 + 8, s.y + 26);
    ctx.stroke();
  }
}

function drawPlayer(ctx, p, t) {
  const bob = p.moving ? Math.sin(p.walkPhase) * 3 : Math.sin(t * 2) * 1.5;
  const x = p.x;
  const y = p.y + bob * 0.4;
  // Bayangan.
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(x, p.y + 20, 20, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  // Kaki.
  ctx.fillStyle = '#3a2e22';
  const step = p.moving ? Math.sin(p.walkPhase) * 7 : 0;
  ctx.fillRect(x - 10, p.y + 10 + step * 0.3, 8, 12);
  ctx.fillRect(x + 2, p.y + 10 - step * 0.3, 8, 12);
  // Badan (jaket hijau penjelajah).
  ctx.fillStyle = '#3f7d4e';
  roundRect(ctx, x - 14, p.y - 8, 28, 24, 8);
  ctx.fill();
  ctx.fillStyle = '#2c5a37';
  ctx.fillRect(x - 14, p.y + 6, 28, 5);
  // Kepala + topi.
  ctx.fillStyle = '#e8b98a';
  ctx.beginPath();
  ctx.arc(x, p.y - 18, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#8a6b3f';
  ctx.beginPath();
  ctx.arc(x, p.y - 22, 13, Math.PI, 0);
  ctx.fill();
  ctx.fillRect(x - 16, p.y - 24, 32, 4);
  // Mata melihat ke arah hadap.
  ctx.fillStyle = '#222';
  ctx.beginPath();
  ctx.arc(x + p.facing * 4 - 4, p.y - 18, 2, 0, Math.PI * 2);
  ctx.arc(x + p.facing * 4 + 4, p.y - 18, 2, 0, Math.PI * 2);
  ctx.fill();
  // Kapak di tangan (ayunan saat attackAnim).
  const swing = p.attackAnim > 0 ? Math.sin((0.3 - p.attackAnim) / 0.3 * Math.PI) * -1.2 : -0.3;
  ctx.save();
  ctx.translate(x + p.facing * 14, p.y - 2);
  ctx.rotate(p.facing * swing + (p.facing < 0 ? Math.PI : 0));
  ctx.strokeStyle = '#6b4423';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(16, -6);
  ctx.stroke();
  ctx.fillStyle = '#c0c8d0';
  ctx.beginPath();
  ctx.moveTo(16, -6);
  ctx.lineTo(26, -14);
  ctx.lineTo(28, -4);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  // Obor di tangan kiri bila ada.
  if (p.torches > 0) {
    ctx.fillStyle = '#ff9a2a';
    ctx.beginPath();
    ctx.arc(x - p.facing * 18, p.y - 12, 6 + Math.sin(t * 10) * 1.5, 0, Math.PI * 2);
    ctx.fill();
    const glow = ctx.createRadialGradient(x - p.facing * 18, p.y - 12, 4, x - p.facing * 18, p.y - 12, 90);
    glow.addColorStop(0, 'rgba(255,170,40,0.35)');
    glow.addColorStop(1, 'rgba(255,170,40,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x - p.facing * 18, p.y - 12, 90, 0, Math.PI * 2);
    ctx.fill();
  }
  // Animasi kumpul: tangan naik-turun.
  if (p.gatherAnim > 0) {
    ctx.strokeStyle = '#3a2e22';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x + p.facing * 12, p.y - 4);
    ctx.lineTo(x + p.facing * 26, p.y - 18 - Math.sin(p.gatherAnim * 30) * 6);
    ctx.stroke();
  }
}

function drawWolf(ctx, wolf, t) {
  const x = wolf.x;
  const y = wolf.y + Math.sin(wolf.phase) * 2;
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(x, wolf.y + 14, 20, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  const dir = wolf.fleeing ? -1 : 1;
  ctx.fillStyle = '#6f7480';
  // Badan + ekor.
  ctx.beginPath();
  ctx.ellipse(x, y, 24, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x - 22, y - 2);
  ctx.quadraticCurveTo(x - 38, y - 10, x - 34, y + 6);
  ctx.quadraticCurveTo(x - 28, y + 4, x - 22, y + 4);
  ctx.fill();
  // Kepala + telinga + moncong.
  ctx.beginPath();
  ctx.arc(x + 22, y - 8, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x + 14, y - 16);
  ctx.lineTo(x + 17, y - 28);
  ctx.lineTo(x + 22, y - 17);
  ctx.closePath();
  ctx.moveTo(x + 24, y - 17);
  ctx.lineTo(x + 29, y - 28);
  ctx.lineTo(x + 31, y - 15);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#565b66';
  ctx.beginPath();
  ctx.ellipse(x + 32, y - 5, 7, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  // Mata merah menyala di malam hari.
  ctx.fillStyle = '#ff3b30';
  ctx.beginPath();
  ctx.arc(x + 24, y - 11, 2.5, 0, Math.PI * 2);
  ctx.fill();
  // Bar health serigala.
  if (wolf.health < WOLF.maxHealth) {
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.fillRect(x - 22, y - 38, 44, 6);
    ctx.fillStyle = '#e5484d';
    ctx.fillRect(x - 22, y - 38, 44 * (wolf.health / WOLF.maxHealth), 6);
  }
  if (wolf.fleeing) {
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.fillText('!', x - 3, y - 42);
  }
}

function drawSky(ctx, world, t) {
  const dark = darkness(world);
  const night = isNight(world);
  // Matahari / bulan di langit (posisi mengikuti jam).
  const frac = world.time;
  const sx = 120 + frac * (VIEW.width - 240);
  const sy = 120 - Math.sin(frac * Math.PI) * 60;
  if (!night) {
    ctx.fillStyle = '#ffd23e';
    ctx.beginPath();
    ctx.arc(sx, sy, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,210,62,0.25)';
    ctx.beginPath();
    ctx.arc(sx, sy, 48, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = '#e8ecf4';
    ctx.beginPath();
    ctx.arc(sx, 90, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#c8cede';
    ctx.beginPath();
    ctx.arc(sx - 8, 84, 6, 0, Math.PI * 2);
    ctx.arc(sx + 6, 96, 4, 0, Math.PI * 2);
    ctx.fill();
    // Bintang.
    ctx.fillStyle = '#fff';
    for (let i = 0; i < 40; i += 1) {
      const bx = (i * 173) % VIEW.width;
      const by = (i * 97) % 220;
      const tw = 0.4 + 0.6 * Math.abs(Math.sin(t * 2 + i));
      ctx.globalAlpha = tw * (1 - dark * 0.2);
      ctx.fillRect(bx, by, 2, 2);
    }
    ctx.globalAlpha = 1;
  }
}

export function drawWorld(ctx, world, t) {
  const cam = camera(world);
  ctx.save();
  ctx.translate(-cam.x, -cam.y);

  // Laut di luar pulau.
  ctx.fillStyle = '#1b6f8f';
  ctx.fillRect(cam.x - 40, cam.y - 40, VIEW.width + 80, VIEW.height + 80);
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 8; i += 1) {
    const wy = cam.y + ((i * 173 + Math.floor(t * 20)) % (VIEW.height + 120)) - 60;
    ctx.beginPath();
    for (let x = cam.x - 20; x < cam.x + VIEW.width + 20; x += 40) {
      ctx.moveTo(x, wy + Math.sin(x * 0.02 + t) * 4);
      ctx.lineTo(x + 22, wy + Math.sin(x * 0.02 + t) * 4);
    }
    ctx.stroke();
  }

  // Pantai + rumput pulau.
  ctx.fillStyle = '#e8d39a';
  ctx.beginPath();
  ctx.ellipse(ISLAND.cx, ISLAND.cy, ISLAND.rx, ISLAND.ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#69a84f';
  ctx.beginPath();
  ctx.ellipse(ISLAND.cx, ISLAND.cy, ISLAND.rx - 55, ISLAND.ry - 45, 0, 0, Math.PI * 2);
  ctx.fill();
  // Bercak rumput gelap.
  ctx.fillStyle = 'rgba(46,110,53,0.5)';
  for (let i = 0; i < 24; i += 1) {
    const px = ISLAND.cx + Math.sin(i * 2.7) * (ISLAND.rx - 160);
    const py = ISLAND.cy + Math.cos(i * 1.9) * (ISLAND.ry - 120);
    ctx.beginPath();
    ctx.ellipse(px, py, 60 + (i % 5) * 12, 26 + (i % 3) * 8, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Resource (diurutkan y supaya yang bawah menutupi yang atas).
  const sorted = [...world.nodes].sort((a, b) => a.y - b.y);
  for (const node of sorted) {
    if (node.kind === 'tree') drawTree(ctx, node);
    else if (node.kind === 'rock') drawRock(ctx, node);
    else if (node.kind === 'bush') drawBush(ctx, node);
    else drawGrass(ctx, node);
    // Sisa pukulan.
    if (node.hitsLeft < node.maxHits) {
      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      ctx.fillRect(node.x - 18, node.y - 52, 36, 5);
      ctx.fillStyle = '#ffd23e';
      ctx.fillRect(node.x - 18, node.y - 52, 36 * (node.hitsLeft / node.maxHits), 5);
    }
  }

  for (const s of world.shelters) drawShelter(ctx, s);
  for (const fire of world.fires) drawFire(ctx, fire, t);
  for (const wolf of world.wolves) drawWolf(ctx, wolf, t);
  drawPlayer(ctx, world.player, t);

  ctx.restore();

  // Langit: matahari/bulan + gelap malam menutupi dunia (di luar kamera).
  drawSky(ctx, world, t);
  const dark = darkness(world);
  if (dark > 0) {
    ctx.fillStyle = `rgba(8,12,40,${(dark * 0.62).toFixed(3)})`;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    // Cahaya api menembus gelap: lubang terang di sekitar api.
    for (const fire of world.fires) {
      if (fire.fuel <= 0) continue;
      const fx = fire.x - cam.x;
      const fy = fire.y - cam.y;
      const g = ctx.createRadialGradient(fx, fy, 10, fx, fy, 200);
      g.addColorStop(0, 'rgba(255,180,60,0.28)');
      g.addColorStop(1, 'rgba(255,180,60,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(fx, fy, 200, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Hujan.
  if (world.rain) {
    ctx.strokeStyle = 'rgba(180,210,255,0.55)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let i = 0; i < 90; i += 1) {
      const rx = (i * 137 + Math.floor(t * 900)) % (VIEW.width + 40) - 20;
      const ry = (i * 211 + Math.floor(t * 1400)) % (VIEW.height + 40) - 20;
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 6, ry + 18);
    }
    ctx.stroke();
  }

  // Vignette.
  const vg = ctx.createRadialGradient(VIEW.width / 2, VIEW.height / 2, VIEW.height * 0.45, VIEW.width / 2, VIEW.height / 2, VIEW.height * 0.85);
  vg.addColorStop(0, 'rgba(0,0,0,0)');
  vg.addColorStop(1, 'rgba(0,0,0,0.28)');
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
}

function overlay(ctx, title, lines, accent) {
  ctx.fillStyle = 'rgba(5,15,10,0.72)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.fillStyle = accent;
  ctx.font = 'bold 64px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(title, VIEW.width / 2, 250);
  ctx.fillStyle = '#fff';
  ctx.font = '22px system-ui, sans-serif';
  let y = 310;
  for (const line of lines) {
    ctx.fillText(line, VIEW.width / 2, y);
    y += 36;
  }
  ctx.textAlign = 'left';
}

export function drawTitle(ctx, world) {
  drawWorld(ctx, world, 1.2);
  ctx.fillStyle = 'rgba(5,15,10,0.45)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd970';
  ctx.font = 'bold 84px system-ui, sans-serif';
  ctx.fillText('PULAU LESTARI', VIEW.width / 2, 210);
  ctx.fillStyle = '#fff';
  ctx.font = '28px system-ui, sans-serif';
  ctx.fillText('Bertahan 5 hari di pulau — kumpulkan, bangun, lawan malam.', VIEW.width / 2, 262);
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillStyle = '#cfe8c0';
  ctx.fillText('🪵 Kumpulkan kayu, batu, beri, serat   •   🔨 Q: craft api, pondok, obor', VIEW.width / 2, 330);
  ctx.fillText('🐺 Malam datang serigala   •   🍖 F: makan beri   •   S: tidur di pondok', VIEW.width / 2, 362);
  ctx.fillStyle = '#ffd970';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText('Tekan ENTER atau klik untuk mulai', VIEW.width / 2, 440);
  ctx.fillStyle = '#9db8a0';
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillText('WASD / panah untuk bergerak  •  E kumpul  •  Spasi serang  •  M suara', VIEW.width / 2, 480);
  ctx.textAlign = 'left';
}

export function drawEnd(ctx, world) {
  drawWorld(ctx, world, 2);
  const p = world.player;
  if (world.won) {
    overlay(ctx, '🏝 KAMU BERTAHAN!', [
      `Selamat! Kamu bertahan ${WIN_DAYS} hari di Pulau Lestari.`,
      `Terkumpul: ${world.stats.gathered} resource  •  Dibangun: ${world.stats.crafted}  •  Serigala dikalahkan: ${world.stats.wolvesBeaten}`,
      'Tekan R untuk bermain lagi.',
    ], '#ffd970');
  } else {
    overlay(ctx, '☠ GAME OVER', [
      `Kamu bertahan ${world.day - 1} hari ${world.day > 1 ? 'penuh' : ''} di pulau.`,
      `Terkumpul: ${world.stats.gathered} resource  •  Dibangun: ${world.stats.crafted}  •  Serigala dikalahkan: ${world.stats.wolvesBeaten}`,
      'Pulau tidak kenal ampun. Tekan R untuk mencoba lagi.',
    ], '#e5484d');
  }
}

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';
