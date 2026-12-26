// 各ページのビルドで共通に使う小さな道具。
// ページを書き出す・アセットを写す・データをページに埋め込む・地域のボタンを作る。
import { mkdirSync, writeFileSync, copyFileSync } from 'node:fs';
import { join } from 'node:path';
import { esc } from '../scripts/lib.mjs';

// 系譜・推し・同年の図のページで使う欧文フォント
export const GRAPH_FONTS = '<link rel="preload" as="style" href="https://fonts.googleapis.com/css2?family=Newsreader:opsz,wght@6..72,400;6..72,600&family=Inter:wght@400;500;700&display=swap" onload="this.onload=null;this.rel=\'stylesheet\'"><noscript><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Newsreader:opsz,wght@6..72,400;6..72,600&family=Inter:wght@400;500;700&display=swap"></noscript>';

// もう一方の言語
export const otherLang = (lang) => (lang === 'ja' ? 'en' : 'ja');

// dist/<...parts>/index.html に書き出す（フォルダがなければ作る）
export function writePage(out, parts, html) {
  const dir = join(out, ...parts);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'index.html'), html);
}

// sites/<name>/ のファイルを dist/assets/<name>/ に写す
export function copyAssets(out, name, from, files) {
  const dir = join(out, 'assets', name);
  mkdirSync(dir, { recursive: true });
  for (const f of files) copyFileSync(join(from, f), join(dir, f));
}

// ページに埋め込む JSON。</script> で途切れないように < をエスケープする
export const embedJson = (obj) => JSON.stringify(obj).replaceAll('<', '\\u003c');

// 地域のボタンの並び（地図の並び：東アジアから西回り、最後に南北アメリカとオセアニア）
export const REGION_ORDER = ['east-asia', 'south-southeast-asia', 'middle-east', 'europe', 'africa', 'north-america', 'latin-america', 'oceania'];

// 「監督（全員）」は任意。地域のボタンには人数を付けない。regionOf(d) は { code, ja, en } か null を返す
export function regionChips(list, regionOf, lang, allLabel, includeAll = true) {
  const rm = new Map();
  for (const d of list) {
    const r = regionOf(d);
    if (r && !rm.has(r.code)) rm.set(r.code, [r.code, r[lang]]);
  }
  const rank = (c) => REGION_ORDER.indexOf(c) + 1 || 99;
  const regions = [...rm.values()].sort((a, b) => rank(a[0]) - rank(b[0]));
  const all = includeAll ? `<button type="button" class="cchip all" data-c="*" aria-pressed="false">${allLabel}</button>` : '';
  return all + regions.map(([c, label]) => `<button type="button" class="cchip" data-c="${c}" aria-pressed="false">${esc(label)}</button>`).join('');
}

// 観帳（自分の観たいリスト）に入れるボタン。データはブラウザの中（localStorage）だけに保存する。
// 鍵は「監督id~年~題名（英題か邦題を小文字・記号なしにしたもの）」。どのページで押しても同じ作品なら同じ鍵になる。
export const kanKey = (dId, year, ja, en) =>
  `${dId}~${year}~${String(en || ja || '').toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^\p{L}\p{N}]+/gu, '')}`;
export function kanBtn(d, year, ja, en) {
  if (!d) return '';
  const a = (v) => esc(v || '');
  return `<button type="button" class="kan" data-k="${a(kanKey(d.id, year, ja, en))}" data-y="${year}" data-ja="${a(ja)}" data-en="${a(en)}" data-d="${a(d.id)}" data-dja="${a(d.name.ja || d.name.en)}" data-den="${a(d.name.en || d.name.ja)}" aria-pressed="false"><span class="kan-off">＋</span><span class="kan-want">★</span><span class="kan-seen">✓</span></button>`;
}
