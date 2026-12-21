// 全ページで分けあうデータ（/assets/data/）。ページに全監督のデータを埋めこむのをやめ、
// 小さなファイルに分けて、要るときに要る分だけ読む。ブラウザがキャッシュするので、2ページ目からはほぼ待たない。
//
//   tags.json        比べるページ用。labels（g=ジャンル f=形式 t=テーマ i=表現上の個性 s=世界観 → [ja, en]）と、d（監督id → その5種類のタグの配列）
//   core.json        すべてのページの土台。監督の名前・国・生没年などと、線の向きだけ（出典や説明は入れない）
//                    d:  [id, 名前ja, 名前en, 国コード, 地域コード, 生年, 没年, ページあり(0/1), status, wikidata, 最高賞の数, 作品の数, ひとこと(ja), ひとこと(en)]
//                    e:  [from, to, kind, 共作(0/1)]
//                    c / r: 国・地域コード → [ja, en]
//                    m:  映画運動（仲間）
//                    fy: 監督id → 作品の年の一覧（同じ年ページの検索用）
//                    yc: 年 → 作品の数（同じ年ページの年の選択用）
//   d/<頭文字>.json   監督idの頭文字ごと。その頭文字の監督の、最高賞と作品と、その監督が端にいる線の説明・出典
//                    a:  監督id → 最高賞の一覧
//                    f:  監督id → [[年, 題ja, 題en, 作品の番号, 代表作なら1], …]
//                    s:  監督id → 棚で選ばれた作品 [題ja, 題en, 棚の名前]
//                    e:  "from>to" → [via, what, source, line, rel]（rel は集合演算で決めた一文 { ja, en } か null。線の両端の監督の頭文字のファイルに、同じものを入れる）
//   films/<年代>.json 10年ごと。[題ja, 題en, 年, 監督id, 作品の番号（棚から拾った作品は null）]
//
// どれも ja / en の両方を持つので、言語ごとに分けない。
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { mkdirSync, writeFileSync, copyFileSync, rmSync } from 'node:fs';
import { hasPage, awardLabel } from '../../scripts/lib.mjs';
import { relationTexts, GENRES } from '../artistic.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
export const KIND = { mentor: 1, work: 2, homage: 3, crew: 4 }; // 線の種類を数字に（0 は影響）

// 監督id の頭文字（a〜z。それ以外は "_"）
export const chunkOf = (id) => (/^[a-z]/.test(id) ? id[0] : '_');

// 同じ年ページと同じ作品の集め方（作品リスト + 作品リストがない監督は棚の作品）
function allFilms(data) {
  const films = [];
  for (const d of data.directors) (d.films || []).forEach((f, i) => {
    if (Number.isInteger(f.year)) films.push([f.title?.ja ?? null, f.title?.en ?? null, f.year, d.id, i]);
  });
  const hasFilms = new Set(data.directors.filter((d) => (d.films || []).length).map((d) => d.id));
  const seen = new Set(films.map((f) => `${f[3]}|${f[2]}|${f[0]}`));
  for (const s of data.shelves || []) for (const x of s.directors || []) for (const f of x.films || []) {
    const k = `${x.id}|${f.year}|${f.ja}`;
    if (!Number.isInteger(f.year) || hasFilms.has(x.id) || seen.has(k)) continue;
    seen.add(k);
    films.push([f.ja ?? null, f.en ?? null, f.year, x.id, null]);
  }
  return films;
}

