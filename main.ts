// Petal Drift GP — hand-in program for the make.fun kart racer bounty.
//
// Copies game/ and screenshots/ from this repository into the output
// directory (MAKEFUN_OUTPUT_DIR, else /output) and writes dossier.json
// with buildDossier from the kit's vendor library. Node 22 standard
// library only, no network, deterministic: sorted walk, verbatim bytes,
// normalised permissions, no timestamps — two runs are byte-identical.

import { buildDossier } from "./vendor/makefun-game.ts";
import {
  chmodSync, copyFileSync, existsSync, lstatSync, mkdirSync,
  readdirSync, rmSync, statSync, writeFileSync,
} from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const repoDir: string = fileURLToPath(new URL(".", import.meta.url));
const outputDir: string = process.env.MAKEFUN_OUTPUT_DIR
  ? resolve(process.env.MAKEFUN_OUTPUT_DIR)
  : "/output";

/* Same caps the bounty scorer builds the dossier with, so this program
   refuses exactly what the scorer refuses. */
const DOSSIER_CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

interface CopiedFile { path: string; bytes: number }
const manifest: CopiedFile[] = [];

function copyTree(sourceDir: string, targetDir: string, label: string): void {
  mkdirSync(targetDir, { recursive: true });
  chmodSync(targetDir, 0o755);
  const names: string[] = readdirSync(sourceDir).sort();
  for (const name of names) {
    const source: string = join(sourceDir, name);
    const target: string = join(targetDir, name);
    const info = lstatSync(source);
    if (info.isDirectory()) {
      copyTree(source, target, `${label}/${name}`);
    } else if (info.isFile()) {
      copyFileSync(source, target);
      chmodSync(target, 0o644);
      manifest.push({ path: `${label}/${name}`, bytes: statSync(target).size });
    } else {
      throw new Error(`refusing to hand in a non-regular file: ${label}/${name}`);
    }
  }
}

function requireDirectory(path: string, what: string): void {
  if (!existsSync(path) || !statSync(path).isDirectory()) {
    throw new Error(`missing ${what} directory: ${path}`);
  }
}

function main(): void {
  const gameDir: string = join(repoDir, "game");
  const shotsDir: string = join(repoDir, "screenshots");
  requireDirectory(gameDir, "game");
  requireDirectory(shotsDir, "screenshots");
  if (!existsSync(join(gameDir, "index.html"))) {
    throw new Error("game/index.html is missing — the grid has no gate");
  }
  if (resolve(outputDir) === resolve(repoDir)) {
    throw new Error("output directory must not be the repository itself");
  }

  mkdirSync(outputDir, { recursive: true });
  for (const owned of ["game", "screenshots", "dossier.json"]) {
    rmSync(join(outputDir, owned), { recursive: true, force: true });
  }

  copyTree(gameDir, join(outputDir, "game"), "game");
  copyTree(shotsDir, join(outputDir, "screenshots"), "screenshots");

  const dossier: Uint8Array = buildDossier(outputDir, DOSSIER_CAPS);
  writeFileSync(join(outputDir, "dossier.json"), dossier);
  chmodSync(join(outputDir, "dossier.json"), 0o644);
  manifest.push({ path: "dossier.json", bytes: dossier.byteLength });

  manifest.sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0));
  let total = 0;
  for (const entry of manifest) {
    total += entry.bytes;
    console.log(`${entry.path}  ${entry.bytes} bytes`);
  }
  console.log(`Petal Drift GP handed in: ${manifest.length} files, ${total} bytes -> ${outputDir}`);
}

main();
