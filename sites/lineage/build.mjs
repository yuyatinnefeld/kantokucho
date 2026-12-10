// 系譜（/<lang>/lineage/）。監督帳の中の1ページで、英語と日本語の両方を書き出す。
// データはページに埋め込むので、file:// で開いても動く。app.js と style.css は両言語で共通（/assets/lineage/）。
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { hasPage, awardLabel } from '../../scripts/lib.mjs';
import { layout, SITE } from '../layout.mjs';
import { T, LANGS } from '../i18n.mjs';
import { writePage, copyAssets, embedJson, GRAPH_FONTS, REGION_ORDER } from '../common.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = '../../';

// API（/api/v1/）と系譜ページで同じ形を使う
export function lineageData(data) {
  return {
    directors: data.directors.map((d) => ({
      id: d.id, name: d.name, country: d._country, region: d._region, born: d.born ?? null, died: d.died ?? null,
      wikidata: d.wikidata ?? null, hasPage: hasPage(d), status: d.status ?? 'verified',
      // 最高賞（映画祭のページへ。label は印の文字）
      awards: (d._awards || []).map((a) => ({ festival: a.festival, year: a.year, film: a.film, label: { ja: awardLabel(a, 'ja'), en: awardLabel(a, 'en') } })),
    })),
    influences: data.influences.map((e) => ({
      from: e.from, to: e.to, kind: e.kind ?? null, mutual: e.mutual === true, via: e.via ?? null, what: e.what, source: e.source, line: e.line ?? null,
    })),
    movements: (data.movements || []).map((m) => ({ id: m.id, name: m.name, color: m.color, members: m.members, source: m.source })),
  };
}


export function buildLineage(data, out) {
  copyAssets(out, 'lineage', HERE, ['app.js', 'style.css']);
  const start = data.directors.find((d) => d.id === 'alfred-hitchcock')?.id ?? data.directors.find(hasPage)?.id ?? data.directors[0].id;

  for (const lang of LANGS) {
    const t = T[lang];
    // 監督と線は assets/data/ から読む。ここに埋めるのは文言と最初の監督だけ
    const json = embedJson({ start, regionOrder: REGION_ORDER, lang, t: t.js });
    const body = `
<section class="lineage-intro">
  <h1>${t.lineageH1}</h1>
  <p>${t.lineageLead}</p>
  <div id="start" class="start-box" hidden>
    <div class="sample"></div>
  </div>
  <form class="search" role="search">
    <label for="q" class="sr">${t.searchLabel}</label>
    <div class="sbox">
      <input id="q" type="search" placeholder="${t.searchPlaceholder}" autocomplete="off" enterkeyhint="search" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="sugg">
      <ul id="sugg" class="sugg" role="listbox" hidden></ul>
    </div>
  </form>
  <div id="start-list" class="start-box" hidden>
    <p class="try-label">${t.js.tryLabel}</p>
    <div class="cchips try-chips" role="group" aria-label="${t.js.tryAll}"></div>
    <ul class="names tries"></ul>
  </div>
  <p class="to-compare"><a href="../three/">${t.lineageCompare}</a></p>
</section>
<div class="lineage">
  <div class="groups" role="group" aria-label="${t.js.groups.replace(/[:：]$/, '')}"></div>
  <div class="graph-box"><svg id="graph" viewBox="0 0 720 120" role="img" aria-label="${t.js.graphLabel}"></svg></div>
  <ul class="legend" aria-label="${t.js.legend}">
    <li><svg viewBox="0 0 36 12" aria-hidden="true"><path d="M2 6H34" class="lg-inf"/></svg>${t.js.legendItems.influence}</li>
    <li><svg viewBox="0 0 36 12" aria-hidden="true"><path d="M2 6H34" class="lg-mentor"/></svg>${t.js.legendItems.mentor}</li>
    <li><svg viewBox="0 0 36 12" aria-hidden="true"><path d="M2 6H34" class="lg-work"/></svg>${t.js.legendItems.work}</li>
    <li><svg viewBox="0 0 36 12" aria-hidden="true"><rect x="1" y="1" width="34" height="10" rx="5" class="lg-box"/><circle cx="8" cy="6" r="2.6" class="lg-move"/></svg>${t.js.legendItems.move}</li>
    <li><svg viewBox="0 0 36 12" aria-hidden="true"><rect x="1" y="3" width="34" height="8" rx="4" class="lg-box"/><circle cx="28" cy="3" r="2.8" class="lg-award"/></svg>${t.js.legendItems.award}</li>
  </ul>
  <aside id="panel" aria-live="polite"></aside>
</div>`;

    writePage(out, [lang, 'lineage'], layout({
      lang, title: `${t.lineageTitle}｜${SITE}`, root: ROOT, path: 'lineage/', body, current: 'lineage',
      description: t.lineageDescription,
      head: `${GRAPH_FONTS}\n<link rel="stylesheet" href="${ROOT}assets/lineage/style.css">`,
      tail: `<script id="data" type="application/json">${json}</script>\n<script src="${ROOT}assets/lineage/app.js"></script>`,
    }));
  }
}
