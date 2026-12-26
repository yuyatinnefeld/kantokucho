// 仲間（/<lang>/m/ と /<lang>/m/<id>/）。映画運動ごとに、そこにいた監督を全員並べる。データは data/movements.yaml。
// 運動のページには、仲間どうしの線も添える。
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { esc, index, years, hasPage, dirLine, lineLang } from '../../scripts/lib.mjs';
import { layout, SITE } from '../layout.mjs';
import { T, LANGS, pick } from '../i18n.mjs';
import { writePage, copyAssets, otherLang } from '../common.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));

// 監督ごとに、運動の時期の作品を最大3本。運動の始まりの年（era の最初の4桁）の2年前より後の作品から、古い順に選ぶ
const startYear = (m) => { const x = /\d{4}/.exec(m.era?.en || ''); return x ? Number(x[0]) : null; };
const topFilms = (d, m, n = 3) => {
  const fs = d.films || [];
  const y = startYear(m);
  const near = y ? fs.filter((f) => f.year >= y - 2) : fs;
  return (near.length ? near : fs).slice(0, n);
};

export function buildMovements(data, out) {
  const moves = data.movements || [];
  const idx = index(data);
  copyAssets(out, 'movements', HERE, ['style.css', 'waves-bg.svg']);

  for (const lang of LANGS) {
    const t = T[lang];
    const other = otherLang(lang);
    // 始まりの年代で分ける（運動のページに時期の帯がなければ era の最初の4桁）。1949年以前と1990年代以降はまとめる
    const ERAS = ['pre1950', '1950', '1960', '1970', '1980', '1990'];
    const rc = (m) => { const y = m.span?.[0] ?? startYear(m); return y == null ? '' : y < 1950 ? 'pre1950' : String(Math.min(Math.floor(y / 10) * 10, 1990)); };
    const eraChips = `<button type="button" class="cchip all" data-c="*" aria-pressed="false">${t.movesAll}</button>${ERAS.filter((e) => moves.some((m) => rc(m) === e)).map((e) => `<button type="button" class="cchip" data-c="${e}" aria-pressed="false">${t.movesEras[e]}</button>`).join('')}`;
    const members = (m) => m.members.map((id) => idx.byId.get(id)).sort((a, b) => (a.born ?? 9999) - (b.born ?? 9999));

    // 一覧
    const ROOT1 = '../../';
    // カードはひとことまで。仲間の名前と「まずはこの一本」は ＋ で開く
    const cards = moves.map((m) => `<div class="mv" id="mv-${m.id}" data-e="${rc(m)}" style="--g:${m.color}">
  <a class="mv-head" href="${m.id}/"><span class="gdot"></span><span class="nm">${esc(m.name[lang])}</span><span class="alt" lang="${other}">${esc(m.name[other])}</span></a>
  <span class="mv-meta">${m.era ? `${esc(m.era[lang])} · ` : ''}${t.movesMembers(m.members.length)}</span>
  ${m.about ? `<span class="mv-about">${esc(m.about[lang])}</span>` : ''}
  <details class="mv-more"><summary><span class="sr">${esc(m.name[lang])}</span></summary>
    <span class="mv-names">${members(m).map((d) => esc(pick(d.name, lang))).join(t.listSep)}</span>
    ${m.first ? `<span class="mv-first"><span class="lbl">${t.movesFirst}</span>${t.movesFirstFilm(esc(m.first[lang]), esc(pick(idx.byId.get(m.first.director).name, lang)), m.first.year)}</span>` : ''}
  </details>
</div>`).join('\n');
    // 時代の帯：運動を始まりの年の順に、横の帯で並べる。今も続く運動は右端までのばして薄くする
    const NOW = new Date().getFullYear();
    const withSpan = moves.filter((m) => Array.isArray(m.span) && Number.isInteger(m.span[0]));
    const MIN = Math.floor((Math.min(...withSpan.map((m) => m.span[0])) - 1) / 10) * 10;
    const MAX = NOW;
    // 1960年より前は運動が少ないので、その区間は3割の幅に縮める
    const KNEE = 1960, SQUEEZE = 0.3;
    const span = (y) => (y <= KNEE ? (y - MIN) * SQUEEZE : (Math.max(KNEE - MIN, 0)) * SQUEEZE + (y - KNEE));
    const pos = (y) => ((span(y) / span(MAX)) * 100).toFixed(2);
    const ticks = [];
    for (let y = Math.ceil(MIN / 20) * 20; y <= MAX; y += 20) ticks.push(y);
    const axis = `<div class="tl-axis" aria-hidden="true">${ticks.map((y) => `<span style="left:${pos(y)}%">${y}</span>`).join('')}</div>`;
    const grid = ticks.map((y) => `<i style="left:${pos(y)}%"></i>`).join('');
    const bars = [...withSpan].sort((a, b) => a.span[0] - b.span[0] || (a.span[1] ?? MAX) - (b.span[1] ?? MAX)).map((m) => {
      const [a, b] = m.span; const end = b ?? MAX;
      return `<a class="tl-row" data-id="${m.id}" data-e="${rc(m)}" href="${m.id}/" style="--g:${m.color};--x:${pos(a)}%">
  <span class="tl-label"><span class="nm">${esc(m.name[lang])}</span><span class="yrs">${a}–${b ?? ''}</span></span>
  <span class="tl-track">${grid}<span class="tl-bar${b == null ? ' open' : ''}" style="left:${pos(a)}%;width:${(pos(end) - pos(a)).toFixed(2)}%"></span></span>
</a>`;
    }).join('\n');
    const timeline = withSpan.length ? `<section class="timeline" aria-label="${t.movesTimeline}">
  <h2 class="rule">${t.movesTimeline}</h2>
  ${axis}
${bars}
  ${axis}
  <p class="tl-note">${t.movesTimelineNote}</p>
</section>` : '';
    // 運動の詳しい中身。運動のページと、一覧で帯を押したときの両方で使う（up：一覧からの相対パス）
    const detail = (m, up, standalone) => {
      const ms = members(m);
        const inSet = new Set(m.members);
        const name = (id) => {
          const d = idx.byId.get(id);
          const href = hasPage(d) ? `${up}d/${id}/` : `${up}roots/#${id}`;
          return `<a href="${href}">${esc(pick(d.name, lang))}</a>`;
        };
        const kind = (e) => (e.kind ? `<span class="kind kind-${e.kind}">${e.mutual ? t.kind.mutual : t.kind[e.kind]}</span>` : '');

        const people = ms.map((d) => `<li>
  <p class="who">${name(d.id)}<span class="sub">${[years(d), esc(d._country[lang])].filter(Boolean).join(' · ')}</span></p>
  ${dirLine(d, lang) ? `<p class="line" lang="${lineLang(d, lang)}">${esc(dirLine(d, lang))}</p>` : ''}
  ${topFilms(d, m).length ? `<p class="films">${topFilms(d, m).map((f) => `<span class="film-t">${esc(lang === 'ja' ? f.title.ja : (f.title.en || f.title.ja))}<a class="y" href="${up}year/#${f.year}">${f.year}</a></span>`).join('')}</p>` : ''}
</li>`).join('\n');

        // 仲間どうしの線
        const inside = data.influences.filter((e) => inSet.has(e.from) && inSet.has(e.to));
        const row = (e) => `<li>${name(e.from)}<span class="arr">${e.mutual ? '↔' : '→'}</span>${name(e.to)}${kind(e)}<span class="what">${esc(pick(e.what, lang))}</span></li>`;

        // 表現上の個性と舞台は、data/tags.yaml の語彙から引く
        // 表現上の個性は、その主義のページ（/<lang>/identity/#id）へのリンクにする
        const core = (m.artistic_identities || []).map((id) => `<a href="${up}identity/#${id}">${esc(data.tags?.identities?.[id]?.[lang] ?? id)}</a>`).join(t.tagSep);
        // 舞台は、その舞台のページ（/<lang>/settings/#id）へのリンクにする
        const settings = (m.settings || []).map((id) => `<a class="setting-tag" href="${up}settings/#${id}">${esc(data.tags?.settings?.[id]?.[lang] ?? id)}</a>`).join('');

        // この運動の仲間の作品の舞台（作品の places）。作品の多い街から。押すと、舞台のページの、その国の街の地図へ
        const cc = new Map();
        for (const d of ms) for (const f of d.films || []) for (const p of f._places || []) cc.set(p.id, { p, n: (cc.get(p.id)?.n || 0) + 1 });
        const cities = [...cc.values()].sort((a, b) => b.n - a.n || pick(a.p, lang).localeCompare(pick(b.p, lang))).slice(0, 6);
        const cityRow = [...cc.values()].reduce((a, x) => a + x.n, 0) >= 2
          ? `<p class="settings"><span class="lbl">${t.movesCities}</span>${cities.map(({ p, n }) => `<a class="place-tag" href="${up}map/${p.country.toLowerCase()}/#map:${p.id}" title="${esc(t.placeTagTitle(pick(p, lang)))}">${esc(pick(p, lang))} ${n}</a>`).join('')}</p>` : '';

        const body = `
${standalone ? `<p class="back"><a href="../">${t.movesBack}</a></p>` : ''}
<section class="mv-hero" style="--g:${m.color}">
  <p class="en" lang="${other}">${esc(m.name[other])}</p>
  <${standalone ? 'h1' : 'h2'}><span class="gdot"></span>${esc(m.name[lang])}</${standalone ? 'h1' : 'h2'}>
  <p class="meta">${m.era ? `<span>${esc(m.era[lang])}</span>` : ''}<span>${t.movesMembers(ms.length)}</span><span>${t.movesSource}: <a href="${esc(m.source.url)}" rel="noopener">${esc(m.source.name)}</a></span></p>
  ${m.about ? `<p class="about">${esc(m.about[lang])}</p>` : ''}
  <p class="history">${esc(m.history[lang])}</p>
  ${settings ? `<p class="settings"><span class="lbl">${t.movesSettings}</span>${settings}</p>` : ''}
  ${cityRow}
  ${m.first ? `<p class="first"><span class="lbl">${t.movesFirst}</span>${t.movesFirstFilm(esc(m.first[lang]), name(m.first.director), m.first.year)}</p>` : ''}
</section>
<section><h2 class="rule">${t.movesWho}</h2>${core ? `<p class="guide">${t.movesCore(core)}</p>` : ''}<ul class="people">${people}</ul></section>
<section><h2 class="rule">${t.movesInside}</h2>${inside.length ? `<ul class="edges">${inside.map(row).join('')}</ul>` : `<p class="none">${t.movesNone}</p>`}</section>
`;
      return body;
    };
    const panels = moves.map((m) => `<section class="mv-detail" id="mvd-${m.id}" hidden>${detail(m, '../', false)}</section>`).join('\n');
    const listBody = `
<section class="page-intro moves-intro">
  <h1>${t.movesH1}</h1>
  <p>${t.movesLead}</p>
</section>
<div class="cchips mv-filter" role="group" aria-label="${t.movesByEra}">${eraChips}</div>
${timeline}
<section class="moves">
${cards}
</section>
<nav class="mv-era-nav" aria-label="${t.movesByEra}" hidden><button type="button" data-tpl="${esc(t.movesPrevEra('{l}'))}"></button><button type="button" data-tpl="${esc(t.movesNextEra('{l}'))}"></button></nav>
${panels}
<script>
// 年代の欄は、画面の上に張りついたときだけ紙色の面にする（ふだんは背景の絵が透ける）
(() => {
  const bar = document.querySelector('.mv-filter');
  if (!bar) return;
  const sync = () => bar.classList.toggle('stuck', bar.getBoundingClientRect().top <= 0.5);
  window.addEventListener('scroll', sync, { passive: true });
  sync();
})();
// 年代のボタン：最大2つまで選べる（3つ目を押すと古い方がはずれる）。最初は一番古い2つの年代。下の「前・次の年代」は、選んだ範囲の前後へ動く。「すべて」だと全部出る
(() => {
  const chips = [...document.querySelectorAll('.mv-filter .cchip')];
  const eras = chips.filter((c) => c.dataset.c !== '*');
  const nav = document.querySelector('.mv-era-nav');
  const [prev, next] = nav.querySelectorAll('button');
  let sel = eras.slice(0, 2).map((c) => c.dataset.c);
  const all = () => sel[0] === '*';
  const at = (k) => eras.findIndex((c) => c.dataset.c === k);
  const label = (btn, c) => { btn.hidden = !c; if (c) btn.textContent = btn.dataset.tpl.replace('{l}', c.textContent); };
  const apply = (scroll) => {
    for (const c of chips) c.setAttribute('aria-pressed', String(sel.includes(c.dataset.c)));
    for (const el of document.querySelectorAll('.tl-row[data-e], .mv[data-e]')) el.hidden = !all() && !sel.includes(el.dataset.e);
    nav.hidden = all();
    if (!all()) { const ix = sel.map(at); label(prev, eras[Math.min(...ix) - 1]); label(next, eras[Math.max(...ix) + 1]); }
    if (scroll) document.querySelector('.mv-filter').scrollIntoView({ block: 'start' });
  };
  for (const c of chips) c.addEventListener('click', () => {
    const k = c.dataset.c;
    if (k === '*' || all()) sel = [k];
    else if (sel.includes(k)) { if (sel.length > 1) sel = sel.filter((x) => x !== k); }
    else sel = [...sel, k].slice(-2);
    apply(false);
  });
  const go = (e) => { sel = [e.dataset.c]; apply(true); };
  prev.addEventListener('click', () => go(eras[Math.min(...sel.map(at)) - 1]));
  next.addEventListener('click', () => go(eras[Math.max(...sel.map(at)) + 1]));
  apply(false);
})();
// 時代の帯：運動をクリックすると、カードの代わりにその運動のページと同じ中身が出る。もう一度押すと戻る（Ctrl/⌘ ならページへ）
(() => {
  const rows = [...document.querySelectorAll('.tl-row[data-id]')];
  const cards = document.querySelector('.moves');
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let cur = null;
  const select = (id) => {
    cur = id;
    for (const r of rows) r.classList.toggle('sel', r.dataset.id === id);
    document.querySelector('.timeline').classList.toggle('has-sel', !!id);
    cards.hidden = !!id;
    for (const p of document.querySelectorAll('.mv-detail')) p.hidden = p.id !== 'mvd-' + id;
    const el = id && document.getElementById('mvd-' + id);
    if (el) el.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' });
  };
  for (const r of rows) r.addEventListener('click', (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
    e.preventDefault();
    const id = cur === r.dataset.id ? null : r.dataset.id;
    select(id);
    history.pushState(null, '', id ? '#' + id : location.pathname + location.search);
  });
  // #<id> 付きで開いたとき、戻る・進むのとき
  const fromHash = () => {
    const id = decodeURIComponent(location.hash.slice(1));
    select(rows.some((r) => r.dataset.id === id) ? id : null);
  };
  addEventListener('popstate', fromHash);
  if (location.hash) fromHash();
})();
</script>`;
    writePage(out, [lang, 'm'], layout({
      lang, title: `${t.movesTitle}｜${SITE}`, root: ROOT1, path: 'm/', body: listBody, current: 'movements',
      description: t.movesDescription,
      head: `<link rel="stylesheet" href="${ROOT1}assets/movements/style.css">`,
    }));

    // 運動ごとのページ
    const ROOT2 = '../../../';
    for (const m of moves) {
      const body = detail(m, '../../', true);
      writePage(out, [lang, 'm', m.id], layout({
        lang, title: `${m.name[lang]}｜${t.movesTitle}｜${SITE}`, root: ROOT2, path: `m/${m.id}/`, body, current: 'movements',
        description: m.about ? m.about[lang] : t.movesDescription,
        head: `<link rel="stylesheet" href="${ROOT2}assets/movements/style.css">`,
      }));
    }
  }
  return moves.length;
}
