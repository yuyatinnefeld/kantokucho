// クイズ（/<lang>/quiz/）。系譜の線・映画運動・生まれ年（assets/data/ から読む）と、受賞・棚の一本・読みものから問題を自動で作る。
// 最初にレベル（やさしい／ふつう／むずかしい）を選び、1回5問、開くたびに違う問題。出す監督は data/quiz.yaml で決める。
// 外れの選択肢は、正解と同じ時代（生年±20年）の監督から選ぶので、簡単すぎない。点数は最後に小さく出すだけ。
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { layout, SITE } from '../layout.mjs';
import { T, LANGS } from '../i18n.mjs';
import { writePage, copyAssets, embedJson } from '../common.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = '../../';

export function buildQuiz(data, out) {
  copyAssets(out, 'quiz', HERE, ['app.js', 'style.css', 'quiz-art.svg']);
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
  // 出題する監督（data/quiz.yaml）。easy は pool に含まれる
  const easy = data.quiz?.easy || [], pool = data.quiz?.pool || [];
  const inPool = new Set(pool);
  for (const lang of LANGS) {
    const t = T[lang];
    // 読みもの：監督の名前が出る一節は問題にしない（答えがわかってしまう）。1人3節まで
    const story = {};
    for (const id of pool) {
      const d = byId.get(id);
      if (!d || !(d.story || []).length) continue;
      const names = [d.name.ja, d.name.en, ...(d.name.ja || '').split('・'), ...(d.name.en || '').split(' ')].filter((x) => x && x.length > 2);
      const texts = d.story.map((s) => s.body?.[lang]).filter((x) => x && !names.some((n) => x.toLowerCase().includes(n.toLowerCase()))).slice(0, 3);
      if (texts.length) story[id] = texts;
    }
    // 線の作品：「from>to」→ 作品名。両端が出題の監督で、作品名がある線だけ
    const via = {};
    for (const e of data.influences) {
      if (e.mutual || e.kind === 'work' || !e.via?.[lang] || !inPool.has(e.from) || !inPool.has(e.to)) continue;
      via[`${e.from}>${e.to}`] = e.via[lang];
    }
    const body = `
<img class="quiz-art" src="${ROOT}assets/quiz/quiz-art.svg" alt="" width="1064" height="898">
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
      tail: `<script id="data" type="application/json">${embedJson({ shelf, awards, fests, lang, t: t.quizJs, easy, pool, story, via })}</script>\n<script src="${ROOT}assets/quiz/app.js"></script>`,
    }));
  }
}
