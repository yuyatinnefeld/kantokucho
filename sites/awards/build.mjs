// 映画祭（/<lang>/awards/）。監督たちの転機となった映画祭と、その最高賞を短い紹介と一緒に並べる。
// データは data/festivals.yaml。グループ（三大映画祭 → 新しい作り手 → 地域 → アカデミー賞 → 番外編）の順に出す。
// 三大映画祭は data/winners/<id>.yaml の歴代受賞を全部、ほかはこのサイトの監督の受賞（data/awards.yaml）だけを出す。
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { esc, hasPage, awardLabel, normKey } from '../../scripts/lib.mjs';
import { layout, SITE } from '../layout.mjs';
import { T, LANGS, pick } from '../i18n.mjs';
import { writePage, copyAssets, otherLang, kanBtn } from '../common.mjs';
import { motif } from './motifs.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const GROUPS = ['big3', 'discover', 'regions', 'oscars'];
// 番外編は賞の印とつなげず、紹介だけを小さめに並べる

export function buildAwards(data, out) {
  const fests = data.festivals || [];
  copyAssets(out, 'awards', HERE, ['style.css']);

  for (const lang of LANGS) {
    const t = T[lang];
    const other = otherLang(lang);
    const byId = new Map(data.directors.map((d) => [d.id, d]));
    // 観帳の＋。監督ページの作品と同じ鍵になるよう、作品の年と題は監督の作品リストから引く（授賞式の年ではなく）
    const kanFor = (d, year, ja, en) => {
      if (!d) return '';
      const f = (d.films || []).find((x) => normKey(x.title?.en || '') === normKey(en || ''));
      return f ? kanBtn(d, f.year, f.title.ja, f.title.en) : kanBtn(d, year, ja, en);
    };
    const who = (id) => {
      const d = byId.get(id);
      return hasPage(d) ? `<a href="../d/${id}/">${esc(pick(d.name, lang))}</a>` : esc(pick(d.name, lang));
    };
    // このサイトの監督の受賞。新しい順
    const winners = (f) => {
      const ws = (data.awards || []).filter((a) => a.festival === f.id).sort((a, b) => b.year - a.year);
      const list = ws.length
        ? `<ul class="wins">${ws.map((a) => `<li><span class="wy">${a.year}</span><span class="ww">${a.directors.map(who).join(t.listSep)}</span><span class="wtk"><span class="wt">${esc(lang === 'ja' ? a.film.ja : a.film.en)}</span>${kanFor(byId.get(a.directors[0]), a.year, a.film.ja, a.film.en)}</span>${a.prize ? `<span class="wp">${esc(awardLabel(a, lang))}</span>` : ''}</li>`).join('')}</ul>`
        : `<p class="wnone">${t.awardsNone}</p>`;
      const src = f.winners ? `<p class="src">${t.awardsWinnersSrc}: <a href="${esc(f.winners.url)}" rel="noopener">${esc(f.winners.name)}</a></p>` : '';
      return `<details class="winners"${ws.length ? '' : ' data-empty'}><summary>${t.awardsWinners}<small>${ws.length}</small></summary>${list}${src}</details>`;
    };
    // 歴代の最高賞（三大映画祭）。このサイトの監督の受賞は邦題と監督ページへのリンクで出す
    // 英語名からサイトの監督を引く（歴代一覧の監督名をリンクにするため）
    const byName = new Map(data.directors.map((d) => [normKey(d.name.en), d.id]));
    const whoByName = (name) => (byName.has(normKey(name)) ? who(byName.get(normKey(name))) : esc(name));
    // 紹介文に出てくるサイトの監督名をリンクにする（長い名前から。1人1回）
    const linkNames = (text) => {
      let html = esc(text);
      const ds = data.directors.filter(hasPage).map((d) => [esc(pick(d.name, lang)), d.id]).filter(([n]) => n.length >= 2).sort((a, b) => b[0].length - a[0].length);
      for (const [n, id] of ds) {
        const i = html.indexOf(n);
        if (i < 0 || html.lastIndexOf('<a ', i) > html.lastIndexOf('</a>', i)) continue;
        html = html.slice(0, i) + `<a href="../d/${id}/">${n}</a>` + html.slice(i + n.length);
      }
      return html;
    };
    // 歴代一覧の1行。カードの表の「直近の受賞」でも同じ形で使う
    const historyRow = (f) => {
      const mine = (data.awards || []).filter((a) => a.festival === f.id);
      return (h) => {
        const a = mine.find((x) => x.year === h.year && normKey(x.film.en) === normKey(h.film));
        const title = a ? (lang === 'ja' ? a.film.ja : a.film.en) : h.film;
        const by = a ? a.directors.map(who).join(t.listSep) : h.by.split(/\s*;\s*/).map(whoByName).join(t.listSep);
        const cls = [a ? 'ours' : '', h.special ? 'special' : ''].filter(Boolean).join(' ');
        const tag = h.special ? `<span class="wsp">${esc(h.special[lang])}</span>` : '';
        // 観帳の＋：監督がこのサイトにいる作品だけ（監督ページの作品と同じ鍵になるよう、邦題もそこから引く）
        let kb = '';
        if (a) kb = kanFor(byId.get(a.directors[0]), a.year, a.film.ja, a.film.en);
        else {
          const did = byName.get(normKey(h.by.split(/\s*;\s*/)[0]));
          const d = did && byId.get(did);
          if (d) kb = kanFor(d, h.year, h.film, h.film);
        }
        return `<li${cls ? ` class="${cls}"` : ''}><span class="wy">${h.year}</span><span class="ww">${by}</span><span class="wtk"><span class="wt">${esc(title)}</span>${kb}</span>${tag}</li>`;
      };
    };
    // 直近の回の受賞（特別賞を除く）。歴代の一覧がそろっている映画祭だけに出す
    const latest = (f) => {
      const main = (f._history || []).filter((h) => !h.special);
      if (!main.length) return '';
      const year = Math.max(...main.map((h) => h.year));
      const rows = main.filter((h) => h.year === year).map(historyRow(f));
      return `<div class="latest"><p class="lbl">${t.awardsLatest(esc(f.prize[lang]))}</p><ul class="wins">${rows.join('')}</ul></div>`;
    };
    const history = (f) => {
      const rows = [...f._history].sort((a, b) => b.year - a.year).map(historyRow(f));
      return `<details class="winners"><summary>${t.awardsAllWinners}<small>${rows.length}</small></summary><ul class="wins">${rows.join('')}</ul><p class="src">${t.awardsAllNote}</p></details>`;
    };
    const metaLine = (f) => [f.place?.[lang], f.prize?.[lang], f.since ? t.awardsFrom(f.since) : '', f.when?.[lang]].filter(Boolean).map((x) => esc(x)).join(' · ');
    const card = (f) => `<article class="fest" id="${f.id}">
  ${motif(f.id)}
  <p class="alt" lang="${other}">${esc(f.name[other])}</p>
  <h3>${esc(f.name[lang])}</h3>
  <p class="place">${metaLine(f)}</p>
  <p class="about">${linkNames(f.about[lang])}</p>
  <p class="src"><a href="${esc(f.source.url)}" rel="noopener">${t.awardsSite}</a></p>
  ${latest(f)}
  ${f._history ? history(f) : winners(f)}
</article>`;
    const moveById = new Map((data.movements || []).map((m) => [m.id, m]));
    const mini = (f) => {
      const alumni = f.alumni ? `<p class="alumni"><span class="lbl">${t.awardsAlumni}</span>${f.alumni.directors.map(who).join(t.listSep)}<span class="asrc">${t.awardsSourceLabel}<a href="${esc(f.alumni.source.url)}" rel="noopener">${esc(f.alumni.source.name)}</a></span></p>` : '';
      const mv = f.movement && moveById.get(f.movement) ? `<p class="alumni"><span class="lbl">${t.awardsMovement}</span><a href="../m/${f.movement}/">${esc(moveById.get(f.movement).name[lang])}</a></p>` : '';
      return `<article class="fest mini" id="${f.id}">
  <p class="alt" lang="${other}">${esc(f.name[other])}</p>
  <h3>${esc(f.name[lang])}</h3>
  <p class="place">${metaLine(f)}</p>
  <p class="about">${esc(f.about[lang])}</p>
  ${alumni}${mv}
  <p class="src"><a href="${esc(f.source.url)}" rel="noopener">${t.awardsSite}</a></p>
</article>`;
    };
    const extras = fests.filter((f) => f.group === 'extra');
    const extraSection = extras.length ? `<section class="fgroup extra" id="g-extra"><h2 class="rule">${t.awardsGroups.extra}</h2><p class="extra-lead">${t.awardsExtraLead}</p><div class="fests">${extras.map(mini).join('\n')}</div></section>` : '';
    const sections = GROUPS.map((g) => {
      const fs = fests.filter((f) => f.group === g);
      return fs.length ? `<section class="fgroup" id="g-${g}"><h2 class="rule">${t.awardsGroups[g]}</h2><div class="fests">${fs.map(card).join('\n')}</div></section>` : '';
    }).join('\n') + extraSection;
    const jumps = [...GROUPS.filter((g) => fests.some((f) => f.group === g)), ...(extras.length ? ['extra'] : [])]
      .map((g) => `<a href="#g-${g}">${t.awardsGroups[g]}</a>`).join('');
    const body = `
<section class="page-intro awards-intro">
  <h1>${t.awardsH1}</h1>
  <p>${t.awardsLead}</p>
  <nav class="jumps" aria-label="${t.awardsJump}">${jumps}</nav>
</section>
${sections}`;
    const ROOT1 = '../../';
    writePage(out, [lang, 'awards'], layout({
      lang, title: `${t.awardsTitle}｜${SITE}`, root: ROOT1, path: 'awards/', body, current: 'awards',
      description: t.awardsDescription,
      head: `<link rel="stylesheet" href="${ROOT1}assets/awards/style.css">`,
    }));
  }
  return fests.length;
}
