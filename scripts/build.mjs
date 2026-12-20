// 検証 → dist/ にサイト「監督帳」を英語（/en/）と日本語（/ja/）の両方で書き出す。JSON API は共通。
import { rmSync, mkdirSync, writeFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, loadData, limitPages, hasPage } from './lib.mjs';
import { validate } from './validate.mjs';
import { buildIchigyo } from '../sites/ichigyo/build.mjs';
import { buildLineage, lineageData } from '../sites/lineage/build.mjs';
import { buildThree } from '../sites/three/build.mjs';
import { buildShelves } from '../sites/shelves/build.mjs';
import { buildYear } from '../sites/year/build.mjs';
import { buildSearch } from '../sites/search/build.mjs';
import { buildMovements } from '../sites/movements/build.mjs';
import { buildAwards } from '../sites/awards/build.mjs';
import { buildStudios } from '../sites/studios/build.mjs';
import { buildAbout } from '../sites/about/build.mjs';
import { langGate, SITE_URL } from '../sites/layout.mjs';
import { LANGS } from '../sites/i18n.mjs';

const data = loadData();
const errors = validate(data);
if (errors.length) {
  console.error(`✗ データに ${errors.length} 件の問題があるのでビルドを止めました:\n` + errors.map((e) => `  - ${e}`).join('\n'));
  process.exit(1);
}

// PREVIEW=170 で、影響の線が多い順に上位170人の監督ページだけを dist-preview/ に書き出す（Artifact のプレビューは1つの版が511ファイルまで）
const previewN = Number(process.env.PREVIEW) || 0;
if (previewN) {
  const deg = new Map();
  for (const e of data.influences) for (const id of [e.from, e.to]) deg.set(id, (deg.get(id) || 0) + 1);
  const top = data.directors.filter(hasPage).sort((a, b) => (deg.get(b.id) || 0) - (deg.get(a.id) || 0) || (a.id < b.id ? -1 : 1)).slice(0, previewN);
  limitPages(new Set(top.map((d) => d.id)));
}
const out = join(ROOT, previewN ? 'dist-preview' : 'dist');
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });

writeFileSync(join(out, 'index.html'), langGate()); // /  どちらの言語かを選ぶ入口（前に選んだ言語があればそちらへ）
const pages = buildIchigyo(data, out);   // /<lang>/          監督（トップと監督ページ）
buildLineage(data, out);                 // /<lang>/roots/    源流（系譜）
const three = buildThree(data, out);     // /<lang>/faves/    推し（好きな5人（選べる監督の数を返す）
const moves = buildMovements(data, out); // /<lang>/m/       仲間（映画運動）
const shelves = buildShelves(data, out); // /<lang>/shelves/  棚
const yearsN = buildYear(data, out);      // /<lang>/year/     同じ年（作品のある年の数を返す）
buildSearch(data, out);                  // /<lang>/search/  さがす（タグの掛け合わせ）
const fests = buildAwards(data, out);    // /<lang>/awards/   映画祭
buildStudios(data, out);                 // /<lang>/studios/  制作会社（総合ページ）
buildAbout(out);                         // /<lang>/about/    このサイトについて

// /api/v1/ — 外部向けの JSON。形を変えるときは v2 を作る。
const api = join(out, 'api', 'v1');
mkdirSync(api, { recursive: true });
const { directors, influences } = lineageData(data);
// 利用条件。データ（線・説明・ひとこと・受賞の整理）は CC BY-NC 4.0。商用は要相談。事実の多くは Wikidata（CC0）由来
const meta = {
  version: 1,
  license: {
    data: 'CC BY-NC 4.0',
    url: 'https://creativecommons.org/licenses/by-nc/4.0/',
    facts: 'Wikidata (CC0)',
    attribution: '監督帳 / Kantoku-cho',
    terms: {
      ja: '出典（監督帳）を表示すれば、個人・研究・非営利の利用は自由です。商用（サービスへの組み込み、販売、AIの学習データなど）は事前にご相談ください。',
      en: 'Free for personal, research and non-commercial use with attribution (Kantoku-cho). Commercial use (embedding in a service, resale, AI training data, etc.) requires prior permission.',
    },
    contact: 'Yuya Tinnefeld',
    email: 'yuyatinnefeld@gmail.com',
  },
  generated: new Date().toISOString(),
};
writeFileSync(join(api, 'directors.json'), JSON.stringify({ ...meta, directors }, null, 2));
writeFileSync(join(api, 'influences.json'), JSON.stringify({ ...meta, influences }, null, 2));

writeFileSync(join(out, '.nojekyll'), ''); // GitHub Pages に Jekyll 処理をさせない
// AI の「学習用」クローラーにだけ断りを入れる（強制力はない。ドメインの一番上に置いたときだけ読まれる）。
// 検索や利用者の質問のためにページを読みに来るもの（ChatGPT-User, OAI-SearchBot, PerplexityBot, Claude-User など）は通す。
// Google-Extended は Gemini の学習用で、Google 検索の掲載や順位には影響しない
const AI_BOTS = ['GPTBot', 'ClaudeBot', 'anthropic-ai', 'CCBot', 'Google-Extended', 'Applebot-Extended', 'Bytespider', 'meta-externalagent', 'cohere-ai', 'Amazonbot'];
writeFileSync(join(out, 'robots.txt'), AI_BOTS.map((b) => `User-agent: ${b}\nDisallow: /\n`).join('\n') + '\nUser-agent: *\nAllow: /\n' + (SITE_URL ? `\nSitemap: ${SITE_URL}sitemap.xml\n` : ''));

// sitemap.xml：公開URL（SITE_URL）があるときだけ。日英の対応つきで、全ページを並べる
if (SITE_URL) {
  const found = (lang) => {
    const list = [];
    const walk = (dir, rel) => {
      for (const e of readdirSync(dir, { withFileTypes: true })) {
        if (e.isDirectory()) walk(join(dir, e.name), `${rel}${e.name}/`);
        else if (e.name === 'index.html') list.push(rel);
      }
    };
    walk(join(out, lang), '');
    return list;
  };
  const en = new Set(found('en'));
  const paths = found('ja').filter((p) => en.has(p)).sort();
  const alt = (p) => `<xhtml:link rel="alternate" hreflang="ja" href="${SITE_URL}ja/${p}"/><xhtml:link rel="alternate" hreflang="en" href="${SITE_URL}en/${p}"/><xhtml:link rel="alternate" hreflang="x-default" href="${SITE_URL}"/>`;
  const urls = [`<url><loc>${SITE_URL}</loc>${alt('')}</url>`, ...paths.flatMap((p) => ['ja', 'en'].map((l) => `<url><loc>${SITE_URL}${l}/${p}</loc>${alt(p)}</url>`))];
  writeFileSync(join(out, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls.join('\n')}\n</urlset>\n`);
}

console.log(`✓ dist/ を書き出しました — ${LANGS.join(' / ')} それぞれに監督ページ ${pages} 枚、系譜、好きな5人（選べる監督 ${three} 人）、仲間 ${moves} 組、棚 ${shelves} 段、同じ年（${yearsN} 年分）、映画祭 ${fests} 件。API（線 ${influences.length} 本）`);
