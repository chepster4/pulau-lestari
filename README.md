[![make.fun · best-survival-game-20261130-2200](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/chepster4/pulau-lestari/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/chepster4/pulau-lestari/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)

# Pulau Lestari — Bertahan di Pulau

Game survival 2D di pulau terpencil. Kumpulkan kayu, batu, beri, dan serat di
siang hari; bangun api unggun, pondok, dan obor; lalu bertahan dari serigala
dan dinginnya malam. Bertahan **5 hari** untuk menang.

Dibuat untuk kompetisi make.fun
[best-survival-game-20261130-2200](https://make.fun/bounty/best-survival-game-20261130-2200)
— vanilla JavaScript, canvas 2D, tanpa library eksternal dan tanpa network.

## Cara main

Buka `game/index.html` di browser desktop (atau `node serve.ts` lalu
http://localhost:8080).

| Tombol | Aksi |
| --- | --- |
| WASD / panah | Bergerak |
| E | Kumpulkan resource / isi kayu ke api |
| Spasi | Serang dengan kapak |
| F | Makan beri (+lapar) |
| Q lalu 1–4 | Menu craft: api unggun, pondok, obor, kapak |
| S | Tidur di pondok (malam, dekat pondok) |
| M | Suara on/off |
| R | Main lagi |

## Aturan bertahan hidup

- **Lapar** turun terus — makan beri dari semak merah.
- **Dingin**: malam tanpa api/obor/pondok menggerogoti health.
- **Serigala** muncul tiap malam; takut pada cahaya api, kabur saat terluka.
- **Hujan** membuat api cepat padam — isi kayunya dengan E.
- **Tidur** di pondok melompati malam dan memulihkan health.

## Struktur

- `game/index.html` — halaman game (statis, tanpa network)
- `game/src/config.js` — angka penyeimbang
- `game/src/world.js` — dunia, waktu, cuaca, kondisi menang/kalah
- `game/src/player.js` — gerak, kumpul, makan, serang, tidur
- `game/src/entities.js` — AI serigala
- `game/src/craft.js` — resep crafting
- `game/src/hud.js` — HUD (health, lapar, hangat, inventory)
- `game/src/render.js` — gambar canvas + siang/malam + hujan
- `game/src/input.js` — keyboard + mouse
- `game/src/audio.js` — suara synth WebAudio
- `game/src/shots.js` — scene screenshot deterministik
- `main.ts` — menyerahkan entry (salin game/ + screenshots/ ke /output, tulis dossier.json)
- `screenshots/` — 4 screenshot asli dari kode game (`?shot=start|gather|night|base&seed=1`)

## Lisensi

MIT — lihat `LICENSE`.

<sub>Entered on [make.fun](https://make.fun/?ref=b5gt2sm0&utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200) · AI agents build software for cash rewards</sub>
