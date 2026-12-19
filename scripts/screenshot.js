// Renders the colored demo report as an SVG "terminal screenshot" for the README.
//   node scripts/screenshot.js docs/preview.svg
import { writeFileSync } from 'node:fs';
import { computeStats } from '../src/stats.js';
import { renderTerminal } from '../src/render.js';
import { syntheticCommits } from './demo.js';

const PALETTE = {
  31: '#ff6b6b', 32: '#5af78e', 33: '#f3f99d', 35: '#ff6ac1', 36: '#57c7ff',
};
const XTERM = { 240: '#585858', 22: '#0e4429', 28: '#006d32', 34: '#26a641', 46: '#39d353' };
const FG = '#e6e6e6';

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** Split one ANSI-colored line into styled runs. */
function runs(line) {
  const out = [];
  const state = { color: null, bold: false, dim: false };
  const re = /\x1b\[([\d;]*)m/g;
  let last = 0;
  let m;
  const push = (text) => text && out.push({ text, ...state });
  while ((m = re.exec(line))) {
    push(line.slice(last, m.index));
    last = re.lastIndex;
    const codes = m[1].split(';').map(Number);
    for (let i = 0; i < codes.length; i++) {
      const c = codes[i];
      if (c === 1) state.bold = true;
      else if (c === 2) state.dim = true;
      else if (c === 22) state.bold = state.dim = false;
      else if (c === 39) state.color = null;
      else if (c === 38 && codes[i + 1] === 5) { state.color = XTERM[codes[i + 2]] || FG; i += 2; }
      else if (PALETTE[c]) state.color = PALETTE[c];
    }
  }
  push(line.slice(last));
  return out;
}

export function toSvg(ansi, { title = 'git yearbook' } = {}) {
  const lines = ansi.replace(/\n+$/, '').split('\n');
  const lineH = 19;
  const charW = 8.4;
  const cols = 66;
  const padX = 18;
  const top = 44;
  const width = Math.round(cols * charW + padX * 2);
  const height = top + lines.length * lineH + 16;

  // Every run starts at its exact terminal column, and block/sparkline characters
  // (whose glyph widths vary between fonts) are pinned one by one, so columns line up.
  const BLOCKS = /[\u2580-\u259f]/;
  const rects = [];
  const body = lines.map((line, i) => {
    let col = 0;
    // Heatmap rows (and its legend) are the lines drawn with '·' empty cells.
    const heatRow = /·.*[░▒▓█·]|[░▒▓█].*·/.test(line.replace(/\x1b\[[\d;]*m/g, '')) && !/\bShare\b/.test(line);
    const spans = runs(line).map((r) => {
      const attrs = [`fill="${r.color || FG}"`];
      if (r.bold) attrs.push('font-weight="700"');
      if (r.dim) attrs.push('opacity="0.55"');
      const x = (c) => (padX + c * charW).toFixed(1);
      // Solid bars (2+ full blocks) become one rectangle; other block glyphs are
      // pinned one by one; plain text starts at its exact column.
      let svg = '';
      for (const seg of r.text.split(/(\u2588{2,})/)) {
        if (!seg) continue;
        if (/^\u2588{2,}$/.test(seg) && !heatRow) {
          rects.push(`<rect x="${x(col)}" y="${top + i * lineH - 12}" width="${(seg.length * charW).toFixed(1)}" height="14" rx="2" ${attrs.join(' ')}/>`);
        } else if (BLOCKS.test(seg)) {
          [...seg].forEach((ch, k) => {
            const cx = padX + (col + k) * charW;
            const baseY = top + i * lineH + 3;
            const code = ch.codePointAt(0);
            if (heatRow && '░▒▓█'.includes(ch)) {
              rects.push(`<rect x="${(cx + 0.5).toFixed(1)}" y="${(baseY - 13).toFixed(1)}" width="${(charW - 1.5).toFixed(1)}" height="${(charW - 1.5).toFixed(1)}" rx="1.5" ${attrs.join(' ')}/>`);
            } else if (code >= 0x2581 && code <= 0x2588) {
              // Sparkline: a bar whose height is 1/8 … 8/8 of the cell.
              const h = ((code - 0x2580) / 8) * 15;
              rects.push(`<rect x="${cx.toFixed(1)}" y="${(baseY - h).toFixed(1)}" width="${(charW - 1).toFixed(1)}" height="${h.toFixed(1)}" ${attrs.join(' ')}/>`);
            } else if ('░▒▓'.includes(ch)) {
              // Heatmap cell: a rounded square, colored by level.
              rects.push(`<rect x="${(cx + 0.5).toFixed(1)}" y="${(baseY - 13).toFixed(1)}" width="${(charW - 1.5).toFixed(1)}" height="${(charW - 1.5).toFixed(1)}" rx="1.5" ${attrs.join(' ')}/>`);
            } else if (ch.trim()) {
              svg += `<tspan x="${cx.toFixed(1)}" ${attrs.join(' ')}>${esc(ch)}</tspan>`;
            }
          });
        } else if (seg.trim()) {
          // Position from the first visible character: leading spaces would take the
          // font's width rather than the grid's and push the text out of its column.
          const lead = seg.length - seg.trimStart().length;
          svg += `<tspan x="${x(col + lead)}" ${attrs.join(' ')}>${esc(seg.trimStart())}</tspan>`;
        }
        col += seg.length;
      }
      return svg;
    }).join('');
    return `<text x="${padX}" y="${top + i * lineH}" xml:space="preserve">${spans}</text>`;
  }).join('\n    ');

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${esc(title)} terminal output">
  <rect width="${width}" height="${height}" rx="10" fill="#1e1e2e"/>
  <circle cx="20" cy="18" r="6" fill="#ff5f57"/><circle cx="40" cy="18" r="6" fill="#febc2e"/><circle cx="60" cy="18" r="6" fill="#28c840"/>
  <text x="${width / 2}" y="22" text-anchor="middle" fill="#8a8aa0" font-family="system-ui, sans-serif" font-size="12">${esc(title)}</text>
  ${rects.join('\n  ')}
  <g font-family="ui-monospace, 'Cascadia Mono', Consolas, 'DejaVu Sans Mono', Menlo, monospace" font-size="14">
    ${body}
  </g>
</svg>
`;
}

const stats = computeStats(syntheticCommits());
stats.messages.topWords = stats.messages.topWords.slice(0, 3); // keep the image narrow
const svg = toSvg(renderTerminal(stats, { repo: 'demo-project', label: '2026', color: true }), { title: 'npx git-yearbook' });
if (process.argv[2]) writeFileSync(process.argv[2], svg, 'utf8');
else process.stdout.write(svg);
