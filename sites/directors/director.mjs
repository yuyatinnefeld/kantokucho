// 監督ページ（/<lang>/d/<id>/）：カードごとの関数を組み立てる
import { join } from 'node:path';
import { layout, SITE } from '../layout.mjs';
import { kanBtn } from '../common.mjs';
import { T, pick } from '../i18n.mjs';
import { esc, years, byDecade, hasPage, isUnverified, awardLabel, dirLine, lineLang } from '../../scripts/lib.mjs';
import { position, positionText } from '../artistic.mjs';
import { ARTISTIC_IDENTITY_DESCRIPTIONS, PHOTOS, TAGDATA, artisticIdentityLabel, formLabel, genreLabel, line, settingLabel, themeLabel } from './labels.mjs';

const composerLabel = (id, lang) => TAGDATA.composers[id]?.[lang] || id;

const studioLabel = (id, lang) => TAGDATA.studios[id]?.name?.[lang] || id;

// DEEPER EXPLORATION のカードのアイコン（線だけ。色は style.css の --accent）
const CARD_ICONS = {
  // 作品：重なる2つの円（リールの抽象）
  work: '<path class="f" d="M9.8 4.2C13.4 3.6 15.6 7.2 14.7 10.6C14 14 10.8 16.2 7.6 15.3C4.4 14.4 3 11 4.2 7.8C5.2 5.6 7.4 4.6 10.4 4.9"/><path class="f" d="M15.6 9.6C18.8 9.8 20.4 12.6 19.7 15.4C19 18.2 16.2 19.6 13.6 18.9C10.8 18.2 9.8 15.6 10.4 13.2C11 11 12.6 9.6 14.6 9.2"/>',
  // 作家性：ゆるやかな葉のような形と、ひとすじの流れ
  style: '<path class="f" d="M12 3.5c4.3.9 7 4.2 6.6 8.6S14.7 20 10.6 19.3 4.2 15.5 5.2 11.2 8.4 4 12 3.5z"/><path d="M8.6 12.6c1.7-1.8 3.6-1.8 5.4-.2"/>',
  // 作曲家・制作会社：2つの音符
  crew: '<path d="M9.5 17.5V6.2l8.5-2v11.3"/><path class="f" d="M7.2 20c-1.6 0-2.6-.9-2.6-2s1-2 2.6-2 2.3.8 2.3 2-.9 2-2.3 2z"/><path class="f" d="M15.7 17.6c-1.6 0-2.6-.9-2.6-2s1-2 2.6-2 2.3.8 2.3 2-.9 2-2.3 2z"/>',
  // 系譜：2本の線が1つに合わさる（手書きふうの3つの点）
  lineage: '<path d="M6 6.4c.3 3.9 2.5 5.6 6 6.4 3.5.8 5.5 2.3 5.8 5.2"/><path d="M18 6.4c-.3 3.9-2.5 5.6-6 6.4"/><circle class="f" cx="6" cy="5" r="2.1"/><circle class="f" cx="18" cy="5" r="2.1"/><circle class="f" cx="17.8" cy="19" r="2.1"/>',
  // 同じ仲間：重なり合う3つの円
  era: '<path class="f" d="M9.6 4.4C12.6 4 14.2 7.2 13.6 9.8C13 12.6 10.6 14.6 8 14C5.2 13.4 3.8 10.6 4.4 8.2C5 5.8 7 4.4 10.2 4.8"/><path class="f" d="M15.8 4.2C18.8 4.6 20 7.6 19.4 10C18.8 12.6 16.4 14.6 13.8 14.2C11.2 13.8 10 11.2 10.6 8.6C11.2 6 13 4.4 15.6 4.7"/><path class="f" d="M12.6 10.2C15.4 10.4 16.8 13 16.4 15.6C16 18.2 13.8 20 11.4 19.5C8.8 19 7.2 16.8 7.8 14.4C8.4 12 10 10.4 12.8 10.7"/>',
  // その年の世界：中心から広がる波紋
  world: '<path class="f" d="M12.1 9.7C13.4 9.6 14.4 10.7 14.3 12C14.2 13.3 13.1 14.3 11.9 14.3C10.7 14.2 9.7 13.1 9.8 11.9C9.9 10.7 10.9 9.7 12.1 9.7"/><path class="f" opacity=".65" d="M12.3 5.8C15.6 5.7 18.3 8.5 18.1 11.9C17.9 15.3 15.3 18.1 11.8 18C8.5 17.9 5.8 15.2 5.9 11.8C6 8.5 8.9 5.9 12.3 5.8"/><path class="f" opacity=".35" d="M12.4 2.5C17.4 2.3 21.7 6.7 21.5 11.8C21.3 17 17 21.7 11.7 21.5C6.7 21.3 2.4 17 2.5 11.9C2.6 6.9 7.2 2.7 12.4 2.5"/>',
};

const cardIcon = (name) => `<svg class="cinema-card-icon" viewBox="0 0 24 24" aria-hidden="true">${CARD_ICONS[name]}</svg>`;

// 「さらに深く」の1ブロック：左に小さな見出しとアイコン、右に題・一行・ひと目で分かる中身（preview）。くわしい中身（more）は「すべて見る」で開く
// 手書きふうのアイコン（CARD_ICONS）の名前。仲間は 'era'、時代は 'world' を、これまでどおり使う
const ICON_OF = { work: 'work', style: 'style', crew: 'crew', move: 'era', era: 'world', lineage: 'lineage' };

