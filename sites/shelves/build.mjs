// 棚（/<lang>/shelves/）。いろんな切り口で映画を知る場所。
// 切り口：肌ざわり（cut: mood、書かなければこれ）・問い（cut: question）は data/shelves/<id>.yaml を手で選ぶ。
// 「いま撮っている人」はデータから自動で集める（ここ数年に作品のある監督）。
// 監督ごとに、その棚のテーマに合う作品を添える（同じ監督でも、棚によって合う作品は違うので）。
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { esc, index, years, normKey, hasPage } from '../../scripts/lib.mjs';
import { layout, SITE } from '../layout.mjs';
import { T, LANGS, pick } from '../i18n.mjs';
import { writePage, copyAssets, otherLang, kanBtn } from '../common.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = '../../';
const NOW_YEARS = 1; // 「撮りたて」：今年を含めて何年さかのぼるか（1＝今年だけ）
const YOUNG_AGE = 40; // 「若手の作品」：今年この年齢以下の、存命の監督

export function buildShelves(data, out) {
  const shelves = data.shelves || [];
  const idx = index(data);
  copyAssets(out, 'shelves', HERE, ['style.css', 'app.js']);

  for (const lang of LANGS) {
    const t = T[lang];
    const other = otherLang(lang);
    const shelfHtml = (s) => {
      const items = s.directors.map((x) => {
        const d = x.id && idx.byId.get(x.id);
        // サイトにいない人（今年の受賞の棚）は、名前だけを出す
        const head = d ? `${hasPage(d) ? `<a href="../d/${d.id}/">${esc(pick(d.name, lang))}</a>` : `<span class="nolink">${esc(pick(d.name, lang))}</span>`}<span class="sub">${[years(d), esc(d._country[lang])].filter(Boolean).join(' · ')}</span>` : `<span class="nolink">${esc(x.name)}</span>`;
        return `<li>${head}<span class="films">${(x.films || []).map((f) => `<span class="film-t">${esc(f[lang] || f.ja)}<a class="y" href="../year/#${f.year}">${f.year}</a>${lang === 'en' && f.ja !== f.en ? `<span class="orig" lang="ja">${esc(f.ja)}</span>` : ''}${kanBtn(d, f.year, f.ja, f.en)}</span>`).join('')}</span>${x.why ? `<span class="why">${esc(x.why[lang])}</span>` : ''}</li>`;
      }).join('');
      return `<details class="shelf" id="${s.id}">
  <summary><span class="nm">${esc(s.name[lang])}</span><span class="alt" lang="${other}">${esc(s.name[other])}</span><small>${s.directors.length}</small><span class="about">${esc(s.about[lang])}</span></summary>
  <ul>${items}</ul>
</details>`;
    };
    // 自動の棚：いま撮っている人（今年を含めて直近 NOW_YEARS 年に作品のある監督。新しい順）
    const since = new Date().getFullYear() - (NOW_YEARS - 1);
    const now = data.directors
      .map((d) => ({ d, f: [...(d.films || [])].filter((f) => f.year >= since).sort((a, b) => b.year - a.year)[0] }))
      .filter((x) => x.f)
      .sort((a, b) => b.f.year - a.f.year || pick(a.d.name, lang).localeCompare(pick(b.d.name, lang)));
    const nowShelf = {
      id: 'now-filming',
      name: { ja: '撮りたて', en: 'Fresh off the camera' },
      about: { ja: `${since}年に新しい作品がある監督。`, en: `Directors with a new film in ${since}.` },
      directors: now.map(({ d, f }) => ({ id: d.id, films: [{ year: f.year, ja: f.title.ja, en: f.title.en }] })),
    };
    // 自動の棚：若手の作品（今年 YOUNG_AGE 歳以下の、存命の監督。いちばん新しい作品を添える。若い順）
    const born = new Date().getFullYear() - YOUNG_AGE;
    const young = data.directors
      .filter((d) => d.born >= born && !d.died && (d.films || []).length)
      .map((d) => ({ d, f: [...d.films].sort((a, b) => b.year - a.year)[0] }))
      .sort((a, b) => b.d.born - a.d.born || pick(a.d.name, lang).localeCompare(pick(b.d.name, lang)));
    const youngShelf = {
      id: 'young',
      name: { ja: '若手の作品', en: 'Young directors' },
      about: { ja: `${born}年以降に生まれた監督の、いちばん新しい作品。若い順。`, en: `The latest film by directors born in ${born} or later, youngest first.` },
      directors: young.map(({ d, f }) => ({ id: d.id, films: [{ year: f.year, ja: f.title.ja, en: f.title.en }] })),
    };
    // 自動の棚：最近の受賞（各映画祭の、いちばん新しい年の最高賞。サイトの監督はリンク、いない人は名前だけ。映画祭の並び順）
    const byName = new Map(data.directors.map((d) => [normKey(d.name.en), d.id]));
    const winners = [];
    for (const f of data.festivals) {
      const why = { ja: `${f.short?.ja || f.name.ja}　${f.prize?.ja || ''}`.trim(), en: `${f.short?.en || f.name.en} · ${f.prize?.en || ''}`.replace(/ · $/, '') };
      const mine = data.awards.filter((x) => x.festival === f.id);
      const hist = (f._history || []).filter((x) => !x.special);
      const last = Math.max(...mine.map((x) => x.year), ...hist.map((x) => x.year));
      if (!Number.isFinite(last)) continue;
      const a = mine.find((x) => x.year === last);
      if (a) { for (const id of a.directors) winners.push({ id, why, films: [{ year: last, ja: a.film.ja, en: a.film.en }] }); continue; }
      const h = hist.find((x) => x.year === last);
      for (const n of h.by.split(/\s*;\s*/)) {
        const id = byName.get(normKey(n));
        winners.push(id ? { id, why, films: [{ year: last, ja: h.film, en: h.film }] } : { name: n, why, films: [{ year: last, ja: h.film, en: h.film }] });
      }
    }
    winners.sort((a, b) => b.films[0].year - a.films[0].year);
    const winShelf = {
      id: 'recent-awards',
      name: { ja: '最近の受賞', en: 'Recent winners' },
      about: { ja: '各映画祭の、いちばん新しい最高賞。新しい順。', en: 'The latest top prize at each festival, newest first.' },
      directors: winners,
    };
    const cuts = [
      { id: 'travel', shelves: shelves.filter((s) => s.cut === 'travel') }, // 旅をする：場所ごとの棚
      { id: 'mood', shelves: shelves.filter((s) => (s.cut || 'mood') === 'mood') },
      { id: 'question', shelves: shelves.filter((s) => s.cut === 'question') },
      { id: 'style', shelves: shelves.filter((s) => s.cut === 'style') }, // 撮り方：カメラや編集の工夫
      { id: 'film', shelves: shelves.filter((s) => ['debut', 'breakout', 'last', 'one', 'next'].includes(s.cut)) }, // 一本：最初の長編・出世作・最後の一本・幻の一本・次の一本
      { id: 'sound', shelves: shelves.filter((s) => s.cut === 'sound') }, // 音：耳で楽しむ
      { id: 'now', shelves: [now.length ? nowShelf : null, winners.length ? winShelf : null, young.length ? youngShelf : null].filter(Boolean) }, // 今の人：撮りたて・最近の受賞・若手の作品
    ].filter((c) => c.shelves.length);
    const chips = `<nav class="chips cuts" aria-label="${t.shelvesCutsLabel}">${cuts.map((c) => `<a href="#cut-${c.id}">${t.shelvesCuts[c.id].name}</a>`).join('')}</nav>`;
    // 切り口は畳んでおき、＋で開く（上のチップから飛んだときは app.js が開く）
    const list = cuts.map((c) => `<details class="cut" id="cut-${c.id}">
  <summary><h2>${t.shelvesCuts[c.id].name}</h2><small>${c.shelves.length}</small><span class="cut-lead">${t.shelvesCuts[c.id].lead}</span></summary>
${c.shelves.map(shelfHtml).join('\n')}
</details>`).join('\n');

    const body = `
<section class="page-intro shelves-intro">
  <h1>${t.shelvesH1}</h1>
  <p>${t.shelvesLead}</p>
  ${chips}
</section>
<section class="shelves">
${list}
</section>`;
    writePage(out, [lang, 'shelves'], layout({
      lang, title: `${t.shelvesTitle}｜${SITE}`, root: ROOT, path: 'shelves/', body, current: 'shelves',
      description: t.shelvesDescription,
      head: `<link rel="stylesheet" href="${ROOT}assets/shelves/style.css">`,
      tail: `<script src="${ROOT}assets/shelves/app.js"></script>`,
    }));
  }
  return shelves.length;
}
