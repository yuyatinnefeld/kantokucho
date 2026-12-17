// 制作会社（/<lang>/studios/）。総合ページを1つだけ書き出す（個別ページは作らない）。
// 見た目は映画祭ページ（sites/awards/）と同じ：カード、＋で開く概要と監督。
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { esc, hasPage } from '../../scripts/lib.mjs';
import { layout, SITE } from '../layout.mjs';
import { T, LANGS, pick } from '../i18n.mjs';
import { writePage, copyAssets } from '../common.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = '../../';
const HEX = /^#[0-9a-fA-F]{6}$/;
const filmTitle = (f, lang) => (lang === 'ja' ? f.title.ja || f.title.en : f.title.en || f.title.ja);

export function buildStudios(data, out) {
  const studios = Object.entries(data.studios || {});
  const directors = data.directors.filter(hasPage);
  const byId = new Map(directors.map((d) => [d.id, d]));
  copyAssets(out, 'entries', join(HERE, '..', 'entries'), ['style.css']);
  for (const lang of LANGS) {
    const t = T[lang];
    const other = lang === 'ja' ? 'en' : 'ja';
    const kinds = Object.keys(t.studioKinds);
    const worksText = (works) => (works || []).map((w) => {
      const d = byId.get(w.director);
      const f = d && (d.films || []).find((x) => x.year === w.year);
      if (!d || !f) return '';
      return lang === 'ja' ? `『${filmTitle(f, lang)}』（${w.year}・${pick(d.name, lang)}）` : `${filmTitle(f, lang)} (${w.year}, ${pick(d.name, lang)})`;
    }).filter(Boolean).join(lang === 'ja' ? '、' : ' / ');
    const card = ([id, s]) => {
      const people = directors.filter((d) => (d.studios || []).includes(id))
        .sort((a, b) => pick(a.name, lang).localeCompare(pick(b.name, lang), lang));
      const works = worksText(s.works);
      const alt = s.name[other] && s.name[other] !== s.name[lang] ? `<p class="alt" lang="${other}">${esc(s.name[other])}</p>` : '';
      const about = `<details class="entry-fold about-fold"><summary>${esc(t.studioAbout)}</summary>
  <p class="about">${esc(pick(s.character, lang))}</p>
  ${works ? `<p class="about"><strong>${esc(t.studioWorks)}</strong>　${esc(works)}</p>` : ''}
  <p class="src"><a href="${esc(s.source.url)}" rel="noopener">${esc(s.source.name)}</a></p>
</details>`;
      const list = people.length
        ? `<details class="entry-fold"><summary>${esc(t.studioDirectors)}<small>${people.length}</small></summary><ul class="entry-people">${people.map((d) => `<li><a href="../d/${d.id}/">${esc(pick(d.name, lang))}</a></li>`).join('')}</ul></details>`
        : '';
      return `<article class="entry" id="${id}"${HEX.test(s.color || '') ? ` style="--tint:${s.color}"` : ''}>
  ${alt}
  <h3>${esc(pick(s.name, lang))}</h3>
  <p class="place">${esc(t.studioFounded)} ${s.founded}・${esc(pick(data.codes.countries[s.country], lang))}</p>
  ${about}
  ${list}
</article>`;
    };
    const groups = kinds.map((k) => {
      const rows = studios.filter(([, s]) => s.kind === k)
        .sort((a, b) => pick(a[1].name, lang).localeCompare(pick(b[1].name, lang), lang));
      return rows.length ? { k, html: `<section class="entry-group" id="g-${k}"><h2 class="rule">${esc(t.studioKinds[k])}</h2><div class="entries">${rows.map(card).join('\n')}</div></section>` } : null;
    }).filter(Boolean);
    const jumps = groups.map((g) => `<a href="#g-${g.k}">${esc(t.studioKinds[g.k])}</a>`).join('');
    const body = `
<section class="page-intro awards-intro">
  <h1>${esc(t.studioPageTitle)}</h1>
  <p>${esc(t.studioPageLead)}</p>
  <p class="tag-guide-note">${esc(t.studioPageNote)}</p>
  <nav class="jumps" aria-label="${esc(t.awardsJump)}">${jumps}</nav>
</section>
${groups.map((g) => g.html).join('\n')}`;
    writePage(out, [lang, 'studios'], layout({
      lang, title: `${t.studioPageTitle}｜${SITE}`, root: ROOT, path: 'studios/', body, current: 'directors',
      description: t.studioPageLead,
      head: `<link rel="stylesheet" href="${ROOT}assets/entries/style.css">`,
    }));
  }
  return studios.length;
}
