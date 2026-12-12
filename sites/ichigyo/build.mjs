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

const GENRES = {
  action: { ja: 'アクション', en: 'Action' },
  horror: { ja: 'ホラー', en: 'Horror' },
  drama: { ja: 'ドラマ', en: 'Drama' },
  history: { ja: '歴史', en: 'History' },
  war: { ja: '戦争', en: 'War' },
  epic: { ja: '叙事詩', en: 'Epic' },
  crime: { ja: '犯罪', en: 'Crime' },
  thriller: { ja: 'スリラー', en: 'Thriller' },
  mystery: { ja: 'ミステリー', en: 'Mystery' },
  comedy: { ja: 'コメディ', en: 'Comedy' },
  satire: { ja: '風刺', en: 'Satire' },
  romance: { ja: 'ロマンス', en: 'Romance' },
  fantasy: { ja: 'ファンタジー', en: 'Fantasy' },
  social: { ja: '社会劇', en: 'Social' },
  scifi: { ja: 'SF', en: 'Sci-Fi' },
};
const genreLabel = (genre, lang) => GENRES[genre]?.[lang] || genre;

const THEMES = {
  love: { ja: '愛', en: 'Love' },
  morality: { ja: '倫理', en: 'Morality' },
  communication: { ja: '会話', en: 'Communication' },
  guilt: { ja: '罪責', en: 'Guilt' },
  revenge: { ja: '復讐', en: 'Revenge' },
  voyeurism: { ja: '覗き見', en: 'Voyeurism' },
  obsession: { ja: '執着', en: 'Obsession' },
  paranoia: { ja: '被害妄想', en: 'Paranoia' },
  identity: { ja: 'アイデンティティ', en: 'Identity' },
  relationship: { ja: '関係', en: 'Relationship' },
  control: { ja: '支配', en: 'Control' },
  'human-nature': { ja: '人間の業', en: 'Human nature' },
  power: { ja: '権力', en: 'Power' },
  honor: { ja: '名誉', en: 'Honor' },
  fate: { ja: '運命', en: 'Fate' },
  death: { ja: '死', en: 'Death' },
  'social-conflict': { ja: '社会的対立', en: 'Social conflict' },
  class: { ja: '階級', en: 'Class' },
  inequality: { ja: '格差', en: 'Inequality' },
  family: { ja: '家族', en: 'Family' },
  marriage: { ja: '結婚', en: 'Marriage' },
  corruption: { ja: '腐敗', en: 'Corruption' },
  surveillance: { ja: '監視', en: 'Surveillance' },
  memory: { ja: '記憶', en: 'Memory' },
  loneliness: { ja: '孤独', en: 'Loneliness' },
  time: { ja: '時間', en: 'Time' },
  desire: { ja: '欲望', en: 'Desire' },
  'missed-connection': { ja: 'すれ違い', en: 'Missed connection' },
  dream: { ja: '夢', en: 'Dream' },
  religion: { ja: '宗教', en: 'Religion' },
  tradition: { ja: '伝統', en: 'Tradition' },
  'everyday-life': { ja: '日常', en: 'Everyday life' },
  'generational-change': { ja: '世代交代', en: 'Generational change' }
};
const themeLabel = (theme, lang) => THEMES[theme]?.[lang] || theme;

const SETTINGS = {
  urban: { ja: '都市', en: 'Urban' },
  rural: { ja: '農村', en: 'Rural' },
  coastal: { ja: '沿岸', en: 'Coastal' },
  historical: { ja: '歴史的', en: 'Historical' },
  dystopian: { ja: 'ディストピア', en: 'Dystopian' },
  'post-apocalyptic': { ja: '終末後', en: 'Post-apocalyptic' },
  'war-torn': { ja: '戦禍', en: 'War-torn' }
};
const settingLabel = (setting, lang) => SETTINGS[setting]?.[lang] || setting;

const ARTISTIC_IDENTITIES = {
  humanism: { ja: '人間主義', en: 'Humanism' },
  existentialism: { ja: '実存主義', en: 'Existentialism' },
  realism: { ja: '現実主義', en: 'Realism' },
  surrealism: { ja: '超現実主義', en: 'Surrealism' },
  minimalism: { ja: 'ミニマリズム・抑制', en: 'Minimalism' },
  expressionism: { ja: '表現主義', en: 'Expressionism' },
  absurdism: { ja: '不条理主義', en: 'Absurdism' },
  poetic: { ja: '詩的映画表現', en: 'Poetic Cinema' },
  'social-critical': { ja: '社会批評', en: 'Social Criticism' },
  formalism: { ja: '映画形式', en: 'Formalism' }
};
const artisticIdentityLabel = (identity, lang) => ARTISTIC_IDENTITIES[identity]?.[lang] || identity;

