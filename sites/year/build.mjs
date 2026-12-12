// 同じ年（/<lang>/year/#1959）。1年を一枚で見せる：違う地域の作品をつないだ一文、地域ごとの作品、生まれた監督（読むのは assets/data/）。
// 年は URL の # に入るので、リンクを送れば同じ年が開く。監督ページと棚の作品の年からここへ飛べる。
// 作品リストがあるのは照合済みの監督（と Wikipedia から入れた監督）だけなので、データが増えるほど年が埋まっていく。
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { hasPage } from '../../scripts/lib.mjs';
import { fameScores } from './fame.mjs';
import { layout, SITE } from '../layout.mjs';
import { T, LANGS } from '../i18n.mjs';
import { writePage, copyAssets, embedJson, GRAPH_FONTS } from '../common.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = '../../';

export function yearData(data) {
  const directors = data.directors.map((d) => ({
    id: d.id, name: d.name, born: d.born ?? null, died: d.died ?? null, hasPage: hasPage(d),
    region: d._region ? { code: d._region.code, ja: d._region.ja, en: d._region.en } : null,
    country: d._country ? { ja: d._country.ja, en: d._country.en } : null,
  }));
  const films = [];
  for (const d of data.directors) for (const f of d.films || []) {
    if (Number.isInteger(f.year)) films.push({ y: f.year, d: d.id, ja: f.title?.ja ?? null, en: f.title?.en ?? null });
  }
  // 棚に入っている作品も足す（作品リストがまだない照合前の監督の代表作が、ここで拾える）
  // 作品リストのある監督は、作品リストだけを使う（照合で題名や年が変わっても二重に出ないように）
  const hasFilms = new Set(data.directors.filter((d) => (d.films || []).length).map((d) => d.id));
  const seen = new Set(films.map((f) => `${f.d}|${f.y}|${f.ja}`));
  for (const s of data.shelves || []) for (const x of s.directors || []) for (const f of x.films || []) {
    const k = `${x.id}|${f.year}|${f.ja}`;
    if (!Number.isInteger(f.year) || hasFilms.has(x.id) || seen.has(k)) continue;
    seen.add(k);
    films.push({ y: f.year, d: x.id, ja: f.ja ?? null, en: f.en ?? null });
  }
  return { directors, films };
}

export function buildYear(data, out) {
  copyAssets(out, 'year', HERE, ['app.js', 'style.css']);
  const fame = fameScores(data); // よく知られた作品の点数（冒頭の文と並び順）
  for (const lang of LANGS) {
    const t = T[lang];
    // 監督と作品は assets/data/ から読む。ここに埋めるのは文言と作品の点数だけ
    const json = embedJson({ lang, t: t.yearJs, fame });
    const body = `
<section class="page-intro year-intro">
  <h1>${t.yearH1}</h1>
  <p>${t.yearLead}</p>
</section>
<section class="year-page">
  <div class="yhead">
    <button type="button" class="yprev"></button>
    <select id="ypick" aria-label="${t.yearJs.pick}"></select>
    <button type="button" class="ynext"></button>
  </div>
  <div class="ybars" role="group" aria-label="${t.yearJs.pick}"></div>
  <div class="yends" aria-hidden="true"><span></span><span></span></div>
  <p class="yline" aria-live="polite"></p>
  <p class="ycount"></p>
  <div class="yborn" hidden></div>
  <div id="yregions" role="group" aria-label="${t.yearJs.region}"></div>
  <div class="ylist"></div>
  <p class="hint">${t.yearNote}</p>
  <p class="yquiz"><span>${t.yearQuiz.q}</span><a href="../quiz/">${t.yearQuiz.go} <span aria-hidden="true">→</span></a></p>
</section>`;
    writePage(out, [lang, 'year'], layout({
      lang, title: `${t.yearTitle}｜${SITE}`, root: ROOT, path: 'year/', body, current: 'year',
      description: t.yearDescription,
      head: `${GRAPH_FONTS}\n<link rel="stylesheet" href="${ROOT}assets/lineage/style.css">\n<link rel="stylesheet" href="${ROOT}assets/year/style.css">`,
      tail: `<script id="data" type="application/json">${json}</script>\n<script src="${ROOT}assets/year/app.js"></script>`,
    }));
  }
  return Object.keys(Object.fromEntries(yearData(data).films.map((f) => [f.y, 1]))).length;
}
