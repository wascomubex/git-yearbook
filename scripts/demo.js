// Renders git-yearbook on a deterministic, synthetic history so you can preview the
// output (or grab a screenshot for the README) without any git repo.
//   node scripts/demo.js            # colored terminal output
//   node scripts/demo.js --markdown # markdown summary
import { pathToFileURL } from 'node:url';
import { computeStats } from '../src/stats.js';
import { renderMarkdown, renderTerminal } from '../src/render.js';

export function syntheticCommits(seed = 42, year = 2026) {
  let s = seed;
  const rand = () => ((s = (s * 1664525 + 1013904223) % 2 ** 32) / 2 ** 32);
  const people = [
    ['Ada Lovelace', 'ada@example.com', 0.45],
    ['Linus Byte', 'linus@example.com', 0.25],
    ['Grace Hopper', 'grace@example.com', 0.18],
    ['Dependabot', 'bot@example.com', 0.12],
  ];
  const files = ['src/cli.ts', 'src/render.ts', 'src/stats.ts', 'README.md', 'tests/stats.test.ts', 'src/styles.css', 'scripts/build.py', 'package.json'];
  const verbs = ['add', 'fix', 'refactor', 'update', 'improve', 'fix', 'polish', 'speed up'];
  const things = ['heatmap', 'parser', 'colors', 'streaks', 'tests', 'docs', 'CLI flags', 'rendering'];
  const commits = [];
  for (let d = 0; d < 365; d++) {
    const date = new Date(Date.UTC(year, 0, 1) + d * 86_400_000);
    const weekend = [0, 6].includes(date.getUTCDay());
    const n = Math.floor(rand() * (weekend ? 3 : 6) * (0.4 + Math.sin(d / 40) ** 2));
    for (let i = 0; i < n; i++) {
      let r = rand();
      const [name, email] = people.find(([, , p]) => (r -= p) < 0) || people[0];
      const hour = rand() < 0.35 ? 21 + Math.floor(rand() * 5) % 24 : 9 + Math.floor(rand() * 10);
      const day = date.toISOString().slice(0, 10);
      const pick = (a) => a[Math.floor(rand() * a.length)];
      commits.push({
        hash: `${d}${i}`,
        name,
        email,
        date: `${day}T${String(hour % 24).padStart(2, '0')}:${String(Math.floor(rand() * 60)).padStart(2, '0')}:00+01:00`,
        subject: `${pick(verbs)} ${pick(things)}`,
        files: [{ path: pick(files), added: Math.floor(rand() * 120), deleted: Math.floor(rand() * 60), binary: false }],
      });
    }
  }
  return commits;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const stats = computeStats(syntheticCommits());
  const meta = { repo: 'demo-project', label: '2026' };
  process.stdout.write(
    process.argv.includes('--markdown') ? renderMarkdown(stats, meta) : renderTerminal(stats, { ...meta, color: !process.argv.includes('--no-color') }) + '\n',
  );
}