// 監督のひとことは未記入なら「—」。作品のひとことは任意なので、ないときは何も出さない。
// ひとことは日本語で書くので、英語版でも lang="ja" を付けて出す。
const line = (text, cls = 'line') =>
  text ? `<p class="${cls}" lang="ja">${esc(text)}</p>` : `<p class="${cls} empty">—</p>`;


// 長いリストは折りたたむ（作品は FOLD_FILMS 本より多いとき、線は FOLD_EDGES 本より多いとき）
const FOLD_FILMS = 0, FOLD_EDGES = 0; // 作品と線の一覧は、いつも折りたたむ
const foldOpen = (on, title) => (on ? `<details class="fold" open><summary><h2 class="rule">${title}</h2></summary>` : '');
// side は見出しの右に置くもの（なくてよい）
const foldSection = (title, n, inner, open = false, side = '') => (n > FOLD_EDGES
  ? `<details class="fold"${open ? ' open' : ''}><summary><h2 class="rule">${title}<span class="count">${n}</span>${side}</h2></summary>${inner}</details>`
  : `<section><h2 class="rule">${title}${side}</h2>${inner}</section>`);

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
  // 生まれた年の「同じ年」ページへ。作品のない年は別の年に飛んでしまうので、出さない
  const yearJump = d.born && [...idx.byId.values()].some((o) => (o.films || []).some((f) => f.year === d.born))
    ? `<a class="year-jump" href="${home}year/#${d.born}">${t.peersYear(d.born)}<span aria-hidden="true"> →</span></a>` : '';
  const movesHtml = moves.map((m) => movementGroup(m, { idx, lang, link, home, selfId: d.id })).join('');
  // 系譜の図：本人を真ん中に、左へ影響を受けた監督、右へ影響を与えた監督を2世代ずつ（共作の線は除く）
  const mapHtml = lineageMap(d.id, idx, lang, (id) => `${home}lineage/?graph=1#${id}`);
  // 共作（向きのない線）は「影響を受けた／与えた」に入れず、「共作した監督」にまとめる
  const ins = (idx.incoming.get(d.id) || []).filter((e) => !e.mutual);
  const outs = (idx.outgoing.get(d.id) || []).filter((e) => !e.mutual);
  const mates = [...(idx.incoming.get(d.id) || []), ...(idx.outgoing.get(d.id) || [])].filter((e) => e.mutual);
  const otherName = lang === 'ja' ? d.name.en.toUpperCase() : d.name.ja;
  const genres = (d.genres || []).map((genre) => `<span class="genre-tag">${esc(genreLabel(genre, lang))}</span>`).join('');
  const themes = (d.themes || []).map((theme) => `<span class="theme-tag">${esc(themeLabel(theme, lang))}</span>`).join('');
  const settings = (d.settings || []).map((setting) => `<span class="setting-tag">${esc(settingLabel(setting, lang))}</span>`).join('');
  const artisticIdentities = (d.artistic_identities || []).map((identity) => `<span class="artistic-identity-tag">${esc(artisticIdentityLabel(identity, lang))}</span>`).join('');
  const representative = films.filter((f) => f.representative).slice(0, 5);

  const representativeHtml = representative.length ? `<div class="profile-essential"><span class="profile-label">${esc(lang === 'ja' ? '代表作' : 'Essential films')}</span><div class="profile-representative-list">${representative.map((f) => `<a href="#f${films.indexOf(f)}">${esc(lang === 'ja' ? f.title.ja || f.title.en : f.title.en || f.title.ja)}</a>`).join('')}</div></div>` : '';
  const awardsHtml = d._awards ? `<div class="profile-detail"><span class="profile-label">${esc(t.topPrizes)}</span><ul class="profile-awards">${d._awards.map((a) => `<li><a class="award" href="${home}awards/#${a.festival}">${esc(awardLabel(a, lang))}</a><span>${a.year}</span><span>${esc(lang === 'ja' ? a.film.ja : a.film.en)}</span></li>`).join('')}</ul></div>` : '';
  const achievementsHtml = (representativeHtml || awardsHtml) ? `<div class="profile-detail profile-achievements">${representativeHtml}${awardsHtml}</div>` : '';
  const tagsHtml = (genres || themes || settings || artisticIdentities) ? `<div class="profile-detail profile-style">
    ${genres ? `<div class="profile-tag-group"><span class="profile-label">${esc(lang === 'ja' ? 'ジャンル' : 'Genres')}</span><div class="profile-tags profile-genres">${genres}</div></div>` : ''}
    ${themes ? `<div class="profile-tag-group"><span class="profile-label">${esc(lang === 'ja' ? 'テーマ' : 'Themes')}</span><div class="profile-tags profile-themes">${themes}</div></div>` : ''}
    ${settings ? `<div class="profile-tag-group"><span class="profile-label">${esc(lang === 'ja' ? '世界観' : 'Setting')}</span><div class="profile-tags profile-themes">${settings}</div></div>` : ''}
    ${artisticIdentities ? `<div class="profile-tag-group"><span class="profile-label">${esc(lang === 'ja' ? '表現上の個性' : 'Artistic identity')}</span><div class="profile-tags profile-themes">${artisticIdentities}</div></div>` : ''}
  </div>` : '';
  const shelvesHtml = shelves.length ? `<div class="profile-detail"><span class="profile-label">${esc(t.onShelves)}</span><div class="profile-shelves">${shelves.map(({ sh, films: fs }) => `<a href="${home}shelves/#${sh.id}"><span>${esc(sh.name[lang])}</span>${fs[0] ? `<small>${esc(lang === 'ja' ? `『${fs[0].ja}』` : fs[0].en)}</small>` : ''}</a>`).join('')}</div></div>` : '';

  const filmographyHtml = byDecade(films).map((g) => `
<section class="filmography-era">
  <h4 class="filmography-label">${g.label}</h4>
  ${g.items.map((f) => {
    const [mainT, subT, subLang] = lang === 'ja' ? [f.title.ja || f.title.en, f.title.en, 'en'] : [f.title.en || f.title.ja, f.title.ja, 'ja'];
    const sub = subT && subT !== mainT ? `<span class="orig" lang="${subLang}">${esc(subT)}</span>` : '';
    return `<article class="film" id="f${films.indexOf(f)}">
    <a class="year" href="../../year/#${f.year}" title="${t.sameYear}">${f.year}</a>
    <div><p class="title${f.line ? '' : ' solo'}">${esc(mainT)}${sub}${f.co_directors ? `<span class="co">${t.coDirected} ${f.co_directors.map(esc).join(t.listSep)}</span>` : ''}${(f._awards || []).map((a) => `<a class="award" href="${home}awards/#${a.festival}">${esc(awardLabel(a, lang))}</a>`).join('')}${kanBtn(d, f.year, f.title.ja, f.title.en)}</p>${f.line ? line(f.line) : ''}</div>
  </article>`;
  }).join('\n  ')}
</section>`).join('');

  const nextHtml = next.length ? `<ul class="next-recommendations">${next.map((c) => {
    const o = idx.byId.get(c.id);
    const why = c.why.kind === 'move' ? t.nextMove(esc(c.why.m.name[lang])) : c.why.kind === 'via' ? t.nextVia(esc(pick(idx.byId.get(c.why.b).name, lang))) : c.why.kind === 'shelf' ? t.nextShelf(esc(c.why.sh.name[lang])) : c.why.kind === 'era' ? t.nextEra : t.nextGen;
    const category = c.why.kind === 'via' ? 'Direct connection' : c.why.kind === 'move' || c.why.kind === 'shelf' || c.why.kind === 'era' ? 'Stylistic connection' : 'Unexpected discovery';
    return `<li><a href="${home}d/${o.id}/"><span class="next-category">${esc(category)}</span><strong>${esc(pick(o.name, lang))}</strong><span class="why-detail">${esc(why)}</span>${o.line ? `<span class="nl" lang="ja">${esc(o.line)}</span>` : ''}</a></li>`;
  }).join('')}</ul>` : '';

  const body = `
<section class="hero">
  <h2 class="director-profile-title">${esc(t.profileTitle)}</h2>
  <p class="en"${lang === 'en' ? ' lang="ja"' : ''}>${esc(otherName)}</p>
  <div class="kan-dir-row"><h1>${esc(pick(d.name, lang))}</h1><button type="button" class="kan-dir" data-d="${esc(d.id)}" data-dja="${esc(d.name.ja || d.name.en)}" data-den="${esc(d.name.en || d.name.ja)}" aria-pressed="false" hidden>＋</button></div>
  <p class="meta"><span>${years(d)}</span><span>${esc(d._country[lang])}</span>${written ? `<span>${t.linesCount(written)}</span>` : ''}${isUnverified(d) ? `<span class="unverified" title="${esc(t.unverifiedNote)}">${t.unverified}</span>` : ''}${d.partial ? `<span class="partial">${t.partialNote}</span>` : ''}</p>
  ${line(d.line, 'director-line')}
  <div class="profile-facts">${tagsHtml}${achievementsHtml}${shelvesHtml}</div>
</section>
<section class="deeper-exploration">
  <h2 class="deeper-title">${esc(t.deeperTitle)}</h2>
  <div class="cinema-cards">
    <details class="cinema-card cinema-card-work">
      <summary><span class="cinema-card-text"><strong>${esc(t.careerTitle)}</strong><span>${esc(t.workLead)} · ${esc(t.worksCount(films.length))}</span></span></summary>
      <div class="cinema-card-body cinema-work-body">
        ${filmographyHtml}
      </div>
    </details>
    <details class="cinema-card">
      <summary><span class="cinema-card-text"><strong>${esc(t.lineageTitle)}</strong><span>${esc(t.lineageCardLead)}</span></span></summary>
      <div class="cinema-card-body">
        ${mapHtml ? `<div class="cinema-map">${mapHtml}</div>` : ''}
        ${mapHtml ? `<a class="lineage-open" href="${home}lineage/?graph=1#${d.id}">${esc(t.lineageOpen)}</a>` : ''}
        ${!mapHtml ? `<p class="no-lineage">${t.noLineage}</p>` : ''}
      </div>
    </details>
    <details class="cinema-card">
      <summary><span class="cinema-card-text"><strong>${esc(t.eraTitle)}</strong><span>${esc(t.eraLead)}</span></span></summary>
      <div class="cinema-card-body">
        ${movesHtml}
      </div>
    </details>
    <details class="cinema-card">
      <summary><span class="cinema-card-text"><strong>${esc(t.peersTitle(d.born))}</strong><span>${esc(lang === 'ja' ? '同じ年に生まれた監督' : 'Directors born in the same year')}</span></span></summary>
      <div class="cinema-card-body">
        ${peers.length ? peersChart() : yearJump && `<p>${yearJump}</p>`}
      </div>
    </details>
  </div>
  <h3 class="deep-step">${esc(t.nextWhere)}</h3>
  <p class="next-lead">${esc(lang === 'ja' ? `『${pick(d.name, lang)}』から、次に進む道を選びます。` : `Choose where to go next from ${pick(d.name, lang)}.`)}</p>
  ${nextHtml}
</section>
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
  var cinemaMap = document.querySelector('.cinema-map');
  var lineageOpen = document.querySelector('.lineage-open');
  if (cinemaMap && lineageOpen) cinemaMap.addEventListener('click', function (ev) {
    if (ev.target.closest && ev.target.closest('a')) return;
    window.location.href = lineageOpen.getAttribute('href');
  });
})();
</script>`,
  });
}

