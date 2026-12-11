// 同じ年ページの冒頭の文と並び順に使う「よく知られた作品」の点数。
// data/classics.yaml にある（+5）、最高賞をとった（+3）、棚に入っている（+2）、影響の線で題名が挙がる（+2）を足す。点のある作品だけを返す。
// キーは「監督id|題名（日本語、なければ英語）」。assets/data/films/ の行と同じ題名で引く。
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'yaml';
import { ROOT, normKey } from '../../scripts/lib.mjs';

export function fameScores(data) {
  const byDirector = new Map(); // 監督id → その人の作品 [{ key, ja, en, awards }]
  for (const d of data.directors) {
    byDirector.set(d.id, (d.films || []).map((f) => ({ key: `${d.id}|${f.title?.ja || f.title?.en}`, ja: f.title?.ja, en: f.title?.en, awards: (f._awards || []).length })));
  }
  const find = (id, title) => {
    const en = normKey(title.en);
    return (byDirector.get(id) || []).find((f) => (title.ja && f.ja === title.ja) || (en && normKey(f.en) === en));
  };
  const score = {};
  const add = (key, points) => { score[key] = (score[key] || 0) + points; };
  for (const c of parse(readFileSync(join(ROOT, 'data', 'classics.yaml'), 'utf8')) || []) {
    const hit = find(c.id, c);
    if (!hit) throw new Error(`data/classics.yaml：作品リストにありません ${c.id} ${c.ja || c.en}`);
    add(hit.key, 5);
  }
  for (const films of byDirector.values()) for (const f of films) if (f.awards) add(f.key, 3 * f.awards);
  // 棚と影響の線は、作品リストにない題名（棚だけの作品）もそのままの題名で数える
  const mention = (id, title) => { if (title) add(find(id, title)?.key ?? `${id}|${title.ja || title.en}`, 2); };
  for (const s of data.shelves || []) for (const x of s.directors || []) for (const f of x.films || []) mention(x.id, f);
  for (const e of data.influences) mention(e.from, e.via);
  return score;
}
