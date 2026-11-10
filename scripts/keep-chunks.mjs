/*
 * Keeps the previous builds' hashed files available after a deploy.
 *
 * `vite build` empties build/ first, so every JS and CSS file of the build
 * that was live is gone the moment a new one finishes. HTML rendered by that
 * old build is still out there for a while: in Cloudflare's edge cache (up to
 * an hour for some pages), in nginx, in browsers, and in Googlebot, which
 * renders a page minutes to days after it fetched it. That HTML asks for files
 * that no longer exist, and the page comes up without its scripts.
 *
 * So `npm run build` now runs this twice (package.json):
 *   prebuild   `save`     copies the live build's _app/immutable into .kept-chunks/
 *   postbuild  `restore`  copies back whatever the new build does not have
 *
 * The names are content hashes, so an old file never collides with a new one
 * that differs. A kept file's mtime records when it was last part of a live
 * build; `restore` drops files past KEEP_CHUNK_DAYS (default 7). The service
 * worker precaches only the new build's own list, so restored files cost
 * visitors nothing.
 */
import { copyFileSync, existsSync, mkdirSync, readdirSync, rmSync, statSync, utimesSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const IMMUTABLE = 'client/_app/immutable';
const DAY = 24 * 60 * 60 * 1000;

/** Every file under `dir`, as paths relative to it. */
function filesIn(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => join(entry.parentPath, entry.name).slice(dir.length + 1));
}

function copy(from, to) {
  mkdirSync(dirname(to), { recursive: true });
  copyFileSync(from, to);
}

/** Before a build: remember the files of the build that is live now. */
export function save({ buildDir, keepDir, now = Date.now() }) {
  const liveDir = join(buildDir, IMMUTABLE);
  const files = filesIn(liveDir);
  const stamp = new Date(now);
  for (const file of files) {
    const kept = join(keepDir, file);
    if (!existsSync(kept)) copy(join(liveDir, file), kept);
    utimesSync(kept, stamp, stamp);
  }
  return files.length;
}

/** After a build: put back the kept files it lacks, and forget the old ones. */
export function restore({ buildDir, keepDir, now = Date.now(), maxAgeDays = 7 }) {
  const liveDir = join(buildDir, IMMUTABLE);
  let restored = 0;
  let dropped = 0;
  for (const file of filesIn(keepDir)) {
    const kept = join(keepDir, file);
    if (now - statSync(kept).mtimeMs > maxAgeDays * DAY) {
      rmSync(kept);
      dropped += 1;
    } else if (!existsSync(join(liveDir, file))) {
      copy(kept, join(liveDir, file));
      restored += 1;
    }
  }
  return { restored, dropped };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const root = join(dirname(fileURLToPath(import.meta.url)), '..');
  const paths = { buildDir: join(root, 'build'), keepDir: join(root, '.kept-chunks') };
  const command = process.argv[2];
  if (command === 'save') {
    console.log(`[keep-chunks] remembered ${save(paths)} files of the live build`);
  } else if (command === 'restore') {
    const maxAgeDays = Number(process.env.KEEP_CHUNK_DAYS) || 7;
    const { restored, dropped } = restore({ ...paths, maxAgeDays });
    console.log(`[keep-chunks] restored ${restored} files from earlier builds, dropped ${dropped} older than ${maxAgeDays} days`);
  } else {
    console.error('usage: node scripts/keep-chunks.mjs save|restore');
    process.exit(1);
  }
}
