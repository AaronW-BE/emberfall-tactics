// Emberfall Tactics — Last Light at Thornwall
// ============================================
// A turn-based tactics skirmish fought at dusk on a 10x8 isometric field.
// Ser Branna's party — knight, archer, mage and cleric — holds Thornwall
// against five dusk-born foes. Pine woods and ruined walls soak up blows,
// hilltops stretch a bowman's reach, and the lake cuts the field in two,
// so where a unit ends its move matters as much as whom it strikes.
//
// How a battle flows:
//   * Units act in initiative order, shown on the ribbon across the top.
//   * Blue tiles mark everywhere the active hero can walk this turn;
//     red rings mark foes inside weapon range from the tile they stand on.
//   * Hits can crit, arrows and spells travel as projectiles, damage
//     numbers float off the wounded, and every exchange lands in the log.
//   * The enemy AI focuses fire on the frailest hero in reach, finishes
//     the wounded when it can, and otherwise advances through cover.
//   * Rout all five foes to win; lose the whole party and night falls.
//
// The game itself is one self-contained page at game/index.html — plain
// Canvas 2D drawn by hand, no library, no network, playable straight off
// disk in a desktop browser. Keyboard and mouse both drive it: click a
// hero, click a blue tile, click a red-ringed foe; Tab cycles heroes,
// Space ends the turn, Esc backs out of a selection.
//
// This file is only the courier. Running it stages game/ and
// screenshots/ into the output directory and asks the vendored make.fun
// library to summarise the bundle as dossier.json for the judge. Locally:
//
//   MAKEFUN_OUTPUT_DIR=/tmp/tactics-out node main.ts
//
// With no override it writes to /output, where the grader looks.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { closeSync, lstatSync, openSync, readdirSync, readSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildDossier,
  DOSSIER_MAX_BYTES,
  DOSSIER_MAX_IMAGES,
  DossierError,
  GAME_PATH_MAX_BYTES,
  INDEX_HTML_MAX_BYTES,
  type DossierCaps,
} from './vendor/makefun-game.ts';

/** Everything the courier needs to know about this entry, in one place. */
const ENTRY = {
  title: 'Emberfall Tactics — Last Light at Thornwall',
  /** Folders shipped to the judge, relative to this file. */
  payload: ['game', 'screenshots'] as const,
  /** The summary file the judge reads first. */
  dossierName: 'dossier.json',
  /**
   * Limits mirrored from the scorer's gate. text_max_bytes trims what the
   * dossier carries; the rest exist so a bundle the scorer would bounce —
   * a fifth screenshot, a shot over 256 KiB, a game tree past 993 entries
   * or 48 MiB, a path longer than 1000 bytes — fails here, loudly, while
   * there is still time to fix it, instead of silently at grading.
   */
  caps: {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
    game_path_max_bytes: 1000,
  } satisfies DossierCaps,
};

/** Directory this file lives in; the payload folders sit beside it. */
const entryRoot = fileURLToPath(new URL('.', import.meta.url));

/** Where the staged bundle goes: the grader's /output unless overridden. */
function outputDir(): string {
  return process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
}

/**
 * Copy one payload folder into the output tree. Screenshots are allowed
 * to be absent at this step — the dossier builder will refuse the bundle
 * with a clearer message than a raw ENOENT from the copy would give.
 */
function stageFolder(name: string, destination: string): void {
  const source = join(entryRoot, name);
  const target = join(destination, name);
  mkdirSync(target, { recursive: true });
  if (existsSync(source)) cpSync(source, target, { recursive: true });
}

/** Stage every payload folder, then write the dossier summary beside them. */
function packEntry(destination: string): void {
  mkdirSync(destination, { recursive: true });
  for (const folder of ENTRY.payload) stageFolder(folder, destination);
  const dossier = buildDossier(destination, ENTRY.caps);
  writeFileSync(join(destination, ENTRY.dossierName), dossier);
}