// 監督ページの小さい系譜図（ビルド時に SVG にする）。列は -2, -1, 0（本人）, +1, +2
const MAP_MAX = 3; // 1列に並べる人数。4人目からは「ほかN人」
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
    // 「ほかN人」は、このページの監督の系譜ページへ（全員をたどれる）
    if (c.more) nodes += `<a href="${link(id)}"><text class="more" x="${c.x + W / 2}" y="${c.moreY}">${t.mapMore(c.more)}</text></a>`;
  }
  const heads = [[-1, t.mapIn], [1, t.mapOut]].map(([g, label]) => {
    const c = cols.find((x) => x[0] === g);
    return c ? `<text class="head" x="${c[1].x + W / 2}" y="10">${label}</text>` : '';
  }).join('');
  return `<div class="lmap"><svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="group" aria-label="${t.mapTitle}">${heads}<g class="links">${lines}</g>${nodes}</svg></div>`;
}

// 名画座の枠（観帳に置く。中身は assets/kancho.js が描く）
const meigaza = (t) => `<section class="kan-pick" id="kanPickSec">
<div class="ticket">
  <div class="tk-main"><h2 class="kp-h">${t.kanPick}</h2><button type="button" id="kanPick" class="kan-btn kan-pick-btn" data-again="${esc(t.kanPickAgain)}">${t.kanPickBtn}</button><p class="kp-lead">${t.kanPickShort}</p><p class="kp-empty">${t.kanPickEmpty}</p><details class="kp-how"><summary>${t.kanPickHow}</summary><p>${t.kanPickAbout}</p></details></div>
  <div class="tk-stub"><span class="tk-admit">${t.kanAdmit}</span></div>
</div>
<div class="kan-week" id="kanWeek" aria-live="polite" hidden></div></section>`;