const deepBlock = ({ t, icon, title, lead = '', preview = '', more = '', moreLabel, bodyClass = '' }) => `<section class="deep-block">
  <div class="deep-lab">${cardIcon(ICON_OF[icon])}<span>${esc(t.deepLab[icon])}</span></div>
  <div class="deep-main"><h4 class="deep-t">${esc(title)}</h4>${lead ? `<p class="deep-lead">${lead}</p>` : ''}${preview}${more ? `<details class="deep-more"><summary>${esc(moreLabel || t.deepAll)}</summary><div class="${bodyClass}">${more}</div></details>` : ''}</div>
</section>`;

// 作品名は、その言語の題名を先に、なければもう一方
const filmTitle = (f, lang) => (lang === 'ja' ? f.title.ja || f.title.en : f.title.en || f.title.ja);

// タグの並べ方（日本語は「・」、英語は「, 」）
const tagJoin = (lang) => (lang === 'ja' ? '・' : ', ');

// この監督の作品の舞台になった都市（作品の places）。作品の多い都市から
function placeCities(films) {
  const m = new Map();
  for (const f of films || []) for (const p of f._places || []) m.set(p.id, { p, n: (m.get(p.id)?.n || 0) + 1 });
  return [...m.values()].sort((a, b) => b.n - a.n).map((x) => x.p);
}
const placeGo = (cities, home) => (cities.length ? `${home}map/${cities[0].country.toLowerCase()}/#map:${cities[0].id}` : `${home}map/`);
const placeLink = (p, lang, home, t) => `<a class="place-tag" href="${home}map/${p.country.toLowerCase()}/#map:${p.id}" title="${esc(t.placeTagTitle(pick(p, lang)))}">${esc(pick(p, lang))}</a>`;

// ヒーローの舞台：テーマの一文の下に、舞台の都市のタグ（舞台のページの、その国の都市へ）。作品に舞台がある監督だけ
function placeHero({ lang, t, d, home }) {
  const cities = placeCities(d.films);
  return cities.length ? `<p class="hero-places"><span class="deep-places-l">${esc(t.placesOnDirector)}</span>${cities.map((p) => placeLink(p, lang, home, t)).join('')}<a class="deep-places-go" href="${placeGo(cities, home)}">${esc(t.placesFind)}</a></p>` : '';
}

// ヒーローの一文：テーマを並べる
function themeSentence({ lang, t, d, home }) {
  const themes = (d.themes || []).map((theme) => {
    const label = themeLabel(theme, lang);
    const text = lang === 'en' ? label.charAt(0).toLowerCase() + label.slice(1) : label;
    return esc(text);
  });
  const list = lang === 'ja' ? themes.join('、')
    : themes.length > 2 ? `${themes.slice(0, -1).join(', ')}, and ${themes[themes.length - 1]}`
      : themes.join(' and ');
  return list ? `<p class="director-theme-sentence" lang="${lang}">${t.themeSentence(list)}</p>` : '';
}

// PROFILE：生没・ジャンル・最高賞を、ラベルと値の同じ形の行にそろえる
function profileFacts({ lang, t, d, home, films }) {
  const representative = films.filter((f) => f.representative).slice(0, 3);
  const genres = (d.genres || []).map((genre) => `<a class="genre-tag" href="${home}genres/#${genre}">${esc(genreLabel(genre, lang))}</a>`).join('');
  const forms = (d.forms || []).map((form) => `<a class="genre-tag" href="${home}forms/#${form}">${esc(formLabel(form, lang))}</a>`).join('');
  const age = Number.isInteger(d.born) ? (d.died || new Date().getFullYear()) - d.born : null;
  const meta = `<div class="profile-detail profile-metadata">
    <span class="profile-label">${esc(t.lblBorn)}</span>
    <div class="profile-meta-primary">
      <span class="profile-meta-value">${esc(d._country[lang])}</span>
      <span class="profile-meta-separator" aria-hidden="true">·</span>
      <span class="profile-meta-value">${esc(years(d))}</span>
      ${age == null ? '' : `<span class="profile-meta-separator" aria-hidden="true">·</span><span class="profile-meta-age">${t.ageAbout(age)}${d.died ? '†' : ''}</span>`}
    </div>
  </div>`;
  const awardRow = (a) => `<li><a class="award" href="${home}awards/#${a.festival}">${esc(awardLabel(a, lang))}</a><span>${a.year}</span><span>${esc(lang === 'ja' ? a.film.ja : a.film.en)}</span></li>`;
  const awards = d._awards?.length ? `<div class="profile-awards-block"><span class="profile-label">${esc(t.topPrizes)}</span><ul class="profile-awards">${d._awards.map(awardRow).join('')}</ul></div>` : '';
  const essentials = representative.length ? `<div class="profile-essential"><span class="profile-label">${esc(t.lblEssential)}</span><div class="profile-representative-list">${representative.map((f) => `<a href="#f${films.indexOf(f)}">${esc(filmTitle(f, lang))}</a>`).join('')}</div></div>` : '';
  // 見えるのは、生没・ジャンル・形式・代表作・最高賞（作曲家・制作会社は「さらに深くたどる」の中のカード）
  const formRow = forms ? `<div><span class="profile-label">${esc(t.lblForm)}</span><div class="profile-tags profile-genres">${forms}</div></div>` : '';
  const genreBlock = (genres || formRow || essentials || awards) ? `<div class="profile-detail profile-genre-detail">
    ${genres ? `<div><span class="profile-label">${esc(t.lblGenre)}</span><div class="profile-tags profile-genres">${genres}</div></div>` : ''}
    ${formRow}
    ${essentials}
    ${awards}
  </div>` : '';
  const story = (d.story || []).map((s) => `<section><h3>${esc(pick(s.heading, lang))}</h3><p>${esc(pick(s.body, lang))} <a class="story-src" href="${esc(s.source)}" rel="noopener">${esc(t.lblSource)}</a></p></section>`).join('');
  return `<div class="profile-facts">${meta}${genreBlock}</div>${story ? `<div class="dir-story">${story}</div>` : ''}`;
}

