// soil.js — kelembapan tanah, penyiraman, hujan, kompos & pupuk.
// Satu tugas: semua yang terjadi di dalam satu bedeng (tanah + tanaman).
'use strict';

const MOISTURE_MAX = 100;
const MOISTURE_GROW_MIN = 30;   // di bawah ini tanaman tidak tumbuh
const MOISTURE_DRY_PER_DAY = 25; // tanah mengering tiap akhir hari
const WATER_GAIN = 45;           // sekali siram
const RAIN_GAIN = 55;            // hujan menyiram semua bedeng

/* Bedeng kosong: { crop:null, stage:0, progress:0, moisture:50,
   hoed:false, wilted:false, fertilized:false, regrowLeft:0 } */
function newPlot(moisture) {
  return { crop: null, stage: 0, progress: 0, moisture: (moisture == null ? 50 : moisture),
           hoed: false, wilted: false, fertilized: false, regrowLeft: 0 };
}

function isPlanted(p) { return p.crop !== null && !p.wilted; }
function isMature(p) { return isPlanted(p) && p.stage >= GROWTH_STAGES; }

/* Cangkul: siapkan bedeng kosong agar bisa ditanami. */
function hoePlot(p) {
  if (p.crop !== null) return 'sudah ada tanaman';
  if (p.hoed) return 'sudah dicangkul';
  p.hoed = true;
  return null;
}

/* Tanam benih ke bedeng yang sudah dicangkul. */
function plantSeed(p, cropId) {
  if (p.crop !== null) return 'bedeng sudah terisi';
  if (!p.hoed) return 'cangkul dulu bedengnya';
  p.crop = cropId;
  p.stage = 0;
  p.progress = 0;
  p.wilted = false;
  p.fertilized = false;
  p.regrowLeft = CROP_BY_ID[cropId].regrow;
  return null;
}

/* Siram: naikkan kelembapan, tanaman tidak tumbuh instan. */
function waterPlot(p) {
  if (p.crop === null && !p.hoed) return 'cangkul dulu sebelum disiram';
  p.moisture = Math.min(MOISTURE_MAX, p.moisture + WATER_GAIN);
  return null;
}

/* Panen: hasil masuk gudang. Stroberi berbuah lagi setelah regrow hari. */
function harvestPlot(p) {
  if (!isMature(p)) return null;
  const cropId = p.crop;
  const yieldN = p.fertilized ? 2 : 1;
  if (CROP_BY_ID[cropId].regrow > 0 && p.regrowLeft > 0) {
    p.regrowLeft -= 1;
    p.stage = 2; // kembali ke tahap tumbuh, berbuah lagi 2 hari lagi
    p.progress = 0;
  } else {
    p.crop = null;
    p.stage = 0;
    p.progress = 0;
    p.hoed = true; // bedeng tetap siap tanam
    p.fertilized = false;
  }
  return { crop: cropId, n: yieldN };
}

/* Tanaman layu -> kompos (+1 kompos), bedeng kembali kosong siap tanam. */
function compostPlot(p) {
  if (!p.wilted) return null;
  p.crop = null;
  p.stage = 0;
  p.progress = 0;
  p.wilted = false;
  p.hoed = true;
  p.fertilized = false;
  return 1;
}

/* Pupuk dari kompos: panen berikutnya dari bedeng ini +1 hasil. */
function fertilizePlot(p) {
  if (!isPlanted(p)) return 'tanaman dulu baru dipupuk';
  if (p.fertilized) return 'sudah dipupuk';
  p.fertilized = true;
  return null;
}

/* Akhir hari: hujan menyiram dulu, lalu tanah mengering, tanaman tumbuh
   bila lembap; tanaman layu musim ini akan layu bila tanahnya kering. */
function endDayPlot(p, seasonId, weather) {
  if (weather === 'hujan') p.moisture = Math.min(MOISTURE_MAX, p.moisture + RAIN_GAIN);
  p.moisture = Math.max(0, p.moisture - MOISTURE_DRY_PER_DAY);
  if (!isPlanted(p)) return;
  const c = CROP_BY_ID[p.crop];
  if (p.moisture <= 0) {
    if (SEASON_BY_ID[seasonId].wilt === p.crop) { p.wilted = true; }
    return; // kering: tidak tumbuh
  }
  if (p.moisture < MOISTURE_GROW_MIN && weather !== 'hujan') return;
  p.progress += growthRate(p.crop, seasonId);
  const need = c.days / GROWTH_STAGES;
  while (p.progress >= need && p.stage < GROWTH_STAGES) {
    p.progress -= need;
    p.stage += 1;
  }
  if (p.stage > GROWTH_STAGES) p.stage = GROWTH_STAGES;
}
