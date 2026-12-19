import { localParts } from './parse.js';

export const DAY_MS = 86_400_000;
export const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const LANGUAGES = {
  js: 'JavaScript', mjs: 'JavaScript', cjs: 'JavaScript', jsx: 'JavaScript',
  ts: 'TypeScript', tsx: 'TypeScript', mts: 'TypeScript', cts: 'TypeScript',
  py: 'Python', ipynb: 'Jupyter', rb: 'Ruby', go: 'Go', rs: 'Rust',
  java: 'Java', kt: 'Kotlin', kts: 'Kotlin', scala: 'Scala', groovy: 'Groovy',
  swift: 'Swift', m: 'Objective-C', mm: 'Objective-C',
  c: 'C', h: 'C', cpp: 'C++', cc: 'C++', cxx: 'C++', hpp: 'C++', hh: 'C++',
  cs: 'C#', fs: 'F#', vb: 'Visual Basic', php: 'PHP', pl: 'Perl',
  html: 'HTML', htm: 'HTML', css: 'CSS', scss: 'SCSS', sass: 'Sass', less: 'Less',
  vue: 'Vue', svelte: 'Svelte', astro: 'Astro',
  md: 'Markdown', mdx: 'MDX', rst: 'reStructuredText', txt: 'Text',
  json: 'JSON', yml: 'YAML', yaml: 'YAML', toml: 'TOML', xml: 'XML', ini: 'INI',
  sh: 'Shell', bash: 'Shell', zsh: 'Shell', fish: 'Shell', ps1: 'PowerShell', bat: 'Batch',
  sql: 'SQL', graphql: 'GraphQL', gql: 'GraphQL', proto: 'Protobuf',
  dart: 'Dart', lua: 'Lua', ex: 'Elixir', exs: 'Elixir', erl: 'Erlang',
  hs: 'Haskell', ml: 'OCaml', clj: 'Clojure', r: 'R', jl: 'Julia',
  zig: 'Zig', nim: 'Nim', sol: 'Solidity', tf: 'Terraform', nix: 'Nix',
};

const SPECIAL_FILES = { dockerfile: 'Docker', makefile: 'Makefile', gemfile: 'Ruby', rakefile: 'Ruby' };

const NOISE = [
  /(^|\/)(package-lock\.json|npm-shrinkwrap\.json|yarn\.lock|pnpm-lock\.yaml|bun\.lockb?|Cargo\.lock|poetry\.lock|Pipfile\.lock|uv\.lock|Gemfile\.lock|composer\.lock|go\.sum|flake\.lock)$/,
  /\.min\.(js|css)$/,
  /\.map$/,
  /(^|\/)(node_modules|vendor|dist|build|out|coverage|\.next)\//,
];

const STOPWORDS = new Set(
  ('the a an and or but to of in on for with from at by is are was were be been it its this that these those ' +
    'into onto as up out not no yes so if then than when also via per can will just more some all any use used ' +
    'using new wip merge branch pull request master main remote tracking origin ' +
    // generic commit verbs: we want the *topics* you work on
    'add added adds adding fix fixed fixes fixing update updated updates updating remove removed removes ' +
    'change changed changes refactor refactored improve improved feat chore bump make made move moved ' +
    'rename renamed clean cleanup initial commit first minor small some tweak tweaks').split(' '),
);

export function isNoise(path) {
  return NOISE.some((re) => re.test(path));
}

export function languageOf(path) {
  const base = path.split('/').pop().toLowerCase();
  if (SPECIAL_FILES[base]) return SPECIAL_FILES[base];
  const dot = base.lastIndexOf('.');
  if (dot <= 0) return null;
  return LANGUAGES[base.slice(dot + 1)] || null;
}

export const dayNumber = (day) => Date.UTC(+day.slice(0, 4), +day.slice(5, 7) - 1, +day.slice(8, 10)) / DAY_MS;
export const dayString = (n) => new Date(n * DAY_MS).toISOString().slice(0, 10);

/** Keep commits whose author-local date falls in `year`. */
export function filterByYear(commits, year) {
  return commits.filter((c) => localParts(c.date).year === year);
}

