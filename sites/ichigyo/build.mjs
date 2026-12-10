// 監督帳：監督のページ（トップと /<lang>/d/<id>/）を、英語と日本語の両方で書き出す
import { buildData } from '../data/build.mjs';
import { mkdirSync, copyFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { layout, SITE } from '../layout.mjs';
import { writePage, regionChips, kanBtn } from '../common.mjs';
import { T, LANGS, pick } from '../i18n.mjs';
import { esc, years, byDecade, hasPage, isUnverified, index, LINE_MAX, awardLabel } from '../../scripts/lib.mjs';
import { movementGroup } from '../movements/cards.mjs';
import { quoteSection } from '../quotes/section.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));

// 監督のひとことは未記入なら「—」。作品のひとことは任意なので、ないときは何も出さない。
// ひとことは日本語で書くので、英語版でも lang="ja" を付けて出す。
const line = (text, cls = 'line') =>
  text ? `<p class="${cls}" lang="ja">${esc(text)}</p>` : `<p class="${cls} empty">—</p>`;


// 長いリストは折りたたむ（作品は FOLD_FILMS 本より多いとき、線は FOLD_EDGES 本より多いとき）
const FOLD_FILMS = 0, FOLD_EDGES = 0; // 作品・線の一覧・次に会う監督は、いつも折りたたむ
const foldOpen = (on, title) => (on ? `<details class="fold"><summary><h2 class="rule">${title}</h2></summary>` : '');
const foldSection = (title, n, inner, open = false) => (n > FOLD_EDGES
  ? `<details class="fold"${open ? ' open' : ''}><summary><h2 class="rule">${title}<span class="count">${n}</span></h2></summary>${inner}</details>`
  : `<section><h2 class="rule">${title}</h2>${inner}</section>`);

function directorPage(lang, d, idx, moves = [], next = [], shelves = [], peers = []) {
  const t = T[lang];
  const root = '../../../';
  const home = `${root}${lang}/`;
  const films = d.films;
  const written = films.filter((f) => f.line).length;
  const link = (id) => (hasPage(idx.byId.get(id)) ? `${home}d/${id}/` : `${home}lineage/#${id}`);
  const edgeRow = (e, otherId, arrow) => {
    const o = idx.byId.get(otherId);
    const via = pick(e.via, lang) ? t.via(esc(pick(e.via, lang))) : '';
    const src = e.source.url
      ? `<a href="${esc(e.source.url)}" rel="noopener">${esc(e.source.name)}</a>`
      : esc(e.source.name);
    return `<article class="edge">
  <a class="who" href="${link(otherId)}">${e.mutual ? '↔ ' : arrow === 'in' ? '← ' : ''}${esc(pick(o.name, lang))}${!e.mutual && arrow === 'out' ? ' →' : ''}</a>
  <div><p class="what">${e.kind ? `<span class="kind kind-${e.kind}">${e.mutual ? t.kind.mutual : t.kind[e.kind]}</span>` : ''}${esc(pick(e.what, lang))}</p>${e.line ? `<p class="edge-line" lang="ja">${esc(e.line)}</p>` : ''}<p class="src">${via}${t.source}: ${src}</p></div>
</article>`;
  };
  const nameLink = (o) => `<a href="${link(o.id)}">${esc(pick(o.name, lang))}</a>`;
  const roots = traceRoots(d.id, idx);
  // 世代ごとの色（0＝本人）。6世代より先は最後の色
  const gc = (g) => `style="--g:var(--gen-${Math.min(g, 6)})"`;
  const node = (id, g) => {
    const o = idx.byId.get(id);
    return `<a class="rnode" ${gc(g)} href="${link(id)}"><span class="nm">${esc(pick(o.name, lang))}</span>${o.born ? `<span class="by">${o.born}</span>` : ''}</a>`;
  };
  // いちばん遠い道：上が古い監督。あいだに、その線で何を受け継いだかを出す
  const step = (from, to, g) => {
    const e = idx.incoming.get(to).find((x) => x.from === from && !x.mutual);
    const via = pick(e.via, lang) ? `<span class="rvia">${t.via(esc(pick(e.via, lang)))}</span>` : '';
    return `<li class="rstep" ${gc(g)}>${esc(pick(e.what, lang))}${via}</li>`;
  };
  // 1世代だけなら「影響を受けた」と同じなので、2世代以上さかのぼれるときに出す
  const top = roots.path.length - 1;
  const rootsHtml = roots.gens.length > 1
    ? `<ol class="rpath">${roots.path.map((id, i) => `<li>${node(id, top - i)}</li>${i < top ? step(id, roots.path[i + 1], top - i) : ''}`).join('')}</ol>`
    : '';
  // 同い年の監督：本人を含めて、年齢の軸の上に作品を点で置く。最初の1本が早い順
  const peersChart = () => {
    const age = (o, f) => f.year - o.born;
    const rows = [d, ...peers].map((o) => ({ o, ages: (o.films || []).map((f) => age(o, f)) }))
      .sort((a, b) => !!a.o.partial - !!b.o.partial || Math.min(...a.ages, 999) - Math.min(...b.ages, 999)); // 一部の作品しかない監督は、最初の1本が分からないので後ろ
    const all = rows.flatMap((r) => r.ages);
    if (!all.length) return `<p class="what">${peers.map(nameLink).join(t.listSep)}</p>`;
    const lo = Math.floor(Math.min(...all) / 10) * 10, hi = Math.ceil((Math.max(...all) + 1) / 10) * 10;
    const x = (a) => `${(((a - lo) / (hi - lo)) * 100).toFixed(2)}%`;
    const ticks = [];
    for (let a = lo; a <= hi; a += 10) ticks.push(a);
    return `<p class="src">${t.peersLead}</p>
<div class="peers">
<div class="prow axis" aria-hidden="true"><span></span><span class="ptrack">${ticks.map((a) => `<span class="ptick" style="left:${x(a)}">${t.peersAge(a)}</span>`).join('')}</span></div>
${rows.map(({ o, ages }) => {
    const first = ages.length ? Math.min(...ages) : null;
    return `<a class="prow${o.id === d.id ? ' me' : ''}" href="${link(o.id)}"><span class="pwho"><span class="nm">${esc(pick(o.name, lang))}</span><span class="pmeta">${esc(o._country[lang])}${first != null && !o.partial ? ` ・ ${t.peersFirst(first)}` : ''}${o.partial ? ` ・ ${t.partialNote}` : ''}</span>${o.line ? `<span class="pline" lang="ja">${esc(o.line)}</span>` : ''}</span><span class="ptrack">${ticks.map((a) => `<i class="pgrid" style="left:${x(a)}"></i>`).join('')}${ages.length ? `<i class="pspan" style="left:${x(first)};width:calc(${x(Math.max(...ages))} - ${x(first)})"></i>` : ''}${(o.films || []).map((f) => `<i class="pdot${f._awards ? ' gold' : ''}" style="left:${x(age(o, f))}" title="${esc(`${t.peersAge(age(o, f))} ${(lang === 'ja' ? f.title.ja || f.title.en : f.title.en || f.title.ja)}`)}"></i>`).join('')}</span></a>`;
  }).join('\n')}
</div>`;
  };
  const movesHtml = moves.map((m) => movementGroup(m, { idx, lang, link, home, selfId: d.id })).join('');
  // 系譜の図：本人を真ん中に、左へ影響を受けた監督、右へ影響を与えた監督を2世代ずつ（共作の線は除く）
  const mapHtml = lineageMap(d.id, idx, lang, (id) => `${home}lineage/#${id}`);
  // 共作（向きのない線）は「影響を受けた／与えた」に入れず、「共作した監督」にまとめる
  const ins = (idx.incoming.get(d.id) || []).filter((e) => !e.mutual);
  const outs = (idx.outgoing.get(d.id) || []).filter((e) => !e.mutual);
  const mates = [...(idx.incoming.get(d.id) || []), ...(idx.outgoing.get(d.id) || [])].filter((e) => e.mutual);
  const otherName = lang === 'ja' ? d.name.en.toUpperCase() : d.name.ja;

  const body = `
<section class="hero">
  <p class="en"${lang === 'en' ? ' lang="ja"' : ''}>${esc(otherName)}</p>
  <h1>${esc(pick(d.name, lang))}</h1>
  <p class="meta"><span>${years(d)}${lang === 'ja' ? '・' : ' · '}${esc(d._country[lang])}</span>${films.length ? `<span>${t.features(d.partial, films.length, films[0].year, films[films.length - 1].year)}</span>` : ''}${isUnverified(d) ? `<span class="unverified" title="${esc(t.unverifiedNote)}">${t.unverified}</span>` : ''}${d.partial ? `<span class="partial">${t.partialNote}</span>` : ''}${written ? `<span>${t.linesCount(written)}</span>` : ''}</p>
  ${line(d.line, 'director-line')}
  ${moves.length ? `<p class="moves-of">${moves.map((m) => `<a class="mchip" href="${home}m/${m.id}/" style="--g:${m.color}"><span class="gdot"></span>${esc(m.name[lang])}</a>`).join('')}</p>` : ''}${d._awards ? `<ul class="awards-of" aria-label="${t.topPrizes}">${d._awards.map((a) => `<li><a class="award" href="${home}awards/#${a.festival}">${esc(awardLabel(a, lang))}</a><span class="aw-y">${a.year}</span><span class="aw-t">${esc(lang === 'ja' ? a.film.ja : a.film.en)}</span></li>`).join('')}</ul>` : ''}
  ${shelves.length ? `<p class="shelves-of"><span class="lbl">${t.onShelves}</span>${shelves.map(({ sh, films: fs }) => `<a href="${home}shelves/#${sh.id}"><span class="sn">${esc(sh.name[lang])}</span>${fs[0] ? `<span class="sf">${esc(lang === 'ja' ? `『${fs[0].ja}』` : fs[0].en)}</span>` : ''}</a>`).join('')}</p>` : ''}
</section>
${foldOpen(films.length > FOLD_FILMS, `${t.worksLabel}<span class="count">${t.worksCount(films.length)}</span>`)}${byDecade(films).map((g) => `
<section>
  <h2 class="rule">${g.label}</h2>
  ${g.items.map((f) => {
    // 作品名：日本語ページは邦題を大きく英題を小さく、英語ページは英題を大きく邦題を小さく（片方しかなければそれだけ）
    const [mainT, subT, subLang] = lang === 'ja' ? [f.title.ja || f.title.en, f.title.en, 'en'] : [f.title.en || f.title.ja, f.title.ja, 'ja'];
    const title = mainT;
    const sub = subT && subT !== mainT ? `<span class="orig" lang="${subLang}">${esc(subT)}</span>` : '';
    return `<article class="film" id="f${films.indexOf(f)}">
    <a class="year" href="../../year/#${f.year}" title="${t.sameYear}">${f.year}</a>
    <div><p class="title${f.line ? '' : ' solo'}">${esc(title)}${sub}${f.co_directors ? `<span class="co">${t.coDirected} ${f.co_directors.map(esc).join(t.listSep)}</span>` : ''}${(f._awards || []).map((a) => `<a class="award" href="${home}awards/#${a.festival}">${esc(awardLabel(a, lang))}</a>`).join('')}${kanBtn(d, f.year, f.title.ja, f.title.en)}</p>${f.line ? line(f.line) : ''}</div>
  </article>`;
  }).join('\n  ')}
</section>`).join('')}${films.length > FOLD_FILMS ? '</details>' : ''}
${mapHtml ? `<details class="fold" open><summary><h2 class="rule">${t.mapTitle}</h2></summary>${mapHtml}</details>` : ''}
${movesHtml ? foldSection(t.sameMoveTitle, new Set(moves.flatMap((m) => m.members.filter((id) => id !== d.id))).size, movesHtml, true) : ''}
${peers.length ? foldSection(t.peersTitle(d.born), peers.length, peersChart(), true) : ''}
${rootsHtml ? foldSection(t.rootsTitle, top, rootsHtml) : ''}
${!ins.length && !outs.length && !mates.length ? `<p class="no-lineage">${t.noLineage}</p>` : ''}
${ins.length ? foldSection(t.influencedBy, ins.length, ins.map((e) => edgeRow(e, e.from, 'in')).join('')) : ''}
${outs.length ? foldSection(t.influenced, outs.length, outs.map((e) => edgeRow(e, e.to, 'out')).join('')) : ''}${mates.length ? foldSection(t.madeWith, mates.length, mates.map((e) => edgeRow(e, e.from === d.id ? e.to : e.from, 'in')).join('')) : ''}
${next.length ? `<details class="fold next-meet"><summary><h2 class="rule">${t.nextTitle}<span class="count">${next.length}</span></h2></summary><ul>${next.map((c) => {
  const o = idx.byId.get(c.id);
  const why = c.why.kind === 'move' ? t.nextMove(esc(c.why.m.name[lang])) : c.why.kind === 'via' ? t.nextVia(esc(pick(idx.byId.get(c.why.b).name, lang))) : c.why.kind === 'shelf' ? t.nextShelf(esc(c.why.sh.name[lang])) : c.why.kind === 'era' ? t.nextEra : t.nextGen;
  return `<li><a href="${home}d/${o.id}/"><span class="nm">${esc(pick(o.name, lang))}</span><span class="why">${why}</span>${o.line ? `<span class="nl" lang="ja">${esc(o.line)}</span>` : ''}</a></li>`;
}).join('')}</ul></details>` : ''}
`;
  return layout({
    lang, title: `${pick(d.name, lang)}｜${SITE}`, root, path: `d/${d.id}/`, body, current: 'directors',
    description: d.line || undefined,
    tail: `<script>
// URL の #f番号 で作品へ来たときは、折りたたみを開いてから、その作品まで進む
(function () {
  function go() { var el = location.hash && document.getElementById(location.hash.slice(1)); if (!el) return; var p = el.closest('details'); if (p && !p.open) { p.open = true; el.scrollIntoView(); } }
  go(); window.addEventListener('hashchange', go);
  // 系譜の図が横にはみ出すときは、真ん中の監督が見える位置に寄せる
  var map = document.querySelector('.lmap'), me = map && map.querySelector('.me rect');
  if (me) map.scrollLeft += me.getBoundingClientRect().left + me.getBoundingClientRect().width / 2 - map.getBoundingClientRect().left - map.clientWidth / 2;
})();
</script>`,
  });
}

// 影響の線を過去へたどる（共作の線は向きがないので使わない）。
// gens[i] は i+1 世代前の監督（いちばん近い世代に1回だけ数える）。path は最も遠い監督から本人までの道
function traceRoots(id, idx) {
  const child = new Map([[id, null]]);
  const gens = [];
  for (let frontier = [id]; frontier.length;) {
    const nextGen = [];
    for (const to of frontier) {
      for (const e of idx.incoming.get(to) || []) {
        if (e.mutual || child.has(e.from)) continue;
        child.set(e.from, to);
        nextGen.push(e.from);
      }
    }
    if (nextGen.length) gens.push(nextGen);
    frontier = nextGen;
  }
  const born = (x) => idx.byId.get(x).born || 9999;
  gens.forEach((g) => g.sort((a, b) => born(a) - born(b)));
  const path = [];
  for (let x = gens.length ? gens[gens.length - 1][0] : null; x; x = child.get(x)) path.push(x);
  return { gens, path };
}

// 監督ページの小さい系譜図（ビルド時に SVG にする）。列は -2, -1, 0（本人）, +1, +2
const MAP_MAX = 10; // 1列に並べる人数。超えた分は「ほかN人」
function lineageMap(id, idx, lang, link) {
  const t = T[lang];
  const born = (x) => idx.byId.get(x).born || 9999;
  const side = (map, key) => {
    const seen = new Set([id]);
    const take = (from) => {
      const groups = from.map((p) => {
        const next = (map.get(p) || []).filter((e) => !e.mutual).map((e) => e[key]).sort((a, b) => born(a) - born(b));
        return next.filter((c) => !seen.has(c) && seen.add(c)).map((c) => ({ id: c, parent: p }));
      });
      // 1人の監督の線だけで埋まらないように、親ごとに順番に1人ずつ選ぶ。並びは親の順（線が交わらないように）
      const picked = new Set();
      for (let i = 0; picked.size < MAP_MAX && groups.some((g) => g[i]); i++) {
        for (const g of groups) if (g[i] && picked.size < MAP_MAX) picked.add(g[i]);
      }
      const all = groups.flat();
      return { shown: all.filter((n) => picked.has(n)), more: all.length - picked.size };
    };
    const g1 = take([id]);
    return [g1, take(g1.shown.map((n) => n.id))];
  };
  const left = side(idx.incoming, 'from'), right = side(idx.outgoing, 'to');
  const cols = [[-2, left[1]], [-1, left[0]], [0, { shown: [{ id }], more: 0 }], [1, right[0]], [2, right[1]]]
    .filter(([, c]) => c.shown.length);
  if (cols.length < 2) return '';
  const W = 162, H = 32, GX = 36, GY = 10, TOP = 28;
  const rows = Math.max(...cols.map(([, c]) => c.shown.length + (c.more ? 1 : 0)));
  const height = TOP + rows * (H + GY);
  const first = cols[0][0], width = (cols[cols.length - 1][0] - first) * (W + GX) + W;
  const pos = new Map(); // 「列:id」→ 左上の座標
  for (const [g, c] of cols) {
    const x = (g - first) * (W + GX), y0 = TOP + ((rows - c.shown.length - (c.more ? 1 : 0)) * (H + GY)) / 2;
    c.shown.forEach((n, i) => pos.set(`${g}:${n.id}`, { x, y: y0 + i * (H + GY) }));
    c.x = x; c.moreY = y0 + c.shown.length * (H + GY) + H / 2;
  }
  let lines = '', nodes = '';
  for (const [g, c] of cols) {
    const color = `style="--g:var(--gen-${Math.abs(g)})"`;
    for (const n of c.shown) {
      const p = pos.get(`${g}:${n.id}`), o = idx.byId.get(n.id);
      if (g !== 0) {
        const q = pos.get(`${g - Math.sign(g)}:${n.parent}`);
        const [a, b] = g < 0 ? [p, q] : [q, p]; // 左（影響を与えた側）から右へ
        const x1 = a.x + W, y1 = a.y + H / 2, x2 = b.x, y2 = b.y + H / 2, m = (x1 + x2) / 2;
        lines += `<path ${color} d="M${x1} ${y1}C${m} ${y1} ${m} ${y2} ${x2} ${y2}"/>`;
      }
      const name = pick(o.name, lang);
      const size = Math.min(13, Math.floor(((W - 16) / ([...name].length * (/[^\x00-\u024f]/.test(name) ? 1 : 0.56))) * 10) / 10);
      nodes += `<a href="${link(n.id)}" class="${g === 0 ? 'me' : ''}" ${color}><rect x="${p.x}" y="${p.y}" width="${W}" height="${H}" rx="16"/><text x="${p.x + W / 2}" y="${p.y + H / 2}" font-size="${size}">${esc(name)}</text></a>`;
    }
    if (c.more) nodes += `<text class="more" x="${c.x + W / 2}" y="${c.moreY}">${t.mapMore(c.more)}</text>`;
  }
  const heads = [[-1, t.mapIn], [1, t.mapOut]].map(([g, label]) => {
    const c = cols.find((x) => x[0] === g);
    return c ? `<text class="head" x="${c[1].x + W / 2}" y="10">${label}</text>` : '';
  }).join('');
  return `<div class="lmap"><svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="group" aria-label="${t.mapTitle}">${heads}<g class="links">${lines}</g>${nodes}</svg></div>`;
}

function kanchoPage(lang) {
  const t = T[lang];
  const body = `
<section class="hero kan-hero">
  <h1>${t.kanTitle}</h1>
  <p class="kan-lead">${t.kanLead}</p>
</section>
<p class="kan-import" id="kanImport" hidden></p>
<section class="kan-pick" id="kanPickSec" hidden><h2 class="kp-h">${t.kanPick}</h2><p class="kp-about">${t.kanPickAbout}</p><button type="button" id="kanPick" class="kan-btn kan-pick-btn" data-again="${esc(t.kanPickAgain)}">${t.kanPickBtn}</button><div class="kan-pick-out" id="kanPickOut" aria-live="polite" data-lead="${esc(t.kanPickLead)}"></div></section>
<details class="fold kan-roots-sec"><summary><h2 class="rule">${t.kanRoots}<span class="count" id="kanRootsN"></span></h2></summary><ul class="kan-roots" id="kanRoots" data-line="${esc(t.kanRootsLine('{name}', '{n}', '{all}'))}"></ul><p class="kan-empty" id="kanRootsHint">${t.kanRootsHint}</p></details>
<details class="fold kan-fold" id="kanWantBox" open><summary><h2 class="rule">${t.kanWant}<span class="count" id="kanWantN"></span></h2></summary><ul class="kan-list" id="kanWant"></ul><p class="kan-empty" id="kanWantEmpty" hidden>${t.kanEmpty}</p></details>
<details class="fold kan-fold" id="kanSeenBox"><summary><h2 class="rule">${t.kanSeen}<span class="count" id="kanSeenN"></span></h2></summary><ul class="kan-list" id="kanSeen"></ul></details>
<section class="kan-tools"><button type="button" id="kanExport" class="kan-btn">${t.kanExport}</button><span id="kanExportMsg" class="kan-msg" aria-live="polite"></span></section>`;
  return layout({ lang, title: `${t.kanTitle}｜${SITE}`, root: '../../', path: 'kancho/', body, current: 'kancho', description: t.kanLead });
}

function homePage(lang, directors, linked, quote) {
  const t = T[lang];
  const root = '../';
  // 監督は全員を名前順に1つのリストで持つ。最初は隠しておき、「監督」か地域のボタン、または名前の検索で出す
  const body = `
<section class="home-hero">
  <div>
    <h1>${t.tagline}</h1>
    ${lang === 'en' ? `<p class="subtitle">${esc(t.subtitle)}</p>` : ''}
    <p class="home-lead">${t.homeLead}</p>
  </div>
  <img class="home-seal" src="${root}assets/icon.svg" alt="" width="112" height="112">
</section>
<section>
  <div class="find">
    <label for="find" class="sr">${t.homeFindLabel}</label>
    <input id="find" type="search" placeholder="${t.homeFindPlaceholder}" autocomplete="off">
  </div>
  <p class="chip-hint">${t.homeHint}</p>
  <div class="cchips" role="group" aria-label="${t.byRegion}">${regionChips(directors, (d) => d._region, lang, t.allDirectors)}</div>
  <p class="found" id="found" hidden></p>
  <ul class="names" id="list">${directors.map((d) => `<li hidden data-c="${d.region}"${linked.has(d.id) ? ' data-l' : ''} data-find="${esc([d.name.ja, d.name.en, d._country?.ja, d._country?.en].filter(Boolean).join(' '))}"><a href="d/${d.id}/">${esc(pick(d.name, lang))}</a><span class="sub">${[years(d), esc(d._country[lang])].filter(Boolean).join(' · ')}</span>${d.line ? `<span class="dline" lang="ja">${esc(d.line)}</span>` : ''}</li>`).join('')}</ul>
  <p class="found" id="ffound" hidden></p>
  <ul class="names films-found" id="flist"></ul>
</section>
${quote.html}
<nav class="doors" aria-label="${t.doorsLabel}">${t.doors.filter((d) => !d.play).map((d) => `<a class="door" href="${d.href}"><span class="door-mark" aria-hidden="true">${d.mark}</span><span class="door-t">${d.title}</span><span class="door-d">${d.desc}</span><span class="door-go" aria-hidden="true">→</span></a>`).join('')}${t.doors.filter((d) => d.play).map((d) => `<a class="door-band" href="${d.href}"><span class="band-q" aria-hidden="true">?</span><span class="band-t">${d.title}</span><span class="band-d">${d.band}</span><span class="band-go" aria-hidden="true">→</span></a>`).join('')}</nav>
${lang === 'ja' ? `<section class="meet" id="meet" aria-labelledby="meetLabel" hidden>
  <h2 class="meet-label" id="meetLabel">${t.meetLabel}</h2>
  <p class="meet-line" id="meetLine" lang="ja" aria-live="polite"></p>
  <div class="meet-answer" id="meetAnswer" aria-live="polite" hidden><b id="meetName"></b><span id="meetSub"></span></div>
  <div class="meet-act"><button type="button" class="meet-btn main" id="meetReveal">${t.meetReveal}</button><a class="meet-btn main" id="meetGo" hidden>${t.meetGo}</a><button type="button" class="meet-btn" id="meetNext">${t.meetNext}</button></div>
</section>` : ''}`;
  // 名前か国（日英）で探す。アクセントや大文字小文字は区別しない。地域のボタンと組み合わせられる
  const tail = `<script>
(function () {
  var input = document.getElementById('find'), found = document.getElementById('found');
  var rows = [].slice.call(document.querySelectorAll('#list li'));
  function norm(s) { return s.normalize('NFKD').replace(/[\\u0300-\\u036f]/g, '').toLowerCase().replace(/澤/g, '沢').replace(/[邊邉]/g, '辺').replace(/[﨑嵜]/g, '崎').replace(/髙/g, '高'); } // 旧字体も同じ字として探す
  rows.forEach(function (r) { r._k = norm(r.getAttribute('data-find')); r._c = r.getAttribute('data-c'); });
  var cc = null, chips = [].slice.call(document.querySelectorAll('.cchip'));
  chips.forEach(function (b) {
    b.addEventListener('click', function () {
      cc = cc === b.getAttribute('data-c') ? null : b.getAttribute('data-c');
      chips.forEach(function (x) { x.setAttribute('aria-pressed', x.getAttribute('data-c') === cc ? 'true' : 'false'); });
      run();
    });
  });
  function run() {
    var words = norm(input.value).split(/[\\s　]+/).filter(Boolean), n = 0;
    var any = cc || words.length;
    rows.forEach(function (r) {
      var hit = any && (!cc || cc === '*' || r._c === cc) && words.every(function (w) { return r._k.indexOf(w) >= 0; });
      r.hidden = !hit; if (hit) n++;
    });
    found.textContent = any ? n + ${JSON.stringify(t.peopleUnit)} : ''; found.hidden = !any;
    lastN = n; films(words);
  }
  // 映画は名前で探す。データは最初に文字を打ったときに読みこむ（assets/data/films/ の年代ごとのファイル）
  var fdata = null, loading = false, flist = document.getElementById('flist'), ffound = document.getElementById('ffound');
  var LANG = ${JSON.stringify(lang)}, MAX = 60, lastN = 0;
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function films(words) {
    if (!words.length) { flist.innerHTML = ''; ffound.hidden = true; return; }
    if (!fdata) {
      if (!loading) { loading = true; Promise.all([KDATA.core(), KDATA.films('all')]).then(function (r) { var C = r[0], d = {}; C.directors.forEach(function (x) { if (x.hasPage) d[x.id] = [x.name.ja || x.name.en, x.name.en || x.name.ja, x.region ? x.region.code : '']; }); var ord = {}; C.directors.forEach(function (x, i) { ord[x.id] = i; }); fdata = { d: d, f: r[1].filter(function (x) { return x[4] !== null && d[x[3]]; }).sort(function (a, b) { return ord[a[3]] - ord[b[3]] || a[4] - b[4]; }) }; fdata.f.forEach(function (x) { x._k = norm((x[0] || '') + ' ' + (x[1] || '')); }); run(); }).catch(function () {}); }
      return;
    }
    var hits = fdata.f.filter(function (x) { var dc = fdata.d[x[3]]; return (!cc || cc === '*' || dc[2] === cc) && words.every(function (w) { return x._k.indexOf(w) >= 0; }); });
    ffound.textContent = hits.length ? ${JSON.stringify(t.filmsHead)} + ' ' + hits.length + ${JSON.stringify(t.filmsUnit)} : ''; ffound.hidden = !hits.length;
    if (hits.length && !lastN) found.hidden = true; // 監督が0人で映画が見つかったときは「0人」を出さない
    flist.innerHTML = hits.slice(0, MAX).map(function (x) {
      var dn = fdata.d[x[3]], title = LANG === 'ja' ? (x[0] || x[1]) : (x[1] || x[0]);
      return '<li><a href="d/' + x[3] + '/#f' + x[4] + '">' + esc(title) + '</a><span class="sub">' + x[2] + ' · ' + esc(LANG === 'ja' ? dn[0] : dn[1]) + '</span></li>';
    }).join('') + (hits.length > MAX ? '<li class="more">' + ${JSON.stringify(t.filmsMore)} + '</li>' : '');
  }
  input.addEventListener('input', run);
  if (input.value) run();

  // ひとことで出会う：下の一覧から、ひとことと系譜のある監督を一人えらぶ
  var pool = rows.filter(function (r) { return r.hasAttribute('data-l') && r.querySelector('.dline'); }), cur = null;
  var el = function (id) { return document.getElementById(id); };
  function show(answered) { el('meetAnswer').hidden = !answered; el('meetGo').hidden = !answered; el('meetReveal').hidden = answered; }
  function deal() {
    var r; do { r = pool[Math.floor(Math.random() * pool.length)]; } while (r === cur && pool.length > 1);
    cur = r;
    el('meetLine').textContent = r.querySelector('.dline').textContent;
    el('meetName').textContent = r.querySelector('a').textContent;
    el('meetSub').textContent = r.querySelector('.sub').textContent;
    el('meetGo').href = r.querySelector('a').getAttribute('href');
    show(false);
  }
  if (el('meet') && pool.length) { // ひとことは日本語だけなので、この枠は日本語ページにだけある
    el('meet').hidden = false;
    el('meetReveal').addEventListener('click', function () { show(true); el('meetGo').focus(); });
    el('meetNext').addEventListener('click', deal);
    deal();
  }
})();
</script>`;
  return layout({ lang, title: `${SITE} — Kantokuchō`, root, path: '', body, current: 'directors', description: t.homeLead.replace('<br>', ''), tail: tail + quote.tail });
}

export function buildIchigyo(data, out) {
  const idx = index(data);
  const withPages = data.directors.filter(hasPage);
  // 監督ごとに、入っている運動（仲間）
  const movesOf = new Map();
  for (const m of data.movements || []) for (const id of m.members) {
    if (!movesOf.has(id)) movesOf.set(id, []);
    movesOf.get(id).push(m);
  }
  // 監督ごとに、入っている棚（棚の名前と、その棚での作品）
  const shelvesOf = new Map();
  for (const sh of data.shelves || []) for (const row of sh.directors || []) {
    if (!shelvesOf.has(row.id)) shelvesOf.set(row.id, []);
    shelvesOf.get(row.id).push({ sh, films: row.films || [] });
  }
  // 次に会う監督：直接の線でつながっていない人から、同じ仲間・系譜で2つ先・同じ国の同世代を点数にして3人選ぶ
  const nb = new Map();
  const addNb = (a, b) => { if (!nb.has(a)) nb.set(a, new Set()); nb.get(a).add(b); };
  for (const e of data.influences) { addNb(e.from, e.to); addNb(e.to, e.from); }
  const pageIds = new Set(withPages.map((x) => x.id));
  const hash = (str) => { let h = 2166136261; for (const ch of str) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
  const nextOf = new Map();
  for (const d of withPages) {
    const near = nb.get(d.id) || new Set();
    const cand = new Map();
    const bump = (id, pts, why) => {
      if (id === d.id || near.has(id) || !pageIds.has(id)) return;
      const c = cand.get(id) || { id, score: 0, why: null, rank: 9 };
      c.score += pts;
      if (why.rank < c.rank) { c.why = why; c.rank = why.rank; }
      cand.set(id, c);
    };
    for (const m of movesOf.get(d.id) || []) for (const id of m.members) bump(id, 4, { rank: 0, kind: 'move', m });
    for (const b of near) for (const id of nb.get(b) || []) if (pageIds.has(b)) bump(id, 2, { rank: 1, kind: 'via', b });
    for (const { sh } of shelvesOf.get(d.id) || []) for (const row of sh.directors || []) bump(row.id, 2, { rank: 2, kind: 'shelf', sh });
    for (const o of withPages) if (o.country && o.country === d.country && d.born && o.born && Math.abs(o.born - d.born) <= 10) bump(o.id, 1, { rank: 3, kind: 'gen' });
    const first = (x) => (x.films && x.films[0] ? x.films[0].year : null);
    for (const o of withPages) if (o.region === d.region && first(o) && first(d) && Math.abs(first(o) - first(d)) <= 5) bump(o.id, 0.5, { rank: 4, kind: 'era' });
    nextOf.set(d.id, [...cand.values()].sort((x, y) => y.score - x.score || hash(d.id + x.id) - hash(d.id + y.id)).slice(0, 3));
  }
  // 共通のスタイル（全ページが読む）は assets/ のいちばん上に置く
  mkdirSync(join(out, 'assets'), { recursive: true });
  copyFileSync(join(HERE, 'style.css'), join(out, 'assets', 'ichigyo.css'));
  // サイトのアイコン（ブラウザのタブ用の SVG と、スマホのホーム画面用の PNG）
  copyFileSync(join(HERE, 'icon.svg'), join(out, 'assets', 'icon.svg'));
  copyFileSync(join(HERE, 'apple-touch-icon.png'), join(out, 'assets', 'apple-touch-icon.png'));
  copyFileSync(join(HERE, 'og.png'), join(out, 'assets', 'og.png'));
  copyFileSync(join(HERE, 'kancho.js'), join(out, 'assets', 'kancho.js')); // 観帳（全ページが読む） // 共有したときの画像（全ページ共通）
  // 全ページで分けあうデータ（assets/data/。検索・観帳・系譜・同じ年などが読む）
  buildData(data, out);
  // 「ひとことで出会う」に出すのは、影響の線がある監督だけ
  const linked = new Set(data.influences.flatMap((e) => [e.from, e.to]));
  for (const lang of LANGS) {
    const sorted = [...withPages].sort((a, b) => pick(a.name, lang).localeCompare(pick(b.name, lang), lang));
    writePage(out, [lang], homePage(lang, sorted, linked, quoteSection(data, lang)));
    writePage(out, [lang, 'kancho'], kanchoPage(lang));
    for (const d of withPages) writePage(out, [lang, 'd', d.id], directorPage(lang, d, idx, movesOf.get(d.id) || [], nextOf.get(d.id) || [], shelvesOf.get(d.id) || [], d.born ? sorted.filter((o) => o.born === d.born && o.id !== d.id) : []));
  }
  return withPages.length;
}
