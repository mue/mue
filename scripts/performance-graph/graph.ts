import { mkdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { chromium } from '@playwright/test';

type Metric = {
  title: string;
  unit: 's' | 'ms' | 'MB';
  kind: 'time' | 'amount' | 'size';
  before: number;
  after: number;
  former?: number;
  scale?: number;
};

type Group = {
  name: string;
  against: string;
  former?: string;
  sharedScale?: boolean;
  metrics: Metric[];
};

type Data = {
  version: string;
  footnote: string;
  groups: Group[];
};

const pathOf = (path: string) => fileURLToPath(new URL(path, import.meta.url));

const base64 = (path: string) => readFileSync(pathOf(path)).toString('base64');

const data: Data = JSON.parse(readFileSync(pathOf('data.json'), 'utf8'));

const logo = base64('logo.png');
const inter = base64(
  '../../node_modules/@fontsource-variable/inter/files/inter-latin-opsz-normal.woff2',
);
const lexend = base64(
  '../../node_modules/@fontsource/lexend-deca/files/lexend-deca-latin-700-normal.woff2',
);

const output = pathOf('../../build/performance-graph.png');

function headline({ kind, before, after }: Metric) {
  const better = after <= before;

  if (kind === 'time') {
    const times = better ? before / after : after / before;

    return `${times.toFixed(1)}× ${better ? 'faster' : 'slower'}`;
  }

  const percent = Math.round((Math.abs(before - after) / before) * 100);
  const [less, more] = kind === 'size' ? ['smaller', 'larger'] : ['less', 'more'];

  return `${percent}% ${better ? less : more}`;
}

function formatted(value: number, unit: Metric['unit']) {
  const decimals = unit === 's' || (unit === 'MB' && value < 10) ? 2 : 0;

  return `${value.toFixed(decimals)} ${unit}`;
}

function bar(label: string, value: number, unit: Metric['unit'], scale: number) {
  const name = label === data.version ? 'row new' : 'row';

  return `
    <div class="${name}">
      <div>${label}</div>
      <div><div class="bar" style="width: ${((value / scale) * 100).toFixed(2)}%"></div></div>
      <div class="value">${formatted(value, unit)}</div>
    </div>`;
}

function section(metric: Metric, group: Group) {
  const compared = group.sharedScale ? group.metrics : [metric];
  const scale =
    metric.scale ??
    Math.max(...compared.flatMap(({ former = 0, before, after }) => [former, before, after]));

  const former =
    group.former && metric.former !== undefined
      ? bar(group.former, metric.former, metric.unit, scale)
      : '';

  return `
    <section>
      <header><h3>${metric.title}</h3><strong>${headline(metric)}</strong></header>
      ${former}
      ${bar(group.against, metric.before, metric.unit, scale)}
      ${bar(data.version, metric.after, metric.unit, scale)}
    </section>`;
}

const groups = data.groups.map((group) => {
  return `<h2>${group.name}</h2>${group.metrics.map((metric) => section(metric, group)).join('')}`;
});

const html = `<!doctype html>
<html>
<head>
<meta charset="utf-8">
<style>
  @font-face { font-family: 'Inter'; font-weight: 100 900; src: url(data:font/woff2;base64,${inter}) format('woff2'); }
  @font-face { font-family: 'Lexend Deca'; font-weight: 700; src: url(data:font/woff2;base64,${lexend}) format('woff2'); }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { width: 1080px; background: #111113; font-family: 'Inter', sans-serif; -webkit-font-smoothing: antialiased; }
  main { padding: 44px 48px 32px; }
  h2 { font-size: 17px; font-weight: 600; color: #8e8e93; padding-bottom: 14px; border-bottom: 1px solid #242429; margin-bottom: 26px; }
  section + h2 { margin-top: 48px; }
  section + section { margin-top: 28px; }
  header { display: flex; justify-content: space-between; align-items: baseline; margin-bottom: 14px; }
  h3 { font-size: 28px; font-weight: 700; letter-spacing: -0.02em; color: #fafafa; }
  strong { font-size: 22px; font-weight: 700; color: #ff6b35; }
  .row { display: grid; grid-template-columns: 96px 1fr 128px; gap: 20px; align-items: center; font-size: 23px; font-weight: 500; color: #8e8e93; }
  .row + .row { margin-top: 10px; }
  .bar { height: 50px; border-radius: 11px; background: #585862; }
  .value { text-align: right; font-size: 24px; font-weight: 600; color: #d4d4d8; font-variant-numeric: tabular-nums; }
  .new { color: #fafafa; font-weight: 700; }
  .new .bar { background: #ff5c25; }
  .new .value { color: #ff7a45; }
  .note { margin-top: 30px; font-size: 16px; line-height: 1.5; color: #7c7c85; }
  footer { display: flex; align-items: center; gap: 11px; margin-top: 28px; padding-top: 22px; border-top: 1px solid #242429; font: 700 19px 'Lexend Deca'; color: #fafafa; }
  footer img { width: 40px; height: 40px; }
</style>
</head>
<body>
  <main>
    ${groups.join('')}
    <p class="note">${data.footnote}</p>
    <footer><img src="data:image/png;base64,${logo}" alt=""><span>Mue Tab</span></footer>
  </main>
</body>
</html>`;

mkdirSync(pathOf('../../build'), { recursive: true });

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1080, height: 1350 } });

await page.setContent(html);
await page.evaluate(() => document.fonts.ready);
await page.locator('main').screenshot({ path: output });
await browser.close();

console.log(output);
