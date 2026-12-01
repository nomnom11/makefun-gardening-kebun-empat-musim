// input.js — mouse + keyboard untuk Kebun Empat Musim.
// Satu tugas: semua interaksi pemain (klik bedeng/panel, tombol keyboard).
'use strict';

function inRect(x, y, r) {
  return r && x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

/* Terapkan tool aktif ke satu bedeng; kembalikan pesan log (atau null). */
function applyToolToPlot(i) {
  const p = state.plots[i];
  if (state.over) return null;
  const r = plotRectFromIndex(i);
  if (state.tool === 'hoe') {
    const err = hoePlot(p);
    if (err) { SFX.error(); return err; }
    SFX.plant();
    spawnParticles(r.x + r.w / 2, r.y + r.h / 2, '#8a6d3b', 8);
    return 'Bedeng dicangkul — siap ditanami.';
  }
  if (state.tool === 'seed') {
    if (seedCount(state.selectedSeed) <= 0) { SFX.error(); return 'Benih ' + CROP_BY_ID[state.selectedSeed].name + ' habis — beli di Toko Benih.'; }
    const err = plantSeed(p, state.selectedSeed);
    if (err) { SFX.error(); return err; }
    state.seeds[state.selectedSeed] -= 1;
    SFX.plant();
    spawnParticles(r.x + r.w / 2, r.y + r.h / 2, '#7ed957', 10);
    recordAction('plant', state.selectedSeed, 1);
    recordAction('plantCrop', state.selectedSeed, 1);
    state.plantedToday += 1;
    return CROP_BY_ID[state.selectedSeed].name + ' ditanam — siram agar tumbuh.';
  }
  if (state.tool === 'water') {
    const err = waterPlot(p);
    if (err) { SFX.error(); return err; }
    SFX.water();
    spawnParticles(r.x + r.w / 2, r.y + r.h / 2, '#3fa7ff', 12);
    recordAction('water', null, 1);
    state.wateredToday += 1;
    return 'Bedeng disiram (+45 kelembapan).';
  }
  if (state.tool === 'harvest') {
    if (p.wilted) {
      const n = compostPlot(p);
      if (n) {
        state.compost += n;
        state.compostMade += n;
        SFX.harvest();
        recordAction('compost', null, n);
        return 'Tanaman layu jadi kompos (+' + n + ').';
      }
    }
    const got = harvestPlot(p);
    if (!got) { SFX.error(); return 'Belum bisa dipanen — tunggu tahap 4 (PANEN!).'; }
    state.harvest[got.crop] = (state.harvest[got.crop] || 0) + got.n;
    state.totalHarvests += got.n;
    state.harvestedToday += got.n;
    SFX.harvest();
    spawnParticles(r.x + r.w / 2, r.y + r.h / 2, '#ffd23f', 14);
    recordAction('harvest', got.crop, got.n);
    return 'Panen ' + got.n + '× ' + CROP_BY_ID[got.crop].name + ' — jual di Toko Benih.';
  }
  if (state.tool === 'compost') {
    if (state.compost <= 0) { SFX.error(); return 'Kompos habis — komposkan tanaman layu dulu.'; }
    const err = fertilizePlot(p);
    if (err) { SFX.error(); return err; }
    state.compost -= 1;
    SFX.plant();
    spawnParticles(r.x + r.w / 2, r.y + r.h / 2, '#b5651d', 10);
    return 'Bedeng dipupuk — panen berikutnya +1 hasil.';
  }
  return null;
}

function plotRectFromIndex(i) {
  const col = i % LAYOUT.garden.cols;
  const row = Math.floor(i / LAYOUT.garden.cols);
  return plotRect(col, row);
}

function spawnParticles(x, y, color, n) {
  for (let k = 0; k < n; k++) {
    const rng = makeRng(1000 + state.frame * 7 + k * 13);
    state.particles.push({
      x: x + (rng() - 0.5) * 40, y: y + (rng() - 0.5) * 20,
      vx: (rng() - 0.5) * 1.2, vy: -0.6 - rng() * 0.8,
      life: 30, maxLife: 30, size: 2 + rng() * 3, color: color,
    });
  }
}

function canvasPos(evt) {
  const rect = state.canvas.getBoundingClientRect();
  const sx = state.canvas.width / rect.width;
  const sy = state.canvas.height / rect.height;
  return { x: (evt.clientX - rect.left) * sx, y: (evt.clientY - rect.top) * sy };
}

function handleClick(x, y) {
  SFX.unlock();
  if (state.showAlmanac) {
    if (inRect(x, y, HOT.closeModal)) { state.showAlmanac = false; }
    return;
  }
  if (state.over) {
    if (inRect(x, y, HOT.playAgain)) newGame();
    return;
  }
  // tombol Akhiri Hari
  if (inRect(x, y, HOT.endDay)) { endDay(); return; }
  // bedeng
  for (const hp of HOT.plots) {
    if (inRect(x, y, hp)) {
      const msg = applyToolToPlot(hp.i);
      if (msg) state.log = msg;
      return;
    }
  }
  // hotbar tool
  for (const ht of HOT.tools) {
    if (inRect(x, y, ht)) {
      state.tool = ht.id;
      state.log = 'Tool aktif: ' + TOOLS.find(function (t) { return t.id === ht.id; }).name + '.';
      SFX.plant();
      return;
    }
  }
  // pemilih benih
  for (const hs of HOT.seeds) {
    if (inRect(x, y, hs)) {
      state.selectedSeed = hs.id;
      state.tool = 'seed';
      state.log = 'Benih dipilih: ' + CROP_BY_ID[hs.id].name + ' — klik bedeng yang sudah dicangkul.';
      SFX.plant();
      return;
    }
  }
  // toko benih
  for (const sh of HOT.shop) {
    if (inRect(x, y, sh)) {
      const err = buySeed(sh.id, 1);
      if (err) { SFX.error(); state.log = err + ' — jual panen dulu.'; }
      else { SFX.coin(); state.log = 'Beli 1 benih ' + CROP_BY_ID[sh.id].name + ' (🪙' + CROP_BY_ID[sh.id].seed + ').'; }
      return;
    }
  }
  // jual semua panen
  if (inRect(x, y, HOT.sellAll)) {
    const r = sellAllHarvest();
    if (r.count === 0) { SFX.error(); state.log = 'Gudang kosong — panen dulu.'; }
    else {
      SFX.coin();
      state.log = 'Jual ' + r.count + ' panen → +' + r.coins + ' koin!';
      recordAction('earn', null, r.coins);
    }
    return;
  }
  // tombol kanan bawah
  if (inRect(x, y, HOT.almanac)) { state.showAlmanac = true; return; }
  if (inRect(x, y, HOT.mute)) {
    const m = SFX.toggleMute();
    state.log = m ? 'Suara dimatikan.' : 'Suara dihidupkan.';
    return;
  }
  if (inRect(x, y, HOT.newGame)) { newGame(); return; }
}

function handleHover(x, y) {
  state.mouse = { x: x, y: y };
  // info bedeng di baris log saat hover (tidak menimpa pesan aksi terbaru
  // bila mouse diam di luar kebun)
  for (const hp of HOT.plots) {
    if (inRect(x, y, hp)) {
      const p = state.plots[hp.i];
      if (p.crop) {
        const c = CROP_BY_ID[p.crop];
        state.hoverInfo = c.name + ' tahap ' + (p.stage + 1) + '/5 · tanah ' + Math.round(p.moisture) +
          (p.wilted ? ' · LAYU' : '') + (p.fertilized ? ' · dipupuk' : '') +
          (isMature(p) ? ' · SIAP PANEN' : ' · panen ' + c.days + ' hari');
      } else if (p.hoed) {
        state.hoverInfo = 'Bedeng kosong siap tanam · tanah ' + Math.round(p.moisture);
      } else {
        state.hoverInfo = 'Bedeng belum dicangkul · tanah ' + Math.round(p.moisture);
      }
      return;
    }
  }
  state.hoverInfo = null;
}

function handleKey(key) {
  if (key === ' ') { if (!state.over) endDay(); return; }
  const k = key.toLowerCase();
  if (k === 'q') { state.tool = 'hoe'; return; }
  if (k === 'w') { state.tool = 'water'; return; }
  if (k === 'e') { state.tool = 'harvest'; return; }
  if (k === 'r') { state.tool = 'compost'; return; }
  if (k === 'a') { state.showAlmanac = !state.showAlmanac; return; }
  if (k === 'm') { SFX.toggleMute(); return; }
  if (k === 'h') { state.showAlmanac = true; return; }
  const n = parseInt(key, 10);
  if (n >= 1 && n <= CROPS.length) {
    state.selectedSeed = CROPS[n - 1].id;
    state.tool = 'seed';
  }
}

function bindInput(canvas) {
  canvas.addEventListener('click', function (evt) {
    const p = canvasPos(evt);
    handleClick(p.x, p.y);
  });
  canvas.addEventListener('mousemove', function (evt) {
    const p = canvasPos(evt);
    handleHover(p.x, p.y);
  });
  canvas.addEventListener('mouseleave', function () { state.mouse = { x: -1, y: -1 }; });
  window.addEventListener('keydown', function (evt) {
    if (evt.key === ' ' || evt.key === 'ArrowUp' || evt.key === 'ArrowDown') evt.preventDefault();
    handleKey(evt.key);
  });
}
