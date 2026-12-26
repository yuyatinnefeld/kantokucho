// データの読み込みと共通ヘルパー
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import YAML from 'yaml';

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
// 監督のひとこと。英語のページでは line_en（なければ日本語のまま）を使う。lang 属性も合わせて返す
export const dirLine = (d, lang) => (lang === 'en' ? d.line_en || d.line : d.line) || null;
export const lineLang = (d, lang) => (lang === 'en' && d.line_en ? 'en' : 'ja');
export const LINE_MAX = 25; // ひとことの上限（文字）

// YAML の読み込み。readYaml は1ファイル、readYamlDir はフォルダの *.yaml をファイル名順に [ファイル名, 中身] で返す。
// 任意のデータ（なくてもよいもの）は、ファイルやフォルダがなければ fallback を返す。
const DATA = join(ROOT, 'data');
const readYaml = (path, fallback = null) => (existsSync(path) ? YAML.parse(readFileSync(path, 'utf8')) ?? fallback : fallback);
const readYamlDir = (dir) => (existsSync(dir)
  ? readdirSync(dir).filter((f) => /\.ya?ml$/.test(f)).sort().map((f) => [f, YAML.parse(readFileSync(join(dir, f), 'utf8'))])
  : []);

// 題名をくらべるための形（英数字だけ・小文字）
export const normKey = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '');

export function loadData() {
  // 監督：data/directors/*.yaml。1ファイル1監督（配列で複数人を書いてもよい）
  const directors = [];
  for (const [file, doc] of readYamlDir(join(DATA, 'directors'))) {
    for (const d of Array.isArray(doc) ? doc : [doc]) directors.push({ ...d, _file: file });
  }
  // 影響の線は data/influences/<影響を受けた監督の id>.yaml に分けて置く
  const influences = [];
  for (const [file, list] of readYamlDir(join(DATA, 'influences'))) {
    (list || []).forEach((e, i) => {
      // via は作品名1つでも配列でもよい。vias は常に配列、via は from 側の代表作（従来どおり1つ）
      const vias = Array.isArray(e.via) ? e.via : e.via ? [e.via] : [];
      const main = vias.find((v) => v.side !== 'to');
      influences.push({ ...e, vias, via: main ? { ja: main.ja, en: main.en } : null, _file: file, _i: i });
    });
  }
  // 載せない監督の名簿（data/excluded.yaml）。決まりはそのファイルの頭に書いてある
  const excluded = (readYaml(join(DATA, 'excluded.yaml'), {}).people) || [];
  // 影響の線を探して見つからなかった監督の記録（data/influence-searched.yaml）。サイトには出さない
  const searched = readYaml(join(DATA, 'influence-searched.yaml'), []);
  // 線を読みものにした（carried・via を足した）監督の記録（data/influence-enriched.yaml）。サイトには出さない
  const enriched = readYaml(join(DATA, 'influence-enriched.yaml'), []);
  // 国と地域の表。監督データにはコードだけ書き、表示名はここから引く。
  const codes = readYaml(join(DATA, 'codes.yaml'), {});
  codes.countries ||= {};
  codes.regions ||= {};
  for (const d of directors) {
    d._country = codes.countries[d.country] ? { code: d.country, ...codes.countries[d.country] } : null;
    d._region = codes.regions[d.region] ? { code: d.region, ...codes.regions[d.region] } : null;
  }
  // 棚（data/shelves/<id>.yaml）。手で選んだ監督の棚。order の順に並べる。なくてもよい
  const shelves = readYamlDir(join(DATA, 'shelves'))
    .map(([file, s]) => ({ ...s, _file: file }))
    .sort((a, b) => (a.order ?? 99) - (b.order ?? 99));
  // 仲間（data/movements.yaml）。同じ映画運動・グループ。線ではなく図の色で見せる。なくてもよい
  const movements = readYaml(join(DATA, 'movements.yaml'), []);
  // タグの語彙（data/tags.yaml）。運動の artistic_identities / settings がここの id を使う
  const tags = readYaml(join(DATA, 'tags.yaml'), { identities: {}, settings: {}, forms: {}, themes: {} });
  // 制作会社・スタジオ（data/studios.yaml）。監督の studios が使う。なくてもよい
  const studios = readYaml(join(DATA, 'studios.yaml'), {}).studios || {};
  // 映画祭（data/festivals.yaml）。なくてもよい
  const festivals = readYaml(join(DATA, 'festivals.yaml'), []);
  // 最高賞の受賞（data/awards.yaml）。監督と、監督ページの作品に結びつける。なくてもよい
  const awards = readYaml(join(DATA, 'awards.yaml'), []);
  // 歴代の最高賞（data/winners/<映画祭の id>.yaml）。今は三大映画祭だけ。サイトの監督でなくても全部並べる
  for (const f of festivals) {
    const history = readYaml(join(DATA, 'winners', `${f.id}.yaml`));
    if (history) f._history = history;
  }
  const fesById = new Map(festivals.map((f) => [f.id, f]));
  const dirById = new Map(directors.map((d) => [d.id, d]));
  for (const a of awards) {
    a._fest = fesById.get(a.festival) || null;
    for (const id of a.directors || []) {
      const d = dirById.get(id);
      if (!d) continue;
      (d._awards ||= []).push(a);
      // 監督ページの作品と、英題か邦題が同じものに印をつける
      const f = (d.films || []).find((x) => normKey(x.title?.en) === normKey(a.film?.en) || x.title?.ja === a.film?.ja);
      if (f) (f._awards ||= []).push(a);
    }
  }
  for (const d of directors) if (d._awards) d._awards.sort((x, y) => x.year - y.year);
  // 制作総指揮（作品の exec）を、した側の監督に逆引きで持たせる
  for (const d of directors) {
    for (const f of d.films || []) {
      for (const id of f.exec || []) {
        const e = dirById.get(id);
        if (e) (e._execs ||= []).push({ director: d, film: f });
      }
    }
  }
  for (const d of directors) if (d._execs) d._execs.sort((x, y) => x.film.year - y.film.year);
  // 作品の舞台になった都市（data/places.yaml）。作品の places が使う。作品には _places（id と名前の配列）を持たせる。なくてもよい
  const placesDoc = readYaml(join(DATA, 'places.yaml'), {});
  const places = { cities: placesDoc.places || {}, maps: placesDoc.maps || {} };
  for (const d of directors) for (const f of d.films || []) if (Array.isArray(f.places)) f._places = f.places.filter((id) => places.cities[id]).map((id) => ({ id, ...places.cities[id] }));
  // 名台詞（data/quotes.yaml）。なくてもよい
  const quotes = readYaml(join(DATA, 'quotes.yaml'), []);
  // クイズに出す監督（data/quiz.yaml）。easy ⊂ pool として扱う。なくてもよい
  const quizDoc = readYaml(join(DATA, 'quiz.yaml'), {});
  const quiz = { easy: quizDoc.easy || [], pool: [...new Set([...(quizDoc.easy || []), ...(quizDoc.pool || [])])] };
  return { directors, influences, codes, shelves, movements, tags, studios, places, festivals, awards, excluded, quotes, searched, enriched, quiz };
}

