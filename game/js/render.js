// render.js — menggambar seluruh game ke canvas 1280x720.
// Satu tugas: semua visual (kebun, tanaman per tahap, HUD, panel, overlay).
// Semua teks Bahasa Indonesia; tanpa aset eksternal — semua digambar kode.
'use strict';

/* Tata letak tetap (canvas 1280x720). */
const LAYOUT = {
  W: 1280, H: 720,
  topH: 56,
  garden: { x: 20, y: 72, w: 744, h: 528, cols: 6, rows: 4 },
  panel: { x: 780, y: 72, w: 480, h: 528 },
  bottom: { y: 612 },
};

/* Daerah klik yang diisi ulang tiap frame; dibaca input.js. */
const HOT = { plots: [], tools: [], seeds: [], shop: [], endDay: null, sellAll: null,
              almanac: null, mute: null, newGame: null, closeModal: null, playAgain: null };

const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
function font(px, bold) { return (bold ? 'bold ' : '') + px + 'px ' + FONT; }

function plotRect(col, row) {
  const g = LAYOUT.garden;
  const cw = g.w / g.cols, rh = g.h / g.rows;
  return { x: g.x + col * cw + 3, y: g.y + row * rh + 3, w: cw - 6, h: rh - 6 };
}

function seasonBg(seasonId, weather) {
  if (seasonId === 'Semi') return weather === 'hujan' ? '#6fae5f' : '#8fce6e';
  if (seasonId === 'Panas') return weather === 'hujan' ? '#c9b458' : '#e8d44d';
  if (seasonId === 'Gugur') return weather === 'hujan' ? '#b07a3e' : '#e8973f';
  return weather === 'hujan' ? '#7d9bb0' : '#a8c8d8'; // Dingin
}