// 作曲家・制作会社：「さらに深くたどる」の中のカード（なければ出さない）
function crewCard({ lang, t, d, home }) {
  const composers = (d.composers || []).map((id) => `<a class="genre-tag" href="${home}search/#m=${id}">${esc(composerLabel(id, lang))}</a>`).join('');
  // studios は、いちばん多く組んだ会社を先頭に書く。2社以上のときは、先頭に「主」を添える
  const studios = (d.studios || []).map((id, k) => `<a class="genre-tag" href="${home}studios/#${id}">${esc(studioLabel(id, lang))}${k === 0 && d.studios.length > 1 ? `<span class="tag-main">${esc(t.studioMain)}</span>` : ''}</a>`).join('');
  if (!composers && !studios) return '';
  const row = (label, v) => v ? `<div class="profile-tag-group"><span class="profile-label">${esc(label)}</span><div class="profile-tags profile-genres">${v}</div></div>` : '';
  return deepBlock({ t, icon: 'crew', title: t.crewTitle, lead: esc(t.crewLead), preview: `<div class="crew-body">${row(t.lblComposer, composers)}${row(t.lblStudio, studios)}</div>` });
}

// 作品：代表作と年代ごとの作品リスト
function workCard({ lang, t, d, home, films, idx, link }) {
  const nameOf = (id) => pick(idx.byId.get(id).name, lang);
  const written = films.filter((f) => f.line).length;
  const meta = (written || isUnverified(d)) ? `<p class="meta">${written ? `<span>${t.linesCount(written)}</span>` : ''}${isUnverified(d) ? `<span class="unverified" title="${esc(t.unverifiedNote)}">${t.unverified}</span>` : ''}</p>` : '';
  const filmRow = (f) => {
    const [mainT, subT, subLang] = lang === 'ja' ? [f.title.ja || f.title.en, f.title.en, 'en'] : [f.title.en || f.title.ja, f.title.ja, 'ja'];
    const sub = subT && subT !== mainT ? `<span class="orig" lang="${subLang}">${esc(subT)}</span>` : '';
    return `<article class="film" id="f${films.indexOf(f)}">
    <a class="year" href="../../year/#${f.year}" title="${t.sameYear}">${f.year}</a>
    <div><p class="title${f.line ? '' : ' solo'}">${esc(mainT)}${sub}${f.co_directors ? `<span class="co">${t.coDirected} ${f.co_directors.map(esc).join(t.listSep)}</span>` : ''}${f.exec ? `<span class="co">${t.execBy}${f.exec.map((id) => `<a href="${link(id)}">${esc(nameOf(id))}</a>`).join(t.listSep)}</span>` : ''}${(f._awards || []).map((a) => `<a class="award" href="${home}awards/#${a.festival}">${esc(awardLabel(a, lang))}</a>`).join('')}${(f._places || []).map((p) => `<a class="place-tag" href="${home}map/${p.country.toLowerCase()}/#map:${p.id}" title="${esc(t.placeTagTitle(pick(p, lang)))}">${esc(pick(p, lang))}</a>`).join('')}${kanBtn(d, f.year, f.title.ja, f.title.en)}</p>${f.line ? line(f.line) : ''}</div>
  </article>`;
  };
  const filmography = byDecade(films).map((g) => `
<section class="filmography-era">
  <h4 class="filmography-label">${g.label}</h4>
  ${g.items.map(filmRow).join('\n  ')}
</section>`).join('');
  const execs = (d._execs || []).map(({ director, film }) => {
    const [mainT] = lang === 'ja' ? [film.title.ja || film.title.en] : [film.title.en || film.title.ja];
    return `<article class="film"><a class="year" href="../../year/#${film.year}" title="${t.sameYear}">${film.year}</a><div><p class="title solo">${esc(mainT)}<span class="co">${t.execDirector}<a href="${link(director.id)}">${esc(pick(director.name, lang))}</a></span></p></div></article>`;
  }).join('');
  const execSection = execs ? `
<section class="filmography-era">
  <h4 class="filmography-label">${esc(t.execTitle)}</h4>
  ${execs}
</section>` : '';
  const shown = [...films.filter((f) => f.representative), ...films.filter((f) => !f.representative && f.line), ...films.filter((f) => !f.representative && !f.line)].slice(0, 3);
  const preview = shown.length ? `<p class="deep-films">${shown.map((f) => `<span>${esc(filmTitle(f, lang))} ${f.year}</span>`).join('')}</p>` : '';
  // 舞台：この監督の作品の舞台になった都市。押すと、舞台のページの、その国の都市へ
  const cities = placeCities(films);
  const placeRow = cities.length
    ? `<p class="deep-places"><span class="deep-places-l">${esc(t.placesOnDirector)}</span>${cities.map((p) => placeLink(p, lang, home, t)).join('')}<a class="deep-places-go" href="${placeGo(cities, home)}">${esc(t.placesFind)}</a></p>`
    : '';
  return deepBlock({ t, icon: 'work', title: t.careerTitle, lead: `${esc(t.workLead)} · ${esc(t.worksCount(films.length))}${d.partial ? ` · ${esc(t.partialNote)}` : ''}`, preview: preview + placeRow,
    more: `${placeRow ? '' : `<p class="deep-places"><a class="deep-places-go" href="${placeGo(cities, home)}">${esc(t.placesFind)}</a></p>`}${meta}
        <details class="work-scope"><summary><span>${esc(t.workScopeShort)}</span><i class="work-scope-q" role="img" aria-label="${esc(t.workScopeAbout)}">?</i></summary><p>${esc(t.workScope)}</p></details>
        ${filmography}${execSection}`, bodyClass: 'cinema-work-body' });
}

