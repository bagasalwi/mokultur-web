// Run with: npm test   (node --test scripts/keep-chunks.test.mjs)
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, utimesSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { after, test } from 'node:test';
import { restore, save } from './keep-chunks.mjs';

const DAY = 24 * 60 * 60 * 1000;
const NOW = Date.parse('2026-11-11T00:00:00Z');

const sandboxes = [];
after(() => sandboxes.forEach((root) => rmSync(root, { recursive: true, force: true })));

function sandbox() {
  const root = mkdtempSync(join(tmpdir(), 'keep-chunks-'));
  sandboxes.push(root);
  return { buildDir: join(root, 'build'), keepDir: join(root, '.kept-chunks') };
}

function write(path, content, mtime) {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, content);
  if (mtime !== undefined) utimesSync(path, new Date(mtime), new Date(mtime));
}

const live = (buildDir, name) => join(buildDir, 'client/_app/immutable', name);

test('save copies the live build\'s immutable files into the keep directory', () => {
  const { buildDir, keepDir } = sandbox();
  write(live(buildDir, 'chunks/old.js'), 'old chunk');
  write(live(buildDir, 'assets/old.css'), 'old css');

  save({ buildDir, keepDir, now: NOW });

  assert.equal(readFileSync(join(keepDir, 'chunks/old.js'), 'utf8'), 'old chunk');
  assert.equal(readFileSync(join(keepDir, 'assets/old.css'), 'utf8'), 'old css');
});

test('save leaves files outside _app/immutable alone', () => {
  const { buildDir, keepDir } = sandbox();
  write(join(buildDir, 'client/service-worker.js'), 'sw');
  write(join(buildDir, 'index.js'), 'server');
  write(live(buildDir, 'chunks/a.js'), 'a');

  save({ buildDir, keepDir, now: NOW });

  assert.equal(existsSync(join(keepDir, 'service-worker.js')), false);
  assert.equal(existsSync(join(keepDir, 'index.js')), false);
});

test('save does nothing when there is no build yet', () => {
  const { buildDir, keepDir } = sandbox();

  assert.doesNotThrow(() => save({ buildDir, keepDir, now: NOW }));
});

test('restore puts a kept file back into a new build that no longer has it', () => {
  const { buildDir, keepDir } = sandbox();
  write(join(keepDir, 'chunks/old.js'), 'old chunk', NOW - DAY);
  write(live(buildDir, 'chunks/new.js'), 'new chunk');

  restore({ buildDir, keepDir, now: NOW, maxAgeDays: 7 });

  assert.equal(readFileSync(live(buildDir, 'chunks/old.js'), 'utf8'), 'old chunk');
  assert.equal(readFileSync(live(buildDir, 'chunks/new.js'), 'utf8'), 'new chunk');
});

test('restore never overwrites a file the new build produced', () => {
  const { buildDir, keepDir } = sandbox();
  write(join(keepDir, 'chunks/same.js'), 'kept copy', NOW - DAY);
  write(live(buildDir, 'chunks/same.js'), 'fresh from this build');

  restore({ buildDir, keepDir, now: NOW, maxAgeDays: 7 });

  assert.equal(readFileSync(live(buildDir, 'chunks/same.js'), 'utf8'), 'fresh from this build');
});

test('restore drops a file last live more than the limit ago, from the build and the keep directory', () => {
  const { buildDir, keepDir } = sandbox();
  write(join(keepDir, 'chunks/ancient.js'), 'ancient', NOW - 8 * DAY);
  write(join(keepDir, 'chunks/recent.js'), 'recent', NOW - 6 * DAY);
  write(live(buildDir, 'chunks/new.js'), 'new chunk');

  restore({ buildDir, keepDir, now: NOW, maxAgeDays: 7 });

  assert.equal(existsSync(live(buildDir, 'chunks/ancient.js')), false);
  assert.equal(existsSync(join(keepDir, 'chunks/ancient.js')), false);
  assert.equal(existsSync(live(buildDir, 'chunks/recent.js')), true);
});

test('a file still live at the next build counts as live then, not when it was first kept', () => {
  const { buildDir, keepDir } = sandbox();
  // Kept 6 days ago, and still part of the build that is live today.
  write(join(keepDir, 'chunks/stable.js'), 'stable', NOW - 6 * DAY);
  write(live(buildDir, 'chunks/stable.js'), 'stable');

  save({ buildDir, keepDir, now: NOW });

  // Five days later a build drops it: last live 5 days ago, inside the limit.
  const later = NOW + 5 * DAY;
  const next = sandbox();
  write(live(next.buildDir, 'chunks/new.js'), 'new chunk');
  restore({ buildDir: next.buildDir, keepDir, now: later, maxAgeDays: 7 });

  assert.equal(statSync(join(keepDir, 'chunks/stable.js')).mtimeMs, NOW);
  assert.equal(readFileSync(live(next.buildDir, 'chunks/stable.js'), 'utf8'), 'stable');
});

test('restore does nothing when nothing was kept', () => {
  const { buildDir, keepDir } = sandbox();
  write(live(buildDir, 'chunks/new.js'), 'new chunk');

  assert.doesNotThrow(() => restore({ buildDir, keepDir, now: NOW, maxAgeDays: 7 }));
  assert.equal(readFileSync(live(buildDir, 'chunks/new.js'), 'utf8'), 'new chunk');
});