function drawBackground(ctx, seasonId, weather) {
  ctx.fillStyle = seasonBg(seasonId, weather);
  ctx.fillRect(0, 0, LAYOUT.W, LAYOUT.H);
  // matahari / awan / hujan di langit atas kebun
  if (weather === 'cerah') {
    ctx.fillStyle = '#fff3a0';
    ctx.beginPath(); ctx.arc(700, 46, 20, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,243,160,0.35)';
    ctx.beginPath(); ctx.arc(700, 46, 30, 0, Math.PI * 2); ctx.fill();
  } else if (weather === 'berawan') {
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath(); ctx.ellipse(690, 40, 34, 12, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(716, 44, 26, 10, 0, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.beginPath(); ctx.ellipse(690, 38, 36, 12, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(120,160,220,0.9)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 5; i++) {
      const x = 668 + i * 12;
      ctx.beginPath(); ctx.moveTo(x, 54); ctx.lineTo(x - 4, 66); ctx.stroke();
    }
  }
}

function panelBox(ctx, x, y, w, h, title) {
  ctx.fillStyle = 'rgba(255,248,231,0.96)';
  ctx.strokeStyle = '#8a6d3b';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.fill();
  ctx.stroke();
  if (title) {
    ctx.fillStyle = '#5b3a1a';
    ctx.font = font(15, true);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(title, x + 12, y + 16);
  }
}

function drawTopBar(ctx) {
  ctx.fillStyle = '#5b3a1a';
  ctx.fillRect(0, 0, LAYOUT.W, LAYOUT.topH);
  ctx.fillStyle = '#fff8e7';
  ctx.font = font(22, true);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('KEBUN EMPAT MUSIM', 24, 22);
  ctx.font = font(13, false);
  ctx.fillStyle = '#ffe9b0';
  ctx.fillText('8 tanaman · 4 musim · tanah & air', 24, 44);

  const season = seasonOf(state.day);
  ctx.textAlign = 'center';
  ctx.font = font(17, true);
  ctx.fillStyle = season.color;
  ctx.fillText(season.name + ' · Hari ' + state.day + '/28', 640, 22);
  ctx.font = font(13, false);
  ctx.fillStyle = '#ffe9b0';
  ctx.fillText('Hari ke-' + dayInSeason(state.day) + ' musim ' + season.name +
    ' · ' + WEATHER_LABEL[state.weather] + ' · besok: ' + WEATHER_LABEL[state.weatherTomorrow], 640, 44);

  // koin (rata kanan, sebelum tombol Akhiri Hari)
  ctx.textAlign = 'right';
  ctx.font = font(19, true);
  ctx.fillStyle = '#ffd23f';
  ctx.fillText('🪙 ' + state.coins + ' koin', 1072, 29);
  ctx.textAlign = 'left';

  // tombol Akhiri Hari
  const b = { x: 1090, y: 9, w: 166, h: 38 };
  HOT.endDay = b;
  ctx.fillStyle = state.over ? '#9a9a9a' : '#2f9e44';
  ctx.beginPath(); ctx.roundRect(b.x, b.y, b.w, b.h, 8); ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = font(16, true);
  ctx.textAlign = 'center';
  ctx.fillText(state.over ? 'SELESAI' : 'Akhiri Hari ⏎', b.x + b.w / 2, b.y + 20);
}

/* Gambar satu tanaman sesuai tahap & bentuknya. */
function drawPlant(ctx, cx, cy, crop, stage, wilted) {
  const leaf = wilted ? '#8a8a7a' : crop.leaf;
  const fruit = wilted ? '#9a8a7a' : crop.fruit;
  ctx.lineWidth = 3;
  if (stage === 0) {
    // benih baru ditanam: 3 titik di tanah
    ctx.fillStyle = wilted ? '#9a8a7a' : '#6b4a2f';
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath(); ctx.arc(cx + i * 10, cy + 8, 3.5, 0, Math.PI * 2); ctx.fill();
    }
    return;
  }
  const s = stage / GROWTH_STAGES; // 0.25..1
  const h = 14 + s * 34;
  // batang
  ctx.strokeStyle = wilted ? '#7a6a55' : '#3f7a2e';
  ctx.beginPath(); ctx.moveTo(cx, cy + 10); ctx.lineTo(cx, cy + 10 - h); ctx.stroke();
  // daun
  ctx.fillStyle = leaf;
  const lw = 8 + s * 10;
  ctx.beginPath(); ctx.ellipse(cx - lw * 0.7, cy + 2 - h * 0.55, lw * 0.7, 5 + s * 3, -0.5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(cx + lw * 0.7, cy + 2 - h * 0.55, lw * 0.7, 5 + s * 3, 0.5, 0, Math.PI * 2); ctx.fill();
  if (stage < 3) return;
  // buah sesuai bentuk
  ctx.fillStyle = fruit;
  const fy = cy + 10 - h - 4;
  const fs = stage === 4 ? 1 : 0.7;
  if (crop.shape === 'root') {
    ctx.beginPath(); ctx.arc(cx, cy + 12, 9 * fs + 3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = leaf;
    ctx.beginPath(); ctx.ellipse(cx - 6, cy - 2, 7, 4, -0.6, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx + 6, cy - 2, 7, 4, 0.6, 0, Math.PI * 2); ctx.fill();
  } else if (crop.shape === 'leafy') {
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      ctx.beginPath(); ctx.arc(cx + Math.cos(a) * 10 * fs, cy - 4 + Math.sin(a) * 7 * fs, 7 * fs, 0, Math.PI * 2); ctx.fill();
    }
  } else if (crop.shape === 'flower') {
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath(); ctx.ellipse(cx + Math.cos(a) * 13 * fs, fy + Math.sin(a) * 13 * fs, 7 * fs, 4 * fs, a, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#7a4a21';
    ctx.beginPath(); ctx.arc(cx, fy, 8 * fs, 0, Math.PI * 2); ctx.fill();
  } else if (crop.shape === 'round') {
    for (const dx of [-11, 0, 11]) {
      ctx.beginPath(); ctx.arc(cx + dx * fs, fy + 4 + (dx === 0 ? -4 : 2), 7 * fs, 0, Math.PI * 2); ctx.fill();
    }
  } else if (crop.shape === 'berry') {
    for (const dx of [-10, 0, 10]) {
      ctx.beginPath(); ctx.arc(cx + dx * fs, fy + 6, 5.5 * fs, 0, Math.PI * 2); ctx.fill();
    }
  } else if (crop.shape === 'pod') {
    for (const dx of [-9, 9]) {
      ctx.beginPath(); ctx.ellipse(cx + dx * fs, fy + 8, 4 * fs, 9 * fs, dx > 0 ? 0.3 : -0.3, 0, Math.PI * 2); ctx.fill();
    }
  } else if (crop.shape === 'corn') {
    ctx.fillStyle = '#ffe066';
    ctx.beginPath(); ctx.ellipse(cx, fy + 2, 6 * fs, 13 * fs, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#c9a227';
    ctx.lineWidth = 1.5;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath(); ctx.moveTo(cx + i * 3, fy - 8); ctx.lineTo(cx + i * 3, fy + 12); ctx.stroke();
    }
  } else if (crop.shape === 'pumpkin') {
    ctx.beginPath(); ctx.ellipse(cx, cy + 4, 17 * fs, 13 * fs, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#d96a00';
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(cx, cy - 8); ctx.lineTo(cx, cy + 16); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx - 8, cy - 6); ctx.quadraticCurveTo(cx - 10, cy + 6, cx - 8, cy + 15); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx + 8, cy - 6); ctx.quadraticCurveTo(cx + 10, cy + 6, cx + 8, cy + 15); ctx.stroke();
  }
  if (stage === 4 && !wilted) {
    // kilau siap panen (denyut dari frame, deterministik)
    const pulse = 0.5 + 0.5 * Math.sin(state.frame * 0.08);
    ctx.strokeStyle = 'rgba(255,215,0,' + (0.5 + pulse * 0.5) + ')';
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(cx, cy - 2, 26 + pulse * 4, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.font = font(11, true);
    ctx.textAlign = 'center';
    ctx.fillText('PANEN!', cx, cy - 32);
  }
}

function drawGarden(ctx) {
  const g = LAYOUT.garden;
  panelBox(ctx, g.x - 8, g.y - 8, g.w + 16, g.h + 16, null);
  HOT.plots = [];
  for (let row = 0; row < g.rows; row++) {
    for (let col = 0; col < g.cols; col++) {
      const i = row * g.cols + col;
      const p = state.plots[i];
      const r = plotRect(col, row);
      HOT.plots.push({ x: r.x, y: r.y, w: r.w, h: r.h, i: i });
      // tanah: makin gelap bila makin lembap
      const wet = p.moisture / 100;
      const base = 122 + Math.round((1 - wet) * 70);
      ctx.fillStyle = 'rgb(' + (base + 40) + ',' + Math.round(base * 0.72) + ',' + Math.round(base * 0.42) + ')';
      ctx.beginPath(); ctx.roundRect(r.x, r.y, r.w, r.h, 8); ctx.fill();
      ctx.strokeStyle = '#6b4a2f';
      ctx.lineWidth = 2;
      ctx.stroke();
      // garis alur tanah
      ctx.strokeStyle = 'rgba(90,58,26,0.5)';
      ctx.lineWidth = 1.5;
      for (let k = 1; k <= 2; k++) {
        const y = r.y + (r.h / 3) * k;
        ctx.beginPath(); ctx.moveTo(r.x + 8, y); ctx.lineTo(r.x + r.w - 8, y); ctx.stroke();
      }
      const cx = r.x + r.w / 2, cy = r.y + r.h / 2 + 6;
      if (p.wilted && p.crop) {
        drawPlant(ctx, cx, cy, CROP_BY_ID[p.crop], Math.max(1, p.stage), true);
        ctx.fillStyle = '#fff';
        ctx.font = font(11, true);
        ctx.textAlign = 'center';
        ctx.fillText('LAYU — komposkan!', cx, r.y + r.h - 26);
      } else if (p.crop) {
        drawPlant(ctx, cx, cy, CROP_BY_ID[p.crop], p.stage, false);
      } else if (p.hoed) {
        ctx.fillStyle = 'rgba(255,255,255,0.55)';
        ctx.font = font(12, false);
        ctx.textAlign = 'center';
        ctx.fillText('siap tanam', cx, cy);
      } else {
        ctx.fillStyle = 'rgba(255,255,255,0.4)';
        ctx.font = font(12, false);
        ctx.textAlign = 'center';
        ctx.fillText('cangkul dulu', cx, cy);
      }
      // bilah kelembapan
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.fillRect(r.x + 8, r.y + r.h - 12, r.w - 16, 6);
      ctx.fillStyle = p.moisture >= MOISTURE_GROW_MIN ? '#3fa7ff' : '#ffb03a';
      ctx.fillRect(r.x + 8, r.y + r.h - 12, (r.w - 16) * (p.moisture / 100), 6);
      // pupuk
      if (p.fertilized) {
        ctx.fillStyle = '#ffd23f';
        ctx.font = font(13, true);
        ctx.textAlign = 'left';
        ctx.fillText('★ pupuk', r.x + 8, r.y + 16);
      }
      // label tanaman kecil
      if (p.crop) {
        ctx.fillStyle = 'rgba(255,255,255,0.85)';
        ctx.font = font(11, true);
        ctx.textAlign = 'left';
        ctx.fillText(CROP_BY_ID[p.crop].name + ' ' + (p.stage + 1) + '/5', r.x + 8, r.y + 16);
      }
    }
  }
  // lebah bila ada bunga matahari
  if (state.beesActive) {
    for (let b = 0; b < 3; b++) {
      const t = state.frame * 0.03 + b * 2.1;
      const bx = 120 + ((Math.sin(t) * 0.5 + 0.5) * 560);
      const by = 130 + Math.sin(t * 1.7) * 40 + b * 30;
      ctx.fillStyle = '#ffcf3f';
      ctx.beginPath(); ctx.arc(bx, by, 5, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#222';
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(bx - 2, by - 4); ctx.lineTo(bx - 2, by + 4); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.beginPath(); ctx.ellipse(bx - 2, by - 7, 5, 3, -0.4, 0, Math.PI * 2); ctx.fill();
    }
  }
}

function drawCalendar(ctx) {
  const p = LAYOUT.panel;
  const x = p.x, y = p.y, w = p.w, h = 96;
  panelBox(ctx, x, y, w, h, 'Kalender Musim — Tahun 1 (28 hari)');
  const cw = (w - 24) / 28;
  for (let d = 1; d <= TOTAL_DAYS; d++) {
    const s = seasonOf(d);
    const bx = x + 12 + (d - 1) * cw;
    ctx.fillStyle = s.color;
    ctx.fillRect(bx, y + 34, cw - 1, 26);
    if (d === state.day) {
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(bx - 1, y + 33, cw + 1, 28);
      ctx.fillStyle = '#fff';
      ctx.font = font(10, true);
      ctx.textAlign = 'center';
      ctx.fillText('▼', bx + cw / 2, y + 30);
    }
  }
  ctx.fillStyle = '#5b3a1a';
  ctx.font = font(12, false);
  ctx.textAlign = 'left';
  ctx.fillText('Semi 1–7', x + 12, y + 72);
  ctx.textAlign = 'center';
  ctx.fillText('Panas 8–14', x + w / 2 - 60, y + 72);
  ctx.fillText('Gugur 15–21', x + w / 2 + 60, y + 72);
  ctx.textAlign = 'right';
  ctx.fillText('Dingin 22–28', x + w - 12, y + 72);
  ctx.textAlign = 'left';
  ctx.font = font(12, true);
  ctx.fillText(SEASON_BY_ID[seasonOf(state.day).id].desc, x + 12, y + 90);
}

function drawInventory(ctx) {
  const p = LAYOUT.panel;
  const x = p.x, y = p.y + 104, w = p.w, h = 120;
  panelBox(ctx, x, y, w, h, 'Inventaris — Benih & Panen');
  ctx.font = font(11, false);
  ctx.textAlign = 'left';
  for (let i = 0; i < CROPS.length; i++) {
    const c = CROPS[i];
    const col = i < 4 ? 0 : 1;
    const row = i % 4;
    const bx = x + 12 + col * 240;
    const by = y + 34 + row * 21;
    ctx.fillStyle = '#5b3a1a';
    ctx.fillText(c.name, bx, by);
    ctx.fillStyle = '#2f7d32';
    ctx.fillText('benih ×' + seedCount(c.id), bx + 100, by);
    ctx.fillStyle = '#b3541e';
    ctx.fillText('panen ×' + harvestCount(c.id), bx + 160, by);
  }
  // kompos
  ctx.fillStyle = '#5b3a1a';
  ctx.font = font(12, true);
  ctx.fillText('Kompos: ' + state.compost + '  ·  Total panen: ' + state.totalHarvests + '/' + WIN_HARVESTS +
    '  · Target: ' + WIN_COINS + ' koin', x + 12, y + h - 10);
}

function drawShop(ctx) {
  const p = LAYOUT.panel;
  const x = p.x, y = p.y + 232, w = p.w, h = 152;
  panelBox(ctx, x, y, w, h, 'Toko Benih — klik untuk beli (1 benih)');
  HOT.shop = [];
  for (let i = 0; i < CROPS.length; i++) {
    const c = CROPS[i];
    const col = i % 4, row = Math.floor(i / 4);
    const bx = x + 10 + col * 118, by = y + 28 + row * 48;
    const afford = state.coins >= c.seed;
    HOT.shop.push({ x: bx, y: by, w: 110, h: 44, id: c.id });
    ctx.fillStyle = afford ? '#fff' : '#e8ddd0';
    ctx.strokeStyle = '#8a6d3b';
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.roundRect(bx, by, 110, 44, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = c.fruit;
    ctx.beginPath(); ctx.arc(bx + 13, by + 13, 6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#5b3a1a';
    ctx.font = font(11, true);
    ctx.textAlign = 'left';
    ctx.fillText(c.name, bx + 24, by + 12, 82);
    ctx.font = font(11, false);
    ctx.fillText(c.days + ' hari · 🪙' + c.seed + ' · jual ' + c.sell, bx + 8, by + 31, 100);
  }
  // tombol jual panen
  const sb = { x: x + 12, y: y + 126, w: 200, h: 22 };
  HOT.sellAll = sb;
  const hv = harvestValue();
  ctx.fillStyle = hv > 0 ? '#b3541e' : '#9a9a9a';
  ctx.beginPath(); ctx.roundRect(sb.x, sb.y, sb.w, sb.h, 6); ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = font(12, true);
  ctx.textAlign = 'center';
  ctx.fillText('Jual Semua Panen (🪙' + hv + ')', sb.x + sb.w / 2, sb.y + 12);
  ctx.fillStyle = '#5b3a1a';
  ctx.font = font(11, false);
  ctx.textAlign = 'left';
  ctx.fillText('Bonus musim +50% · lebah +25%', sb.x + 212, sb.y + 12);
}

function drawQuests(ctx) {
  const p = LAYOUT.panel;
  const x = p.x, y = p.y + 392, w = p.w, h = 136;
  panelBox(ctx, x, y, w, h, 'Misi Harian — selesai = koin bonus');
  for (let i = 0; i < state.quests.length; i++) {
    const q = state.quests[i];
    const qy = y + 34 + i * 34;
    ctx.fillStyle = q.done ? '#2f9e44' : '#5b3a1a';
    ctx.font = font(13, q.done);
    ctx.textAlign = 'left';
    ctx.fillText((q.done ? '✓ ' : '○ ') + q.text, x + 12, qy);
    ctx.fillStyle = q.done ? '#2f9e44' : '#8a6d3b';
    ctx.textAlign = 'right';
    ctx.fillText(q.progress + '/' + q.target + '  +' + q.reward + '🪙', x + w - 12, qy);
    // bilah progres
    ctx.fillStyle = 'rgba(0,0,0,0.15)';
    ctx.fillRect(x + 12, qy + 6, w - 24, 5);
    ctx.fillStyle = q.done ? '#2f9e44' : '#8fce6e';
    ctx.fillRect(x + 12, qy + 6, (w - 24) * (q.progress / q.target), 5);
  }
}

const TOOLS = [
  { id: 'hoe',      key: 'Q', name: 'Cangkul',      desc: 'Siapkan bedeng kosong' },
  { id: 'seed',     key: '1-8', name: 'Benih',      desc: 'Tanam benih pilihan' },
  { id: 'water',    key: 'W', name: 'Watering Can', desc: 'Siram +45 kelembapan' },
  { id: 'harvest',  key: 'E', name: 'Panen',        desc: 'Petik tanaman matang' },
  { id: 'compost',  key: 'R', name: 'Kompos',       desc: 'Pupuk tanaman (+1 hasil)' },
];

function drawBottom(ctx) {
  const y0 = LAYOUT.bottom.y;
  // baris log (info hover bedeng diutamakan bila ada)
  ctx.fillStyle = '#fff8e7';
  ctx.font = font(13, false);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(state.hoverInfo || state.log, 24, y0 + 10);

  // hotbar tool
  HOT.tools = [];
  for (let i = 0; i < TOOLS.length; i++) {
    const t = TOOLS[i];
    const bx = 20 + i * 84, by = y0 + 24, bw = 78, bh = 66;
    HOT.tools.push({ x: bx, y: by, w: bw, h: bh, id: t.id });
    const active = state.tool === t.id;
    ctx.fillStyle = active ? '#ffd23f' : '#fff8e7';
    ctx.strokeStyle = active ? '#b3541e' : '#8a6d3b';
    ctx.lineWidth = active ? 3 : 1.5;
    ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, 8); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#5b3a1a';
    ctx.font = font(12, true);
    ctx.textAlign = 'center';
    ctx.fillText(t.key, bx + bw / 2, by + 12);
    ctx.font = font(12, false);
    // ikon tool sederhana
    drawToolIcon(ctx, t.id, bx + bw / 2, by + 32);
    ctx.font = font(11, true);
    ctx.fillText(t.name, bx + bw / 2, by + 56);
  }
  // pemilih benih
  HOT.seeds = [];
  for (let i = 0; i < CROPS.length; i++) {
    const c = CROPS[i];
    const bx = 452 + i * 52, by = y0 + 26, bw = 48, bh = 62;
    HOT.seeds.push({ x: bx, y: by, w: bw, h: bh, id: c.id });
    const sel = state.tool === 'seed' && state.selectedSeed === c.id;
    ctx.fillStyle = sel ? '#ffd23f' : '#fff8e7';
    ctx.strokeStyle = sel ? '#b3541e' : '#8a6d3b';
    ctx.lineWidth = sel ? 3 : 1.5;
    ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = c.fruit;
    ctx.beginPath(); ctx.arc(bx + bw / 2, by + 18, 9, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#5b3a1a';
    ctx.font = font(10, true);
    ctx.textAlign = 'center';
    ctx.fillText((i + 1), bx + bw / 2, by + 36);
    ctx.fillText('×' + seedCount(c.id), bx + bw / 2, by + 50);
  }
  // tombol kanan
  const btns = [
    { id: 'almanac', label: 'Buku Tanaman (A)', w: 130 },
    { id: 'mute', label: SFX.isMuted() ? 'Suara: Mati (M)' : 'Suara: Hidup (M)', w: 130 },
    { id: 'new', label: 'Kebun Baru', w: 95 },
  ];
  let bx = 884;
  HOT.almanac = null; HOT.mute = null; HOT.newGame = null;
  for (const b of btns) {
    const r = { x: bx, y: y0 + 30, w: b.w, h: 56 };
    if (b.id === 'almanac') HOT.almanac = r;
    if (b.id === 'mute') HOT.mute = r;
    if (b.id === 'new') HOT.newGame = r;
    ctx.fillStyle = '#fff8e7';
    ctx.strokeStyle = '#8a6d3b';
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.roundRect(r.x, r.y, r.w, r.h, 8); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#5b3a1a';
    ctx.font = font(13, true);
    ctx.textAlign = 'center';
    ctx.fillText(b.label, r.x + r.w / 2, r.y + 29);
    bx += b.w + 10;
  }
  // kursor tool di tangan (watering can aktif terlihat jelas)
  drawHandCursor(ctx);
}

function drawToolIcon(ctx, id, cx, cy) {
  ctx.strokeStyle = '#5b3a1a';
  ctx.fillStyle = '#5b3a1a';
  ctx.lineWidth = 2.5;
  if (id === 'hoe') {
    ctx.beginPath(); ctx.moveTo(cx - 8, cy + 8); ctx.lineTo(cx + 8, cy - 8); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx + 8, cy - 8); ctx.lineTo(cx + 12, cy - 2); ctx.stroke();
  } else if (id === 'seed') {
    ctx.beginPath(); ctx.arc(cx - 5, cy, 4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(cx + 5, cy, 4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(cx, cy - 6, 4, 0, Math.PI * 2); ctx.fill();
  } else if (id === 'water') {
    ctx.fillStyle = '#3fa7ff';
    ctx.beginPath(); ctx.roundRect(cx - 10, cy - 6, 16, 12, 3); ctx.fill();
    ctx.beginPath(); ctx.moveTo(cx + 6, cy - 2); ctx.lineTo(cx + 12, cy + 2); ctx.stroke();
    ctx.fillStyle = '#3fa7ff';
    ctx.beginPath(); ctx.arc(cx + 13, cy + 5, 2, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(cx + 10, cy + 8, 2, 0, Math.PI * 2); ctx.fill();
  } else if (id === 'harvest') {
    ctx.beginPath(); ctx.arc(cx, cy, 8, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx, cy - 8); ctx.lineTo(cx, cy - 13); ctx.stroke();
  } else if (id === 'compost') {
    ctx.fillStyle = '#8a6d3b';
    ctx.beginPath(); ctx.moveTo(cx - 8, cy + 8); ctx.lineTo(cx + 8, cy + 8); ctx.lineTo(cx + 5, cy - 6); ctx.lineTo(cx - 5, cy - 6); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#7ed957';
    ctx.beginPath(); ctx.arc(cx - 3, cy - 8, 3, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(cx + 4, cy - 9, 3, 0, Math.PI * 2); ctx.fill();
  }
}

function drawHandCursor(ctx) {
  if (!state.mouse || state.mouse.x < 0) return;
  const mx = state.mouse.x, my = state.mouse.y;
  // hanya di area kebun: gambar tool di tangan
  if (mx < LAYOUT.garden.x || mx > LAYOUT.garden.x + LAYOUT.garden.w ||
      my < LAYOUT.garden.y || my > LAYOUT.garden.y + LAYOUT.garden.h) return;
  ctx.save();
  ctx.translate(mx + 14, my - 10);
  if (state.tool === 'water') {
    ctx.fillStyle = '#3fa7ff';
    ctx.beginPath(); ctx.roundRect(-12, -8, 24, 15, 4); ctx.fill();
    ctx.fillStyle = '#2f7dc9';
    ctx.fillRect(-12, -8, 24, 4);
    ctx.strokeStyle = '#2f7dc9';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(12, 0); ctx.lineTo(20, 6); ctx.stroke();
    ctx.fillStyle = '#7cc4ff';
    for (let i = 0; i < 3; i++) {
      ctx.beginPath(); ctx.arc(20 + i * 2, 10 + i * 4, 1.8, 0, Math.PI * 2); ctx.fill();
    }
  } else {
    drawToolIcon(ctx, state.tool === 'seed' ? 'seed' : state.tool, 0, 0);
  }
  ctx.restore();
  // label tool aktif
  ctx.fillStyle = 'rgba(0,0,0,0.65)';
  ctx.font = font(12, true);
  ctx.textAlign = 'left';
  const label = state.tool === 'seed' ? 'Benih: ' + CROP_BY_ID[state.selectedSeed].name
    : TOOLS.find(function (t) { return t.id === state.tool; }).name;
  const tw = ctx.measureText(label).width;
  ctx.fillRect(mx + 10, my + 14, tw + 12, 20);
  ctx.fillStyle = '#fff';
  ctx.fillText(label, mx + 16, my + 25);
}

/* Partikel kecil saat tanam/siram/panen. */
function drawParticles(ctx) {
  for (const pt of state.particles) {
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawAlmanac(ctx) {
  ctx.fillStyle = 'rgba(20,20,20,0.55)';
  ctx.fillRect(0, 0, LAYOUT.W, LAYOUT.H);
  const x = 240, y = 90, w = 800, h = 540;
  panelBox(ctx, x, y, w, h, 'Buku Tanaman — 8 tanaman Kebun Empat Musim');
  HOT.closeModal = { x: x + w - 44, y: y + 6, w: 36, h: 28 };
  ctx.fillStyle = '#b3541e';
  ctx.beginPath(); ctx.roundRect(x + w - 44, y + 6, 36, 28, 6); ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = font(15, true);
  ctx.textAlign = 'center';
  ctx.fillText('✕', x + w - 26, y + 21);
  ctx.textAlign = 'left';
  ctx.font = font(13, false);
  ctx.fillStyle = '#5b3a1a';
  let ry = y + 48;
  ctx.fillText('Tanaman — hari tumbuh — harga benih — harga jual — musim favorit — bonus musim +50%', x + 20, ry);
  ry += 10;
  for (const c of CROPS) {
    ry += 30;
    ctx.fillStyle = c.fruit;
    ctx.beginPath(); ctx.arc(x + 30, ry - 4, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#5b3a1a';
    ctx.font = font(14, true);
    ctx.fillText(c.name, x + 48, ry);
    ctx.font = font(13, false);
    ctx.fillText(c.days + ' hari  ·  benih 🪙' + c.seed + '  ·  jual 🪙' + c.sell +
      '  ·  favorit: ' + c.fav + (c.regrow ? '  ·  berbuah lagi ' + c.regrow + '×' : ''), x + 200, ry);
  }
  ry += 44;
  ctx.font = font(13, false);
  ctx.fillText('Aturan tanah: tanaman tumbuh bila kelembapan ≥ 30. Siram +45. Hujan menyiram semua bedeng.', x + 20, ry);
  ry += 22;
  ctx.fillText('Musim: Semi (Lobak, Stroberi +50%) · Panas (Tomat, Cabai) · Gugur (Jagung, Labu) · Dingin (Selada, Lobak).', x + 20, ry);
  ry += 22;
  ctx.fillText('Lebah: tanam Bunga Matahari → semua panen +25%. Kompos: tanaman layu → pupuk (+1 hasil).', x + 20, ry);
  ry += 22;
  ctx.fillText('Menang: panen 100 tanaman & kumpulkan 1000 koin sebelum akhir hari ke-28.', x + 20, ry);
}

function drawEndOverlay(ctx) {
  ctx.fillStyle = 'rgba(20,20,20,0.6)';
  ctx.fillRect(0, 0, LAYOUT.W, LAYOUT.H);
  const x = 340, y = 170, w = 600, h = 340;
  panelBox(ctx, x, y, w, h, null);
  ctx.textAlign = 'center';
  ctx.fillStyle = state.won ? '#2f9e44' : '#b3541e';
  ctx.font = font(40, true);
  ctx.fillText(state.won ? '🎉 PANEN RAYA! MENANG!' : 'Musim Dingin Berakhir — KALAH', 640, y + 70);
  ctx.fillStyle = '#5b3a1a';
  ctx.font = font(17, false);
  ctx.fillText('Total panen: ' + state.totalHarvests + ' / ' + WIN_HARVESTS + ' tanaman', 640, y + 130);
  ctx.fillText('Koin akhir: ' + state.coins + ' / ' + WIN_COINS + ' koin', 640, y + 162);
  ctx.fillText('Misi harian selesai: ' + state.questsDone + '  ·  Kompos dibuat: ' + state.compostMade, 640, y + 194);
  ctx.font = font(14, false);
  ctx.fillText(state.won
    ? 'Kebunmu memberi makan desa sepanjang tahun. Kerja bagus, petani!'
    : 'Target belum tercapai. Coba lagi — tanam cepat di Semi, kejar bonus musim!', 640, y + 232);
  const b = { x: 520, y: y + 260, w: 240, h: 48 };
  HOT.playAgain = b;
  ctx.fillStyle = '#2f9e44';
  ctx.beginPath(); ctx.roundRect(b.x, b.y, b.w, b.h, 10); ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = font(18, true);
  ctx.fillText('Main Lagi', 640, y + 290);
}

/* Bingkai malam singkat saat hari berganti. */
function drawNight(ctx) {
  if (state.nightT <= 0) return;
  ctx.fillStyle = 'rgba(10,10,40,' + (state.nightT * 0.45) + ')';
  ctx.fillRect(0, 0, LAYOUT.W, LAYOUT.H);
  ctx.fillStyle = '#fff';
  ctx.font = font(30, true);
  ctx.textAlign = 'center';
  ctx.fillText('Hari ' + state.day + ' — ' + seasonOf(state.day).name +
    ' · ' + WEATHER_LABEL[state.weather], 640, 360);
}

function render(ctx) {
  const seasonId = seasonOf(state.day).id;
  drawBackground(ctx, seasonId, state.weather);
  drawTopBar(ctx);
  drawGarden(ctx);
  drawCalendar(ctx);
  drawInventory(ctx);
  drawShop(ctx);
  drawQuests(ctx);
  drawBottom(ctx);
  drawParticles(ctx);
  drawNight(ctx);
  if (state.showAlmanac) drawAlmanac(ctx);
  if (state.over) drawEndOverlay(ctx);
}
