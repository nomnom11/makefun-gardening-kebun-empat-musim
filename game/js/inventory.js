// inventory.js — koin, benih, panen, toko benih, gudang, kompos.
// Satu tugas: ekonomi pemain (beli, jual, simpan).
'use strict';

/* Koin awal 60: cukup untuk ~10 benih murah + cadangan; pemain harus
   memilih tanam cepat-murah vs lambat-mahal vs menunggu musim bonus. */
function buySeed(cropId, n) {
  n = n || 1;
  const c = CROP_BY_ID[cropId];
  const cost = c.seed * n;
  if (state.coins < cost) return 'koin tidak cukup';
  state.coins -= cost;
  state.seeds[cropId] = (state.seeds[cropId] || 0) + n;
  return null;
}

/* Jual semua hasil panen di gudang, harga mengikuti musim & lebah. */
function sellAllHarvest() {
  let total = 0;
  let count = 0;
  const seasonId = seasonOf(state.day).id;
  for (const id of Object.keys(state.harvest)) {
    const n = state.harvest[id];
    if (n <= 0) continue;
    total += n * sellPrice(id, seasonId);
    count += n;
    state.harvest[id] = 0;
  }
  state.coins += total;
  state.earnedToday += total;
  return { coins: total, count: count };
}

/* Nilai gudang saat ini (untuk info, bukan transaksi). */
function harvestValue() {
  let total = 0;
  const seasonId = seasonOf(state.day).id;
  for (const id of Object.keys(state.harvest)) {
    total += (state.harvest[id] || 0) * sellPrice(id, seasonId);
  }
  return total;
}

function seedCount(id) { return state.seeds[id] || 0; }
function harvestCount(id) { return state.harvest[id] || 0; }
