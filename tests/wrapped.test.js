import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseLog, normalizePath, localParts } from '../src/parse.js';
import { computeStats, filterByYear, longestStreak, languageOf, isNoise, personality } from '../src/stats.js';
import { renderTerminal, renderMarkdown } from '../src/render.js';
import { parseCliArgs } from '../src/cli.js';
import { syntheticCommits } from '../scripts/demo.js';

const R = '\x1e';
const F = '\x1f';
const raw = [
  `${R}aaa${F}Ada${F}ADA@x.io${F}2026-03-02T23:10:00+01:00${F}fix: crash on empty repo\n3\t1\tsrc/cli.js\n10\t0\tREADME.md\n-\t-\tlogo.png\n500\t0\tpackage-lock.json`,
  `${R}bbb${F}Ada${F}ada@x.io${F}2026-03-03T01:00:00+01:00${F}add heatmap\n40\t2\tsrc/{old => new}/render.js`,
  `${R}ccc${F}Bob${F}bob@x.io${F}2026-03-04T10:00:00-05:00${F}Add tests for heatmap\n20\t0\ttests/a.test.js`,
  `${R}ddd${F}Bob${F}bob@x.io${F}2025-12-31T22:00:00-08:00${F}initial commit\n1\t0\tREADME.md`,
].join('\n');

test('parseLog reads headers, numstat, binaries and renames', () => {
  const commits = parseLog(raw);
  assert.equal(commits.length, 4);
  assert.equal(commits[0].email, 'ada@x.io');
  assert.equal(commits[0].files.length, 4);
  assert.deepEqual(commits[0].files[2], { path: 'logo.png', added: 0, deleted: 0, binary: true });
  assert.equal(commits[1].files[0].path, 'src/new/render.js');
});

test('parseLog tolerates empty input and CRLF', () => {
  assert.deepEqual(parseLog(''), []);
  const crlf = `${R}h${F}N${F}e${F}2026-01-01T00:00:00Z${F}s\r\n1\t2\ta.js\r\n`;
  assert.equal(parseLog(crlf)[0].files[0].deleted, 2);
});

test('normalizePath handles rename notations', () => {
  assert.equal(normalizePath('a/{b => c}/d.js'), 'a/c/d.js');
  assert.equal(normalizePath('a/{b => }/d.js'), 'a/d.js');
  assert.equal(normalizePath('old.js => new.js'), 'new.js');
  assert.equal(normalizePath('plain.js'), 'plain.js');
});

test('localParts uses the author-local clock, not UTC', () => {
  assert.deepEqual(localParts('2025-12-31T22:00:00-08:00'), { day: '2025-12-31', year: 2025, hour: 22, weekday: 3 });
});

test('filterByYear uses local dates', () => {
  const commits = parseLog(raw);
  assert.equal(filterByYear(commits, 2026).length, 3);
  assert.equal(filterByYear(commits, 2025).length, 1);
});

test('longestStreak finds consecutive days', () => {
  assert.deepEqual(longestStreak(['2026-01-01', '2026-01-03', '2026-01-04', '2026-01-05', '2026-01-07']), {
    length: 3,
    start: '2026-01-03',
    end: '2026-01-05',
  });
  assert.deepEqual(longestStreak(['2026-02-28', '2026-03-01']).length, 2);
  assert.equal(longestStreak([]).length, 0);
});

test('languageOf and isNoise', () => {
  assert.equal(languageOf('src/app.tsx'), 'TypeScript');
  assert.equal(languageOf('Dockerfile'), 'Docker');
  assert.equal(languageOf('LICENSE'), null);
  assert.ok(isNoise('package-lock.json'));
  assert.ok(isNoise('web/dist/app.js'));
  assert.ok(!isNoise('src/dist.js'));
});

test('computeStats crunches the numbers', () => {
  const s = computeStats(filterByYear(parseLog(raw), 2026));
  assert.equal(s.totalCommits, 3);
  assert.equal(s.linesAdded, 3 + 10 + 500 + 40 + 20);
  assert.equal(s.linesDeleted, 3);
  assert.equal(s.contributors, 2);
  assert.equal(s.topAuthors[0].name, 'Ada');
  assert.equal(s.topAuthors[0].commits, 2);
  assert.equal(s.streak.length, 3);
  assert.ok(!s.topFiles.some((f) => f.path === 'package-lock.json'), 'lockfiles are ignored');
  assert.equal(s.topLanguages[0].name, 'JavaScript');
  assert.equal(s.messages.topWords[0].word, 'heatmap');
  assert.ok(Math.abs(s.messages.fixRatio - 1 / 3) < 1e-9);
  assert.equal(s.firstCommit, '2026-03-02');
  assert.equal(s.lastCommit, '2026-03-04');
});

test('computeStats handles no commits', () => {
  const s = computeStats([]);
  assert.equal(s.totalCommits, 0);
  assert.deepEqual(s.personality, []);
  assert.match(renderTerminal(s, { color: false }), /No commits found/);
  assert.match(renderMarkdown(s), /No commits found/);
});

test('personality picks Night Owl for late commits', () => {
  const byHour = Array(24).fill(0);
  byHour[23] = 8;
  byHour[14] = 2;
  const badges = personality({ byHour, byWeekday: [0, 2, 2, 2, 2, 2, 0], fixRatio: 0, streak: 1, totalCommits: 10 });
  assert.equal(badges[0].title, 'Night Owl');
});

test('renderTerminal output has every section and no ANSI when color is off', () => {
  const s = computeStats(syntheticCommits());
  const out = renderTerminal(s, { repo: 'demo', label: '2026', color: false });
  for (const heading of ['Your coding personality', 'When you code', 'Streaks', 'Top contributors', 'Top languages', 'Most-edited files', 'Commit messages', 'Your year in squares']) {
    assert.ok(out.includes(heading), `missing section: ${heading}`);
  }
  assert.ok(!out.includes('\x1b['), 'no escape codes');
  const colored = renderTerminal(s, { color: true });
  assert.ok(colored.includes('\x1b['));
});

test('renderMarkdown is a table with the key numbers', () => {
  const s = computeStats(syntheticCommits());
  const md = renderMarkdown(s, { repo: 'demo', label: '2026' });
  assert.match(md, /^# 🎁 git yearbook · demo · 2026/);
  assert.ok(md.includes(`| **Commits** | ${s.totalCommits.toLocaleString('en-US')} |`));
});

test('parseCliArgs validates input', () => {
  assert.equal(parseCliArgs(['--year', '2026']).year, 2026);
  assert.equal(parseCliArgs(['--no-color']).noColor, true);
  assert.equal(parseCliArgs(['-n', '10']).top, 10);
  assert.throws(() => parseCliArgs(['--year', 'abc']), /4-digit year/);
  assert.throws(() => parseCliArgs(['--top', '0']), /--top/);
  assert.throws(() => parseCliArgs(['a', 'b']), /at most one path/);
});
