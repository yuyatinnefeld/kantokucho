// 照合前（status: unverified）の監督を Wikidata で確かめ、作品リストを埋める。
//
//   npm run unverified                 照合前の監督を一覧するだけ（ネットにはつながない）
//   npm run import                     全員を照合して、食い違いを表示するだけ（ファイルは変えない）
//   npm run import -- kurosawa-akira   1人だけ
//   npm run import -- --apply          照合結果でファイルを書き換え、status を外す（ひとこと・Wikidata にない作品は残す）
//   npm run import -- --country=JP     国コードで絞る（--apply と組み合わせられる）
//
// 書き換えるとき：wikidata（Q番号）・生没年・作品リスト（長編の監督作、年と日英タイトル）を Wikidata の値にする。
// 名前と国は自分で書いたものを残し、食い違いだけ表示する（表記や国の選び方は好みがあるので）。ひとこと（line）は消さない。
// Q番号が見つからない・候補が割れるときは書き換えずに飛ばす。ファイルの wikidata: に Q番号を書いておけば、そちらを使う。
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, loadData, isUnverified } from './lib.mjs';

const args = process.argv.slice(2);
const APPLY = args.includes('--apply');
const LIST = args.includes('--list');
const only = args.filter((a) => !a.startsWith('--'));
const COUNTRY = (args.find((a) => a.startsWith('--country=')) || '').slice('--country='.length).toUpperCase();
const UA = 'kantokucho-import/1.0 (static hobby site; https://github.com/)';
const FILM_DIRECTOR = 'Q2526255';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const data = loadData();
const targets = data.directors.filter((d) => isUnverified(d) && (!only.length || only.includes(d.id)) && (!COUNTRY || d.country === COUNTRY));

if (LIST) {
  for (const d of targets) console.log(`${d.id}\t${d.name.ja}\t${d.name.en}\t${d.wikidata ?? ''}`);
  console.log(`照合前 ${targets.length} 人`);
  process.exit(0);
}

async function getJSON(url) {
  for (let i = 0; i < 3; i++) {
    const res = await fetch(url, { headers: { 'User-Agent': UA, Accept: 'application/sparql-results+json, application/json' } });
    if (res.ok) return res.json();
    if (res.status === 429 || res.status >= 500) { await sleep(3000 * (i + 1)); continue; }
    throw new Error(`${res.status} ${url.slice(0, 120)}`);
  }
  throw new Error(`繰り返し失敗: ${url.slice(0, 120)}`);
}
const sparql = (q) => getJSON('https://query.wikidata.org/sparql?format=json&query=' + encodeURIComponent(q)).then((j) => j.results.bindings);
const val = (b, k) => b[k]?.value ?? null;
const year = (s) => (s ? Number(s.replace(/^\+/, '').slice(0, s.startsWith('-') ? 5 : 4)) : null);

// 名前から Q番号を探す。職業に「映画監督」がある候補だけ残す
async function findQid(d) {
  if (d.wikidata) return { qid: d.wikidata };
  const hits = [];
  for (const [lang, name] of [['en', d.name.en], ['ja', d.name.ja]]) {
    const j = await getJSON(`https://www.wikidata.org/w/api.php?action=wbsearchentities&format=json&type=item&limit=7&language=${lang}&uselang=${lang}&search=${encodeURIComponent(name)}`);
    for (const s of j.search || []) if (!hits.some((h) => h.id === s.id)) hits.push(s);
    if (hits.length) break;
  }
  if (!hits.length) return { error: '候補なし' };
  const ids = hits.map((h) => `wd:${h.id}`).join(' ');
  const rows = await sparql(`SELECT ?p WHERE { VALUES ?p { ${ids} } ?p wdt:P106 wd:${FILM_DIRECTOR} . }`);
  const ok = rows.map((r) => val(r, 'p').split('/').pop());
  const directors = hits.filter((h) => ok.includes(h.id));
  if (directors.length === 1) return { qid: directors[0].id, desc: directors[0].description };
  // 兄弟・姉妹のように職業が個人についている組は、ここで割れる。Q番号を手で書く
  if (!directors.length) return { error: `映画監督の候補なし（${hits.slice(0, 3).map((h) => `${h.id} ${h.description ?? ''}`).join(' / ')}）` };
  return { error: `候補が ${directors.length} 人（${directors.map((h) => `${h.id} ${h.description ?? ''}`).join(' / ')}）` };
}

