// 全ページ共通の外枠。ナビはどのページでも「監督帳・系譜・推し・仲間・棚・同年・映画祭」（英語版は 監督帳・Tree・Picks・Waves・Shelf・Year・Fests）。
// 最初の項目「監督帳」がサイト名と監督の一覧（トップ）へのリンクを兼ねる。
// いつも見えるのは「監督帳」だけ。ほかは「＋」で開き「×」で閉じる（開け閉めは覚えておく）。今いるページの項目は閉じていても出す。
// ページは /en/<path> と /ja/<path> の両方に同じ形で書き出す。どちらの言語も「デフォルト」ではない。
import { esc } from '../scripts/lib.mjs';
import { T } from './i18n.mjs';

export const SITE = '監督帳';
// 問い合わせ先。環境変数 CONTACT_EMAIL があればそちらを使う
const CONTACT = process.env.CONTACT_EMAIL || 'contact@kantokucho.com';

const NAV = [
  ['directors', ''],
  ['lineage', 'roots/'],
  ['three', 'faves/'],
  ['movements', 'm/'],
  ['shelves', 'shelves/'],
  ['places', 'map/'],
  ['year', 'year/'],
  ['awards', 'awards/'],
  ['kancho', 'kancho/'],
];
const ALWAYS = ['directors'];
// いちばん下のページ一覧は、上のメニューにないページ（クイズなど）も入れる
const SITEMAP = [
  NAV[0],
  NAV[1],
  NAV[2],
  ...NAV.slice(3, 5),
  ['identity', 'identity/'],
  ['genres', 'genres/'],
  ['settings', 'settings/'],
  ['forms', 'forms/'],
  ['studios', 'studios/'],
  ['themes', 'themes/'],
  ...NAV.slice(5, 8),
  ['quiz', 'quiz/'],  // 上のメニューには出さない（携帯で詰まるため）。ページ下の一覧からだけ開く
  NAV[8],
  ['search', 'search/'],
  ['about', 'about/'],
];

// 公開URL（例: https://example.com/）。ビルド時に SITE_URL を渡すと、検索エンジン向けの hreflang を出す。
export const SITE_URL = (process.env.SITE_URL || '').replace(/\/?$/, '/').replace(/^\/$/, '');

// 共有したときの画像。リンクを出すアプリは URL ごとに画像を覚えているので、描き直したら番号を上げる
const OG_IMAGE = 'assets/og.png?v=5';
const ogTags = ({ title, description, path }) => (SITE_URL ? `<meta property="og:type" content="website">
<meta property="og:site_name" content="${SITE}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${SITE_URL}${path}">
<meta property="og:image" content="${SITE_URL}${OG_IMAGE}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">` : '');

// 明るい・暗いの切り替え。標準は明るい画面（端末の設定には合わせない）。ボタンで選んだら覚えておく。
// 読み込みの途中で白く光らないように、<head> の中で <html data-theme> を決める。
const THEME_HEAD = `<script>
(function () {
  var root = document.documentElement;
  function saved() { try { return localStorage.getItem('theme'); } catch (e) { return null; } }
  var chosen = saved();
  function apply() {
    var dark = chosen === 'dark';
    root.setAttribute('data-theme', dark ? 'dark' : 'light');
    var b = document.querySelector('.theme-btn');
    if (b) b.setAttribute('aria-pressed', String(dark));
  }
  apply();
  window.addEventListener('storage', function (e) { if (e.key === 'theme') { chosen = e.newValue; apply(); } });
  window.addEventListener('pageshow', function () { chosen = saved() || chosen; apply(); });
  document.addEventListener('DOMContentLoaded', apply);
  document.addEventListener('click', function (e) {
    if (!e.target.closest('.theme-btn')) return;
    chosen = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem('theme', chosen); } catch (x) {}
    apply();
  });
})();
</script>`;

// ナビの開け閉め。標準は閉じる。描画の前に <html data-nav> を決めて、ちらつかないようにする。
// 開いたままにはしない：ほかの場所を押す、ページをスクロールする、ページを移るのどれかで、また閉じる。
const NAV_HEAD = `<script>
(function () {
  var root = document.documentElement, open = false, y0 = 0;
  function apply() {
    root.setAttribute('data-nav', open ? 'open' : 'closed');
    var b = document.querySelector('.nav-btn');
    if (b) b.setAttribute('aria-expanded', String(open));
  }
  function close() { if (!open) return; open = false; apply(); }
  apply();
  document.addEventListener('DOMContentLoaded', apply);
  document.addEventListener('click', function (e) {
    if (e.target.closest('.nav-btn')) { open = !open; y0 = window.pageYOffset; apply(); return; }
    close();
  });
  window.addEventListener('scroll', function () { if (open && Math.abs(window.pageYOffset - y0) > 40) close(); }, { passive: true });
})();
</script>`;