// 表現上の個性ごとの監督の数（全体で1回だけ数える）。total は、個性を1つ以上持つ監督の数
function identityCounts(idx) {
  if (idx._idCounts) return idx._idCounts;
  const m = new Map(); let total = 0;
  for (const o of idx.byId.values()) {
    const ids = o.artistic_identities || [];
    if (!ids.length) continue;
    total++;
    for (const id of new Set(ids)) m.set(id, (m.get(id) || 0) + 1);
  }
  m.total = total;
  return (idx._idCounts = m);
}

// 作風と棚：立ち位置（見出し）・運動の核との比べ方・世界観・棚。表現上の個性の説明は、チップを押したときだけ出す
function styleCard({ lang, t, d, idx, home, shelves }) {
  const mine = d.artistic_identities || [];
  const label = {
    identities: (ids) => ids.map((id) => artisticIdentityLabel(id, lang)).join(t.artistic.sep),
    movement: (m) => pick(m.name, lang),
  };
  const pos = position(d, idx.movements);
  const core = pos?.movement?.artistic_identities || [];
  // 表現上の個性を持つ監督の数（珍しさを添える）。いちばん珍しい個性の説明は、最初から開いておく
  const counts = identityCounts(idx);
  const lead = [...mine].sort((a, b) => (counts.get(a) || 1) - (counts.get(b) || 1))[0];
  // 表現上の個性のチップ。押すと説明が開く（JS が使えないときは主義のページへ移る）
  const idChip = (identity, cls) => `<a class="id-chip ${cls}" href="${home}identity/#${identity}" aria-expanded="${identity === lead ? 'true' : 'false'}" data-n="${esc(t.idCountLong(counts.get(identity) || 1, counts.total))}" data-name="${esc(artisticIdentityLabel(identity, lang))}" data-go="${esc(t.idLink(artisticIdentityLabel(identity, lang)))}" data-desc="${esc(ARTISTIC_IDENTITY_DESCRIPTIONS[identity].focus[lang])}">${esc(artisticIdentityLabel(identity, lang))}<small class="id-n">${esc(t.idCount(counts.get(identity) || 1))}</small></a>`;
  let head = '', identities = '';
  if (pos) {
    // 運動の名前は、文の中でリンクにする
    let sentence = esc(positionText(pos, t.artistic, label));
    if (pos.movement) {
      const mname = esc(pick(pos.movement.name, lang));
      sentence = sentence.replace(mname, `<a class="id-move" href="${home}m/${pos.movement.id}/">${mname}</a>`);
    }
    head = `<p class="style-sentence"><span class="style-pos">${esc(t.artistic.posName[pos.pattern])}</span> ${sentence}</p>`;
  }
  // 運動から受け継いだタグは実線の枠、本人独自のタグは点線の枠
  if (mine.length) {
    identities = `<div class="profile-tag-group"><span class="profile-label">${esc(t.lblIdentity)}</span><div class="id-chips">${mine.map((identity) => idChip(identity, core.includes(identity) ? 'inherited' : 'own')).join('')}</div></div>`;
  }
  const idPanel = mine.length ? `<div class="id-desc"><strong class="id-desc-t">${esc(artisticIdentityLabel(lead, lang))}</strong> <span class="id-desc-n">${esc(t.idCountLong(counts.get(lead) || 1, counts.total))}</span><p class="id-desc-p">${esc(ARTISTIC_IDENTITY_DESCRIPTIONS[lead].focus[lang])}</p><a href="${home}identity/#${lead}">${esc(t.idLink(artisticIdentityLabel(lead, lang)))}</a></div>` : '';
  const themes = (d.themes || []).map((theme) => `<a class="setting-tag" href="${home}themes/#${theme}">${esc(themeLabel(theme, lang))}</a>`).join('');
  const themeRow = themes ? `<div class="profile-tag-group"><span class="profile-label">${esc(t.lblTheme)}</span><div class="profile-tags profile-themes">${themes}</div></div>` : '';
  const settings = (d.settings || []).map((setting) => `<a class="setting-tag" href="${home}settings/#${setting}">${esc(settingLabel(setting, lang))}</a>`).join('');
  const settingRow = settings ? `<div class="profile-tag-group"><span class="profile-label">${esc(t.lblSetting)}</span><div class="profile-tags profile-themes">${settings}</div></div>` : '';
  // 表現上の個性・テーマ・世界観は、スマホでは「すべて見る」で折りたたむ（広い画面では、いつも開いていて、見出しは出さない）
  const tagRows = [themeRow, settingRow].filter(Boolean).join('\n    ');
  const fold = tagRows ? `<details class="deep-more style-fold" open><summary>${esc(t.deepAll)}</summary><div class="style-fold-body">${tagRows}</div></details>` : '';
  const body = [identities, idPanel, head, fold].filter(Boolean).join('\n    ');
  return body ? deepBlock({ t, icon: 'style', title: t.styleTitle, lead: esc(t.styleLead), preview: `<div class="style-body">${body}</div>` }) : '';
}

