// quests.js — misi harian (3 per hari, berotasi ber-seed) + target menang/kalah.
// Satu tugas: tujuan jangka pendek (quest) dan jangka panjang (28 hari).
'use strict';

/* Target akhir: panen 100 tanaman DAN kumpulkan 1000 koin sebelum
   musim Dingin berakhir (akhir hari ke-28). Bot optimal mencapai ~300 panen
   & ~3000 koin; pemain kasual yang rajin mencapai ~120-150 — target ini
   menantang tapi bisa dicapai, bukan hadiah gratis. */
const WIN_HARVESTS = 100;
const WIN_COINS = 1000;

/* Kolam misi harian. progress dihitung dari aksi hari itu. */
const QUEST_POOL = [
  { id: 'harvest5',  text: 'Panen 5 tanaman hari ini',       target: 5,  reward: 12, kind: 'harvest', count: 5 },
  { id: 'harvest8',  text: 'Panen 8 tanaman hari ini',       target: 8,  reward: 18, kind: 'harvest', count: 8 },
  { id: 'water8',    text: 'Siram 8 bedeng hari ini',        target: 8,  reward: 10, kind: 'water',   count: 8 },
  { id: 'plant6',    text: 'Tanam 6 benih hari ini',         target: 6,  reward: 10, kind: 'plant',   count: 6 },
  { id: 'earn60',    text: 'Hasilkan 60 koin hari ini',      target: 60, reward: 15, kind: 'earn',    count: 60 },
  { id: 'harvestTomat', text: 'Panen 3 tomat hari ini',      target: 3,  reward: 14, kind: 'harvestCrop', crop: 'tomat', count: 3 },
  { id: 'harvestLabu',  text: 'Panen 2 labu hari ini',       target: 2,  reward: 16, kind: 'harvestCrop', crop: 'labu', count: 2 },
  { id: 'compost2',  text: 'Ubah 2 tanaman layu jadi kompos', target: 2, reward: 12, kind: 'compost', count: 2 },
  { id: 'plantLabu', text: 'Tanam 2 labu hari ini',          target: 2,  reward: 12, kind: 'plantCrop', crop: 'labu', count: 2 },
  { id: 'waterAll',  text: 'Siram sampai semua bedeng lembap', target: 12, reward: 14, kind: 'water', count: 12 },
];

/* 3 misi untuk satu hari, dipilih deterministik dari nomor hari. */
function questsForDay(day) {
  const rng = makeRng(777 + day * 31);
  const pool = QUEST_POOL.slice();
  const out = [];
  for (let i = 0; i < 3; i++) {
    const idx = Math.floor(rng() * pool.length);
    const q = Object.assign({}, pool.splice(idx, 1)[0]);
    q.progress = 0;
    q.done = false;
    out.push(q);
  }
  return out;
}

/* Catat satu aksi (panen/siram/tanam/koin/kompos) ke misi hari ini. */
function recordAction(kind, cropId, n) {
  n = n || 1;
  for (const q of state.quests) {
    if (q.done) continue;
    let hit = false;
    if (q.kind === kind) hit = true;
    if (q.kind === 'harvestCrop' && kind === 'harvest' && q.crop === cropId) hit = true;
    if (q.kind === 'plantCrop' && kind === 'plant' && q.crop === cropId) hit = true;
    if (!hit) continue;
    q.progress += n;
    if (q.progress >= q.target) {
      q.progress = q.target;
      q.done = true;
      state.coins += q.reward;
      state.log = 'Misi selesai: ' + q.text + ' (+' + q.reward + ' koin)';
      SFX.coin();
    }
  }
}

/* Menang bila target tercapai saat hari ke-28 berakhir; kalah bila tidak. */
function checkEndGame() {
  if (state.day > TOTAL_DAYS) {
    state.over = true;
    state.won = (state.totalHarvests >= WIN_HARVESTS && state.coins >= WIN_COINS);
  }
}