async function person(qid) {
  const rows = await sparql(`SELECT ?en ?ja ?born ?died ?iso WHERE {
    OPTIONAL { wd:${qid} rdfs:label ?en FILTER(LANG(?en) = "en") }
    OPTIONAL { wd:${qid} rdfs:label ?ja FILTER(LANG(?ja) = "ja") }
    OPTIONAL { wd:${qid} wdt:P569 ?born }
    OPTIONAL { wd:${qid} wdt:P570 ?died }
    OPTIONAL { wd:${qid} wdt:P27 ?c . ?c wdt:P297 ?iso }
  }`);
  const r = rows[0] || {};
  return {
    en: val(r, 'en'), ja: val(r, 'ja'),
    born: year(val(r, 'born')), died: year(val(r, 'died')),
    countries: [...new Set(rows.map((x) => val(x, 'iso')).filter(Boolean))],
  };
}

// 長編の監督作：「映画」の下位クラスで、短編ではなく、上映時間が分かるなら40分以上
async function films(qid) {
  const rows = await sparql(`SELECT ?film (SAMPLE(?en) AS ?en) (SAMPLE(?ja) AS ?ja) (MIN(?d) AS ?date) WHERE {
    ?film wdt:P57 wd:${qid} ; wdt:P31/wdt:P279* wd:Q11424 .
    FILTER NOT EXISTS { ?film wdt:P31 wd:Q24862 }
    FILTER NOT EXISTS { ?film wdt:P2047 ?dur . FILTER(?dur < 40) }
    OPTIONAL { ?film wdt:P577 ?d }
    OPTIONAL { ?film rdfs:label ?en FILTER(LANG(?en) = "en") }
    OPTIONAL { ?film rdfs:label ?ja FILTER(LANG(?ja) = "ja") }
  } GROUP BY ?film`);
  const list = [], noYear = [];
  for (const r of rows) {
    const en = val(r, 'en'), ja = val(r, 'ja') || en;
    if (!ja) continue;
    const y = year(val(r, 'date'));
    if (!y) { noYear.push(ja); continue; }
    list.push({ year: y, title: { ja, en: en || ja }, qid: val(r, 'film').split('/').pop() });
  }
  list.sort((a, b) => a.year - b.year || a.title.en.localeCompare(b.title.en));
  return { list, noYear };
}

// 既存ファイルの書き方（1行1作品の flow 形式）に合わせて書き出す
const q = (s) => JSON.stringify(s);

