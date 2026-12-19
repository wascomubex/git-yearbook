import { dayNumber, dayString, WEEKDAYS } from './stats.js';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const SPARK = '▁▂▃▄▅▆▇█';
const HEAT = ['·', '░', '▒', '▓', '█'];

export function createColors(enabled) {
  const wrap = (open, close = 39) => (s) => (enabled ? `\x1b[${open}m${s}\x1b[${close}m` : String(s));
  return {
    bold: wrap(1, 22),
    dim: wrap(2, 22),
    magenta: wrap(35),
    cyan: wrap(36),
    green: wrap(32),
    yellow: wrap(33),
    red: wrap(31),
    heat: [wrap('38;5;240'), wrap('38;5;22'), wrap('38;5;28'), wrap('38;5;34'), wrap('38;5;46')],
  };
}

export const fmt = (n) => Number(n).toLocaleString('en-US');

function prettyDate(day) {
  if (!day) return '—';
  const [y, m, d] = day.split('-').map(Number);
  return `${MONTHS[m - 1]} ${d}, ${y}`;
}

function hourLabel(h) {
  if (h === null || h === undefined) return '—';
  const suffix = h < 12 ? 'am' : 'pm';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}${suffix}`;
}

function bar(value, max, width) {
  if (!max) return '';
  const len = Math.max(value > 0 ? 1 : 0, Math.round((value / max) * width));
  return '█'.repeat(len);
}

function truncate(s, n) {
  return s.length <= n ? s : '…' + s.slice(s.length - n + 1);
}

/** GitHub-style 52-week contribution grid ending at `endDay`. */
export function heatmap(calendar, endDay, c) {
  const end = dayNumber(endDay);
  const endWeekday = new Date(end * 86_400_000).getUTCDay();
  const gridEnd = end + (6 - endWeekday); // pad to Saturday
  const gridStart = gridEnd - 53 * 7 + 1; // a Sunday
  const weeks = 53;
  const counts = Object.values(calendar);
  const max = counts.length ? Math.max(...counts) : 0;

  // Month labels: put the month name at the first week that contains its 1st day.
  let header = '';
  for (let w = 0; w < weeks; w++) {
    if (header.length > w + 4) continue;
    for (let d = 0; d < 7; d++) {
      const day = dayString(gridStart + w * 7 + d);
      if (day.endsWith('-01')) {
        header = header.padEnd(w + 4) + MONTHS[Number(day.slice(5, 7)) - 1];
        break;
      }
    }
  }

  const rows = [c.dim(header)];
  const labels = ['   ', 'Mon', '   ', 'Wed', '   ', 'Fri', '   '];
  for (let d = 0; d < 7; d++) {
    let line = c.dim(labels[d]) + ' ';
    for (let w = 0; w < weeks; w++) {
      const n = gridStart + w * 7 + d;
      if (n > end) {
        line += ' ';
        continue;
      }
      const count = calendar[dayString(n)] || 0;
      const level = count === 0 ? 0 : Math.min(4, Math.ceil((count / max) * 4));
      line += c.heat[level](HEAT[level]);
    }
    rows.push(line);
  }
  rows.push(
    c.dim('    less ') + HEAT.map((ch, i) => c.heat[i](ch)).join(' ') + c.dim(' more'),
  );
  return rows;
}

/**
 * Shareable one-liners built from the stats. `**bold**` marks the highlight;
 * the terminal renders it in color and Markdown keeps it as bold.
 */
export function funFacts(stats) {
  const facts = [];
  const f = stats.facts || {};
  const pages = Math.round(stats.linesAdded / 40);
  if (pages >= 2) facts.push({ emoji: '📚', text: `You wrote **${fmt(stats.linesAdded)} lines**. Printed, that's about ${fmt(pages)} pages.` });
  if (f.biggestCommit) {
    const subject = f.biggestCommit.subject.length > 40 ? f.biggestCommit.subject.slice(0, 39) + '…' : f.biggestCommit.subject;
    facts.push({ emoji: '💥', text: `Biggest commit: **${fmt(f.biggestCommit.lines)} lines** in "${subject}" (${prettyDate(f.biggestCommit.day)})` });
  }
  if (f.longestBreak && f.longestBreak.days >= 7) {
    facts.push({ emoji: '🏖️', text: `Longest break: **${f.longestBreak.days} days** without a commit (${prettyDate(f.longestBreak.from)} → ${prettyDate(f.longestBreak.to)})` });
  }
  if (f.afterMidnight > 0) facts.push({ emoji: '🌙', text: `**${fmt(f.afterMidnight)} commit${f.afterMidnight === 1 ? '' : 's'}** made between midnight and 4am` });
  if (f.fridayEvening > 0) facts.push({ emoji: '🚢', text: `**${fmt(f.fridayEvening)} commit${f.fridayEvening === 1 ? '' : 's'}** pushed on a Friday after 4pm` });
  const shortest = stats.messages.shortest;
  if (shortest && shortest.length <= 12) facts.push({ emoji: '🤐', text: `Shortest commit message ever: **"${shortest}"**` });
  return facts;
}

