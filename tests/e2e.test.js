// End-to-end: build a throwaway git repo, run the real CLI against it.
// Skipped automatically when git is not installed.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const hasGit = spawnSync('git', ['--version']).status === 0;
const bin = fileURLToPath(new URL('../bin/git-yearbook.js', import.meta.url));

function makeRepo() {
  const dir = mkdtempSync(join(tmpdir(), 'git-yearbook-'));
  const git = (args, env = {}) => execFileSync('git', args, { cwd: dir, env: { ...process.env, ...env }, stdio: 'pipe' });
  git(['init', '-q']);
  git(['config', 'user.name', 'Test User']);
  git(['config', 'user.email', 'test@example.com']);
  git(['config', 'commit.gpgsign', 'false']);
  const dates = ['2026-01-05T23:30:00+01:00', '2026-01-06T00:15:00+01:00', '2026-01-07T23:00:00+01:00', '2025-06-01T12:00:00+00:00'];
  dates.forEach((date, i) => {
    writeFileSync(join(dir, `file${i}.js`), `console.log(${i});\n`);
    git(['add', '.']);
    git(['commit', '-q', '-m', i === 1 ? 'fix: heatmap' : `add file ${i}`], { GIT_AUTHOR_DATE: date, GIT_COMMITTER_DATE: date });
  });
  return dir;
}

const runCli = (args) => spawnSync(process.execPath, [bin, ...args], { encoding: 'utf8', env: { ...process.env, NO_COLOR: '1' } });

test('CLI renders a real repo', { skip: !hasGit && 'git not installed' }, () => {
  const dir = makeRepo();
  try {
    const all = runCli([dir]);
    assert.equal(all.status, 0, all.stderr);
    assert.match(all.stdout, /4\s+commits/);

    const json = JSON.parse(runCli([dir, '--year', '2026', '--json']).stdout);
    assert.equal(json.totalCommits, 3);
    assert.equal(json.streak.length, 3);
    assert.equal(json.personality[0].title, 'Night Owl');

    const me = JSON.parse(runCli([dir, '--me', '--json']).stdout);
    assert.equal(me.totalCommits, 4);

    assert.match(runCli([dir, '--markdown']).stdout, /\| \*\*Commits\*\* \| 4 \|/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('CLI explains a non-repo folder', { skip: !hasGit && 'git not installed' }, () => {
  const dir = mkdtempSync(join(tmpdir(), 'not-a-repo-'));
  try {
    const r = runCli([dir]);
    assert.equal(r.status, 1);
    assert.match(r.stderr, /Not a git repository/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('CLI --help and --version work without git', () => {
  assert.match(runCli(['--help']).stdout, /Usage/);
  assert.match(runCli(['--version']).stdout, /^\d+\.\d+\.\d+/);
  const bad = runCli(['--year', 'nope']);
  assert.equal(bad.status, 1);
  assert.match(bad.stderr, /4-digit year/);
});
