// 監督ページの「並べて比べる」に出す、比べると面白い監督の候補。AI は使わず、データの決まった規則だけで選ぶ。
// 型：F オマージュ／A 師弟／S 同じ棚／C 同世代で作風のタグが重ならない／G 同じ潮流／D 国ちがいで作風が通じる／E 世代をこえて同じ主題。
// 何も選ばれなかった監督には、N（ジャンルが通じる有名な監督）を1〜2人。
// 1ページに最大3件。型がばらけるように、F・A・S・C・G・D・E の順に、1型から1人ずつ選ぶ。理由の文は sites/i18n.mjs の rec。

import { hasPage } from '../scripts/lib.mjs';
import { GENRES } from './artistic.mjs';
import { T, pick } from './i18n.mjs';

const MAX = 3;
const CAP = 18; // 同じ監督が、S・C・G・D・E の候補に出る回数の上限（キアロスタミのような、タグの多い人に偏らないように）
const MIN_FILMS = 2; // C・G・D・E の相手は、作品が3本以上ある人だけ
const ORDER = ['F', 'A', 'S', 'C', 'G', 'D', 'E'];
const inter = (a = [], b = []) => a.filter((x) => b.includes(x));

export function buildRecs(data) {
  const dirs = data.directors.filter(hasPage);
  const byId = new Map(dirs.map((d) => [d.id, d]));
  const lines = data.influences.filter((e) => byId.has(e.from) && byId.has(e.to));
  const films = (d) => Math.min((d.films || []).length, 10);
  const tagLabel = (kind, id) => data.tags?.[kind]?.[id];
  const genreLabel = (id) => GENRES[id];
  const out = new Map();
  // タグの珍しさ（多くの監督が持つタグ＝人間主義・現実主義などは、共通でも、あまり意味がないので、軽く数える）
  const rare = (key) => { const n = {}; for (const d of dirs) for (const t of d[key] || []) n[t] = (n[t] || 0) + 1; return (t) => Math.log(dirs.length / (n[t] || 1)); };
  const idRare = rare('artistic_identities'), thRare = rare('themes');
  const sum = (ids, w) => ids.reduce((a, t) => a + w(t), 0);
  const used = {};
  const fame = new Map(); // 影響の線に出てくる回数（知られている度合いの目安）
  for (const e of lines) for (const id of [e.from, e.to]) fame.set(id, (fame.get(id) || 0) + 1);
  const shelvesOf = new Map();
  for (const sh of data.shelves || []) for (const row of sh.directors || []) {
    if (!shelvesOf.has(row.id)) shelvesOf.set(row.id, []);
    shelvesOf.get(row.id).push(sh);
  }

  for (const d of dirs) {
    const cands = [];
    const add = (kind, other, score, why) => cands.push({ kind, id: other.id, score, why });

    // F・A：影響の線で、直接つながる
    for (const e of lines.filter((e) => e.from === d.id || e.to === d.id)) {
      const other = byId.get(e.from === d.id ? e.to : e.from);
      const bonus = films(other) + (other.story ? 8 : 0);
      const why = (lang) => T[lang].rec.line(pick(byId.get(e.to).name, lang), pick(byId.get(e.from).name, lang), e.what ? pick(e.what, lang) : '');
      if (e.kind === 'homage') add('F', other, 100 + bonus, why);
      else add('A', other, 80 + bonus + (e.kind === 'mentor' ? 5 : 0), why);
    }

    for (const x of dirs) {
      if (x.id === d.id) continue;
      const ai = inter(d.artistic_identities, x.artistic_identities);
      const th = inter(d.themes, x.themes);
      const gn = inter(d.genres, x.genres);
      const near = x.country === d.country && d.born && x.born ? Math.abs(x.born - d.born) : null;
      const idLabels = (ids, lang) => ids.map((i) => pick(tagLabel('identities', i) || { ja: i, en: i }, lang));
      const themeLabels = (lang) => [...th.map((i) => pick(tagLabel('themes', i) || { ja: i, en: i }, lang)), ...gn.map((i) => pick(GENRES[i] || { ja: i, en: i }, lang))].slice(0, 2);
      const country = (lang) => pick(d._country || { ja: d.country, en: d.country }, lang);
      const decade = Math.floor(Math.min(d.born, x.born) / 10) * 10;
      // S：同じ棚に入っていて、ジャンルも重なる（作風が近いが、影響の線はない）
      const shared = (shelvesOf.get(d.id) || []).filter((sh) => sh.id !== 'first-film' && (shelvesOf.get(x.id) || []).includes(sh)); // 「最初の長編」の棚は、作風と関係がないので除く
      if (shared.length && gn.length && (x.films || []).length >= MIN_FILMS) add('S', x, 58 + shared.length * 4 + gn.length * 2 + films(x), (lang) => T[lang].rec.shelf(pick(shared[0].name, lang), pick(GENRES[gn[0]] || { ja: gn[0], en: gn[0] }, lang)));
      // C：同じ国・同世代。主題やジャンルは重なるが、作風のタグは重ならない
      if (near !== null && near <= 12 && ai.length === 0 && th.length >= 1 && sum(th, thRare) >= 1.4 && (x.films || []).length >= MIN_FILMS && (d.artistic_identities || []).length && (x.artistic_identities || []).length) {
        add('C', x, 60 + sum(th, thRare) * 2 + gn.length + films(x), (lang) => T[lang].rec.contrast(country(lang), decade, themeLabels(lang).join(lang === 'ja' ? '・' : ', '), idLabels(d.artistic_identities.slice(0, 2), lang).join(lang === 'ja' ? '・' : ', '), idLabels(x.artistic_identities.slice(0, 2), lang).join(lang === 'ja' ? '・' : ', ')));
      }
      // G：同じ国・近い世代で、作風が重なる（同じ潮流）
      if (near !== null && near <= 8 && ai.length >= 2 && sum(ai, idRare) >= 2.6 && (x.films || []).length >= MIN_FILMS) add('G', x, 55 + sum(ai, idRare) * 3 + films(x), (lang) => T[lang].rec.current(country(lang), decade, idLabels(ai.slice(0, 3), lang).join(lang === 'ja' ? '・' : ', ')));
      // G（世代ちがい）：同じ国で、世代ははなれていても、作風が3つ以上重なる
      else if (near !== null && ai.length >= 3 && sum(ai, idRare) >= 3.6 && (x.films || []).length >= MIN_FILMS) add('G', x, 52 + sum(ai, idRare) * 3 + films(x), (lang) => T[lang].rec.kin(country(lang), idLabels(ai.slice(0, 3), lang).join(lang === 'ja' ? '・' : ', ')));
      // D：国がちがうが、作風が3つ以上重なる
      if (x.country !== d.country && ai.length >= 3 && sum(ai, idRare) >= 3.6 && (x.films || []).length >= MIN_FILMS) add('D', x, 50 + sum(ai, idRare) * 3 + films(x), (lang) => T[lang].rec.apart(pick(d._country || { ja: d.country, en: d.country }, lang), pick(x._country || { ja: x.country, en: x.country }, lang), idLabels(ai.slice(0, 3), lang).join(lang === 'ja' ? '・' : ', ')));
      // E：同じ国で35年以上はなれ、主題が2つ以上重なる
      if (x.country === d.country && d.born && x.born && Math.abs(x.born - d.born) >= 35 && th.length >= 2 && sum(th, thRare) >= 5 && (x.films || []).length >= MIN_FILMS) {
        add('E', x, 40 + sum(th, thRare) * 2 + films(x), (lang) => T[lang].rec.across(country(lang), Math.abs(x.born - d.born), th.slice(0, 3).map((i) => pick(tagLabel('themes', i) || { ja: i, en: i }, lang)).join(lang === 'ja' ? '・' : ', ')));
      }
    }

    // 型ごとに、点の高い順。同じ相手と型は1つだけ
    const byKind = {};
    for (const c of cands.sort((a, b) => b.score - a.score)) (byKind[c.kind] ||= []).push(c);
    const pickd = [], picked = new Set();
    for (const k of ORDER) {
      const c = (byKind[k] || []).find((c) => !picked.has(c.id) && (k === 'F' || k === 'A' || (used[c.id] || 0) < CAP));
      if (c && pickd.length < MAX) { pickd.push(c); picked.add(c.id); used[c.id] = (used[c.id] || 0) + 1; }
    }
    // 1件も選ばれなかった監督だけ：ジャンルが重なる、作品数が多く、影響の線も多い（＝知られている）監督を1〜2人
    // 「ドラマ」は、ほぼ全員に付いているので、まず外す。それで見つからないときだけ、ドラマも数える
    if (!pickd.length && (d.genres || []).length) {
      for (const skip of [['drama'], []]) {
        const famous = dirs.filter((x) => x.id !== d.id && (x.films || []).length >= 6)
          .map((x) => ({ x, gn: inter(d.genres, x.genres).filter((g) => !skip.includes(g)) }))
          .filter(({ gn }) => gn.length)
          .map(({ x, gn }) => ({ x, gn, score: gn.length * 10 + (fame.get(x.id) || 0) + films(x) }))
          .sort((a, b) => b.score - a.score);
        for (const { x, gn } of famous) {
          if (pickd.length >= 2) break;
          if ((used[x.id] || 0) >= CAP) continue;
          used[x.id] = (used[x.id] || 0) + 1;
          pickd.push({ kind: 'N', id: x.id, why: (lang) => T[lang].rec.genre(gn.slice(0, 2).map((i) => pick(GENRES[i] || { ja: i, en: i }, lang)).join(lang === 'ja' ? '・' : ', ')) });
        }
        if (pickd.length) break;
      }
    }
    if (pickd.length) out.set(d.id, pickd.map((c) => ({ id: c.id, name: byId.get(c.id).name, kind: c.kind, why: { ja: c.why('ja'), en: c.why('en') } })));
  }
  return out;
}