// 系譜：本人を真ん中に、左へ影響を受けた監督、右へ影響を与えた監督を2世代ずつ（共作の線は除く）。一覧は系譜ページに集める
function lineagePanel({ t, d, idx, lang, home, link }) {
  const cards = lineageCards({ t, d, idx, lang, home, link });
  const go = idx.incoming.has(d.id) || idx.outgoing.has(d.id) ? `<a class="lg-go" href="${home}roots/?graph=1#${d.id}"><strong>${t.lgGo}</strong><span>${t.lgGoLead}</span></a>` : '';
  return deepBlock({ t, icon: 'lineage', title: t.lgTitle, preview: `<div id="lineage">${cards || `<p class="no-lineage">${t.noLineage}</p>`}${go}</div>` });
}

// 影響を受けた線ごとのカード：受け継いだもの（carried）、たどる作品（via）、出典。carried がない線は一言（what）と「調査中」
function lineageCards({ t, d, idx, lang, home, link }) {
  const born = (e) => idx.byId.get(e.from).born || 9999;
  const list = (idx.incoming.get(d.id) || []).filter((e) => !e.mutual && idx.byId.get(e.from))
    .sort((a, b) => (b.carried ? 1 : 0) - (a.carried ? 1 : 0) || b.vias.length - a.vias.length || born(a) - born(b));
  if (!list.length) return '';
  const film = (v) => `<span class="lg-film ${v.side === 'to' ? 'to' : ''}">${esc(pick(v, lang))}${v.year ? ` <small>${v.year}</small>` : ''}</span>`;
  const src = (x) => (x.url ? `<a href="${esc(x.url)}" rel="noopener" target="_blank">${esc(x.name)}</a>` : esc(x.name));
  const card = (e) => {
    const o = idx.byId.get(e.from);
    const kind = e.kind ? `<span class="chip kind-${e.kind}">${esc(t.kind[e.kind])}</span>` : `<span class="chip">${t.lgInfluence}</span>`;
    const country = o._country ? `<span class="chip">${esc(pick(o._country, lang))}</span>` : '';
    const body = e.carried
      ? `<p class="lg-carried">${esc(pick(e.carried, lang))}</p>`
      : `<p class="lg-plain">${esc(pick(e.what, lang))}</p>`;
    const trail = e.vias.length ? `<p class="lg-trail">${e.vias.map(film).join('<span class="arr">→</span>')}</p>` : '';
    const sources = `<p class="lg-src">${t.source}：${e.carried?.source ? `${src(e.carried.source)}（${t.lgLineSrc}：${src(e.source)}）` : src(e.source)}</p>`;
    return `<article class="lg-card"><header><a class="lg-who" href="${link(e.from)}">${esc(pick(o.name, lang))}</a>${kind}${country}</header>${body}${trail}${sources}</article>`;
  };
  return `<section class="lg-cards" aria-label="${esc(t.lgTitle)}"><div class="lg-bar"><span class="lg-count" aria-live="polite">1 / ${list.length}</span><span class="lg-nav"><button type="button" class="lg-prev" aria-label="${t.lgPrev}">←</button><button type="button" class="lg-next" aria-label="${t.lgNext}">→</button></span></div><div class="lg-track" tabindex="0" role="group" aria-label="${t.lgTitle}">${list.map(card).join('')}</div></section>`;
}

// 同じ仲間（同じ運動の監督）
function movementCard({ t, d, idx, lang, home, link, moves }) {
  const SHOW = 5; // 仲間は、はじめに5人まで。残りは「仲間を見る」で開く
  const group = (m) => {
    const members = m.members.filter((id) => id !== d.id && idx.byId.has(id)).map((id) => idx.byId.get(id)).sort((a, b) => (a.born || 9999) - (b.born || 9999));
    if (!members.length) return '';
    const row = (o) => `<li><a href="${link(o.id)}">${esc(pick(o.name, lang))}</a>${dirLine(o, lang) ? `<span lang="${lineLang(o, lang)}">${esc(dirLine(o, lang))}</span>` : ''}</li>`;
    const rest = members.slice(SHOW);
    return `<div class="move-group" style="--g:${m.color}"><h5><a href="${home}m/${m.id}/">${esc(m.name[lang])}</a>${m.era ? `<span>${esc(m.era[lang])}</span>` : ''}</h5>${m.about ? `<p class="move-about">${esc(m.about[lang])}</p>` : ''}<ul class="move-members">${members.slice(0, SHOW).map(row).join('')}</ul>${rest.length ? `<details class="deep-more"><summary>${esc(t.deepMembers)}</summary><ul class="move-members">${rest.map(row).join('')}</ul></details>` : ''}</div>`;
  };
  const groups = moves.map(group).join('');
  return groups ? deepBlock({ t, icon: 'move', title: t.eraTitle, lead: esc(t.eraLead), preview: groups }) : '';
}

