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
const YOUNG_BORN = 1990; // 「若手の作品」：この年以降に生まれた、存命の監督

export function buildShelves(data, out) {
  const shelves = data.shelves || [];
  const idx = index(data);
  copyAssets(out, 'shelves', HERE, ['style.css', 'app.js', 'shelves-bg.svg']);

  for (const lang of LANGS) {
    const t = T[lang];
    const other = otherLang(lang);
    // 旅する棚から、舞台のページ（国・地域）へ
    const placeName = (p) => data.codes?.regions?.[p]?.[lang] ?? data.codes?.countries?.[p.toUpperCase()]?.[lang] ?? p;
    const placeLinks = (s) => (s.places?.length ? `<p class="shelf-places"><span class="lbl">${esc(t.shelfPlaces)}</span>${s.places.map((p) => `<a class="place-tag" href="../map/${p}/">${esc(placeName(p))}</a>`).join('')}</p>` : '');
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
  ${placeLinks(s)}
</details>`;
    };
    // 自動の棚：撮りたて（週次更新で入れた作品＝作品に fresh: 日付 がある監督。新しい順。古い印は週次更新で外す）
    const now = data.directors
      .map((d) => ({ d, fs: (d.films || []).filter((f) => f.fresh).sort((x, y) => String(y.fresh).localeCompare(String(x.fresh)) || y.year - x.year) }))
      .filter((x) => x.fs.length)
      .sort((a, b) => String(b.fs[0].fresh).localeCompare(String(a.fs[0].fresh)) || b.fs[0].year - a.fs[0].year || pick(a.d.name, lang).localeCompare(pick(b.d.name, lang)));
    const nowShelf = {
      id: 'now-filming',
      name: { ja: '撮りたて', en: 'Fresh off the camera' },
      about: { ja: 'このところ新しく入れた作品がある監督。', en: 'Directors with a film added lately.' },
      directors: now.map(({ d, fs }) => ({ id: d.id, films: fs.map((f) => ({ year: f.year, ja: f.title.ja, en: f.title.en })) })),
    };
    // 自動の棚：若手の作品（YOUNG_BORN 年以降に生まれた、存命の監督。いちばん新しい作品を添える。新しい作品の順）
    const born = YOUNG_BORN;
    const young = data.directors
      .filter((d) => d.born >= born && !d.died && (d.films || []).length)
      .map((d) => ({ d, f: [...d.films].sort((a, b) => b.year - a.year)[0] }))
      .sort((a, b) => b.f.year - a.f.year || b.d.born - a.d.born);
    const youngShelf = {
      id: 'young',
      name: { ja: '若手の作品', en: 'Young directors' },
      about: { ja: `${born}年以降に生まれた監督の、いちばん新しい作品。新しい作品の順。`, en: `The latest film by directors born in ${born} or later, newest film first.` },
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
      if (a) { if (!a.fresh) continue; for (const id of a.directors) winners.push({ id, why, films: [{ year: last, ja: a.film.ja, en: a.film.en }] }); continue; }
      const h = hist.find((x) => x.year === last);
      if (!h.fresh) continue; // 週次更新で fresh を付けた受賞だけ出す
      for (const n of h.by.split(/\s*;\s*/)) {
        const id = byName.get(normKey(n));
        winners.push(id ? { id, why, films: [{ year: last, ja: h.film, en: h.film }] } : { name: n, why, films: [{ year: last, ja: h.film, en: h.film }] });
      }
    }
    winners.sort((a, b) => b.films[0].year - a.films[0].year);
    const winShelf = {
      id: 'recent-awards',
      name: { ja: '最近の受賞', en: 'Recent winners' },
      about: { ja: 'このところ新しく入れた、各映画祭の最高賞。新しい順。', en: 'Top prizes added lately, newest first.' },
      directors: winners,
    };
    const cuts = [
      { id: 'travel', shelves: shelves.filter((s) => s.cut === 'travel') }, // 旅をする：場所ごとの棚
      { id: 'mood', shelves: shelves.filter((s) => (s.cut || 'mood') === 'mood') },
      { id: 'question', shelves: shelves.filter((s) => s.cut === 'question') },
      { id: 'style', shelves: shelves.filter((s) => s.cut === 'style') }, // 撮り方：カメラや編集の工夫
      { id: 'film', shelves: shelves.filter((s) => ['debut', 'breakout', 'last', 'one', 'next', 'adapt'].includes(s.cut)) }, // 一本：最初の長編・出世作・最後の一本・幻の一本・次の一本・原作を超えた一本
      { id: 'sound', shelves: shelves.filter((s) => s.cut === 'sound') }, // 音：耳で楽しむ
      { id: 'now', shelves: [now.length ? nowShelf : null, winners.length ? winShelf : null, young.length ? youngShelf : null].filter(Boolean) }, // 今の人：撮りたて・最近の受賞・若手の作品
    ].filter((c) => c.shelves.length);
    // 切り口は畳んでおき、＋で開く（上のチップから飛んだときは app.js が開く）
    const list = cuts.map((c) => `<details class="cut" id="cut-${c.id}">
  <summary><h2>${t.shelvesCuts[c.id].name}</h2><small>${c.shelves.length}</small><span class="cut-lead">${t.shelvesCuts[c.id].lead}</span></summary>
${c.shelves.map(shelfHtml).join('\n')}
</details>`).join('\n');

    // 今夜の一本：すべての切り口と棚から、選んだものの作品を1本ひく（見本）
    const pickOf = (x) => {
      const d = x.id && idx.byId.get(x.id);
      return (x.films || []).map((f) => ({ d: d ? pick(d.name, lang) : x.name, href: d && hasPage(d) ? `../d/${d.id}/` : '', t: f[lang] || f.ja, y: f.year, why: x.why ? x.why[lang] : '' }));
    };
    const ASK = ['travel', 'mood', 'question', 'style', 'sound', 'film', 'now']; // 問いの選択肢にする切り口（この順に並べる）
    const pool = ASK.map((id) => cuts.find((c) => c.id === id)).filter(Boolean).map((c) => ({
      id: c.id, by: t.tonight.by[c.id], q: t.tonight.q2[c.id], lead: t.shelvesCuts[c.id].lead,
      shelves: c.shelves.map((s) => ({ id: s.id, name: s.name[lang], about: s.about[lang], picks: s.directors.flatMap(pickOf) })).filter((s) => s.picks.length),
    })).filter((c) => c.shelves.length);
    const tn = t.tonight;
    const tonight = pool.length ? `<section class="tonight" data-pool="${esc(JSON.stringify(pool))}" data-t="${esc(JSON.stringify({ q1: tn.q1, again: tn.again, restart: tn.restart, from: tn.from('{n}') }))}">
  <div class="tonight-q"></div>
  <div class="tonight-out" aria-live="polite"></div>
  <div class="tonight-ctl" hidden></div>
  <p class="tonight-all"><button type="button">${tn.all}<i class="chev"></i></button></p>
</section>` : '';
    const body = `
<div class="shelves-top">
<section class="page-intro shelves-intro">
  <h1>${t.shelvesH1}</h1>
  <p>${t.shelvesLead}</p>
</section>
${tonight ? '<div class="tonight-head"></div>' : ''}
</div>
${tonight}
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
