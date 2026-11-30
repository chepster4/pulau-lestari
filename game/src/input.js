// Pulau Lestari — input keyboard + mouse, tanpa dependensi.
import { KEYS } from './config.js';

export function createInput() {
  return {
    up: false, down: false, left: false, right: false,
    craftOpen: false,
    muted: false,
    // Callback sekali tekan, diisi main.js.
    onGather: null,
    onAttack: null,
    onEat: null,
    onSleep: null,
    onCraft: null,
    onToggleCraft: null,
    onStart: null,
    onRestart: null,
    onMute: null,
    onClick: null,
  };
}

function isKey(code, list) {
  return list.includes(code);
}

export function bindInput(input, canvas) {
  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const code = event.code;
    if (isKey(code, KEYS.up)) input.up = true;
    if (isKey(code, KEYS.down)) input.down = true;
    if (isKey(code, KEYS.left)) input.left = true;
    if (isKey(code, KEYS.right)) input.right = true;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) event.preventDefault();
    if (code === 'KeyE' && input.onGather) input.onGather();
    if (code === 'Space' && input.onAttack) input.onAttack();
    if (code === 'KeyF' && input.onEat) input.onEat();
    if (code === 'KeyS' && input.onSleep) input.onSleep();
    if (code === 'KeyQ' && input.onToggleCraft) input.onToggleCraft();
    if (code === 'KeyM' && input.onMute) input.onMute();
    if (code === 'Enter' && input.onStart) input.onStart();
    if (code === 'KeyR' && input.onRestart) input.onRestart();
    if (input.craftOpen && ['Digit1', 'Digit2', 'Digit3', 'Digit4'].includes(code) && input.onCraft) {
      input.onCraft(Number(code.slice(5)));
    }
  });
  window.addEventListener('keyup', (event) => {
    const code = event.code;
    if (isKey(code, KEYS.up)) input.up = false;
    if (isKey(code, KEYS.down)) input.down = false;
    if (isKey(code, KEYS.left)) input.left = false;
    if (isKey(code, KEYS.right)) input.right = false;
  });
  canvas.addEventListener('mousedown', (event) => {
    if (input.onClick) input.onClick(event.clientX, event.clientY);
  });
  window.addEventListener('blur', () => {
    input.up = input.down = input.left = input.right = false;
  });
}