function kanchoPage(lang) {
  const t = T[lang];
  const body = `
<section class="hero kan-hero">
  <h1>${t.kanTitle}</h1>
  <p class="kan-lead">${t.kanLead}</p>
</section>
<p class="kan-import" id="kanImport" hidden></p>
${meigaza(t)}
<details class="fold kan-roots-sec"><summary><h2 class="rule">${t.kanRoots}<span class="count" id="kanRootsN"></span></h2></summary><ul class="kan-roots" id="kanRoots" data-line="${esc(t.kanRootsLine('{name}', '{n}', '{all}'))}"></ul><p class="kan-empty" id="kanRootsHint">${t.kanRootsHint}</p></details>
<details class="fold kan-fold" id="kanDirBox" open><summary><h2 class="rule">${t.kanDirs}<span class="count" id="kanDirN"></span></h2></summary><ul class="kan-list kan-dirs" id="kanDirs"></ul><p class="kan-empty" id="kanDirEmpty" hidden>${t.kanDirEmpty}</p></details>
<details class="fold kan-fold" id="kanWantBox" open><summary><h2 class="rule">${t.kanWant}<span class="count" id="kanWantN"></span></h2></summary><ul class="kan-list" id="kanWant"></ul><p class="kan-empty" id="kanWantEmpty" hidden>${t.kanEmpty}</p></details>
<details class="fold kan-fold" id="kanSeenBox"><summary><h2 class="rule">${t.kanSeen}<span class="count" id="kanSeenN"></span></h2></summary><ul class="kan-list" id="kanSeen"></ul></details>
<section class="kan-tools"><p class="kan-note">${t.kanNote}</p><button type="button" id="kanExport" class="kan-btn">${t.kanExport}</button><span id="kanExportMsg" class="kan-msg" aria-live="polite"></span></section>`;
  return layout({ lang, title: `${t.kanTitle}｜${SITE}`, root: '../../', path: 'kancho/', body, current: 'kancho', description: t.kanLead });
}