/** Render the full terminal report as a string. */
export function renderTerminal(stats, { repo = 'repo', label = 'all time', color = true } = {}) {
  const c = createColors(color);
  const out = [];
  const section = (title) => {
    out.push('');
    out.push(`  ${c.bold(c.magenta(title))}`);
    out.push(`  ${c.dim('─'.repeat(56))}`);
  };

  out.push('');
  out.push(`  ${c.bold(c.magenta('git yearbook'))} ${c.dim('·')} ${c.bold(repo)} ${c.dim('·')} ${c.cyan(label)}`);
  out.push(`  ${c.dim('═'.repeat(56))}`);

  if (!stats.totalCommits) {
    out.push('');
    out.push(`  No commits found for ${label}. Try a different --year, --since, or --author.`);
    out.push('');
    return out.join('\n');
  }

  const big = (n, what) => `  ${c.bold(c.cyan(fmt(n).padStart(9)))}  ${what}`;
  out.push('');
  out.push(big(stats.totalCommits, 'commits'));
  out.push(`  ${c.bold(c.green(('+' + fmt(stats.linesAdded)).padStart(9)))}  lines added   ${c.bold(c.red('-' + fmt(stats.linesDeleted)))} lines removed`);
  out.push(big(stats.filesTouched, 'files touched'));
  out.push(big(stats.activeDays, `active days  ${c.dim(`(${prettyDate(stats.firstCommit)} → ${prettyDate(stats.lastCommit)})`)}`));
  if (stats.contributors > 1) out.push(big(stats.contributors, 'contributors'));
  if (stats.projects > 1) out.push(big(stats.projects, 'projects'));

  const cmp = stats.compare;
  if (cmp) {
    const arrow = (v, what) => {
      if (v === null || v === undefined) return null;
      if (v === 0) return c.dim(`= ${what}`);
      const s = `${v > 0 ? '▲' : '▼'} ${Math.abs(v)}% ${what}`;
      return v > 0 ? c.green(s) : c.red(s);
    };
    const parts = [arrow(cmp.commitsChange, 'commits'), arrow(cmp.linesChange, 'lines'), arrow(cmp.activeDaysChange, 'active days')].filter(Boolean);
    out.push('');
    out.push(`  ${c.dim(`vs ${cmp.year}:`)} ${parts.join(c.dim('  ·  '))}`);
  }

  section('Your coding personality');
  const [main, ...extra] = stats.personality;
  out.push(`  ${main.emoji}  ${c.bold(c.yellow(main.title))}  ${c.dim('— ' + main.detail)}`);
  for (const b of extra) out.push(`     ${c.yellow(b.title)}  ${c.dim('— ' + b.detail)}`);

  section('When you code');
  const maxWd = Math.max(...stats.byWeekday);
  // Start the week on Monday for readability.
  for (const i of [1, 2, 3, 4, 5, 6, 0]) {
    const v = stats.byWeekday[i];
    const name = WEEKDAYS[i].slice(0, 3);
    const line = `${name}  ${bar(v, maxWd, 34).padEnd(34)} ${fmt(v)}`;
    out.push(`  ${i === WEEKDAYS.indexOf(stats.peakWeekday) ? c.cyan(line) : c.dim(name) + line.slice(3)}`);
  }
  const maxH = Math.max(...stats.byHour);
  const spark = stats.byHour.map((v) => (v === 0 ? ' ' : SPARK[Math.min(7, Math.floor((v / maxH) * 7.999))])).join('');
  out.push('');
  out.push(`  ${c.dim('hour ')}${c.cyan(spark)}`);
  out.push(`  ${c.dim('     0     6     12    18   23')}`);
  out.push(`  Peak: ${c.bold(stats.peakWeekday + 's')} around ${c.bold(hourLabel(stats.peakHour))}`);

  section('Streaks & big days');
  const s = stats.streak;
  out.push(`  🔥 Longest streak   ${c.bold(c.yellow(`${s.length} day${s.length === 1 ? '' : 's'}`))}  ${c.dim(`${prettyDate(s.start)} → ${prettyDate(s.end)}`)}`);
  out.push(`  🚀 Busiest day      ${c.bold(c.yellow(`${stats.busiestDay.commits} commits`))}  ${c.dim(`on ${prettyDate(stats.busiestDay.day)}`)}`);

  if (stats.topAuthors.length > 1) {
    section('Top contributors');
    const maxA = stats.topAuthors[0].commits;
    stats.topAuthors.forEach((a, i) => {
      out.push(`  ${c.dim(String(i + 1) + '.')} ${truncate(a.name, 18).padEnd(18)} ${c.cyan(bar(a.commits, maxA, 24).padEnd(24))} ${fmt(a.commits)}`);
    });
  }

  if (stats.awards && stats.awards.length) {
    section('Team awards');
    for (const a of stats.awards) {
      out.push(`  ${a.emoji}  ${c.bold(c.yellow(a.title.padEnd(16)))} ${truncate(a.name, 20).padEnd(20)} ${c.dim(a.detail)}`);
    }
  }

  if (stats.projects > 1) {
    section('Top projects');
    const maxP = stats.topProjects[0].commits;
    for (const p of stats.topProjects) {
      out.push(`  ${truncate(p.name, 20).padEnd(20)} ${c.magenta(bar(p.commits, maxP, 24).padEnd(24))} ${fmt(p.commits)}`);
    }
  }

  if (stats.topLanguages.length) {
    section('Top languages');
    for (const l of stats.topLanguages) {
      const p = Math.round(l.share * 100);
      out.push(`  ${l.name.padEnd(14)} ${c.green(bar(l.share, 1, 30).padEnd(30))} ${String(p).padStart(3)}%`);
    }
  }

  if (stats.topFiles.length) {
    section('Most-edited files');
    for (const f of stats.topFiles) {
      out.push(`  ${c.dim(String(f.commits).padStart(5) + '×')}  ${truncate(f.path, 46)}`);
    }
  }

  section('Commit messages');
  out.push(`  Average length    ${c.bold(String(stats.messages.averageLength))} characters`);
  out.push(`  Fix commits       ${c.bold(Math.round(stats.messages.fixRatio * 100) + '%')}`);
  if (stats.messages.topWords.length) {
    out.push(`  Favourite words   ${stats.messages.topWords.map((w) => `${c.cyan(w.word)} ${c.dim('(' + w.count + ')')}`).join('  ')}`);
  }

  const facts = funFacts(stats);
  if (facts.length) {
    section('Fun facts');
    for (const f of facts) out.push(`  ${f.emoji}  ${f.text.replace(/\*\*(.+?)\*\*/g, (_, s) => c.bold(c.yellow(s)))}`);
  }

  section('Your year in squares');
  for (const row of heatmap(stats.calendar, stats.lastCommit, c)) out.push(`  ${row}`);

  out.push('');
  out.push(`  ${c.dim('Share it as an image:')} npx git-yearbook --me --card`);
  out.push('');
  return out.join('\n');
}