// いまファイルにある作品と、Wikidata の作品を突き合わせる（--apply で中身を消さないため）
//   ・題名（日本語か英語、空白や記号を除いて比べる）が同じで、年の差が1年以内なら同じ作品とみなす
//   ・同じ作品なら、ひとこと（line）と共同監督（co_directors）を引き継ぐ
//   ・ひとことがある作品は、いまの題名をそのまま使う
//   ・Wikidata に見つからない作品は消さずに残し、「Wikidata になし」と注記する
const norm = (t) => String(t ?? '').toLowerCase().normalize('NFKC').replace(/[\s・＝=ー\-‐－.,:：;'’"「」『』!！?？〜~（）()]/g, '');
function merge(d, list) {
  const old = (d.films || []).map((o) => ({ o, used: false }));
  const out = [];
  let keptLines = 0;
  for (const x of list) {
    const hit = old.find((e) => !e.used && Math.abs(e.o.year - x.year) <= 1 &&
      ((x.title.ja && norm(e.o.title?.ja) === norm(x.title.ja)) || (x.title.en && norm(e.o.title?.en) === norm(x.title.en))));
    if (!hit) { out.push({ ...x, line: null }); continue; }
    hit.used = true;
    const o = hit.o;
    const keepTitle = Boolean(o.line);
    if (o.line) keptLines++;
    out.push({ ...x, title: keepTitle ? o.title : x.title, line: o.line ?? null, co_directors: o.co_directors });
  }
  const extra = old.filter((e) => !e.used).map((e) => ({ ...e.o, line: e.o.line ?? null, extra: true }));
  out.push(...extra);
  out.sort((a, b) => a.year - b.year || String(a.title.en).localeCompare(String(b.title.en)));
  return { films: out, keptLines, extra: extra.length };
}

function render(d, p, merged, qid) {
  const today = new Date().toISOString().slice(0, 10);
  const lines = [
    `# ${d.name.ja}`,
    `id: ${d.id}`,
    `wikidata: ${qid}    # ${today} に Wikidata から取り込み（npm run import）`,
    `name: { ja: ${q(d.name.ja)}, en: ${q(d.name.en)} }`,
    `country: ${d.country}  # 国コード（data/codes.yaml）`,
    `region: ${d.region}  # 地域コード（data/codes.yaml）`,
    `born: ${p.born ?? d.born ?? 'null'}`,
    `died: ${p.died ?? 'null'}`,
  ];
  if (d.partial != null) lines.push(`partial: ${d.partial}`);
  lines.push(`line: ${d.line ? q(d.line) : 'null'}`, 'films:');
  for (const x of merged.films) {
    const co = x.co_directors?.length ? `, co_directors: [${x.co_directors.map(q).join(', ')}]` : '';
    const note = x.extra ? '   # Wikidata になし（前からあった作品。不要なら消す）' : x.qid ? `   # ${x.qid}` : '';
    lines.push(`  - { year: ${x.year}, title: { ja: ${q(x.title.ja)}, en: ${q(x.title.en)} }${co}, line: ${x.line ? q(x.line) : 'null'} }${note}`);
  }
  return lines.join('\n') + '\n';
}

let done = 0, skipped = 0;
for (const d of targets) {
  try {
    const found = await findQid(d);
    if (!found.qid) { console.log(`✗ ${d.id}: ${found.error} → ファイルの wikidata: に Q番号を書いて再実行`); skipped++; continue; }
    const p = await person(found.qid);
    const f = await films(found.qid);
    const notes = [];
    if (d.born && p.born && d.born !== p.born) notes.push(`生年 ${d.born}→${p.born}`);
    if ((d.died ?? null) !== (p.died ?? null)) notes.push(`没年 ${d.died ?? '—'}→${p.died ?? '—'}`);
    if (p.countries.length && !p.countries.includes(d.country)) notes.push(`国 ${d.country}（Wikidata: ${p.countries.join('/')}）`);
    if (p.ja && p.ja !== d.name.ja) notes.push(`日本語名「${p.ja}」`);
    if (!f.list.length) notes.push('作品が取れない');
    if (f.noYear.length) notes.push(`年のない作品 ${f.noYear.length} 本を除外`);
    const merged = merge(d, f.list);
    if (merged.keptLines) notes.push(`ひとこと ${merged.keptLines} 本を引き継ぎ`);
    if (merged.extra) notes.push(`Wikidata にない作品 ${merged.extra} 本を残す`);
    console.log(`${notes.length ? '△' : '✓'} ${d.id} ${found.qid}${found.desc ? ` (${found.desc})` : ''} 作品 ${f.list.length} 本${notes.length ? '　' + notes.join('、') : ''}`);
    if (APPLY && f.list.length) {
      writeFileSync(join(ROOT, 'data', 'directors', d._file), render(d, p, merged, found.qid));
      done++;
    } else if (APPLY) skipped++;
  } catch (e) {
    console.log(`✗ ${d.id}: ${e.message}`); skipped++;
  }
  await sleep(800); // Wikidata に優しく
}
console.log(APPLY ? `\n書き換え ${done} 人、飛ばした ${skipped} 人。npm run validate で確かめてから commit。` : `\n確認だけしました（${targets.length} 人）。書き換えるときは npm run import -- --apply`);
