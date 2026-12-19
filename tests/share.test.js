// Fun facts, new personalities, the image card and the badge.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { compareYears, computeStats, longestGap, personality, teamAwards } from '../src/stats.js';
import { funFacts, renderMarkdown } from '../src/render.js';
import { compact, compareLine, renderCardHtml, renderCardSvg, THEMES } from '../src/card.js';
import { findRepos } from '../src/git.js';
import { renderBadge } from '../src/badge.js';
import { parseCliArgs } from '../src/cli.js';
import { syntheticCommits } from '../scripts/demo.js';

const commit = (hash, date, subject, files) => ({ hash, name: 'A', email: 'a@x', date, subject, files });
const file = (path, added, deleted = 0) => ({ path, added, deleted, binary: false });

test('longestGap finds the longest quiet stretch', () => {
  assert.deepEqual(longestGap(['2026-01-01', '2026-01-03', '2026-01-20', '2026-01-21']), { days: 16, from: '2026-01-03', to: '2026-01-20' });
  assert.equal(longestGap(['2026-01-01']).days, 0);
  assert.equal(longestGap([]).days, 0);
});

test('fun facts: biggest commit, break, late nights, Fridays, shortest message', () => {
  const stats = computeStats([
    commit('aaaaaaa1', '2026-03-06T17:30:00+00:00', 'ship it', [file('src/a.js', 400)]), // Friday evening
    commit('bbbbbbb2', '2026-03-07T01:10:00+00:00', 'wip', [file('src/b.js', 10)]), // after midnight
    commit('ccccccc3', '2026-03-20T10:00:00+00:00', 'refactor the parser', [file('src/c.js', 50), file('package-lock.json', 9999)]),
  ]);
  assert.equal(stats.facts.biggestCommit.hash, 'aaaaaaa');
  assert.equal(stats.facts.biggestCommit.lines, 400);
  assert.equal(stats.facts.afterMidnight, 1);
  assert.equal(stats.facts.fridayEvening, 1);
  assert.equal(stats.facts.longestBreak.days, 12);
  assert.equal(stats.messages.shortest, 'wip');

  const text = funFacts(stats).map((f) => f.text).join('\n');
  assert.match(text, /Biggest commit: \*\*400 lines\*\* in "ship it"/);
  assert.match(text, /Longest break: \*\*12 days\*\*/);
  assert.match(text, /Shortest commit message ever: \*\*"wip"\*\*/);
  assert.match(renderMarkdown(stats, { repo: 'r' }), /\| \*\*Fun facts\*\* \|/);
});

test('new personalities trigger on their patterns', () => {
  const byHour = Array(24).fill(0);
  const byWeekday = [0, 5, 5, 5, 5, 5, 0];
  byHour[12] = 15; byHour[10] = 10;
  const titles = (extra) => personality({ byHour, byWeekday, fixRatio: 0, streak: 2, totalCommits: 25, ...extra }).map((p) => p.title);
  assert.ok(titles({}).includes('Lunch Break Hacker'));
  assert.ok(titles({ busiestDayCommits: 25 }).includes('Sprinter'));
  assert.ok(titles({ linesAdded: 1000, linesDeleted: 3000 }).includes('The Refactorer'));
  assert.ok(titles({ averageLength: 72 }).includes('Commit Poet'));
  assert.ok(titles({ averageLength: 9 }).includes('Minimalist'));
  assert.ok(titles({ fridayEvening: 5 }).includes('Friday Deployer'));
});

test('compact formats big numbers for the card', () => {
  assert.equal(compact(665), '665');
  assert.equal(compact(9999), '9,999');
  assert.equal(compact(40576), '40.6k');
  assert.equal(compact(250000), '250k');
  assert.equal(compact(1200000), '1.2M');
});