// 監督IDで引ける形にして、影響関係を両方向から引けるようにする
export function index({ directors, influences }) {
  const byId = new Map(directors.map((d) => [d.id, d]));
  const incoming = new Map();
  const outgoing = new Map();
  for (const e of influences) {
    if (!incoming.has(e.to)) incoming.set(e.to, []);
    if (!outgoing.has(e.from)) outgoing.set(e.from, []);
    incoming.get(e.to).push(e);
    outgoing.get(e.from).push(e);
  }
  return { byId, incoming, outgoing };
}

// 照合前（status: unverified）の監督。名前・国・生没年をまだ Wikidata で確かめていない。
// あとで絞り込めるように、データ・ページ・API のどこでも同じ印を付ける。
// 名簿の人かどうか（英語名・id・Wikidata のどれかで照らす）
export function excludedMatcher(list) {
  const names = new Set(), wd = new Set();
  for (const p of list || []) { if (p.en) names.add(normKey(p.en)); if (p.wikidata) wd.add(p.wikidata); }
  return (d) => (d.name?.en && names.has(normKey(d.name.en))) || (d.id && names.has(normKey(d.id))) || (d.wikidata && wd.has(d.wikidata))
    ? (list.find((p) => normKey(p.en) === normKey(d.name?.en || d.id) || normKey(p.en) === normKey(d.id) || (p.wikidata && p.wikidata === d.wikidata)) || {}) : null;
}

export const isUnverified = (d) => d?.status === 'unverified';
// 監督ページを作るのは、作品があるか、照合前として登録した監督
// プレビュー用に、監督ページを作る監督を絞るとき（PREVIEW=N）だけ、id の集合が入る。ほかの監督へのリンクは、系譜のページへ向く
let previewIds = null;
export const limitPages = (ids) => { previewIds = ids; };
export const hasPage = (d) => ((Array.isArray(d.films) && d.films.length > 0) || isUnverified(d) || d.role === 'critic') && (!previewIds || previewIds.has(d.id));

export const charCount = (s) => [...String(s)].length;

export function years(d) {
  // 生年が分からなくても、存命なら「?–」と出して、亡くなっていないことが分かるようにする
  if (!d.born) return d.died ? `?–${d.died}` : '?–';
  return d.died ? `${d.born}–${d.died}` : `${d.born}–`;
}

export function esc(s) {
  return String(s ?? '')
    .replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;').replaceAll("'", '&#39;');
}

// 年代ごとにまとめる（2010s など）
export function byDecade(films) {
  const groups = new Map();
  for (const f of [...films].sort((a, b) => a.year - b.year)) {
    const k = `${Math.floor(f.year / 10) * 10}s`;
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push(f);
  }
  return [...groups.entries()].map(([label, items]) => ({ label, items }));
}

// 受賞の印の文字。その年だけ賞の名前が違うとき（例：カンヌのグランプリ）は「映画祭の短い名前＋その賞」
export const awardLabel = (a, lang) => (a.prize ? `${a._fest.short[lang]} ${a.prize[lang]}` : a._fest.badge[lang]);
