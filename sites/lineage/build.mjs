// 源流（/<lang>/roots/）。監督帳の中の1ページで、英語と日本語の両方を書き出す。
// データはページに埋め込むので、file:// で開いても動く。app.js と style.css は両言語で共通（/assets/lineage/）。
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { hasPage, awardLabel, index } from '../../scripts/lib.mjs';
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
      from: e.from, to: e.to, kind: e.kind ?? null, mutual: e.mutual === true, via: e.via ?? null, vias: e.vias, carried: e.carried ?? null, through: e.through ?? null, what: e.what, source: e.source, line: e.line ?? null,
    })),
    movements: (data.movements || []).map((m) => ({ id: m.id, name: m.name, color: m.color, members: m.members, source: m.source })),
  };
}


export function buildLineage(data, out) {
  copyAssets(out, 'lineage', HERE, ['app.js', 'style.css', 'roots-bg.svg']);
  const start = data.directors.find((d) => d.id === 'alfred-hitchcock')?.id ?? data.directors.find(hasPage)?.id ?? data.directors[0].id;

  const idx = index(data);
  for (const lang of LANGS) {
    const t = T[lang];
    // 監督と線は assets/data/ から読む。ここに埋めるのは文言と最初の監督だけ
    const json = embedJson({ start, regionOrder: REGION_ORDER, lang, t: t.js, sameMove: t.sameMoveTitle });
    const body = `
<section class="page-intro lineage-intro">
  <h1>${t.lineageH1}</h1>
  <p>${t.lineageWhy}</p>
</section>
<p class="dir-journey rt-journey">${t.lineageJourney}</p>
<ol class="dir-steps rt-steps">
  ${t.lineageSteps.map((x, i) => `<li><button type="button" class="dir-step" data-step="${i + 1}"><span class="dir-step-n">${i + 1}</span><span class="dir-step-t">${x}</span></button></li>`).join('\n  ')}
</ol>
<section class="rt-pick" id="rtPick">
  <h2 class="rt-h">${t.lineageStepH[0]}</h2>
  <div class="lineage-search">
    <div class="dsearch" id="dsearch">
      <button type="button" class="graph-zoom dsearch-btn" id="dsearchBtn" aria-expanded="false" aria-label="${t.js.searchLabel}" title="${t.js.searchLabel}（/）"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="5.5"/><path d="M15 15l5 5"/></svg></button>
      <div class="dsearch-pop" id="dsearchPop" hidden>
        <input type="search" id="dsearchInput" placeholder="${t.js.searchPlaceholder}" autocomplete="off" aria-label="${t.js.searchLabel}">
        <ul id="dsearchList" role="listbox"></ul>
      </div>
    </div>
  </div>
  <button type="button" class="rank-open" id="rankOpen" aria-expanded="false" aria-controls="rankBox">${t.js.rankOpen}</button>
  <section class="rank" id="rankBox" hidden>
  <div class="rank-tabs"></div>
  <div class="rank-gens"></div>
  </section>
</section>
<div class="lineage" hidden>
  <h2 class="rt-h" id="rtMap">${t.lineageStepH[1]}</h2>
  <div id="card"></div>
  <div class="graph-wrap" id="graphWrap">
    <div class="graph-bar">
      <div class="lens-tabs" role="group" aria-label="${t.js.lensLabel}">
        <button type="button" data-lens="history" aria-pressed="true">${t.js.lensHistory}</button>
        <button type="button" data-lens="similar" aria-pressed="false">${t.js.lensSimilar}</button>
        <button type="button" data-lens="contrast" aria-pressed="false">${t.js.lensContrast}</button>
      </div>
      <div class="graph-tools">
        <div class="linenote" id="linenote">
          <button type="button" class="graph-zoom linenote-btn" id="linenoteBtn" aria-expanded="false" aria-controls="linenotePop" aria-label="${t.lineageScopeAbout}" title="${t.lineageScopeShort}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7.8 8.6a4.3 4.3 0 1 1 6.2 3.8c-1.3.7-2 1.5-2 3"/><path d="M12 20.2v.1"/></svg></button>
          <div class="linenote-pop" id="linenotePop" role="note" hidden><strong>${t.lineageScopeShort}</strong><p>${t.lineageScope}</p></div>
        </div>
        <button type="button" class="graph-zoom" id="zoomOut" aria-label="${t.js.zoomOut}" title="${t.js.zoomOut}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14"/></svg></button>
        <button type="button" class="graph-zoom" id="zoomReset" hidden aria-label="${t.js.zoomReset}" title="${t.js.zoomReset}"><span id="zoomPct">100%</span></button>
        <button type="button" class="graph-zoom" id="zoomIn" aria-label="${t.js.zoomIn}" title="${t.js.zoomIn}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M12 5v14"/></svg></button>
        <button type="button" class="graph-full" id="graphFull" aria-pressed="false"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4H4v5M15 4h5v5M9 20H4v-5M15 20h5v-5"/></svg><span>${t.js.fullscreen}</span></button>
      </div>
    </div>
    <p class="lens-note" id="lensNote"></p>
    <p class="graph-hint" id="graphHint" hidden><span>${t.lineageHint}</span><button type="button" id="graphHintClose" aria-label="${t.lineageHintClose}">×</button></p>
    <div class="graph-box"><svg id="graph" viewBox="0 0 720 120" role="img" aria-label="${t.js.graphLabel}"></svg>
    <ul class="legend" aria-label="${t.js.legend}">
      <li><svg viewBox="0 0 36 12" aria-hidden="true"><path d="M2 6H34" class="lg-inf"/></svg>${t.js.legendItems.influence}</li>
      <li><svg viewBox="0 0 36 12" aria-hidden="true"><path d="M2 6H34" class="lg-mentor"/></svg>${t.js.legendItems.mentor}</li>
      <li><svg viewBox="0 0 36 12" aria-hidden="true"><path d="M2 6H34" class="lg-work"/></svg>${t.js.legendItems.work}</li>
      <li><svg viewBox="0 0 36 12" aria-hidden="true"><path d="M2 6H34" class="lg-homage"/></svg>${t.js.legendItems.homage}</li>
      <li><svg viewBox="0 0 36 12" aria-hidden="true"><path d="M2 6H34" class="lg-crew"/></svg>${t.js.legendItems.crew}</li>
      <li><svg viewBox="0 0 36 12" aria-hidden="true"><rect x="1" y="1" width="34" height="10" rx="5" class="lg-box"/><circle cx="8" cy="6" r="2.6" class="lg-move"/></svg>${t.js.legendItems.move}</li>
    </ul>
    </div>
    <section class="axes-card" id="axesCard" aria-live="polite" hidden></section>
  </div>
  <aside id="panel" aria-live="polite"></aside>
  <section class="rt-table" id="lineTable" aria-labelledby="rtTip" hidden>
    <h2 class="rt-h rt-h3" id="rtTip">${t.lineageStepH[2]}</h2>
    <p class="rt-tip">${t.js.tblLead}</p>
    <div class="tbl-wrap"><table class="line-table"><thead id="tblHead"></thead><tbody id="tblBody"></tbody></table></div>
  </section>
</div>`;

    writePage(out, [lang, 'roots'], layout({
      lang, title: `${t.lineageTitle}｜${SITE}`, root: ROOT, path: 'roots/', body, current: 'lineage',
      description: t.lineageDescription,
      head: `${GRAPH_FONTS}\n<link rel="preload" href="${ROOT}assets/data/core.json" as="fetch" crossorigin>\n<link rel="stylesheet" href="${ROOT}assets/lineage/style.css">`,
      tail: `<script id="data" type="application/json">${json}</script>\n<script src="${ROOT}assets/lineage/app.js"></script>`,
    }));
    // 前のURL（lineage/）は、送られたリンクが切れないように、roots/ へ転送する（? と # も引き継ぐ）
    writePage(out, [lang, 'lineage'], `<!doctype html><meta charset="utf-8"><title>${SITE}</title><link rel="canonical" href="../roots/"><meta http-equiv="refresh" content="0;url=../roots/"><script>location.replace('../roots/' + location.search + location.hash)</script><a href="../roots/">roots</a>`);
  }
}