test('card SVG has the key numbers and escapes user text', () => {
  const stats = computeStats(syntheticCommits());
  const svg = renderCardSvg(stats, { repo: 'a<b>&c', label: '2026' });
  assert.match(svg, /^<svg[^>]+width="1080" height="1350"/);
  assert.match(svg, /a&lt;b&gt;&amp;c/);
  assert.doesNotMatch(svg, /a<b>/);
  assert.match(svg, />665</);
  assert.match(svg, /npx git-yearbook/);
  const html = renderCardHtml(svg, { fileName: 'git-yearbook-demo' });
  assert.match(html, /^<!DOCTYPE html>/);
  assert.match(html, /Download PNG/);
  assert.match(html, /"git-yearbook-demo"/);
  assert.throws(() => renderCardSvg(computeStats([])), /No commits/);
});

test('badge is a valid SVG with personality, streak and commits', () => {
  const svg = renderBadge(computeStats(syntheticCommits()));
  assert.match(svg, /^<svg[^>]+height="20"/);
  assert.match(svg, /Marathoner · 15-day streak · 665 commits/);
});

test('team awards: one per person, only above the bar', () => {
  const person = (name, o) => ({ name, commits: 0, night: 0, early: 0, weekend: 0, fixes: 0, deleted: 0, biggest: 0, days: new Set(), ...o });
  const awards = teamAwards([
    person('Ada', { commits: 50, night: 30, fixes: 9 }),
    person('Bo', { commits: 10, night: 20 }),
    person('Cy', { commits: 2, night: 1 }),
  ]);
  assert.deepEqual(awards.map((a) => `${a.title}:${a.name}`), ['MVP:Ada', 'Night Owl:Bo']);
  assert.equal(awards[1].detail, '20 commits after 10pm');
  assert.deepEqual(teamAwards([person('Solo', { commits: 9 })]), []);
});

test('compareYears and compareLine', () => {
  const cur = computeStats(syntheticCommits());
  assert.equal(compareYears(cur, computeStats([]), 2025), null);
  const half = { ...cur, totalCommits: Math.round(cur.totalCommits / 2), linesAdded: cur.linesAdded, activeDays: cur.activeDays, streak: cur.streak };
  const cmp = compareYears(cur, half, 2025);
  assert.equal(cmp.year, 2025);
  assert.equal(cmp.commitsChange, 100);
  assert.equal(compareLine(cmp), '▲ 100% more commits than 2025');
  assert.equal(compareLine({ year: 2025, commitsChange: -25 }), '▼ 25% fewer commits than 2025');
  assert.equal(compareLine(null), null);
});

test('card themes change the background', () => {
  const stats = computeStats(syntheticCommits());
  for (const [name, [first]] of Object.entries(THEMES)) {
    assert.match(renderCardSvg(stats, { theme: name }), new RegExp(first));
  }
});

test('findRepos finds nested repos and skips node_modules', () => {
  const root = mkdtempSync(join(tmpdir(), 'yb-find-'));
  try {
    for (const d of ['a/.git', 'b/c/.git', 'node_modules/x/.git', 'a/sub/.git']) mkdirSync(join(root, d), { recursive: true });
    assert.deepEqual(findRepos(root).map((p) => p.slice(root.length + 1).replace(/\\/g, '/')), ['a', 'b/c']);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('parseCliArgs accepts --card/--badge/--out and rejects bad combos', () => {
  const a = parseCliArgs(['--card', '--no-open', '-o', 'x.html']);
  assert.equal(a.card, true);
  assert.equal(a.noOpen, true);
  assert.equal(a.out, 'x.html');
  assert.throws(() => parseCliArgs(['--card', '--badge']), /not both/);
  assert.throws(() => parseCliArgs(['--out', 'x.svg']), /only works with/);
  assert.equal(parseCliArgs(['--card', '--theme', 'sunset']).theme, 'sunset');
  assert.throws(() => parseCliArgs(['--card', '--theme', 'nope']), /Unknown --theme/);
  assert.throws(() => parseCliArgs(['--theme', 'ocean']), /only works with --card/);
  assert.equal(parseCliArgs(['--repos']).repos, true);
});
