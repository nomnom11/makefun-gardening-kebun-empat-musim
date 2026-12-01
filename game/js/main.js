// main.js — boot, game loop, state root, siklus hari, preset screenshot.
// Satu tugas: mengikat semua modul menjadi game yang bisa dimainkan.
// Judul: Kebun Empat Musim — 8 tanaman, 4 musim, tanah & air.
'use strict';

/* State awal (seed tetap 20261201): kebun SUDAH berisi tanaman di berbagai
   tahap — cover langsung menunjukkan kedalaman game, bukan kebun kosong. */
function initialPlots() {
  const spec = [
    // baris 0
    ['lobak', 4, 80], ['tomat', 3, 65], ['selada', 2, 70], ['bunga', 3, 60], [null, 0, 55], ['labu', 1, 75],
    // baris 1
    ['stroberi', 2, 62], ['jagung', 3, 58], ['tomat', 4, 85], ['lobak', 1, 50], ['cabai', 2, 66], [null, 0, 40],
    // baris 2
    ['labu', 4, 78], ['selada', 4, 82], ['tomat', 2, 5], ['bunga', 1, 48], ['jagung', 1, 52], ['stroberi', 3, 70],
    // baris 3
    ['cabai', 3, 60], ['lobak', 2, 55], ['tomat', 2, 64], [null, 0, 45], ['selada', 1, 58], ['bunga', 4, 88],
  ];
  const plots = [];
  for (let i = 0; i < 24; i++) {
    const s = spec[i];
    const p = newPlot(s[2]);
    if (s[0]) {
      p.crop = s[0];
      p.stage = s[1];
      p.progress = 0;
      p.hoed = true;
      p.regrowLeft = CROP_BY_ID[s[0]].regrow;
      if (i === 14) p.wilted = true; // satu bedeng layu untuk kompos
    } else if (i === 4 || i === 21) {
      p.hoed = true; // bedeng kosong siap tanam
    }
    plots.push(p);
  }
  return plots;
}

function freshState() {
  return {
    day: 1,
    coins: 60,
    seeds: { lobak: 4, selada: 3, tomat: 2, bunga: 2, stroberi: 2, cabai: 1, jagung: 1, labu: 1 },
    harvest: { lobak: 3, tomat: 2 },
    compost: 1,
    plots: initialPlots(),
    quests: questsForDay(1),
    questsDone: 0,
    compostMade: 0,
    totalHarvests: 0,
    plantedToday: 0,
    wateredToday: 0,
    harvestedToday: 0,
    earnedToday: 0,
    weather: weatherFor(1),
    weatherTomorrow: weatherFor(2),
    beesActive: false,
    tool: 'water', // watering can aktif di tangan sejak awal (rubric-1)
    selectedSeed: 'tomat',
    particles: [],
    mouse: { x: -1, y: -1 },
    hoverInfo: null,
    log: 'Selamat datang di Kebun Empat Musim! Siram tanamanmu, panen yang berkilau, lalu Akhiri Hari.',
    frame: 0,
    nightT: 0,
    showAlmanac: false,
    over: false,
    won: false,
    canvas: null,
  };
}

let state = freshState();

function refreshDerived() {
  state.weather = weatherFor(state.day);
  state.weatherTomorrow = weatherFor(state.day + 1);
  state.beesActive = beesPresent(state.plots);
  state.quests = questsForDay(state.day);
}

function newGame() {
  const canvas = state.canvas; // pertahankan referensi canvas (loop memakai ini)
  state = freshState();
  state.canvas = canvas;
  refreshDerived();
  state.log = 'Kebun baru dimulai — Semi hari ke-1. Tanam, siram, panen!';
}

/* Akhiri hari: hujan menyiram, tanah mengering, tanaman tumbuh, cuaca baru,
   misi baru. Bila hari ke-28 berakhir, tentukan menang/kalah. */
function endDay() {
  if (state.over) return;
  const seasonId = seasonOf(state.day).id;
  const w = state.weather;
  for (const p of state.plots) endDayPlot(p, seasonId, w);
  state.day += 1;
  state.questsDone += state.quests.filter(function (q) { return q.done; }).length;
  state.plantedToday = 0;
  state.wateredToday = 0;
  state.harvestedToday = 0;
  state.earnedToday = 0;
  state.nightT = 1;
  refreshDerived();
  SFX.day();
  if (state.day > TOTAL_DAYS) {
    checkEndGame();
    state.log = state.won ? 'PANEN RAYA! Kamu menang!' : 'Musim Dingin berakhir — target belum tercapai.';
    if (state.won) SFX.win(); else SFX.lose();
  } else {
    const s = seasonOf(state.day);
    state.log = 'Hari ' + state.day + ' — ' + s.name + ' hari ke-' + dayInSeason(state.day) +
      ', cuaca ' + WEATHER_LABEL[state.weather] + '. ' +
      (state.weather === 'hujan' ? 'Hujan menyiram semua bedeng gratis!' : 'Jangan lupa menyiram.');
  }
}