export function buildData(data, out) {
  const dir = join(out, 'assets', 'data');
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(join(dir, 'd'), { recursive: true });
  mkdirSync(join(dir, 'films'), { recursive: true });
  copyFileSync(join(HERE, 'kdata.js'), join(out, 'assets', 'kdata.js'));

  const films = allFilms(data);
  const fy = {}, yc = {}, nf = {};
  for (const f of films) {
    (fy[f[3]] = fy[f[3]] || new Set()).add(f[2]);
    yc[f[2]] = (yc[f[2]] || 0) + 1;
    nf[f[3]] = (nf[f[3]] || 0) + 1;
  }

  // core.json
  const c = {}, r = {};
  const core = {
    d: data.directors.map((d) => {
      if (d._country) c[d._country.code] = [d._country.ja, d._country.en];
      if (d._region) r[d._region.code] = [d._region.ja, d._region.en];
      return [d.id, d.name.ja || null, d.name.en || null, d._country?.code ?? null, d._region?.code ?? null,
        d.born ?? null, d.died ?? null, hasPage(d) ? 1 : 0, d.status ?? 'verified', d.wikidata ?? null,
        (d._awards || []).length, nf[d.id] || 0, d.line || null, d.line_en || null];
    }),
    e: data.influences.map((e) => [e.from, e.to, KIND[e.kind] || 0, e.mutual === true ? 1 : 0]),
    c, r,
    m: (data.movements || []).map((m) => ({ id: m.id, name: m.name, color: m.color, members: m.members, source: m.source })),
    fy: Object.fromEntries(Object.entries(fy).map(([k, v]) => [k, [...v].sort((a, b) => a - b)])),
    yc,
  };
  writeFileSync(join(dir, 'core.json'), JSON.stringify(core));

  // tags.json：比べるページ用。監督ごとのタグ（ジャンル・形式・テーマ・表現上の個性・世界観）と、その日英ラベル
  const lab = (map) => Object.fromEntries(Object.entries(map || {}).map(([k, v]) => [k, [v.ja, v.en]]));
  const labels = {
    g: Object.fromEntries(Object.entries(GENRES).map(([k, v]) => [k, [v.ja, v.en]])),
    f: lab(data.tags?.forms), t: lab(data.tags?.themes), i: lab(data.tags?.identities), s: lab(data.tags?.settings),
    m: lab(data.tags?.composers), p: Object.fromEntries(Object.entries(data.studios || {}).map(([k, v]) => [k, [v.name.ja, v.name.en]])),
  };
  const tagsOf = {};
  for (const d of data.directors) {
    const row = [d.genres, d.forms, d.themes, d.artistic_identities, d.settings, d.composers, d.studios].map((x) => x || []);
    if (row.some((x) => x.length)) tagsOf[d.id] = row;
  }
  writeFileSync(join(dir, 'tags.json'), JSON.stringify({ labels, d: tagsOf }));

  // d/<頭文字>.json
  const chunks = {};
  const ch = (id) => (chunks[chunkOf(id)] = chunks[chunkOf(id)] || { a: {}, f: {}, e: {}, s: {} });
  for (const s of data.shelves || []) for (const x of s.directors || []) for (const f of x.films || []) {
    (ch(x.id).s[x.id] = ch(x.id).s[x.id] || []).push([f.ja ?? null, f.en ?? null, s.name]);
  }
  for (const d of data.directors) {
    const aw = (d._awards || []).map((a) => ({ festival: a.festival, year: a.year, film: a.film, label: { ja: awardLabel(a, 'ja'), en: awardLabel(a, 'en') } }));
    if (aw.length) ch(d.id).a[d.id] = aw;
  }
  const dById = new Map(data.directors.map((d) => [d.id, d]));
  for (const f of films) (ch(f[3]).f[f[3]] = ch(f[3]).f[f[3]] || []).push([f[2], f[0], f[1], f[4], f[4] != null && dById.get(f[3]).films[f[4]].representative ? 1 : 0]);
  const rels = relationTexts(data);
  for (const e of data.influences) {
    const v = [e.via ?? null, e.what ?? null, e.source ?? null, e.line ?? null, rels.get(`${e.from}>${e.to}`) ?? null, e.vias.length ? e.vias : null, e.carried ?? null, e.through ?? null];
    ch(e.from).e[`${e.from}>${e.to}`] = v;
    ch(e.to).e[`${e.from}>${e.to}`] = v;
  }
  for (const [k, v] of Object.entries(chunks)) writeFileSync(join(dir, 'd', `${k}.json`), JSON.stringify(v));

  // films/<年代>.json
  const byDec = {};
  for (const f of films) (byDec[Math.floor(f[2] / 10) * 10] = byDec[Math.floor(f[2] / 10) * 10] || []).push(f);
  for (const [k, v] of Object.entries(byDec)) writeFileSync(join(dir, 'films', `${k}.json`), JSON.stringify(v));

  return { chunks: Object.keys(chunks).length, decades: Object.keys(byDec).length, films: films.length };
}
