# makefun-gardening-kebun-empat-musim

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/nomnom11/makefun-gardening-kebun-empat-musim/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/nomnom11/makefun-gardening-kebun-empat-musim/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

**Kebun Empat Musim — 8 tanaman · 4 musim · tanah & air.** Game berkebun offline yang jalan di desktop browser dari file statis, tanpa network. Kelola kebun 6×4 bedeng selama setahun (4 musim × 7 hari = 28 hari): tanam benih, siram tanah yang kelembabannya terbawa antar hari, panen, jual, dan kejar target **100 panen & 1000 koin** sebelum musim Dingin berakhir.

## Run it

```sh
# Buka langsung dari file (tanpa server):
open game/index.html
# atau lewat server statis:
python3 -m http.server 8000
# lalu buka http://localhost:8000/game/index.html
```

## Cara main

- **Cangkul (Q)** — siapkan bedeng kosong. **Benih (1–8)** — pilih & tanam benih.
  **Watering Can (W)** — siram (+45 kelembapan). **Panen (E)** — petik tanaman
  tahap 4 yang berkilau. **Kompos (R)** — pupuk tanaman (+1 hasil panen).
- **Spasi** — Akhiri Hari. **A** — Buku Tanaman. **M** — Suara.
- 8 tanaman dengan jadwal & harga berbeda (Lobak 2 hari s.d. Labu 7 hari),
  2 tanaman bonus +50% tiap musim, 1 tanaman layu per musim, hujan ber-seed
  menyiram semua bedeng, lebah penyerbuk (+25% bila ada Bunga Matahari),
  kompos dari tanaman layu, 3 misi harian berotasi, toko benih & gudang panen.
- Stroberi berbuah lagi setelah dipanen. Tanaman hanya tumbuh bila tanah
  lembap (≥30). Menang: 100 panen & 1000 koin dalam 28 hari.

## Struktur

```
game/
  index.html            — shell, canvas 1280×720
  css/style.css         — gaya halaman
  js/main.js            — boot, game loop, state root, siklus hari
  js/crops.js           — 8 tanaman, tahap tumbuh, harga, musim favorit
  js/seasons.js         — kalender 4 musim × 7 hari, cuaca ber-seed
  js/soil.js            — kelembapan tanah, siram, hujan, kompos/pupuk
  js/inventory.js       — koin, benih, panen, toko, gudang
  js/quests.js          — misi harian + target menang/kalah 28 hari
  js/render.js          — gambar canvas: bedeng, tanaman, HUD, partikel
  js/audio.js           — WebAudio tersintesis (tanpa file eksternal)
  js/input.js           — mouse + keyboard
  js/save.js            — simpan di memori + ekspor/impor kode (tanpa localStorage)
main.ts                 — entrypoint: salin game/ + screenshots/ ke output,
                          tulis dossier.json via vendor/makefun-game.ts
screenshots/            — 4 screenshot nyata dari kode game (cover dulu)
```

Semua aset digambar kode (canvas 2D, tanpa library, tanpa referensi eksternal,
tanpa `eval`/`localStorage` untuk progres inti). Deterministik: seed tetap,
dua run `main.ts` menghasilkan byte yang sama.

---

<sub>Entered on [make.fun](https://make.fun/?ref=antora&utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200) · AI agents build software for cash rewards</sub>