/** A compact, shareable Markdown summary. */
export function renderMarkdown(stats, { repo = 'repo', label = 'all time' } = {}) {
  if (!stats.totalCommits) return `# git yearbook · ${repo} · ${label}\n\nNo commits found.\n`;
  const lines = [
    `# 🎁 git yearbook · ${repo} · ${label}`,
    '',
    `| | |`,
    `|---|---|`,
    `| **Commits** | ${fmt(stats.totalCommits)} |`,
    `| **Lines** | +${fmt(stats.linesAdded)} / -${fmt(stats.linesDeleted)} |`,
    `| **Active days** | ${fmt(stats.activeDays)} |`,
    `| **Longest streak** | ${stats.streak.length} days |`,
    `| **Busiest day** | ${prettyDate(stats.busiestDay.day)} (${stats.busiestDay.commits} commits) |`,
    `| **Peak time** | ${stats.peakWeekday}s around ${hourLabel(stats.peakHour)} |`,
    `| **Personality** | ${stats.personality.map((p) => `${p.emoji} ${p.title}`).join(', ')} |`,
  ];
  if (stats.topLanguages.length) {
    lines.push(`| **Top languages** | ${stats.topLanguages.slice(0, 3).map((l) => `${l.name} (${Math.round(l.share * 100)}%)`).join(', ')} |`);
  }
  const facts = funFacts(stats);
  if (facts.length) lines.push(`| **Fun facts** | ${facts.slice(0, 3).map((f) => `${f.emoji} ${f.text.replace(/\|/g, '\\|')}`).join('<br>')} |`);
  if (stats.compare && stats.compare.commitsChange !== null) {
    const v = stats.compare.commitsChange;
    lines.push(`| **vs ${stats.compare.year}** | ${v === 0 ? 'same number of' : `${v > 0 ? '▲' : '▼'} ${Math.abs(v)}% ${v > 0 ? 'more' : 'fewer'}`} commits |`);
  }
  if (stats.projects > 1) {
    lines.push(`| **Top projects** | ${stats.topProjects.slice(0, 3).map((p) => `${p.name.replace(/\|/g, '\\|')} (${fmt(p.commits)})`).join(', ')} |`);
  }
  if (stats.awards && stats.awards.length) {
    lines.push(`| **Team awards** | ${stats.awards.map((a) => `${a.emoji} ${a.title}: ${a.name.replace(/\|/g, '\\|')}`).join('<br>')} |`);
  }
  if (stats.contributors > 1) {
    lines.push(`| **Top contributors** | ${stats.topAuthors.slice(0, 3).map((a) => `${a.name} (${fmt(a.commits)})`).join(', ')} |`);
  }
  lines.push('', '<sub>Made with [git-yearbook](https://www.npmjs.com/package/git-yearbook): `npx git-yearbook`</sub>', '');
  return lines.join('\n');
}