// その年の世界：最初の長編の年（なければ生まれた年）に、どの運動が進んでいたか・これから始まるか、どんな作品が撮られたか
function eraCard(c) {
  const { lang, t, d, idx, home, link, films } = c;
  const year = (!d.partial && films.map((f) => f.year).filter(Number.isInteger).sort((a, b) => a - b)[0]) || d.born;
  if (!Number.isInteger(year)) return '';
  const spans = idx.movements.filter((m) => Array.isArray(m.span) && Number.isInteger(m.span[0]));
  const active = spans.filter((m) => m.span[0] <= year && (m.span[1] == null || year <= m.span[1])).sort((a, b) => b.span[0] - a.span[0]).slice(0, 5);
  const upcoming = spans.filter((m) => m.span[0] > year && m.span[0] - year <= 15).sort((a, b) => a.span[0] - b.span[0]).slice(0, 3);
  const mv = (m, text) => `<li><a href="${home}m/${m.id}/">${esc(pick(m.name, lang))}</a><span>${esc(text)}</span></li>`;
  const moveRows = [
    ...active.map((m) => mv(m, t.eraActive(m.span[0], m.span[1]))),
    ...upcoming.map((m) => mv(m, t.eraUpcoming(m.span[0] - year, m.span[0]))),
  ].join('');
  const filmRows = (idx.yearFilms.get(year) || []).sort((a, b) => b.score - a.score).slice(0, 4).map((f) => {
    const o = idx.byId.get(f.id);
    return `<li><a href="${link(f.id)}">${esc(filmTitle(f, lang))}</a><span>${esc(pick(o.name, lang))}</span></li>`;
  }).join('');
  if (!moveRows && !filmRows) return '';
  return deepBlock({ t, icon: 'era', title: t.eraYearTitle(year), lead: esc(year !== d.born ? t.eraYearLeadFilm : t.eraYearLeadBorn),
    preview: filmRows ? `<ul class="era-list deep-era">${filmRows}</ul>` : '',
    more: `${moveRows ? `<h4 class="era-h">${esc(t.eraMoves)}</h4><ul class="era-list">${moveRows}</ul>` : ''}
        <p class="era-more"><a href="${home}year/#${year}">${esc(t.peersYear(year))}</a></p>`, bodyClass: 'era-body' });
}

// 次の監督へ
function nextSection({ lang, t, idx, home, next, name }) {
  const join = tagJoin(lang);
  const reason = (why) => (why.kind === 'move' ? t.nextMove(why.movements.map((movement) => esc(movement.name[lang])).join(join)) : '');
  const category = (why) => (why.kind === 'influence' ? t.nextInfluenceCategory : why.kind === 'heir' ? t.nextHeirCategory : t.nextMoveCategory);
  const item = (cand) => {
    const o = idx.byId.get(cand.id);
    const why = reason(cand.why);
    return `<li><a href="${home}d/${o.id}/"><span class="next-category">${esc(category(cand.why))}</span><strong>${esc(pick(o.name, lang))}</strong>${why ? `<span class="why-detail">${esc(why)}</span>` : ''}${dirLine(o, lang) ? `<span class="nl" lang="${lineLang(o, lang)}">${esc(dirLine(o, lang))}</span>` : ''}<span class="next-go">${esc(t.nextGo)}</span></a></li>`;
  };
  return next.length ? `<ol class="next-recommendations"><li class="next-now"><span class="next-category">${esc(t.nextNow)}</span><strong>${esc(pick(name, lang))}</strong></li>${next.map(item).join('')}</ol>` : '';
}

