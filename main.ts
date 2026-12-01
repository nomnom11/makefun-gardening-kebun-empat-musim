// main.ts — entrypoint Kebun Empat Musim (program/v1, Node 22).
// Menyalin game/ + screenshots/ dari repo ke direktori output, lalu menulis
// dossier.json lewat buildDossier dari vendor/makefun-game.ts.
// Deterministik: urutan file terurut, tanpa waktu acak, tanpa network.
// Dijalankan sebagai: node /bot/main.ts   (MAKEFUN_OUTPUT_DIR menggantikan /output)
import { buildDossier } from './vendor/makefun-game.ts';
import {
  chmodSync,
  copyFileSync,
  lstatSync,
  mkdirSync,
  readdirSync,
  writeFileSync,
} from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const REPO_ROOT = dirname(fileURLToPath(import.meta.url));
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR || '/output';
const TEXT_MAX_BYTES = 163840;
const DOSSIER_MAX_BYTES = 1572864; // 1,5 MiB — gate dossier_matches

const NAME_OK = /^[A-Za-z0-9_][A-Za-z0-9._-]*$/;

function copyTree(relDir) {
  const srcDir = join(REPO_ROOT, relDir);
  const dstDir = join(OUTPUT_DIR, relDir);
  mkdirSync(dstDir, { recursive: true });
  chmodSync(dstDir, 0o755);
  const entries = readdirSync(srcDir).sort();
  for (const name of entries) {
    if (!NAME_OK.test(name)) continue;
    const src = join(srcDir, name);
    const st = lstatSync(src);
    if (st.isDirectory()) {
      const sub = join(relDir, name);
      const subDst = join(OUTPUT_DIR, sub);
      mkdirSync(subDst, { recursive: true });
      chmodSync(subDst, 0o755);
      copyTree(sub);
    } else if (st.isFile()) {
      const dst = join(dstDir, name);
      copyFileSync(src, dst);
      chmodSync(dst, 0o644);
    }
    // symlink dan jenis lain dilewati: gate hanya menerima file & dir biasa
  }
}

function main() {
  mkdirSync(OUTPUT_DIR, { recursive: true });
  copyTree('game');
  copyTree('screenshots');
  const dossier = buildDossier(REPO_ROOT, { text_max_bytes: TEXT_MAX_BYTES });
  if (dossier.length > DOSSIER_MAX_BYTES) {
    throw new Error('dossier.json ' + dossier.length + ' byte melebihi cap ' + DOSSIER_MAX_BYTES);
  }
  const outPath = join(OUTPUT_DIR, 'dossier.json');
  writeFileSync(outPath, dossier);
  chmodSync(outPath, 0o644);
}

main();