function homePage(lang, directors, quote) {
  const t = T[lang];
  const root = '../';
  // 監督は全員を名前順に1つのリストで持つ。最初の画面は一行の言葉と検索の欄だけ。欄に触れると地域のボタンが出て、ボタンか検索で監督を出す
  const body = `
<section class="home-first">
  <img class="home-seal" src="${root}assets/icon.svg" alt="" width="56" height="56">
  <h1>${t.tagline}</h1>
  <p class="home-lead">${t.homeLead}</p>
  <div class="find">
    <label for="find" class="sr">${t.homeFindLabel}</label>
    <input id="find" type="search" placeholder="${t.homeFindPlaceholder}" autocomplete="off">
  </div>
  <div class="cchips" id="regions" role="group" aria-label="${t.byRegion}" hidden>${regionChips(directors, (d) => d._region, lang, t.allDirectors)}</div>
  <p class="found" id="found" hidden></p>
  <ul class="names" id="list">${directors.map((d) => {
    const representative = (d.films || []).filter((f) => f.representative).slice(0, 5).map((f) => esc(pick(f.title, lang)));
    const genres = (d.genres || []).map((genre) => `<span class="genre-tag">${esc(genreLabel(genre, lang))}</span>`).join('');
    const themes = (d.themes || []).map((theme) => `<span class="theme-tag">${esc(themeLabel(theme, lang))}</span>`).join('');
    const settings = (d.settings || []).map((setting) => `<span class="setting-tag">${esc(settingLabel(setting, lang))}</span>`).join('');
    const artisticIdentities = (d.artistic_identities || []).map((identity) => `<span class="artistic-identity-tag">${esc(artisticIdentityLabel(identity, lang))}</span>`).join('');
    const searchable = [
      ...(d.genres || []).map((x) => genreLabel(x, lang)),
      ...(d.themes || []).map((x) => themeLabel(x, lang)),
      ...(d.settings || []).map((x) => settingLabel(x, lang)),
      ...(d.artistic_identities || []).map((x) => artisticIdentityLabel(x, lang))
    ];
    return `<li hidden data-c="${d.region}" data-find="${esc([d.name.ja, d.name.en, d._country?.ja, d._country?.en, ...searchable].filter(Boolean).join(' '))}"><a href="d/${d.id}/">${esc(pick(d.name, lang))}</a><span class="sub">${[years(d), esc(d._country[lang])].filter(Boolean).join(' · ')}</span>${genres ? `<span class="director-genres"><span class="lbl">${lang === 'ja' ? 'ジャンル' : 'Genres'}</span>${genres}</span>` : ''}${themes ? `<span class="director-themes"><span class="lbl">${lang === 'ja' ? 'テーマ' : 'Themes'}</span>${themes}</span>` : ''}${settings ? `<span class="director-settings"><span class="lbl">${lang === 'ja' ? '世界観' : 'Setting'}</span>${settings}</span>` : ''}${artisticIdentities ? `<span class="director-artistic-identities"><span class="lbl">${lang === 'ja' ? '表現上の個性' : 'Artistic identity'}</span>${artisticIdentities}</span>` : ''}${representative.length ? `<span class="essential"><span class="lbl">${lang === 'ja' ? '代表作' : 'Essential'}</span>${representative.join(lang === 'ja' ? ' / ' : ' / ')}</span>` : ''}${d.line ? `<span class="dline" lang="ja">${esc(d.line)}</span>` : ''}</li>`;
  }).join('')}</ul>
  <p class="found" id="ffound" hidden></p>
  <ul class="names films-found" id="flist"></ul>
</section>
<div class="home-rest">
${quote.html}
<h2 class="doors-h" id="doorsH">${t.doorsLabel}</h2>
<nav class="doors" aria-labelledby="doorsH">${t.doors.map((d) => `<a class="door" href="${d.href}">${lang === 'en' ? `<span class="door-kanji" lang="ja" aria-hidden="true">${d.mark}</span>` : ''}<span class="door-t">${d.title}</span><span class="door-d">${d.desc}</span></a>`).join('')}</nav>
<a class="to-compare to-lineage" href="lineage/">
  <svg viewBox="0 0 240 132" aria-hidden="true">
    <path d="M36 30C78 30 78 62 120 62M36 94C78 94 78 62 120 62M120 62C162 62 162 30 204 30M120 62C162 62 162 94 204 94"/>
    <circle cx="36" cy="30" r="8"/><circle cx="36" cy="94" r="8"/><circle cx="204" cy="30" r="8"/><circle cx="204" cy="94" r="8"/>
    <circle class="root" cx="120" cy="62" r="16"/>
    <text class="rt" x="120" y="98" text-anchor="middle">${t.homeLineage.me}</text>
    <text x="36" y="122" text-anchor="middle">${t.homeLineage.from}</text><text x="204" y="122" text-anchor="middle">${t.homeLineage.to}</text>
  </svg>
  <span class="tc-body"><span class="tc-t">${t.homeLineage.t}</span><span class="tc-d">${t.homeLineage.desc}</span><span class="tc-go">${t.homeLineage.go} <span aria-hidden="true">→</span></span></span>
</a>
</div>`;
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
  // 地域のボタンは、検索の欄に触れたら出す（出したあとは隠さない）
  var regions = document.getElementById('regions');
  function showRegions() { regions.hidden = false; }
  var tagQuery = new URLSearchParams(location.search).get('q');
  if (tagQuery) input.value = tagQuery;
  input.addEventListener('focus', showRegions);
  input.addEventListener('input', run);
  if (input.value || document.activeElement === input) showRegions();
  if (input.value) run();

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
  for (const lang of LANGS) {
    const sorted = [...withPages].sort((a, b) => pick(a.name, lang).localeCompare(pick(b.name, lang), lang));
    writePage(out, [lang], homePage(lang, sorted, quoteSection(data, lang)));
    writePage(out, [lang, 'kancho'], kanchoPage(lang));
    for (const d of withPages) writePage(out, [lang, 'd', d.id], directorPage(lang, d, idx, movesOf.get(d.id) || [], nextOf.get(d.id) || [], shelvesOf.get(d.id) || [], d.born ? sorted.filter((o) => o.born === d.born && o.id !== d.id) : []));
  }
  return withPages.length;
}