const themeBtn = (label) => `<button type="button" class="theme-btn" aria-label="${label}" title="${label}" aria-pressed="false"><svg class="i-moon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z"/></svg><svg class="i-sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg></button>`;

// アクセス解析（GoatCounter）。全ページに入れる。localhost では数えない。送る情報を変えたら About の「プライバシー」も直す
const ANALYTICS = `<script data-goatcounter="https://kantokucho.goatcounter.com/count"
        async src="//gc.zgo.at/count.js"></script>`;

// lang    : 'en' | 'ja'
// root    : このページからサイトのいちばん上（/）への相対パス
// path    : 言語フォルダの中でのこのページの場所（トップは ''、監督ページは 'd/<id>/' など）
// current : NAV のキー
// head / tail : ページ専用の <link> やスクリプト / foot: フッターの中身（省略時は共通のもの）
export function layout({ lang, title, root, path, body, current, description, head = '', tail = '', footNote = '' }) {
  const t = T[lang];
  const home = `${root}${lang}/`;
  // 最初の項目はサイト名「監督帳」（監督の一覧）。ほかの項目と同じ見た目
  const nav = NAV.map(([key, p]) => {
    const a = `<a href="${home}${p}"${key === current ? ' aria-current="page"' : ''}${key === 'directors' && lang !== 'en' ? ' lang="ja"' : ''}>${key === 'directors' ? (lang === 'en' ? 'Home' : SITE) : t.nav[key]}</a>`; // 英語では、監督の一覧（サイトの入口）を「Home」と出す
    return [ALWAYS.includes(key), a];
  });
  // 「＋」で開く項目は1つの箱にまとめる（携帯で、増えても次の行へ送らず一行に置くため）
  const navHtml = nav.filter(([always]) => always).map(([, a]) => a).join('') + `<span class="nav-more">${nav.filter(([always]) => !always).map(([, a]) => a).join('')}</span>` + `<button type="button" class="nav-btn" aria-label="${t.navMore}" title="${t.navMore}" aria-expanded="false"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><path class="i-plus" d="M12 5v14M5 12h14"/><path class="i-x" d="M6.5 6.5l11 11M17.5 6.5l-11 11"/></svg></button>`;
  const alt = `${root}${t.other}/${path}`;
  // 言語の切り替え。並びはいつも JP・EN。今の言語は PC だけで出す
  const toOther = `<a class="lang" href="${alt}" hreflang="${t.other}" lang="${t.other}" data-lang="${t.other}">${t.otherLabel}</a>`;
  const here = `<span class="lang-cur" aria-current="true">${T[t.other].otherLabel}</span>`;
  const langs = `<span class="langs">${lang === 'ja' ? here + toOther : toOther + here}</span>`;
  // 検索エンジン向け：正規URL（canonical）、日英の対応（hreflang）、言語を選ぶ入口（x-default）
  const hreflang = SITE_URL
    ? `<link rel="canonical" href="${SITE_URL}${lang}/${path}">\n` + ['en', 'ja'].map((l) => `<link rel="alternate" hreflang="${l}" href="${SITE_URL}${l}/${path}">`).join('\n') + `\n<link rel="alternate" hreflang="x-default" href="${SITE_URL}">`
    : '';
  return `<!doctype html>
<html lang="${t.htmlLang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
${THEME_HEAD}
${NAV_HEAD}
<meta name="description" content="${esc(description || t.description)}">
${hreflang}
${ogTags({ title, description: description || t.description, path: `${lang}/${path}` })}
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="preload" as="style" href="https://fonts.googleapis.com/css2?family=Noto+Serif+JP:wght@400;600&family=Noto+Sans+JP:wght@400;500;700&family=Klee+One:wght@600&display=swap" onload="this.onload=null;this.rel='stylesheet'">
<noscript><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Noto+Serif+JP:wght@400;600&family=Noto+Sans+JP:wght@400;500;700&family=Klee+One:wght@600&display=swap"></noscript>
<link rel="icon" href="${root}assets/icon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="${root}assets/apple-touch-icon.png">
<link rel="stylesheet" href="${root}assets/directors.css">
${head}
</head>
<body class="p-${current || 'none'}">
<header class="top">
  <nav aria-label="${t.navLabel}">${navHtml}${langs}<span class="tools"><a class="search-btn" href="${home}search/" aria-label="${t.nav.search}" title="${t.nav.search}"${current === 'search' ? ' aria-current="page"' : ''}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="10.5" cy="10.5" r="5.5"/><path d="M15 15l5 5"/></svg></a>${themeBtn(t.themeLabel)}<a class="help-btn" href="${home}about/" aria-label="${t.nav.about}" title="${t.nav.about}"${current === 'about' ? ' aria-current="page"' : ''}>?</a></span></nav>
</header>
<div class="wrap">
${body}
</div>
<footer class="foot">
  <nav class="sitemap" aria-label="${t.mapLabel}"><ul>${SITEMAP.map(([key, p]) => `<li><a href="${home}${p}">${key === 'directors' ? SITE : key === 'identity' ? t.identityPageTitle : key === 'genres' ? t.genrePageTitle : key === 'settings' ? t.settingPageTitle : key === 'forms' ? t.formPageTitle : key === 'studios' ? t.studioPageTitle : key === 'themes' ? t.themePageTitle : t.nav[key]}</a></li>`).join('')}</ul></nav>
  ${footNote ? `<p>${footNote}</p>` : ''}
  <p>${t.foot(CONTACT)}</p>
</footer>
<script>
// 選んだ言語を覚えておく（トップの / に来たとき、その言語へ案内するため）。保存できない環境では何もしない。
(function () {
  function save(l) { try { localStorage.setItem('lang', l); } catch (e) {} }
  save(${JSON.stringify(lang)});
  var a = document.querySelector('a.lang');
  if (a) a.addEventListener('click', function () { save(a.getAttribute('data-lang')); });
})();
</script>
<script src="${root}assets/kdata.js"></script>
<script src="${root}assets/kancho.js" data-lang="${lang}" data-home="${home}" defer></script>
${tail}
${ANALYTICS}
</body>
</html>
`;
}

