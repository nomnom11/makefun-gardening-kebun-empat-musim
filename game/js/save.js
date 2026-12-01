// save.js — simpan/muat progres.
// Satu tugas: state game di memori + ekspor/impor kode simpan.
// Sengaja TANPA penyimpanan browser untuk progres inti (hosting memblokir
// cookie; penyimpanan lokal tidak dijamin) — game jalan penuh tanpanya.
'use strict';

/* Kode simpan: JSON state -> base64, bisa disalin pemain bila mau. */
function exportSaveCode() {
  const data = {
    day: state.day, coins: state.coins, seeds: state.seeds, harvest: state.harvest,
    compost: state.compost, totalHarvests: state.totalHarvests,
    plots: state.plots, questsDone: state.questsDone, compostMade: state.compostMade,
  };
  return btoa(unescape(encodeURIComponent(JSON.stringify(data))));
}

function importSaveCode(code) {
  try {
    const data = JSON.parse(decodeURIComponent(escape(atob(code))));
    if (!data || !Array.isArray(data.plots) || data.plots.length !== 24) return false;
    state.day = data.day;
    state.coins = data.coins;
    state.seeds = data.seeds;
    state.harvest = data.harvest;
    state.compost = data.compost;
    state.totalHarvests = data.totalHarvests || 0;
    state.plots = data.plots;
    state.questsDone = data.questsDone || 0;
    state.compostMade = data.compostMade || 0;
    refreshDerived();
    return true;
  } catch (e) {
    return false;
  }
}