/** Longest run of consecutive calendar days with at least one commit. */
export function longestStreak(days) {
  const nums = [...new Set(days.map(dayNumber))].sort((a, b) => a - b);
  let best = { length: 0, start: null, end: null };
  let runStart = 0;
  for (let i = 0; i < nums.length; i++) {
    if (i > 0 && nums[i] !== nums[i - 1] + 1) runStart = i;
    const length = i - runStart + 1;
    if (length > best.length) best = { length, start: dayString(nums[runStart]), end: dayString(nums[i]) };
  }
  return best;
}

const FIX_RE = /\b(fix(e[sd])?|bug(fix)?|hotfix|patch(ed)?)\b/i;

/**
 * Light-hearted awards for repos with several contributors. Each award goes to the
 * person who leads it, and only when they clear a small bar so nobody wins "Night Owl"
 * with a single late commit.
 */
export function teamAwards(authors) {
  if (authors.length < 2) return [];
  const awards = [];
  const winners = new Set();
  const s = (n, one, many = one + 's') => `${n.toLocaleString('en-US')} ${n === 1 ? one : many}`;

  // Each person wins at most one award, so the whole team gets a mention. An award goes to the
  // highest-ranked person who hasn't won yet and still clears the bar; otherwise it's skipped.
  const add = (emoji, title, value, min, text) => {
    const ranked = [...authors].sort((a, b) => value(b) - value(a));
    const winner = ranked.find((a) => !winners.has(a) && value(a) >= min);
    if (!winner) return;
    winners.add(winner);
    awards.push({ emoji, title, name: winner.name, detail: text(value(winner)) });
  };

  add('🏆', 'MVP', (a) => a.commits, 1, (v) => s(v, 'commit'));
  add('🦉', 'Night Owl', (a) => a.night, 3, (v) => `${s(v, 'commit')} after 10pm`);
  add('🐦', 'Early Bird', (a) => a.early, 3, (v) => `${s(v, 'commit')} before 9am`);
  add('⚔️', 'Weekend Hero', (a) => a.weekend, 3, (v) => `${s(v, 'commit')} on weekends`);
  add('🐛', 'Bug Squasher', (a) => a.fixes, 3, (v) => s(v, 'fix', 'fixes'));
  add('🧹', 'The Cleaner', (a) => a.deleted, 200, (v) => `${s(v, 'line')} deleted`);
  add('💥', 'Big Bang', (a) => a.biggest, 300, (v) => `${s(v, 'line')} in one commit`);
  add('📅', 'Most Consistent', (a) => a.days.size, 5, (v) => s(v, 'active day'));
  return awards;
}

/** Year-over-year change, as whole percentages. Null when there's nothing to compare with. */
export function compareYears(current, previous, previousYear) {
  if (!previous || !previous.totalCommits) return null;
  const pct = (a, b) => (b ? Math.round(((a - b) / b) * 100) : null);
  return {
    year: previousYear,
    commits: previous.totalCommits,
    commitsChange: pct(current.totalCommits, previous.totalCommits),
    linesChange: pct(current.linesAdded, previous.linesAdded),
    activeDaysChange: pct(current.activeDays, previous.activeDays),
    streakChange: current.streak.length - previous.streak.length,
  };
}

/** Longest stretch of days with no commits between two active days. */
export function longestGap(days) {
  const nums = [...new Set(days.map(dayNumber))].sort((a, b) => a - b);
  let best = { days: 0, from: null, to: null };
  for (let i = 1; i < nums.length; i++) {
    const gap = nums[i] - nums[i - 1] - 1;
    if (gap > best.days) best = { days: gap, from: dayString(nums[i - 1]), to: dayString(nums[i]) };
  }
  return best;
}

function share(arr, idxs) {
  const total = arr.reduce((a, b) => a + b, 0);
  return total ? idxs.reduce((a, i) => a + arr[i], 0) / total : 0;
}