// サイトのいちばん上（/）。どちらの言語も同じ大きさで並べるだけの入口。
// 前に選んだ言語があれば、そちらへ自動で移る。
export function langGate() {
  return `<!doctype html>
<html lang="ja">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${SITE} — Kantokuchō</title>
${THEME_HEAD}
<meta name="description" content="${esc(T.en.homeLead)}">
${SITE_URL ? `<link rel="canonical" href="${SITE_URL}">\n<link rel="alternate" hreflang="en" href="${SITE_URL}en/">\n<link rel="alternate" hreflang="ja" href="${SITE_URL}ja/">\n<link rel="alternate" hreflang="x-default" href="${SITE_URL}">` : ''}
${ogTags({ title: `${SITE} — Kantokuchō`, description: `${T.en.tagline} ${T.en.homeLead}`, path: '' })}
<script>
(function () {
  try { var l = localStorage.getItem('lang'); if (l === 'en' || l === 'ja') location.replace(l + '/' + location.hash); } catch (e) {}
})();
</script>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="preload" as="style" href="https://fonts.googleapis.com/css2?family=Noto+Serif+JP:wght@400;600&family=Noto+Sans+JP:wght@400;500&display=swap" onload="this.onload=null;this.rel='stylesheet'">
<noscript><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Noto+Serif+JP:wght@400;600&family=Noto+Sans+JP:wght@400;500&display=swap"></noscript>
<link rel="icon" href="assets/icon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="assets/apple-touch-icon.png">
<style>.gate-art{position:fixed;right:-8vw;bottom:0;height:min(70vh,740px);width:auto;max-width:none;z-index:-1;pointer-events:none;opacity:.22}</style>
<link rel="stylesheet" href="assets/directors.css">
</head>
<body>
<img class="gate-art" src="assets/director-photo-3.svg" alt="" width="1085" height="1432">
<div class="wrap gate">
  <div class="gate-head">
    <img class="seal" src="assets/icon.svg" alt="" width="72" height="72">
    <h1 class="site" lang="ja">${SITE}</h1>
  </div>
  <p class="tagline">${esc(T.en.subtitle)}</p>
  <div class="gate-links">
    <a href="en/" hreflang="en" lang="en" data-lang="en"><span class="gate-name">English</span><span class="gate-sub">${esc(T.en.tagline)}</span></a>
    <a href="ja/" hreflang="ja" lang="ja" data-lang="ja"><span class="gate-name">日本語</span><span class="gate-sub">${esc(T.ja.tagline)}</span></a>
  </div>
  ${themeBtn(`${T.en.themeLabel} / ${T.ja.themeLabel}`)}
</div>
<script>
document.querySelectorAll('.gate-links a').forEach(function (a) {
  a.addEventListener('click', function () { try { localStorage.setItem('lang', a.getAttribute('data-lang')); } catch (e) {} });
});
</script>
${ANALYTICS}
</body>
</html>
`;
}
