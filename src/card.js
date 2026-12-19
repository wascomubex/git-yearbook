// A shareable, Wrapped-style image card (1080×1350, the portrait size LinkedIn,
// Instagram and X all display well). Pure SVG, so it needs no dependencies; the
// HTML wrapper lets the browser turn it into a PNG with one click.
import { dayNumber, dayString } from './stats.js';

const W = 1080;
const H = 1350;
const SANS = "Inter, 'Segoe UI', 'Helvetica Neue', Helvetica, Arial, sans-serif";
const EMOJI = "'Segoe UI Emoji', 'Apple Color Emoji', 'Noto Color Emoji', sans-serif";

/** Background gradients for --theme. White text has to stay readable on every stop. */
export const THEMES = {
  wrapped: ['#1a0536', '#4c1d95', '#db2777'],
  sunset: ['#3b0a1e', '#b91c1c', '#ea580c'],
  ocean: ['#031b34', '#0b4a7d', '#0891b2'],
  forest: ['#03210f', '#14532d', '#4d7c0f'],
  midnight: ['#020617', '#1e293b', '#334155'],
  neon: ['#0b0221', '#3b0764', '#0e7490'],
};

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const clip = (s, n) => (s.length > n ? s.slice(0, n - 1) + '…' : s);

/** 40576 → "40.6k", 1234567 → "1.2M" */
export function compact(n) {
  if (n >= 1e6) return (n / 1e6).toFixed(n >= 1e7 ? 0 : 1).replace(/\.0$/, '') + 'M';
  if (n >= 1e4) return (n / 1e3).toFixed(n >= 1e5 ? 0 : 1).replace(/\.0$/, '') + 'k';
  return n.toLocaleString('en-US');
}

function hourLabel(h) {
  const suffix = h < 12 ? 'am' : 'pm';
  return `${h % 12 === 0 ? 12 : h % 12}${suffix}`;
}

function statTile(x, y, value, label) {
  return `
  <rect x="${x}" y="${y}" width="440" height="150" rx="28" fill="#ffffff" fill-opacity="0.1"/>
  <text x="${x + 36}" y="${y + 82}" font-family="${SANS}" font-size="64" font-weight="800" fill="#ffffff">${esc(value)}</text>
  <text x="${x + 36}" y="${y + 124}" font-family="${SANS}" font-size="28" fill="#ffffff" fill-opacity="0.75">${esc(label)}</text>`;
}

function miniHeatmap(calendar, endDay, x, y) {
  const cell = 14;
  const gap = 3;
  const end = dayNumber(endDay);
  const gridEnd = end + (6 - new Date(end * 86_400_000).getUTCDay());
  const start = gridEnd - 53 * 7 + 1;
  const counts = Object.values(calendar);
  const max = counts.length ? Math.max(...counts) : 0;
  const opacity = [0.12, 0.35, 0.55, 0.78, 1];
  const out = [];
  for (let w = 0; w < 53; w++) {
    for (let d = 0; d < 7; d++) {
      const n = start + w * 7 + d;
      if (n > end) continue;
      const count = calendar[dayString(n)] || 0;
      const level = count === 0 ? 0 : Math.min(4, Math.ceil((count / max) * 4));
      out.push(`<rect x="${x + w * (cell + gap)}" y="${y + d * (cell + gap)}" width="${cell}" height="${cell}" rx="3" fill="#ffffff" fill-opacity="${opacity[level]}"/>`);
    }
  }
  return out.join('');
}

/** The card as a standalone SVG document. */
/** "▲ 42% more commits than 2025", or null when there's no previous year to compare with. */
export function compareLine(compare) {
  if (!compare || compare.commitsChange === null) return null;
  const ch = compare.commitsChange;
  if (ch === 0) return `Same number of commits as ${compare.year}`;
  return `${ch > 0 ? '▲' : '▼'} ${Math.abs(ch)}% ${ch > 0 ? 'more' : 'fewer'} commits than ${compare.year}`;
}

