// Pulau Lestari — titik masuk: loop game, layar, wiring input + suara + screenshot.
import { VIEW, DAY_LENGTH } from './config.js';
import { createWorld, resetWorld, stepWorld, EVENT_DAY, EVENT_HURT, EVENT_OVER, EVENT_WIN, EVENT_GATHER, EVENT_CRAFT, EVENT_EAT } from './world.js';
import { createPlayer, movePlayer, gather, eatBerry, attack, sleep } from './player.js';
import { craft, RECIPES } from './craft.js';
import { drawWorld, drawTitle, drawEnd, SCREEN_TITLE, SCREEN_PLAY, SCREEN_OVER } from './render.js';
import { drawHud } from './hud.js';
import { createInput, bindInput } from './input.js';
import { createAudio, sfx, ambientFire } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
canvas.width = VIEW.width;
canvas.height = VIEW.height;

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed') || 1) || 1;

const world = createWorld(seed);
const player = createPlayer();
world.player = player;
const input = createInput();
const audio = createAudio();
const ui = { craftOpen: false };

let screen = SCREEN_TITLE;
let elapsed = 0;
let lastTime = 0;
let shotFrozen = false;

function setStatus(text) {
  statusEl.textContent = text;
}

function startGame() {
  if (screen !== SCREEN_TITLE) return;
  screen = SCREEN_PLAY;
  setStatus('Bermain. Kumpulkan kayu, batu, beri dan serat. Bangun api unggun sebelum malam.');
}

function restartGame() {
  resetWorld(world, seed);
  const fresh = createPlayer();
  Object.assign(player, fresh);
  world.player = player;
  ui.craftOpen = false;
  screen = SCREEN_TITLE;
  setStatus('Pulau Lestari. Tekan Enter untuk mulai.');
}

input.onStart = startGame;
input.onRestart = () => { if (screen === SCREEN_OVER || world.over || world.won) restartGame(); };
input.onGather = () => {
  if (screen !== SCREEN_PLAY) return;
  const ev = gather(world);
  if (ev & EVENT_GATHER) sfx.pickup(audio);
};
input.onAttack = () => {
  if (screen !== SCREEN_PLAY) return;
  attack(world);
  sfx.chop(audio);
};
input.onEat = () => {
  if (screen !== SCREEN_PLAY) return;
  if (eatBerry(world) & EVENT_EAT) sfx.eat(audio);
};
input.onSleep = () => {
  if (screen !== SCREEN_PLAY) return;
  sleep(world);
};
input.onToggleCraft = () => {
  if (screen !== SCREEN_PLAY) return;
  ui.craftOpen = !ui.craftOpen;
  input.craftOpen = ui.craftOpen;
};
input.onCraft = (num) => {
  if (screen !== SCREEN_PLAY) return;
  const recipe = RECIPES[num - 1];
  if (!recipe) return;
  if (craft(world, recipe.id) & EVENT_CRAFT) sfx.craft(audio);
};
input.onMute = () => {
  audio.muted = !audio.muted;
  input.muted = audio.muted;
  world.message = audio.muted ? 'Suara dimatikan (M untuk nyalakan).' : 'Suara dinyalakan.';
  world.messageTimer = 2;
};
input.onClick = () => {
  if (screen === SCREEN_TITLE) startGame();
};
bindInput(input, canvas);

function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000 || 0.016);
  lastTime = now;
  elapsed += dt;
  ctx.clearRect(0, 0, VIEW.width, VIEW.height);

  if (shotFrozen) {
    // Mode screenshot: dunia diam, gambar frame yang sama setiap frame.
    drawWorld(ctx, world, 1.0);
    drawHud(ctx, world, ui);
    window.__shotReady = true;
    requestAnimationFrame(frame);
    return;
  }

  if (screen === SCREEN_TITLE) {
    drawTitle(ctx, world);
  } else if (screen === SCREEN_PLAY) {
    movePlayer(world, dt, input);
    const events = stepWorld(world, dt, input);
    if (events & EVENT_DAY) sfx.day(audio);
    if (events & EVENT_HURT) sfx.hurt(audio);
    if (events & EVENT_WIN) { sfx.win(audio); screen = SCREEN_OVER; }
    else if (events & EVENT_OVER) { sfx.over(audio); screen = SCREEN_OVER; }
    ambientFire(audio, world, dt);
    drawWorld(ctx, world, elapsed);
    drawHud(ctx, world, ui);
    if (world.sleeping) {
      ctx.fillStyle = 'rgba(8,12,40,0.45)';
      ctx.fillRect(0, 0, VIEW.width, VIEW.height);
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 34px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('💤 Tidur nyenyak... pagi segera tiba.', VIEW.width / 2, VIEW.height / 2);
      ctx.textAlign = 'left';
    }
  } else {
    drawEnd(ctx, world);
  }
  requestAnimationFrame(frame);
}

if (shotName) {
  // Mode screenshot (?shot=start|gather|night|base&seed=1): bangun scene
  // deterministik dari kode game sendiri, lalu bekukan dan gambar.
  stageShot(shotName, world, player, ui);
  screen = SCREEN_PLAY;
  shotFrozen = true;
  drawWorld(ctx, world, 1.0);
  drawHud(ctx, world, ui);
  window.__shotReady = true;
  setStatus(`Screenshot scene ${shotName} dari Pulau Lestari.`);
} else {
  setStatus('Pulau Lestari. Tekan Enter atau klik untuk mulai.');
}
requestAnimationFrame(frame);
