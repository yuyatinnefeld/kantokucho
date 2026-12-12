// クイズ（/<lang>/quiz/）。系譜の線・映画運動・生まれ年（assets/data/ から読む）と、受賞・棚の一本から問題を自動で作る。1回5問、開くたびに違う問題。
// 外れの選択肢は、正解と同じ時代（生年±20年）の監督から選ぶので、簡単すぎない。点数は最後に小さく出すだけ。
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { layout, SITE } from '../layout.mjs';
import { T, LANGS } from '../i18n.mjs';
import { writePage, copyAssets, embedJson } from '../common.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = '../../';

export function buildQuiz(data, out) {
  copyAssets(out, 'quiz', HERE, ['app.js', 'style.css']);
  // 監督と線は assets/data/ から読む（app.js）。ここで作るのは棚の一本と受賞だけ
  // 棚の一本：[監督, 棚の名前, ひとこと, 題名ja, 題名en, 年]。ひとことに監督の名前が出ているものは問題にしない
  const byId = new Map(data.directors.map((d) => [d.id, d]));
  const shelf = [];
  for (const sh of data.shelves || []) for (const it of sh.directors || []) {
    const d = byId.get(it.id), f = (it.films || [])[0];
    if (!d || !f) continue;
    const names = [d.name.ja, d.name.en, ...(d.name.ja || '').split('・'), ...(d.name.en || '').split(' ')].filter((x) => x && x.length > 1);
    const why = it.why || {};
    const leak = names.some((n) => (why.ja || '').includes(n) || (why.en || '').includes(n));
    shelf.push([it.id, sh.name, leak ? null : why, f.ja, f.en, f.year]);
  }
  // 受賞の問題：[監督たち, 年, 映画祭id, 題名ja, 題名en]
  const awards = (data.awards || []).map((a) => [a.directors, a.year, a.festival, a.film?.ja, a.film?.en]);
  const fests = Object.fromEntries((data.festivals || []).map((f) => [f.id, f.name]));
  for (const lang of LANGS) {
    const t = T[lang];
    const body = `
<section class="page-intro quiz-intro">
  <h1>${t.quizH1}</h1>
  <p>${t.quizLead}</p>
</section>
<section class="quiz" id="quiz" aria-live="polite"></section>
`;
    writePage(out, [lang, 'quiz'], layout({
      lang, title: `${t.quizTitle}｜${SITE}`, root: ROOT, path: 'quiz/', body, current: 'quiz',
      description: t.quizLead,
      head: `<link rel="stylesheet" href="${ROOT}assets/quiz/style.css">`,
      tail: `<script id="data" type="application/json">${embedJson({ shelf, awards, fests, lang, t: t.quizJs })}</script>\n<script src="${ROOT}assets/quiz/app.js"></script>`,
    }));
  }
}
