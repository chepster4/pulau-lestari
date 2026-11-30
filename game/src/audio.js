// Pulau Lestari — suara synth WebAudio, tanpa file audio eksternal.
export function createAudio() {
  return { ctx: null, muted: false, crackleTimer: 0 };
}

function ensure(audio) {
  if (audio.muted) return null;
  try {
    if (!audio.ctx) audio.ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (audio.ctx.state === 'suspended') void audio.ctx.resume();
    return audio.ctx;
  } catch {
    return null;
  }
}

function tone(audio, freq, dur, type, vol, slideTo) {
  const ctx = ensure(audio);
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ctx.currentTime);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + dur);
  gain.gain.setValueAtTime(vol, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + dur);
}

function noise(audio, dur, vol, filterFreq) {
  const ctx = ensure(audio);
  if (!ctx) return;
  const len = Math.floor(ctx.sampleRate * dur);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = filterFreq;
  const gain = ctx.createGain();
  gain.gain.value = vol;
  src.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  src.start();
}

export const sfx = {
  chop(audio) { noise(audio, 0.09, 0.5, 900); tone(audio, 140, 0.1, 'triangle', 0.25, 70); },
  pickup(audio) { tone(audio, 660, 0.09, 'sine', 0.3, 990); },
  craft(audio) { tone(audio, 330, 0.12, 'square', 0.15, 440); tone(audio, 495, 0.14, 'square', 0.12, 660); },
  eat(audio) { tone(audio, 300, 0.08, 'sine', 0.3, 180); tone(audio, 380, 0.08, 'sine', 0.25, 220); },
  hurt(audio) { tone(audio, 220, 0.2, 'sawtooth', 0.25, 90); },
  wolf(audio) { tone(audio, 420, 0.9, 'sine', 0.12, 700); tone(audio, 630, 0.7, 'sine', 0.08, 900); },
  fire(audio) { noise(audio, 0.25, 0.08, 2500); },
  day(audio) { tone(audio, 523, 0.15, 'sine', 0.2); tone(audio, 659, 0.15, 'sine', 0.2); tone(audio, 784, 0.25, 'sine', 0.2); },
  win(audio) { [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(audio, f, 0.3, 'sine', 0.25), i * 160)); },
  over(audio) { [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(audio, f, 0.35, 'triangle', 0.22), i * 200)); },
};

// Gemerisik api sesekali saat dekat api menyala.
export function ambientFire(audio, world, dt) {
  if (audio.muted || world.fires.length === 0) return;
  audio.crackleTimer -= dt;
  if (audio.crackleTimer <= 0) {
    audio.crackleTimer = 0.4 + Math.random() * 0.9;
    const { dist } = world.fires.reduce((best, f) => {
      const d = Math.hypot(f.x - world.player.x, f.y - world.player.y);
      return d < best.dist ? { dist: d } : best;
    }, { dist: Infinity });
    if (dist < 320) sfx.fire(audio);
  }
}