export function renderCardSvg(stats, { repo = 'repo', label = 'all time', theme = 'wrapped' } = {}) {
  if (!stats.totalCommits) throw new Error('No commits to put on a card.');
  const [bg0, bg1, bg2] = THEMES[theme] || THEMES.wrapped;
  const vs = compareLine(stats.compare);
  const p = stats.personality[0];
  const langs = stats.topLanguages.slice(0, 3);
  const langBars = langs.map((l, i) => {
    const y = 930 + i * 52;
    const w = Math.max(8, Math.round(l.share * 560));
    return `
  <text x="80" y="${y + 24}" font-family="${SANS}" font-size="30" fill="#ffffff">${esc(clip(l.name, 14))}</text>
  <rect x="320" y="${y}" width="560" height="30" rx="15" fill="#ffffff" fill-opacity="0.12"/>
  <rect x="320" y="${y}" width="${w}" height="30" rx="15" fill="#ffffff"/>
  <text x="1000" y="${y + 24}" text-anchor="end" font-family="${SANS}" font-size="30" font-weight="700" fill="#ffffff">${Math.round(l.share * 100)}%</text>`;
  }).join('');
  const peak = stats.peakWeekday ? `Most active: ${stats.peakWeekday}s around ${hourLabel(stats.peakHour)}` : '';

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <defs>
    <linearGradient id="yb-bg-${esc(theme)}" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${bg0}"/>
      <stop offset="0.55" stop-color="${bg1}"/>
      <stop offset="1" stop-color="${bg2}"/>
    </linearGradient>
  </defs>
  <rect width="${W}" height="${H}" fill="url(#yb-bg-${esc(theme)})"/>
  <circle cx="960" cy="120" r="260" fill="#ffffff" fill-opacity="0.05"/>
  <circle cx="90" cy="1250" r="200" fill="#ffffff" fill-opacity="0.04"/>

  <text x="80" y="118" font-family="${SANS}" font-size="28" font-weight="700" letter-spacing="6" fill="#ffffff" fill-opacity="0.8">GIT YEARBOOK</text>
  <text x="1000" y="118" text-anchor="end" font-family="${SANS}" font-size="28" font-weight="700" fill="#ffffff" fill-opacity="0.8">${esc(label)}</text>
  <text x="80" y="196" font-family="${SANS}" font-size="56" font-weight="800" fill="#ffffff">${esc(clip(repo, 26))}</text>
  ${vs ? `<text x="80" y="242" font-family="${SANS}" font-size="28" font-weight="700" fill="#ffffff" fill-opacity="0.9">${esc(vs)}</text>` : ''}

  <text x="80" y="290" font-family="${SANS}" font-size="30" fill="#ffffff" fill-opacity="0.75">My coding personality</text>
  <text x="80" y="420" font-family="${EMOJI}" font-size="120">${esc(p.emoji)}</text>
  <text x="240" y="385" font-family="${SANS}" font-size="72" font-weight="800" fill="#ffffff">${esc(p.title)}</text>
  <text x="240" y="435" font-family="${SANS}" font-size="30" fill="#ffffff" fill-opacity="0.8">${esc(clip(p.detail, 44))}</text>

  ${statTile(80, 500, compact(stats.totalCommits), stats.totalCommits === 1 ? 'commit' : 'commits')}
  ${statTile(560, 500, '+' + compact(stats.linesAdded), 'lines of code')}
  ${statTile(80, 670, `${stats.streak.length} day${stats.streak.length === 1 ? '' : 's'}`, 'longest streak')}
  ${statTile(560, 670, compact(stats.activeDays), stats.activeDays === 1 ? 'active day' : 'active days')}

  <text x="80" y="896" font-family="${SANS}" font-size="30" font-weight="700" fill="#ffffff" fill-opacity="0.75">Top languages</text>
  ${langBars}

  <text x="80" y="1112" font-family="${SANS}" font-size="30" fill="#ffffff" fill-opacity="0.85">${esc(peak)}</text>
  ${miniHeatmap(stats.calendar, stats.lastCommit, 80, 1135)}

  <text x="80" y="1300" font-family="${SANS}" font-size="32" font-weight="700" fill="#ffffff">npx git-yearbook</text>
  <text x="1000" y="1300" text-anchor="end" font-family="${SANS}" font-size="26" fill="#ffffff" fill-opacity="0.7">get yours in 5 seconds</text>
</svg>
`;
}

/** A self-contained page that shows the card and turns it into a PNG in the browser. */
export function renderCardHtml(svg, { title = 'My git yearbook', fileName = 'git-yearbook' } = {}) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<style>
  body { margin: 0; min-height: 100vh; background: #0b0613; color: #f4f0ff; font-family: ${SANS};
         display: flex; flex-direction: column; align-items: center; gap: 20px; padding: 32px 16px; box-sizing: border-box; }
  .card { width: min(540px, 92vw); aspect-ratio: 1080 / 1350; border-radius: 18px; overflow: hidden;
          box-shadow: 0 24px 70px rgba(0,0,0,.55); }
  .card svg { width: 100%; height: 100%; display: block; }
  .actions { display: flex; gap: 12px; flex-wrap: wrap; justify-content: center; }
  button { font: inherit; font-weight: 700; border: 0; border-radius: 999px; padding: 12px 22px; cursor: pointer; }
  .primary { background: #f4f0ff; color: #1a0536; }
  .ghost { background: transparent; color: #f4f0ff; box-shadow: inset 0 0 0 2px #f4f0ff55; }
  p { margin: 0; opacity: .7; font-size: 14px; text-align: center; max-width: 520px; line-height: 1.5; }
</style>
</head>
<body>
  <div class="card" id="card">${svg}</div>
  <div class="actions">
    <button class="primary" id="png">Download PNG</button>
    <button class="ghost" id="svg">Download SVG</button>
  </div>
  <p>Post it on LinkedIn, X or your story. Everyone can make their own with <b>npx git-yearbook --card</b>.</p>
<script>
  const svgText = document.querySelector('#card svg').outerHTML;
  const save = (blob, ext) => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = ${JSON.stringify(fileName)} + '.' + ext;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  document.getElementById('svg').onclick = () => save(new Blob([svgText], { type: 'image/svg+xml' }), 'svg');
  document.getElementById('png').onclick = () => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = 1080; canvas.height = 1350;
      canvas.getContext('2d').drawImage(img, 0, 0);
      canvas.toBlob((blob) => blob ? save(blob, 'png') : alert('Your browser blocked the PNG export. Use Download SVG, or take a screenshot.'), 'image/png');
    };
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgText);
  };
</script>
</body>
</html>
`;
}
