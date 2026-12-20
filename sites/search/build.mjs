// さがす（/<lang>/search/）。ジャンル・形式・テーマ・表現上の個性・世界観・地域・生まれた年代を掛け合わせて監督を絞り込む。
// 読むのは assets/data/ の core.json と tags.json だけ。選んだタグは URL の # に入るので、リンクを送れば同じ結果が開く。
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { layout, SITE } from '../layout.mjs';
import { T, LANGS } from '../i18n.mjs';
import { writePage, copyAssets, embedJson, GRAPH_FONTS } from '../common.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = '../../';

export function buildSearch(data, out) {
  copyAssets(out, 'search', HERE, ['app.js', 'style.css']);
  for (const lang of LANGS) {
    const t = T[lang];
    const json = embedJson({ lang, t: t.searchJs });
    const body = `
<section class="page-intro">
  <h1>${t.searchH1}</h1>
  <p>${t.searchLead}</p>
</section>
<section class="search-page">
  <div class="sbar">
    <div class="sfield">
      <input type="search" id="sname" placeholder="${t.searchJs.name}" autocomplete="off" aria-label="${t.searchJs.name}">
    </div>
    <button type="button" id="sclear" hidden>${t.searchJs.clear}</button>
  </div>
  <div class="schips" id="schips" aria-live="polite"></div>
  <div class="slayout">
    <div class="spanel" id="spanel"></div>
    <div class="sresult">
      <div class="shead"><p id="scount" aria-live="polite"></p>
        <label>${t.searchJs.sort} <select id="ssort"><option value="match">${t.searchJs.sortMatch}</option><option value="born">${t.searchJs.sortBorn}</option></select></label>
      </div>
      <ul class="slist" id="slist"></ul>
      <button type="button" id="smore" hidden></button>
    </div>
  </div>
  <button type="button" id="sjump" class="sjump" hidden></button>
</section>`;
    writePage(out, [lang, 'search'], layout({
      lang, title: `${t.searchTitle}｜${SITE}`, root: ROOT, path: 'search/', body, current: 'search',
      description: t.searchDescription,
      head: `${GRAPH_FONTS}\n<link rel="stylesheet" href="${ROOT}assets/lineage/style.css">\n<link rel="stylesheet" href="${ROOT}assets/search/style.css">`,
      tail: `<script id="data" type="application/json">${json}</script>\n<script src="${ROOT}assets/search/app.js"></script>`,
    }));
  }
}
