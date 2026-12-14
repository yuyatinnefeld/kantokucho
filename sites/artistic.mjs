// 芸術的系譜の自動判定。AI は使わず、タグの集合演算（共通集合・差集合）だけで文を決める。
// 監督の artistic_identities と、運動（data/movements.yaml）の artistic_identities（核）を比べる。
// 文言のテンプレートは sites/i18n.mjs の artistic にある。

import { T } from './i18n.mjs';

export const GENRES = {
  action: { ja: 'アクション', en: 'Action' },
  horror: { ja: 'ホラー', en: 'Horror' },
  drama: { ja: 'ドラマ', en: 'Drama' },
  history: { ja: '歴史', en: 'History' },
  war: { ja: '戦争', en: 'War' },
  epic: { ja: '叙事詩', en: 'Epic' },
  crime: { ja: '犯罪', en: 'Crime' },
  thriller: { ja: 'スリラー', en: 'Thriller' },
  mystery: { ja: 'ミステリー', en: 'Mystery' },
  comedy: { ja: 'コメディ', en: 'Comedy' },
  satire: { ja: '風刺', en: 'Satire' },
  romance: { ja: 'ロマンス', en: 'Romance' },
  fantasy: { ja: 'ファンタジー', en: 'Fantasy' },
  social: { ja: '社会劇', en: 'Social' },
  scifi: { ja: 'SF', en: 'Sci-Fi' },
};

const inter = (a, b) => a.filter((x) => b.includes(x));
const diff = (a, b) => a.filter((x) => !b.includes(x));
const same = (a, b) => a.length === b.length && diff(a, b).length === 0;

// 監督が属する運動（members に入っているもの）
export const movementsOf = (id, movements) => movements.filter((m) => (m.members || []).includes(id));

// 3.1 監督単体の立ち位置。{ pattern: 1〜4, tags, movement } か、判定できなければ null
// 属する運動が複数あるときは、核との重なりがいちばん大きい運動で見る（同数なら先に書いた運動）
export function position(d, movements) {
  const mine = d.artistic_identities || [];
  if (!mine.length) return null;
  const ms = movementsOf(d.id, movements).filter((m) => (m.artistic_identities || []).length);
  if (!ms.length) return { pattern: 4, tags: mine };
  const m = ms.reduce((best, x) => (inter(mine, x.artistic_identities).length > inter(mine, best.artistic_identities).length ? x : best));
  const common = inter(mine, m.artistic_identities);
  const own = diff(mine, m.artistic_identities);
  if (!common.length) return { pattern: 3, tags: mine, movement: m };
  if (!own.length) return { pattern: 1, tags: common, movement: m };
  return { pattern: 2, tags: common, own, movement: m };
}

// 3.2 監督A → 監督B の関係。{ pattern: 1〜5, ... } か、判定できなければ null
// 判定の順：純粋継承 → 運動の越境 → 発展 → 選択的継承 → 精神的共鳴
// （越境を発展・選択より先に見るのは、共通タグがあって運動も違うと、後ろの2つが必ず先に当たってしまうため）
export function relation(a, b, movements) {
  const ta = a.artistic_identities || [];
  const tb = b.artistic_identities || [];
  if (!ta.length || !tb.length) return null;
  const common = inter(ta, tb);
  const own = diff(tb, ta);
  if (same(ta, tb)) return { pattern: 1, common };
  const ma = movementsOf(a.id, movements);
  const mb = movementsOf(b.id, movements);
  if (common.length) {
    if (ma.length && mb.length && !ma.some((m) => mb.includes(m))) return { pattern: 4, common, from: ma[0], to: mb[0] };
    if (!diff(ta, tb).length) return { pattern: 2, common, own };
    return { pattern: 3, common, own };
  }
  const genres = inter(a.genres || [], b.genres || []);
  if (genres.length) return { pattern: 5, own, genres };
  return null;
}

// 文にする。labels は { identity(id), genre(id), movement(m), director(d) } を lang ごとに渡す
export function positionText(p, t, label) {
  if (!p) return '';
  const tags = label.identities(p.tags);
  const mv = p.movement ? label.movement(p.movement) : '';
  if (p.pattern === 1) return t.posCore(mv, tags);
  if (p.pattern === 2) return t.posHybrid(mv, tags, label.identities(p.own));
  if (p.pattern === 3) return t.posMaverick(mv, tags);
  return t.posSolo(tags);
}

export function relationText(r, a, t, label) {
  if (!r) return '';
  const A = label.director(a);
  const common = label.identities(r.common || []);
  const own = label.identities(r.own || []);
  if (r.pattern === 1) return t.relPure(A, common);
  if (r.pattern === 2) return t.relExtend(A, common, own);
  if (r.pattern === 3) return own ? t.relSelect(A, common, own) : t.relSelectOnly(A, common);
  if (r.pattern === 4) return t.relBridge(label.movement(r.from), common, label.movement(r.to));
  return t.relResonate(own, label.genres(r.genres));
}

// 影響の線ごとの一文。"from>to" → { ja, en }。判定できない線は入れない（共作の線は向きがないので除く）
export function relationTexts(data) {
  const byId = new Map(data.directors.map((d) => [d.id, d]));
  const out = new Map();
  for (const e of data.influences) {
    const a = byId.get(e.from), b = byId.get(e.to);
    if (e.mutual || !a || !b) continue;
    const r = relation(a, b, data.movements || []);
    if (!r) continue;
    const text = {};
    for (const lang of ['ja', 'en']) {
      const t = T[lang].artistic;
      text[lang] = relationText(r, a, t, {
        identities: (ids) => ids.map((id) => data.tags?.identities?.[id]?.[lang] ?? id).join(t.sep),
        genres: (ids) => ids.map((id) => GENRES[id]?.[lang] ?? id).join(t.sep),
        movement: (m) => m.name[lang],
        director: (o) => o.name[lang] || o.name.en,
      });
    }
    out.set(`${e.from}>${e.to}`, text);
  }
  return out;
}