// 作品の番号つきリンク（#f3）で来たときは折りたたみを開いて作品まで進み、系譜の図は真ん中の監督へ寄せる
const DIRECTOR_PAGE_SCRIPT = `<script>
// URL の #f番号 で作品へ来たときは、折りたたみを開いてから、その作品まで進む
(function () {
  function go() { var el = location.hash && document.getElementById(location.hash.slice(1)); if (!el) return; var p = el.closest('details'); if (p && !p.open) { p.open = true; el.scrollIntoView(); } }
  go(); window.addEventListener('hashchange', go);
  // 表現上の個性のチップ：押すと説明が開く。もう一度押すと閉じる
  document.querySelectorAll('.style-body').forEach(function (body) {
    var panel = body.querySelector('.id-desc');
    if (!panel) return;
    body.addEventListener('click', function (ev) {
      var chip = ev.target.closest && ev.target.closest('a.id-chip');
      if (!chip || !chip.hasAttribute('data-desc')) return;
      ev.preventDefault();
      var wasOpen = chip.getAttribute('aria-expanded') === 'true';
      body.querySelectorAll('a.id-chip').forEach(function (x) { x.setAttribute('aria-expanded', 'false'); });
      if (wasOpen) { panel.hidden = true; return; }
      chip.setAttribute('aria-expanded', 'true');
      panel.querySelector('.id-desc-t').textContent = chip.getAttribute('data-name');
      panel.querySelector('.id-desc-n').textContent = chip.getAttribute('data-n');
      panel.querySelector('.id-desc-p').textContent = chip.getAttribute('data-desc');
      var go = panel.querySelector('a');
      go.href = chip.getAttribute('href');
      go.textContent = chip.getAttribute('data-go');
      panel.hidden = false;
    });
  });
  // 作家性のタグは、スマホでは閉じておく（広い画面にしたら開く）
  var fold = document.querySelector('.style-fold');
  if (fold) {
    var mq = window.matchMedia('(max-width: 640px)');
    var syncFold = function () { fold.open = !mq.matches; };
    syncFold();
    if (mq.addEventListener) mq.addEventListener('change', syncFold); else mq.addListener(syncFold);
  }
  // 並べて比べる：監督を一人選ぶと、この監督と、タグを行ごとに並べる
  var box = document.getElementById('dirCompare');
  if (box && window.KDATA) {
    var T = JSON.parse(box.getAttribute('data-t')), me = box.getAttribute('data-id'), L = box.getAttribute('data-lang');
    var li = L === 'ja' ? 0 : 1;
    var el = function (tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
    var out = el('div', 'cmp-out');
    box.appendChild(out);
    var C = null, J = null;
    var norm = function (x) { return x.normalize('NFKD').replace(/[\\u0300-\\u036f]/g, '').toLowerCase(); };
    var nm = function (id) { var d = C.byId[id]; return d.name[L] || d.name.ja || d.name.en; };
    var load = function () { return C ? Promise.resolve() : Promise.all([KDATA.core(), KDATA.tags()]).then(function (r) { C = r[0]; J = r[1]; }); };
    var loadFilms = function (ids) { return KDATA.detail(ids); };
    var show = function (other) {
      out.textContent = '';
      var ids = [me, other], K = [['g', 0], ['f', 1], ['t', 2], ['i', 3], ['s', 4]];
      var tg = function (id, k) { return (J.d[id] && J.d[id][k]) || []; };
      var lab = function (c, id) { var v = J.labels[c] && J.labels[c][id]; return v ? v[li] : id; };
      var tbl = el('table', 'cmp-table'), head = el('tr'); head.appendChild(el('th'));
      ids.forEach(function (id) { var th = el('th', 'who'); if (C.byId[id].hasPage && id !== me) { var a = el('a', null, nm(id)); a.href = '../' + id + '/'; th.appendChild(a); } else th.textContent = nm(id); head.appendChild(th); });
      tbl.appendChild(head);
      var row = function (label, fn) { var tr = el('tr'); tr.appendChild(el('th', 'rowh', label)); ids.forEach(function (id) { var td = el('td'); fn(td, id); tr.appendChild(td); }); tbl.appendChild(tr); };
      row(T.rows[0], function (td, id) { var d = C.byId[id]; td.textContent = [d.country ? (d.country[L] || d.country.ja) : '', d.born ? d.born + '–' + (d.died || '') : ''].filter(Boolean).join(' · '); });
      K.forEach(function (k, i) {
        if (!ids.some(function (id) { return tg(id, k[1]).length; })) return;
        row(T.rows[i + 1], function (td, id) { tg(id, k[1]).forEach(function (x) { var both = tg(ids[0], k[1]).indexOf(x) >= 0 && tg(ids[1], k[1]).indexOf(x) >= 0; td.appendChild(el('span', 'cmp-tag' + (both ? ' all' : ''), lab(k[0], x))); }); });
      });
      var wrap = el('div', 'cmp-wrap'); wrap.appendChild(tbl);
      var clear = el('button', 'cmp-clear', T.clear); clear.type = 'button'; clear.addEventListener('click', function () { out.textContent = ''; });
      out.appendChild(wrap); out.appendChild(clear);
    };
    // 比べると面白い監督の候補：押すと、その監督と並べる。表を出しているあいだは、候補をかくす
    var recBox = box.querySelector('.cmp-rec');
    if (recBox) {
      recBox.querySelectorAll('button[data-id]').forEach(function (b) {
        b.addEventListener('click', function () { var id = b.getAttribute('data-id'); load().then(function () { return loadFilms([me, id]); }).then(function () { show(id); recBox.hidden = true; }); });
      });
      var clr = out; new MutationObserver(function () { if (!out.firstChild) recBox.hidden = false; }).observe(clr, { childList: true });
    }
  }
  // 系譜のカード：横にスワイプ（または矢印）で次の線へ。何枚目かを出す
  (function () {
    var box = document.querySelector('.lg-cards'), track = box && box.querySelector('.lg-track');
    if (!track) return;
    var cards = track.children, count = box.querySelector('.lg-count'), prev = box.querySelector('.lg-prev'), next = box.querySelector('.lg-next');
    function cur() { var x = track.scrollLeft, best = 0; for (var i = 0; i < cards.length; i++) if (Math.abs(cards[i].offsetLeft - track.offsetLeft - x) < Math.abs(cards[best].offsetLeft - track.offsetLeft - x)) best = i; return best; }
    function sync() { var i = cur(); count.textContent = (i + 1) + ' / ' + cards.length; prev.disabled = i === 0; next.disabled = i === cards.length - 1; }
    function go(d) { var i = Math.max(0, Math.min(cards.length - 1, cur() + d)); track.scrollTo({ left: cards[i].offsetLeft - track.offsetLeft, behavior: 'smooth' }); }
    prev.addEventListener('click', function () { go(-1); }); next.addEventListener('click', function () { go(1); });
    track.addEventListener('scroll', function () { window.requestAnimationFrame(sync); }, { passive: true });
    track.addEventListener('keydown', function (ev) { if (ev.key === 'ArrowRight') { ev.preventDefault(); go(1); } else if (ev.key === 'ArrowLeft') { ev.preventDefault(); go(-1); } });
    sync();
  })();
  // 道しるべ：押した1つの中身だけを出す（別のを押すと切り替わる。もう一度押すと閉じる）
  var stepBtns = Array.prototype.slice.call(document.querySelectorAll('.dir-step'));
  function showPanel(id) {
    stepBtns.forEach(function (b) {
      var on = b.getAttribute('data-panel') === id;
      b.setAttribute('aria-expanded', on ? 'true' : 'false');
      var p = document.getElementById(b.getAttribute('data-panel'));
      if (p) p.hidden = !on;
    });
  }
  stepBtns.forEach(function (b) {
    b.addEventListener('click', function () {
      var id = b.getAttribute('data-panel');
      var closing = b.getAttribute('aria-expanded') === 'true';
      showPanel(closing ? '' : id);
      // 開いた中身へスクロールする（スマホは道しるべが縦に並ぶので、中身は画面の下のほうに出る）
      var p = !closing && document.getElementById(id);
      if (p) {
        var far = window.matchMedia('(max-width: 640px)').matches || p.getBoundingClientRect().top > window.innerHeight * 0.6;
        if (far) p.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
      }
    });
  });
  // 最初は、すべて閉じておく。#lineage のようなハッシュ付きのリンクで来たときだけ、その項目の入っている段を開く
  var hashEl = location.hash.length > 1 && document.getElementById(location.hash.slice(1));
  var hashPanel = hashEl && hashEl.closest('.dir-panel');
  if (hashPanel) { showPanel(hashPanel.id); hashEl.scrollIntoView(); }
})();
</script>`;

