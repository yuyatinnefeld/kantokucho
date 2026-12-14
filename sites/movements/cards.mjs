// 「同じ仲間」の枠：運動の名前と、仲間のカード。監督ページと系譜ページで同じものを使う
import { T, pick } from '../i18n.mjs';
import { esc, dirLine, lineLang } from '../../scripts/lib.mjs';

// m の仲間（selfId は除く）。作品は運動の時期（span の最初の年の2年前から）の1本目。仲間がいなければ ''
export function movementGroup(m, { idx, lang, link, home, selfId = null }) {
  const start = m.span?.[0] || null;
  const cards = m.members.filter((id) => id !== selfId && idx.byId.has(id)).map((id) => idx.byId.get(id))
    .sort((a, b) => (a.born || 9999) - (b.born || 9999))
    .map((o) => {
      const f = start ? [...(o.films || [])].sort((a, b) => a.year - b.year).find((x) => x.year >= start - 2) : null;
      const title = f ? (lang === 'ja' ? f.title.ja || f.title.en : f.title.en || f.title.ja) : '';
      return `<a class="mcard" data-id="${o.id}" href="${link(o.id)}"><span class="nm">${esc(pick(o.name, lang))}</span><span class="by">${o.born || ''}</span>${f ? `<span class="mf">${esc(lang === 'ja' ? `『${title}』` : title)} ${f.year}</span>` : ''}${dirLine(o, lang) ? `<span class="ml" lang="${lineLang(o, lang)}">${esc(dirLine(o, lang))}</span>` : ''}</a>`;
    });
  if (!cards.length) return '';
  return `<div class="mgroup" style="--g:${m.color}"><h3>${esc(m.name[lang])}${m.era ? `<span>${esc(m.era[lang])}</span>` : ''}</h3>${m.about ? `<p class="mabout">${esc(m.about[lang])}</p>` : ''}<div class="mcards">${cards.join('')}</div><p class="mmore"><a href="${home}m/${m.id}/">${T[lang].sameMovePage}</a></p></div>`;
}
