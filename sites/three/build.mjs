// 好きな5人（/<lang>/three/）。結果の図はページの上、選ぶリストはその下。好きな監督を5人まで選ぶと、それぞれの影響元を4世代までさかのぼって
// 1枚の系譜にまとめる。記録もログインも要らない。選んだ監督は URL の # に入るので、リンクを送れば同じ図が見られる。
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { esc } from '../../scripts/lib.mjs';
import { layout, SITE } from '../layout.mjs';
import { T, LANGS } from '../i18n.mjs';
import { lineageData } from '../lineage/build.mjs';
import { buildQuiz } from '../quiz/build.mjs';
import { writePage, copyAssets, embedJson, regionChips, GRAPH_FONTS } from '../common.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = '../../';

// 「ここから始める」に並べる監督。どの2人を選んでも共通の源流が1〜6人ほどに収まり、図が見やすい組み合わせ
const TRIES = ['mizoguchi-kenji', 'jim-jarmusch', 'david-lynch', 'jean-luc-godard'];

export function buildThree(data, out) {
  copyAssets(out, 'three', HERE, ['app.js', 'style.css']);
  const payload = lineageData(data);
  // 選べるのは、監督ページがあるか、さかのぼれる影響元が1人以上いる監督（最近生まれた順）
  const hasRoots = new Set(payload.influences.map((e) => e.to));
  const choices = payload.directors.filter((d) => d.hasPage || hasRoots.has(d.id))
    .sort((a, b) => (b.born ?? 9999) - (a.born ?? 9999) || a.id.localeCompare(b.id));

  for (const lang of LANGS) {
    const t = T[lang];
    // 監督と線は assets/data/ から読む。ここに埋めるのは文言だけ
    const json = embedJson({ lang, t: t.threeJs });
    const btn = (d) => `<button type="button" data-id="${d.id}" data-c="${d.region?.code ?? ''}" data-find="${esc([d.name.ja, d.name.en, d.country?.ja, d.country?.en, d.country?.code].filter(Boolean).join(' '))}" aria-pressed="false">${esc(d.name[lang] || d.name.ja || d.name.en)}</button>`;
    // 地域のボタン（監督帳ページと同じ並び）。押すとその地域の監督が並ぶ。最初は誰も出さない
    const chips = regionChips(choices, (d) => d.region, lang, t.allDirectors);
    const body = `
<section class="page-intro lineage-intro">
  <h1>${t.threeH1}</h1>
  <p>${t.threeLead}</p>
</section>
<section class="result" hidden>
  <p class="root" hidden></p>
  <div class="graph-box"><svg id="three" viewBox="0 0 720 120" role="img" aria-label="${t.threeJs.graphLabel}"></svg></div>
  <p class="legend">${t.threeJs.legend}</p>
  <div class="shared"></div>
  <section class="compare" hidden aria-live="polite"></section>
</section>
<section class="pick" aria-label="${t.threeJs.pickLabel}">
  <div class="picked" aria-live="polite"></div>
  <p class="hint" aria-live="polite"></p>
  <div class="find"><label for="find" class="sr">${t.findLabel}</label><input id="find" type="search" placeholder="${t.findPlaceholder}" autocomplete="off"></div>
  <p class="try-label">${t.threeJs.tryLabel}</p>
  <div class="tries">${TRIES.map((id) => choices.find((d) => d.id === id)).filter(Boolean).map(btn).join('')}</div>
  <p class="chip-hint">${t.homeHint}</p>
  <div class="cchips" role="group" aria-label="${t.byRegion}">${chips}</div>
  <p class="found" id="found" hidden></p>
  <div class="choices">${choices.map(btn).join('')}</div>
</section>

`;

    writePage(out, [lang, 'three'], layout({
      lang, title: `${t.threeTitle}｜${SITE}`, root: ROOT, path: 'three/', body, current: 'lineage',
      description: t.threeDescription,
      head: `${GRAPH_FONTS}\n<link rel="stylesheet" href="${ROOT}assets/lineage/style.css">\n<link rel="stylesheet" href="${ROOT}assets/three/style.css">`,
      tail: `<script id="data" type="application/json">${json}</script>\n<script src="${ROOT}assets/three/app.js"></script>`,
    }));
  }
  buildQuiz(data, out); // クイズのページもここで書き出す
  return choices.length;
}