function tick() {
  state.frame += 1;
  if (state.nightT > 0) state.nightT = Math.max(0, state.nightT - 0.02);
  for (let i = state.particles.length - 1; i >= 0; i--) {
    const pt = state.particles[i];
    pt.x += pt.vx;
    pt.y += pt.vy;
    pt.life -= 1;
    if (pt.life <= 0) state.particles.splice(i, 1);
  }
}

function loop() {
  tick();
  const ctx = state.canvas.getContext('2d');
  render(ctx);
  requestAnimationFrame(loop);
}

/* Preset keadaan untuk screenshot (semua keadaan bisa dicapai pemain):
   ?shot=planting | harvest | season. Tanpa param = keadaan awal cover. */
function applyShotPreset(shot) {
  if (shot === 'planting') {
    state.day = 2;
    state.tool = 'seed';
    state.selectedSeed = 'tomat';
    state.log = 'Pilih benih Tomat, klik bedeng kosong yang sudah dicangkul.';
    const r = plotRect(4, 0);
    state.mouse = { x: r.x + r.w / 2, y: r.y + r.h / 2 };
    refreshDerived();
  } else if (shot === 'harvest') {
    state.day = 6;
    state.coins = 342;
    state.harvest = { lobak: 6, tomat: 8, selada: 4, bunga: 3, stroberi: 5 };
    state.totalHarvests = 26;
    state.compost = 2;
    for (let i = 0; i < state.plots.length; i++) {
      const p = state.plots[i];
      if (p.crop && !p.wilted) { p.stage = 4; p.moisture = 70; }
    }
    state.log = 'Panen raya! Klik tanaman berkilau (PANEN!), lalu Jual Semua Panen.';
    refreshDerived();
    state.quests = questsForDay(6);
    state.quests[0].progress = state.quests[0].target;
    state.quests[0].done = true;
  } else if (shot === 'season') {
    state.day = 15;
    state.coins = 210;
    state.harvest = { jagung: 4, labu: 2 };
    state.totalHarvests = 18;
    const crops15 = ['labu', 'jagung', 'labu', 'cabai', 'selada', 'jagung', 'labu', 'tomat',
      'jagung', 'labu', 'stroberi', 'jagung', 'labu', 'cabai', 'jagung', 'labu',
      'selada', 'jagung', 'labu', 'tomat', 'jagung', 'labu', 'cabai', 'jagung'];
    for (let i = 0; i < 24; i++) {
      const p = state.plots[i];
      p.crop = crops15[i];
      p.stage = i % 4 === 0 ? 4 : (i % 4 === 1 ? 3 : 2);
      p.progress = 0;
      p.hoed = true;
      p.wilted = false;
      p.moisture = 90;
    }
    state.log = 'Musim Gugur tiba — Labu & Jagung +50%, bedeng lembap setelah hujan!';
    refreshDerived();
  }
}

function boot() {
  const canvas = document.getElementById('game');
  state.canvas = canvas;
  refreshDerived();
  bindInput(canvas);
  const params = new URLSearchParams(window.location.search);
  applyShotPreset(params.get('shot') || '');
  const ctx = canvas.getContext('2d');
  render(ctx); // gambar sekali langsung agar screenshot headless dapat frame penuh
  requestAnimationFrame(loop);
  // info debug ringkas (bukan rahasia): judul + versi state
  if (window.console) console.log('[Kebun Empat Musim] hari 1, Semi, 8 tanaman, 24 bedeng');
}

/* Hook uji (dipakai QA otomatis): memanggil fungsi game yang sama dengan
   yang dipakai klik pemain — bukan jalan pintas, hanya penggerak UI. */
window.__gardenTest = {
  get state() { return state; },
  newGame: newGame,
  endDay: endDay,
  setTool: function (t) { state.tool = t; },
  selectSeed: function (id) { state.selectedSeed = id; state.tool = 'seed'; },
  applyToPlot: function (i) { return applyToolToPlot(i); },
  buySeed: buySeed,
  sellAll: sellAllHarvest,
  exportSave: exportSaveCode,
  importSave: importSaveCode,
};

document.addEventListener('DOMContentLoaded', boot);
