// 同じ年（/<lang>/year/#1959）。その年に撮られた作品を、作品リストのある監督ぜんぶから集めて年齢順に並べる（作品は assets/data/films/ から読む）。
// 年は URL の # に入るので、リンクを送れば同じ年が開く。監督ページと棚の作品の年からここへ飛べる。
// 作品リストがあるのは照合済みの監督（と Wikipedia から入れた監督）だけなので、データが増えるほど年が埋まっていく。
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { hasPage } from '../../scripts/lib.mjs';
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
  for (const lang of LANGS) {
    const t = T[lang];
    // 監督と作品は assets/data/ から読む。ここに埋めるのは文言だけ
    const json = embedJson({ lang, t: t.yearJs });
    const body = `
<section class="lineage-intro">
  <h1>${t.yearH1}</h1>
  <p>${t.yearLead}</p>
</section>
<section class="year-page">
  <form class="search yfind" role="search">
    <label for="q" class="sr">${t.findLabel}</label>
    <div class="sbox">
      <input id="q" type="search" placeholder="${t.findPlaceholder}" autocomplete="off" enterkeyhint="search" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="sugg">
      <ul id="sugg" class="sugg" role="listbox" hidden></ul>
    </div>
  </form>
  <p class="yof" hidden></p>
  <div class="ybar">
    <button type="button" class="prev" aria-label="${t.yearJs.prev}">←</button>
    <label class="sr" for="ypick">${t.yearJs.pick}</label>
    <select id="ypick"></select>
    <button type="button" class="next" aria-label="${t.yearJs.next}">→</button>
  </div>
  <p class="ycount" aria-live="polite"></p>
  <div class="ylist"></div>
  <p class="yborn"></p>
  <p class="hint">${t.yearNote}</p>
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
