// 仲間（/<lang>/m/ と /<lang>/m/<id>/）。映画運動ごとに、そこにいた監督を全員並べる。データは data/movements.yaml。
// 運動のページには、仲間どうしの線も添える。
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { esc, index, years, hasPage, dirLine, lineLang } from '../../scripts/lib.mjs';
import { layout, SITE } from '../layout.mjs';
import { T, LANGS, pick } from '../i18n.mjs';
import { writePage, copyAssets, otherLang, regionChips } from '../common.mjs';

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
  copyAssets(out, 'movements', HERE, ['style.css']);

  for (const lang of LANGS) {
    const t = T[lang];
    const other = otherLang(lang);
    // 運動の地域：仲間の監督でいちばん多い地域（同数なら先に出た地域）
    const regionOf = (m) => {
      const n = new Map();
      for (const id of m.members) { const r = idx.byId.get(id)?._region; if (r) n.set(r.code, [r, (n.get(r.code)?.[1] || 0) + 1]); }
      let best = null; for (const [r, c] of n.values()) if (!best || c > best[1]) best = [r, c];
      return best ? best[0] : null;
    };
    const rc = (m) => regionOf(m)?.code || '';
    const members = (m) => m.members.map((id) => idx.byId.get(id)).sort((a, b) => (a.born ?? 9999) - (b.born ?? 9999));

    // 一覧
    const ROOT1 = '../../';
    // カードはひとことまで。仲間の名前と「まずはこの一本」は ＋ で開く
    const cards = moves.map((m) => `<div class="mv" data-r="${rc(m)}" style="--g:${m.color}">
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
      return `<a class="tl-row" data-r="${rc(m)}" href="${m.id}/" style="--g:${m.color};--x:${pos(a)}%">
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
    const listBody = `
<section class="page-intro moves-intro">
  <h1>${t.movesH1}</h1>
  <p>${t.movesLead}</p>
</section>
<div class="cchips mv-filter" role="group" aria-label="${t.movesByRegion}">${regionChips(moves, regionOf, lang, t.movesAll)}</div>
${timeline}
<section class="moves">
${cards}
</section>
<script>
// 地域のボタン：いくつでも選べる。何も選んでいないときは「すべて」
(() => {
  const chips = [...document.querySelectorAll('.mv-filter .cchip')];
  const on = new Set();
  const apply = () => {
    for (const c of chips) c.setAttribute('aria-pressed', c.dataset.c === '*' ? String(on.size === 0) : String(on.has(c.dataset.c)));
    for (const el of document.querySelectorAll('.tl-row[data-r], .mv[data-r]')) el.hidden = on.size > 0 && !on.has(el.dataset.r);
  };
  for (const c of chips) c.addEventListener('click', () => {
    if (c.dataset.c === '*') on.clear(); else if (on.has(c.dataset.c)) on.delete(c.dataset.c); else on.add(c.dataset.c);
    apply();
  });
  apply();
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
      const ms = members(m);
      const inSet = new Set(m.members);
      const name = (id) => {
        const d = idx.byId.get(id);
        const href = hasPage(d) ? `../../d/${id}/` : `../../lineage/#${id}`;
        return `<a href="${href}">${esc(pick(d.name, lang))}</a>`;
      };
      const kind = (e) => (e.kind ? `<span class="kind kind-${e.kind}">${e.mutual ? t.kind.mutual : t.kind[e.kind]}</span>` : '');

      const people = ms.map((d) => `<li>
  <p class="who">${name(d.id)}<span class="sub">${[years(d), esc(d._country[lang])].filter(Boolean).join(' · ')}</span></p>
  ${dirLine(d, lang) ? `<p class="line" lang="${lineLang(d, lang)}">${esc(dirLine(d, lang))}</p>` : ''}
  ${topFilms(d, m).length ? `<p class="films">${topFilms(d, m).map((f) => `<span class="film-t">${esc(lang === 'ja' ? f.title.ja : (f.title.en || f.title.ja))}<a class="y" href="../../year/#${f.year}">${f.year}</a></span>`).join('')}</p>` : ''}
</li>`).join('\n');

      // 仲間どうしの線
      const inside = data.influences.filter((e) => inSet.has(e.from) && inSet.has(e.to));
      const row = (e) => `<li>${name(e.from)}<span class="arr">${e.mutual ? '↔' : '→'}</span>${name(e.to)}${kind(e)}<span class="what">${esc(pick(e.what, lang))}</span></li>`;

      // 表現上の個性と舞台は、data/tags.yaml の語彙から引く
      // 表現上の個性は、その主義のページ（/<lang>/identity/#id）へのリンクにする
      const core = (m.artistic_identities || []).map((id) => `<a href="../../identity/#${id}">${esc(data.tags?.identities?.[id]?.[lang] ?? id)}</a>`).join(t.tagSep);
      // 舞台は、その舞台のページ（/<lang>/settings/#id）へのリンクにする
      const settings = (m.settings || []).map((id) => `<a class="setting-tag" href="../../settings/#${id}">${esc(data.tags?.settings?.[id]?.[lang] ?? id)}</a>`).join('');

      const body = `
<p class="back"><a href="../">${t.movesBack}</a></p>
<section class="mv-hero" style="--g:${m.color}">
  <p class="en" lang="${other}">${esc(m.name[other])}</p>
  <h1><span class="gdot"></span>${esc(m.name[lang])}</h1>
  <p class="meta">${m.era ? `<span>${esc(m.era[lang])}</span>` : ''}<span>${t.movesMembers(ms.length)}</span><span>${t.movesSource}: <a href="${esc(m.source.url)}" rel="noopener">${esc(m.source.name)}</a></span></p>
  ${m.about ? `<p class="about">${esc(m.about[lang])}</p>` : ''}
  <p class="history">${esc(m.history[lang])}</p>
  ${settings ? `<p class="settings"><span class="lbl">${t.movesSettings}</span>${settings}</p>` : ''}
  ${m.first ? `<p class="first"><span class="lbl">${t.movesFirst}</span>${t.movesFirstFilm(esc(m.first[lang]), name(m.first.director), m.first.year)}</p>` : ''}
</section>
<section><h2 class="rule">${t.movesWho}</h2>${core ? `<p class="guide">${t.movesCore(core)}</p>` : ''}<ul class="people">${people}</ul></section>
<section><h2 class="rule">${t.movesInside}</h2>${inside.length ? `<ul class="edges">${inside.map(row).join('')}</ul>` : `<p class="none">${t.movesNone}</p>`}</section>
`;
      writePage(out, [lang, 'm', m.id], layout({
        lang, title: `${m.name[lang]}｜${t.movesTitle}｜${SITE}`, root: ROOT2, path: `m/${m.id}/`, body, current: 'movements',
        description: m.about ? m.about[lang] : t.movesDescription,
        head: `<link rel="stylesheet" href="${ROOT2}assets/movements/style.css">`,
      }));
    }
  }
  return moves.length;
}
