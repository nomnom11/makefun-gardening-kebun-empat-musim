// seasons.js — kalender 4 musim x 7 hari, cuaca ber-seed, bonus/penalti musim.
// Satu tugas: waktu dalam game (hari, musim, cuaca) + aturan musim.
'use strict';

/* Empat musim, masing-masing 7 hari. bonus = 2 tanaman +50% harga jual,
   wilt = 1 tanaman yang tumbuh setengah laju dan bisa layu bila kering. */
const SEASONS = [
  { id: 'Semi',   name: 'Semi',   color: '#8fce6e', dark: '#4c7a3a', bonus: ['lobak', 'stroberi'], wilt: 'labu',     rain: 0.18, desc: 'Semi: Lobak & Stroberi +50%' },
  { id: 'Panas',  name: 'Panas',  color: '#ffcf3f', dark: '#a67c00', bonus: ['tomat', 'cabai'],    wilt: 'selada',   rain: 0.12, desc: 'Panas: Tomat & Cabai +50%' },
  { id: 'Gugur',  name: 'Gugur',  color: '#ff9a3c', dark: '#9c5a10', bonus: ['jagung', 'labu'],    wilt: 'stroberi', rain: 0.34, desc: 'Gugur: Jagung & Labu +50%' },
  { id: 'Dingin', name: 'Dingin', color: '#9fd8ef', dark: '#3d6e8c', bonus: ['selada', 'lobak'],   wilt: 'tomat',    rain: 0.28, desc: 'Dingin: Selada & Lobak +50%' },
];

const SEASON_BY_ID = {};
for (const s of SEASONS) SEASON_BY_ID[s.id] = s;

const DAYS_PER_SEASON = 7;
const TOTAL_DAYS = 28;

/* Hari 1..28 -> musim + hari-ke dalam musim (1..7). */
function seasonOf(day) {
  const idx = Math.min(3, Math.floor((day - 1) / DAYS_PER_SEASON));
  return SEASONS[idx];
}
function dayInSeason(day) {
  return ((day - 1) % DAYS_PER_SEASON) + 1;
}

/* RNG deterministik (mulberry32) — satu aliran untuk seluruh game,
   di-seed tetap supaya cuaca, quest, dan lebah bisa direproduksi. */
function makeRng(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* Cuaca hari ini & besok, digulir dari seed + nomor hari (deterministik). */
function weatherFor(day) {
  const rng = makeRng(20261201 + day * 97);
  const s = seasonOf(day);
  const r = rng();
  if (r < s.rain) return 'hujan';
  if (r < s.rain + 0.22) return 'berawan';
  return 'cerah';
}

const WEATHER_LABEL = { cerah: 'Cerah', hujan: 'Hujan', berawan: 'Berawan' };
const WEATHER_ICON = { cerah: 'matahari', hujan: 'hujan', berawan: 'awan' };

/* Lebah aktif bila minimal satu bunga matahari sedang tumbuh di kebun. */
function beesPresent(plots) {
  for (const p of plots) if (p.crop === 'bunga' && p.stage > 0 && !p.wilted) return true;
  return false;
}