function main(): void {
  const destination = outputDir();
  console.log(`Packing ${ENTRY.title} -> ${destination}`);
  try {
    packEntry(destination);
    console.log(`Wrote ${join(destination, ENTRY.dossierName)}`);
  } catch (err) {
    // A refusal from the dossier builder is ours to explain in full:
    // it stops at the first problem, so list every problem we can find.
    // Anything else is a real bug and should crash with its stack intact.
    if (!(err instanceof DossierError)) throw err;
    console.error(refusalReport(destination, 'game', ENTRY.caps, err));
    process.exitCode = 1;
  }
}

main();

// ---------------------------------------------------------------------------
// Refusal diagnostics.
//
// buildDossier refuses a bundle at the first rule it breaks and says only
// that much. When packing Emberfall Tactics locally that is slow going:
// fix one screenshot, rerun, discover the next. So the walker below
// re-checks the staged tree against the same caps and reports every
// problem in one pass — which file, which limit, by how much. It only
// reads directory listings plus the first eight bytes of each screenshot
// (enough to tell a PNG or JPEG from something renamed), never game code.
// ---------------------------------------------------------------------------

/** Thousands-separated count, so byte totals stay readable in the report. */
const fmtCount = (value: number): string => value.toLocaleString('en-US');

function dossierRefusals(dir: string, root: 'game' | 'app', caps: DossierCaps): string[] {
  const found: string[] = [];
  const n = fmtCount;
  const cap = (k: 'max_files' | 'max_bytes' | 'path_max_bytes'): number | undefined => (caps as unknown as Record<string, number | undefined>)[`${root}_${k}`];
  const isDirectory = (path: string): boolean => {
    try {
      return lstatSync(path).isDirectory();
    } catch {
      return false;
    }
  };
  const listing = (path: string, shown: string) => {
    try {
      return readdirSync(path, { withFileTypes: true });
    } catch {
      found.push(`dossier: ${shown} cannot be read`);
      return [];
    }
  };

  // Walk the staged game tree the way the dossier builder counts it:
  // files, folders and links each spend one entry from the budget, and
  // regular files also add their bytes to the size total.
  const treeDir = join(dir, root);
  const maxEntries = cap('max_files') ?? Infinity;
  const maxTreeBytes = cap('max_bytes') ?? Infinity;
  const maxPathBytes = cap('path_max_bytes') ?? GAME_PATH_MAX_BYTES;
  if (!isDirectory(treeDir)) found.push(`dossier: ${root}/ is missing or not a directory (it is a directory of static files, its index.html at its root)`);
  else {
    const files: { path: string; bytes: number }[] = [];
    const directories: string[] = [];
    const longPaths: string[] = [];
    // The entries in each directory at the tree's root, at any depth: where a count over the cap comes from.
    const under = new Map<string, number>();
    let entries = 0;
    const stack = [''];
    while (stack.length > 0) {
      const rel = stack.pop()!;
      for (const e of listing(rel === '' ? treeDir : join(treeDir, rel), rel === '' ? `${root}/` : `${root}/${rel}/`)) {
        const path = rel === '' ? e.name : `${rel}/${e.name}`;
        const pathBytes = Buffer.byteLength(path);
        if (pathBytes > maxPathBytes) longPaths.push(`dossier cap: ${root}/${path} is a path of ${n(pathBytes)} bytes (max ${n(maxPathBytes)})`);
        entries++;
        const top = path.split('/')[0]!;
        const st = lstatSync(join(treeDir, path));
        if (st.isDirectory()) {
          directories.push(path);
          stack.push(path);
        } else if (st.isFile()) files.push({ path, bytes: st.size });
        else found.push(`dossier: ${root}/${path} is a symbolic link or special file (${root}/ holds plain files and directories only)`);
        if (rel !== '') under.set(top, (under.get(top) ?? 0) + 1);
      }
    }
    found.push(...longPaths.slice(0, 5));
    if (longPaths.length > 5) found.push(`dossier cap: ... and ${n(longPaths.length - 5)} more paths under ${root}/ over ${n(maxPathBytes)} bytes`);
    if (entries > maxEntries) {
      const most = [...under].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([top, count]) => `${root}/${top}/ (${n(count)})`);
      found.push(`dossier cap: ${root}/ has ${n(entries)} files and directories (max ${n(maxEntries)})${most.length > 0 ? `; the most in ${most.join(', ')}` : ''}`);
    }
    const total = files.reduce((sum, f) => sum + f.bytes, 0);
    if (total > maxTreeBytes) {
      const largest = [...files].sort((a, b) => b.bytes - a.bytes).slice(0, 3).map((f) => `${root}/${f.path} (${n(f.bytes)} bytes)`);
      found.push(`dossier cap: ${root}/'s files come to ${n(total)} bytes (max ${n(maxTreeBytes)}); the largest: ${largest.join(', ')}`);
    }
    const index = files.find((f) => f.path === 'index.html');
    if (directories.includes('index.html')) found.push(`dossier: ${root}/index.html is a directory, not the page`);
    else if (index === undefined) found.push(`dossier: ${root}/index.html is missing (the page a browser opens, at ${root}/'s root)`);
    else if (index.bytes > INDEX_HTML_MAX_BYTES) found.push(`dossier cap: ${root}/index.html is ${n(index.bytes)} bytes (max ${n(INDEX_HTML_MAX_BYTES)})`);
  }

  // Screenshots next: plain files only, dotfiles ignored, name order —
  // the first by name becomes the cover the judge sees, so order matters.
  const shotsDir = join(dir, 'screenshots');
  const maxShots = Math.min(caps.screenshots?.max ?? DOSSIER_MAX_IMAGES, DOSSIER_MAX_IMAGES);
  const maxShotBytes = Math.min(caps.screenshots?.max_bytes ?? DOSSIER_MAX_BYTES, DOSSIER_MAX_BYTES);
  if (!isDirectory(shotsDir)) found.push('dossier: screenshots/ is missing or not a directory (it holds your PNG or JPEG screenshots, the first by name the cover)');
  else {
    const shots = listing(shotsDir, 'screenshots/')
      .filter((e) => e.isFile() && !e.name.startsWith('.'))
      .map((e) => e.name)
      .sort();
    if (shots.length === 0) found.push('dossier: screenshots/ holds no image (the first by name is the cover)');
    if (shots.length > maxShots) found.push(`dossier cap: screenshots/ has ${n(shots.length)} files (max ${n(maxShots)}): ${shots.join(', ')}`);
    const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    for (const name of shots) {
      const path = join(shotsDir, name);
      if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) found.push(`dossier: screenshots/${name}: a name is letters, digits and . _ -, 1 to 128 characters, not starting with . or -`);
      const bytes = lstatSync(path).size;
      if (bytes > maxShotBytes) found.push(`dossier cap: screenshots/${name} is ${n(bytes)} bytes (max ${n(maxShotBytes)})`);
      const head = Buffer.alloc(8);
      const fd = openSync(path, 'r');
      try {
        readSync(fd, head, 0, 8, 0);
      } finally {
        closeSync(fd);
      }
      if (!head.equals(png) && !(head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff)) {
        found.push(`dossier: screenshots/${name} is neither a PNG nor a JPEG (screenshots/ holds only the images: keep a file such as shots.json beside it)`);
      }
    }
  }
  return found;
}

/**
 * The stderr block printed when packing is refused: a headline naming the
 * game, one indented line per problem the walker found, and finally the
 * dossier builder's own first refusal for cross-reference.
 */
function refusalReport(dir: string, root: 'game' | 'app', caps: DossierCaps, err: Error): string {
  let found: string[] = [];
  try {
    found = dossierRefusals(dir, root, caps);
  } catch {
    // A file that went away mid-walk: buildDossier's own words below still name what it refused.
  }
  if (found.length === 0) return `${ENTRY.title}: no dossier.json written: ${err.message}`;
  return [
    `${ENTRY.title}: no dossier.json written — the bundle breaks ${found.length === 1 ? '1 rule' : `${found.length} rules`}:`,
    ...found.map((line) => `  ${line}`),
    `(buildDossier stopped at the first it met: ${err.message})`,
  ].join('\n');
}
