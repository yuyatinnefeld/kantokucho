// 推し（/<lang>/faves/）。上から、選んだ監督・選ぶリスト・結果の図。好きな監督を5人まで選ぶと、それぞれの影響元を4世代までさかのぼって
// 1枚の系譜にまとめる。記録もログインも要らない。選んだ監督は URL の # に入るので、リンクを送れば同じ図が見られる。
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { esc } from '../../scripts/lib.mjs';
import { layout, SITE } from '../layout.mjs';
import { T, LANGS } from '../i18n.mjs';
import { lineageData } from '../lineage/build.mjs';
import { buildQuiz } from '../quiz/build.mjs';
import { writePage, copyAssets, embedJson, GRAPH_FONTS } from '../common.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = '../../';

// 見出しの下に1つだけ置く例（押すと3人が選ばれて、共通の源流が出る）
// 旅の4つの歩み（札と中身の対応）。一度に1つだけ開く
const PANELS = ['pick', 'cmp', 'tree', 'sug'];
const EXAMPLE = ['michelangelo-antonioni', 'edward-yang', 'hamaguchi-ryusuke'];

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
    const btn = (d) => `<button type="button" data-id="${d.id}" data-find="${esc([d.name.ja, d.name.en, d.country?.ja, d.country?.en, d.country?.code].filter(Boolean).join(' '))}" aria-pressed="false">${esc(d.name[lang] || d.name.ja || d.name.en)}</button>`;
    // 2人選ぶまでの仮の見出し（その段階を開いたとき、何が出るかを知らせる）
    const empty = (id, hd) => `<div class="empty-sec" id="${id}"><h2 class="rt-h">${hd}</h2><p class="rt-tip">${t.threeEmpty}</p></div>`;
    // 地域のボタン（監督帳ページと同じ並び）。押すとその地域の監督が並ぶ。最初は誰も出さない
    const body = `
<section class="page-intro lineage-intro">
  <h1>${t.threeH1}</h1>
  <p>${t.threeLead}</p>
</section>
<p class="dir-journey rt-journey"><svg class="dir-journey-logo" viewBox="20 130 480 360" fill="none" stroke="currentColor" stroke-width="22" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M42 466 C110 452 190 448 238 428 C290 406 300 360 280 322 C262 290 222 282 196 290 C164 300 152 330 162 356 C176 392 226 390 266 362 C328 324 404 262 474 160"/><path d="M350 192 C390 180 430 168 478 154 C478 196 476 240 478 280"/></svg><span>${t.threeJourney}</span></p>
<ol class="dir-steps three-nav" aria-label="${esc(t.threeSteps.join(' → '))}">${t.threeSteps.map((x, i) => `<li><button type="button" class="dir-step" data-panel="${PANELS[i]}" aria-expanded="${i === 0}" aria-controls="p-${PANELS[i]}"><span class="dir-step-n">${i + 1}</span><span class="dir-step-t">${x}</span></button></li>`).join('')}</ol>
<div class="pick-bar">
  <div class="picked" aria-live="polite"></div>
  <p class="hint" aria-live="polite"></p>
</div>
<section class="dir-panel three-panel" id="p-pick">
  <h2 class="rt-h" id="pickTop">${t.threeStepH}</h2>
  <div class="pick" aria-label="${t.threeJs.pickLabel}">
    <div class="find"><label for="find" class="sr">${t.findLabel}</label><input id="find" type="search" placeholder="${t.findPlaceholder}" autocomplete="off"></div>
    <p class="try-line"><span class="try-label">${t.threeJs.exLabel}</span><button type="button" class="try-set" data-ids="${EXAMPLE.join(',')}"></button></p>
    <p class="found" id="found" hidden></p>
    <div class="choices">${choices.map(btn).join('')}</div>
  </div>
</section>
<div class="result">
  <section class="dir-panel three-panel" id="p-cmp" hidden>
    ${empty('cmpE', t.threeJs.compareHeading)}
    <section class="compare" id="cmp" hidden aria-live="polite"></section>
  </section>
  <section class="dir-panel three-panel" id="p-tree" hidden>
    ${empty('treeE', t.threeJs.treeHeading)}
    <section class="tree" id="tree" hidden>
      <h2 class="rt-h">${t.threeJs.treeHeading}</h2>
      <div class="tree-nav" hidden></div>
      <div class="graph-box"><svg id="three" viewBox="0 0 720 120" role="img" aria-label="${t.threeJs.graphLabel}"></svg></div>
      <div class="shared"></div>
      <div class="bridge" hidden></div>
    </section>
  </section>
  <section class="dir-panel three-panel" id="p-sug" hidden>
    ${empty('sugE', t.threeJs.suggestHeading)}
    <section class="suggest" id="sug" hidden aria-live="polite"></section>
  </section>
</div>
`;

    writePage(out, [lang, 'faves'], layout({
      lang, title: `${t.threeTitle}｜${SITE}`, root: ROOT, path: 'faves/', body, current: 'three',
      description: t.threeDescription,
      head: `${GRAPH_FONTS}\n<link rel="stylesheet" href="${ROOT}assets/lineage/style.css">\n<link rel="stylesheet" href="${ROOT}assets/three/style.css">`,
      tail: `<script id="data" type="application/json">${json}</script>\n<script src="${ROOT}assets/three/app.js"></script>`,
    }));
  }
  // 前のURL（three/）は、送られたリンクが切れないように、faves/ へ転送する
  for (const lang of LANGS) writePage(out, [lang, 'three'], `<!doctype html><meta charset="utf-8"><title>${SITE}</title><link rel="canonical" href="../faves/"><meta http-equiv="refresh" content="0;url=../faves/"><script>location.replace('../faves/' + location.hash)</script><a href="../faves/">faves</a>`);
  buildQuiz(data, out); // クイズのページもここで書き出す
  return choices.length;
}
