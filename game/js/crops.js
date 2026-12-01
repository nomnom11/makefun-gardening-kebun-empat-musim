// crops.js — definisi 8 tanaman Kebun Empat Musim.
// Satu tugas: data tanaman, tahap tumbuh, harga, musim favorit.
// Semua angka ekonomi disetel agar target 100 panen + 1000 koin dalam 28 hari
// bisa dicapai pemain yang rajin, tapi tidak dengan tanam asal-asalan.
'use strict';

/* Tanaman: id, nama, hari tumbuh (tahap 1..4), harga benih, harga jual dasar,
   musim favorit, warna buah/daun, bentuk buah, panen berulang? */
const CROPS = [
  { id: 'lobak',     name: 'Lobak',        days: 2, seed: 3,  sell: 8,  fav: 'Semi',  fruit: '#e5484d', leaf: '#3f9e4d', shape: 'root',   regrow: 0 },
  { id: 'selada',    name: 'Selada',       days: 3, seed: 4,  sell: 11, fav: 'Semi',  fruit: '#7ed957', leaf: '#4cbb17', shape: 'leafy',  regrow: 0 },
  { id: 'bunga',     name: 'Bunga Matahari', days: 3, seed: 5, sell: 12, fav: 'Panas', fruit: '#ffd23f', leaf: '#3f9e4d', shape: 'flower', regrow: 0 },
  { id: 'tomat',     name: 'Tomat',        days: 4, seed: 6,  sell: 16, fav: 'Panas', fruit: '#ff5a3c', leaf: '#2f7d32', shape: 'round',  regrow: 0 },
  { id: 'stroberi',  name: 'Stroberi',     days: 4, seed: 8,  sell: 14, fav: 'Semi',  fruit: '#ff2e63', leaf: '#2f9e44', shape: 'berry',  regrow: 2 },
  { id: 'cabai',     name: 'Cabai',        days: 5, seed: 7,  sell: 19, fav: 'Panas', fruit: '#d92626', leaf: '#2f7d32', shape: 'pod',    regrow: 0 },
  { id: 'jagung',    name: 'Jagung',       days: 5, seed: 8,  sell: 22, fav: 'Gugur', fruit: '#ffc93c', leaf: '#4c9a2a', shape: 'corn',   regrow: 0 },
  { id: 'labu',      name: 'Labu',         days: 7, seed: 10, sell: 30, fav: 'Gugur', fruit: '#ff8c1a', leaf: '#2f7d32', shape: 'pumpkin', regrow: 0 },
];

const CROP_BY_ID = {};
for (const c of CROPS) CROP_BY_ID[c.id] = c;

/* Jumlah tahap tumbuh yang digambar: 0 = benih baru, 1 = kecambah,
   2 = tumbuh, 3 = hampir panen, 4 = siap panen (berkilau). */
const GROWTH_STAGES = 4;

/* Harga jual satu hasil panen, sudah termasuk bonus musim (+50%),
   bonus lebah (+25% bila ada bunga matahari), dan pupuk (+1 hasil). */
function sellPrice(cropId, seasonId) {
  const c = CROP_BY_ID[cropId];
  let p = c.sell;
  const s = SEASON_BY_ID[seasonId];
  if (s && s.bonus.indexOf(cropId) >= 0) p = Math.round(p * 1.5);
  if (state && state.beesActive) p = Math.round(p * 1.25);
  return p;
}

/* Laju tumbuh: 1 tahap/hari bila tanah lembap; tanaman layu musim ini
   tumbuh setengah laju (butuh 2 hari per tahap) dan bisa layu bila kering. */
function growthRate(cropId, seasonId) {
  const s = SEASON_BY_ID[seasonId];
  if (s && s.wilt === cropId) return 0.5;
  return 1;
}