function directorPhoto(id) {
  let h = 2166136261;
  for (const ch of id) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619); }
  return PHOTOS[(h >>> 0) % PHOTOS.length];
}

export function directorPage(lang, d, idx, moves = [], next = [], shelves = [], rec = []) {
  const home = `../../../${lang}/`;
  const c = {
    lang, d, idx, moves, next, shelves, home, name: d.name,
    t: T[lang],
    films: d.films,
    link: (id) => (hasPage(idx.byId.get(id)) ? `${home}d/${id}/` : `${home}roots/#${id}`),
  };
  const { t } = c;
  const photo = directorPhoto(d.id);
  const otherName = lang === 'ja' ? d.name.en.toUpperCase() : d.name.ja ? d.name.en.toUpperCase() : d.name.ja;
  const body = `
<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><filter id="hand-wobble" x="-12%" y="-12%" width="124%" height="124%"><feTurbulence type="fractalNoise" baseFrequency="0.06" numOctaves="2" seed="4" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="1.8" xChannelSelector="R" yChannelSelector="G"/></filter></svg>
<section class="hero has-photo">
  <p class="en"${lang === 'en' ? ' lang="ja"' : ''}>${esc(otherName)}</p>
  <div class="kan-dir-row"><h1>${esc(pick(d.name, lang))}</h1><button type="button" class="kan-dir" data-d="${esc(d.id)}" data-dja="${esc(d.name.ja || d.name.en)}" data-den="${esc(d.name.en || d.name.ja)}" aria-pressed="false" hidden>＋</button></div>
  ${line(dirLine(d, lang), 'director-line', lineLang(d, lang))}
  ${themeSentence(c)}
  ${placeHero(c)}
  <figure class="director-photo p${photo.n}"><img src="../../../assets/images/${photo.file}" alt="" width="${photo.w}" height="${photo.h}" loading="lazy" decoding="async"></figure>
</section>
<h2 class="dir-journey"><span>${esc(t.dirJourney)}</span></h2>
<ol class="dir-steps dir-steps-3" aria-label="${esc(t.dirSteps.join(' → '))}">
  ${['know', 'deeper', 'next'].map((id, i) => `<li><button type="button" class="dir-step" data-panel="${id}" aria-expanded="false" aria-controls="${id}"><span class="dir-step-n">${i + 1}</span><span class="dir-step-t">${esc(t.dirSteps[i])}</span></button></li>`).join('')}
</ol>
<div class="dir-panels">
  <section class="dir-panel" id="know" hidden>
    ${profileFacts(c)}
  </section>
  <section class="dir-panel" id="deeper" hidden>
    <div class="deep-blocks">
      ${workCard(c)}
      ${styleCard(c)}
      ${crewCard(c)}
      ${movementCard(c)}
      ${eraCard(c)}
      ${lineagePanel(c)}
    </div>
  </section>
  <section class="dir-panel" id="next" hidden>
  <section class="dir-compare" id="dirCompare" data-id="${esc(d.id)}" data-lang="${lang}" data-t="${esc(JSON.stringify({ heading: t.cmpTitle, lead: t.cmpLead(pick(d.name, lang)), find: t.cmpFind, none: t.cmpNone, clear: t.cmpClear, lede: t.threeJs.compareLead, rows: [t.threeJs.rowBorn, t.threeJs.rowGenre, t.threeJs.rowForm, t.threeJs.rowTheme, t.threeJs.rowIdentity, t.threeJs.rowSetting, t.threeJs.rowWorks] }))}">
      ${rec.length ? `<div class="cmp-rec"><h3 class="cmp-rec-h">${esc(t.recTitle)}</h3><ul class="cmp-rec-list">${rec.map((r) => `<li><span class="cmp-rec-n">${esc(pick(r.name, lang))}</span><span class="cmp-rec-k">${esc(t.rec.kinds[r.kind])}</span><p class="cmp-rec-why">${esc(r.why[lang])}</p><div class="cmp-rec-btns"><button type="button" class="cmp-rec-go" data-id="${esc(r.id)}">${esc(t.recCompare)}</button><a class="cmp-rec-go" href="../${esc(r.id)}/">${esc(t.recPage)}</a></div></li>`).join('')}</ul></div>` : ''}
    </section>
    <section class="dir-next" id="journey">
      <h3 class="cmp-rec-h">${esc(t.nextTitle)}</h3>
      <p class="next-lead">${esc(t.nextLead(pick(d.name, lang)))}</p>
      ${nextSection(c)}
    </section>
  </section>
</div>
`;
  return layout({
    lang, title: `${pick(d.name, lang)}｜${SITE}`, root: '../../../', path: `d/${d.id}/`, body, current: 'directors',
    description: dirLine(d, lang) || undefined,
    tail: DIRECTOR_PAGE_SCRIPT,
  });
}