/** Pick a fun "coding personality" from when and how you commit. */
export function personality({
  byHour, byWeekday, fixRatio, streak, totalCommits,
  averageLength = 30, linesAdded = 0, linesDeleted = 0, busiestDayCommits = 0, fridayEvening = 0,
}) {
  const night = share(byHour, [22, 23, 0, 1, 2, 3]);
  const early = share(byHour, [5, 6, 7, 8]);
  const weekend = share(byWeekday, [0, 6]);
  const office = share(byHour, [9, 10, 11, 12, 13, 14, 15, 16]);
  const lunch = share(byHour, [12, 13]);
  const enough = totalCommits >= 10;

  const badges = [];
  if (night >= 0.3) badges.push({ title: 'Night Owl', emoji: '🦉', detail: `${pct(night)} of commits land between 10pm and 4am` });
  if (early >= 0.2) badges.push({ title: 'Early Bird', emoji: '🐦', detail: `${pct(early)} of commits before 9am` });
  if (weekend >= 0.3) badges.push({ title: 'Weekend Warrior', emoji: '⚔️', detail: `${pct(weekend)} of commits on Saturdays and Sundays` });
  if (streak >= 14) badges.push({ title: 'Marathoner', emoji: '🏃', detail: `a ${streak}-day commit streak` });
  if (fixRatio >= 0.3 && totalCommits >= 10) badges.push({ title: 'Bug Hunter', emoji: '🐛', detail: `${pct(fixRatio)} of commits are fixes` });
  if (office >= 0.75 && weekend < 0.1) badges.push({ title: 'Nine-to-Fiver', emoji: '💼', detail: `${pct(office)} of commits in office hours, weekends off` });
  if (enough && fridayEvening / totalCommits >= 0.12) badges.push({ title: 'Friday Deployer', emoji: '🚢', detail: `${fridayEvening} commits on Friday after 4pm. Brave.` });
  if (enough && lunch >= 0.25) badges.push({ title: 'Lunch Break Hacker', emoji: '🥪', detail: `${pct(lunch)} of commits between 12 and 2pm` });
  if (busiestDayCommits >= 20) badges.push({ title: 'Sprinter', emoji: '⚡', detail: `${busiestDayCommits} commits in a single day` });
  if (linesDeleted >= 1000 && linesDeleted >= linesAdded * 0.6) badges.push({ title: 'The Refactorer', emoji: '♻️', detail: `deleted ${linesDeleted.toLocaleString('en-US')} lines. Less is more.` });
  if (enough && averageLength >= 60) badges.push({ title: 'Commit Poet', emoji: '✍️', detail: `commit messages average ${averageLength} characters` });
  if (enough && averageLength > 0 && averageLength <= 14) badges.push({ title: 'Minimalist', emoji: '🤏', detail: `commit messages average just ${averageLength} characters` });
  if (!badges.length) badges.push({ title: 'Steady Builder', emoji: '🧱', detail: 'consistent, balanced, reliable' });
  return badges;
}

const pct = (x) => `${Math.round(x * 100)}%`;

function topN(map, n, key) {
  return [...map.values()].sort((a, b) => b[key] - a[key]).slice(0, n);
}

/** Crunch parsed commits into the numbers the renderer shows. */
export function computeStats(commits, { top = 5 } = {}) {
  const byHour = Array(24).fill(0);
  const byWeekday = Array(7).fill(0);
  const authors = new Map();
  const files = new Map();
  const languages = new Map();
  const days = new Map();
  const words = new Map();
  const projects = new Map();

  let linesAdded = 0;
  let linesDeleted = 0;
  let fixes = 0;
  let subjectChars = 0;
  let first = null;
  let last = null;
  let afterMidnight = 0;
  let fridayEvening = 0;
  let biggestCommit = null;
  let shortestMessage = null;

  for (const c of commits) {
    const { day, hour, weekday } = localParts(c.date);
    if (hour < 4) afterMidnight++;
    if (weekday === 5 && hour >= 16) fridayEvening++;
    byHour[hour]++;
    byWeekday[weekday]++;
    days.set(day, (days.get(day) || 0) + 1);
    if (!first || day < first) first = day;
    if (!last || day > last) last = day;

    let a = authors.get(c.email || c.name);
    if (!a) {
      authors.set(c.email || c.name, (a = {
        name: c.name, email: c.email, commits: 0, added: 0, deleted: 0,
        night: 0, early: 0, weekend: 0, fixes: 0, biggest: 0, days: new Set(),
      }));
    }
    a.commits++;
    a.days.add(day);
    if (hour >= 22 || hour < 4) a.night++;
    if (hour >= 5 && hour < 9) a.early++;
    if (weekday === 0 || weekday === 6) a.weekend++;
    if (FIX_RE.test(c.subject || '')) a.fixes++;

    if (c.repo) {
      let p = projects.get(c.repo);
      if (!p) projects.set(c.repo, (p = { name: c.repo, commits: 0, lines: 0 }));
      p.commits++;
    }

    let commitLines = 0;
    for (const f of c.files) {
      linesAdded += f.added;
      linesDeleted += f.deleted;
      a.added += f.added;
      a.deleted += f.deleted;
      if (isNoise(f.path)) continue;
      commitLines += f.added + f.deleted;

      let fe = files.get(f.path);
      if (!fe) files.set(f.path, (fe = { path: f.path, commits: 0, churn: 0 }));
      fe.commits++;
      fe.churn += f.added + f.deleted;

      const lang = languageOf(f.path);
      if (lang && !f.binary) {
        let le = languages.get(lang);
        if (!le) languages.set(lang, (le = { name: lang, lines: 0 }));
        le.lines += f.added + f.deleted;
      }
    }

    if (commitLines > a.biggest) a.biggest = commitLines;
    if (c.repo) projects.get(c.repo).lines += commitLines;
    const subject = c.subject || '';
    if (commitLines > 0 && (!biggestCommit || commitLines > biggestCommit.lines)) {
      biggestCommit = { hash: c.hash.slice(0, 7), subject, lines: commitLines, day };
    }
    const trimmed = subject.trim();
    if (trimmed && (!shortestMessage || trimmed.length < shortestMessage.length)) shortestMessage = trimmed;
    subjectChars += subject.length;
    if (FIX_RE.test(subject)) fixes++;
    for (const w of subject.toLowerCase().match(/[a-z][a-z'-]{2,}/g) || []) {
      if (STOPWORDS.has(w)) continue;
      words.set(w, (words.get(w) || 0) + 1);
    }
  }

  const totalCommits = commits.length;
  const streak = longestStreak([...days.keys()]);
  const busiestDay = [...days.entries()].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))[0] || null;
  const peakHour = totalCommits ? byHour.indexOf(Math.max(...byHour)) : null;
  const peakWeekday = totalCommits ? byWeekday.indexOf(Math.max(...byWeekday)) : null;
  const fixRatio = totalCommits ? fixes / totalCommits : 0;
  const langTotal = [...languages.values()].reduce((s, l) => s + l.lines, 0);
  const averageLength = totalCommits ? Math.round(subjectChars / totalCommits) : 0;
  const longestBreak = longestGap([...days.keys()]);

  return {
    totalCommits,
    linesAdded,
    linesDeleted,
    filesTouched: files.size,
    activeDays: days.size,
    contributors: authors.size,
    firstCommit: first,
    lastCommit: last,
    peakHour,
    peakWeekday: peakWeekday === null ? null : WEEKDAYS[peakWeekday],
    byHour,
    byWeekday,
    streak,
    busiestDay: busiestDay ? { day: busiestDay[0], commits: busiestDay[1] } : null,
    topAuthors: topN(authors, top, 'commits').map(({ name, email, commits, added, deleted }) => ({ name, email, commits, added, deleted })),
    projects: projects.size,
    topProjects: topN(projects, top, 'commits'),
    awards: teamAwards([...authors.values()]),
    topFiles: topN(files, top, 'commits'),
    topLanguages: topN(languages, top, 'lines').map((l) => ({ ...l, share: langTotal ? l.lines / langTotal : 0 })),
    messages: {
      averageLength,
      fixRatio,
      shortest: shortestMessage,
      topWords: [...words.entries()].sort((a, b) => b[1] - a[1]).slice(0, top).map(([word, count]) => ({ word, count })),
    },
    facts: { biggestCommit, longestBreak, afterMidnight, fridayEvening },
    personality: totalCommits
      ? personality({
        byHour, byWeekday, fixRatio, streak: streak.length, totalCommits,
        averageLength, linesAdded, linesDeleted, fridayEvening,
        busiestDayCommits: busiestDay ? busiestDay[1] : 0,
      })
      : [],
    calendar: Object.fromEntries([...days.entries()].sort()),
  };
}
