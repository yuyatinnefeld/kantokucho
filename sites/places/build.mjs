// 舞台（/<lang>/map/）。国ごとのページ（/<lang>/map/<国コード>/）と、国の一覧。英語の名前は Map、日本語は「舞台」。
// 旧URL（/<lang>/places/…）は、新しいURLへ飛ばす小さなページを書く（人に送ったリンクが切れないように）。
// 国のページには、その国の都市ごとに作品を並べる（日本なら東京・京都・大阪）。作品の places（data/places.yaml の都市 id）から作る。
// 物語の舞台で、撮影地ではない。国と地域は、監督と同じ data/codes.yaml。
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { esc, hasPage } from '../../scripts/lib.mjs';
import { layout, SITE } from '../layout.mjs';
import { T, LANGS, pick } from '../i18n.mjs';
import { writePage, copyAssets } from '../common.mjs';
import { countryMap, mapBox } from './worldmap.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = '../../';
const filmTitle = (f, lang) => (lang === 'ja' ? f.title.ja || f.title.en : f.title.en || f.title.ja);

// 国のページ：#都市 のリンク（地図の点・作品の都市タグ）で、その都市の一覧を開いて、そこへ移る
const OTHER_DEFAULT = 2; // 載っていない国の既定：1本だけの都市は「その他」
const OTHER_COUNTRIES = new Map([['KR', 3], ['TW', 2], ['JP', 3], ['IN', 3], ['CN', 3], ['PL', 3], ['SE', 3], ['DE', 3], ['ES', 3], ['CA', 3], ['RU', 3], ['IT', 3], ['FR', 3], ['GB', 3], ['US', 3]]); // 国 → 独立した枠にする最低本数（これ未満は「その他」）
const OTHER_KEEP = new Set(['busan', 'kuala-lumpur', 'phnom-penh', 'damascus', 'riyadh', 'lagos', 'kinshasa', 'djibouti', 'douala', 'nouadhibou', 'zanzibar', 'johannesburg', 'sydney', 'wellington', 'port-au-prince', 'namib-desert', 'sofia', 'monte-carlo']); // 1本だけでも「その他」に入れない都市（首都など。「その他」しかない国の代表の都市）
const OPEN_SCRIPT = `<script>
(function () {
  function open(id) {
    // #map:taipei … 地図の位置へ飛び、その都市の一覧も開く
    var toMap = id.indexOf('map:') === 0;
    if (toMap) id = id.slice(4);
    var el = id && document.getElementById(id);
    if (!el || el.tagName !== 'DETAILS') return false;
    el.open = true;
    var up = el.parentElement && el.parentElement.closest('details');
    if (up) up.open = true;
    var map = toMap && document.getElementById('map');
    // 地図は画面の真ん中へ。ページの読み込みで高さが変わっても、もう一度合わせる
    var go = function () { (map || el).scrollIntoView({ block: map ? 'center' : 'nearest' }); };
    go();
    if (map && document.readyState !== 'complete') window.addEventListener('load', go, { once: true });
    return true;
  }
  open(location.hash.slice(1));
  window.addEventListener('hashchange', function () { open(location.hash.slice(1)); });
  // 同じ点をもう一度押したときは hashchange が起きないので、ここで開く
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href^="#"]');
    if (a && open(a.getAttribute('href').slice(1))) e.preventDefault();
  });
})();
</script>`;

export function buildPlaces(data, out) {
  const cities = data.places?.cities || {};
  const directors = data.directors.filter(hasPage);
  // 都市ごとに作品を集める。共同監督の作品（別の監督のファイルにも同じ作品がある）は1本にまとめる
  const byCity = new Map(Object.keys(cities).map((id) => [id, new Map()]));
  for (const d of directors) for (const f of d.films || []) for (const p of f.places || []) {
    const m = byCity.get(p); if (!m) continue;
    const key = `${f.year}|${f.title.ja || f.title.en}`;
    if (!m.has(key)) m.set(key, { f, dirs: [] });
    m.get(key).dirs.push(d);
  }
  const cityList = [...byCity].map(([id, m]) => ({ id, ...cities[id], films: [...m.values()].sort((a, b) => a.f.year - b.f.year) }))
    .filter((c) => c.films.length); // 並びは data/places.yaml の順
  // 国ごとにまとめる。国の作品数は、複数の都市に載る作品を1本と数える
  const countries = [];
  for (const c of cityList) {
    let k = countries.find((x) => x.code === c.country);
    if (!k) countries.push(k = { code: c.country, region: c.region, cities: [] });
    k.cities.push(c);
  }
  for (const k of countries) k.total = new Set(k.cities.flatMap((c) => c.films.map((x) => x.f))).size;
  countries.sort((a, b) => b.total - a.total || a.code.localeCompare(b.code));
  copyAssets(out, 'places', HERE, ['style.css']);
  // 旧URL（/<lang>/places/ と、その下の国・地域のページ）は、/places/ から /map/ へ飛ばす。#map:tokyo のような「#」の部分は、そのまま引き継ぐ
  const oldPaths = ["", ...new Set(countries.map((k) => k.region)), ...countries.map((k) => k.code.toLowerCase())];
  for (const lang of LANGS) {
    for (const sub of oldPaths) {
      const to = sub ? `../../map/${sub}/` : '../map/';
      const html = `<!DOCTYPE html><html lang="${lang}"><head><meta charset="utf-8"><title>Map</title><meta name="robots" content="noindex"><meta http-equiv="refresh" content="0; url=${to}"><link rel="canonical" href="${to}"><script>location.replace('${to}' + location.hash);</script></head><body><a href="${to}">Map</a></body></html>`;
      writePage(out, sub ? [lang, 'places', sub] : [lang, 'places'], html);
    }
  }
  const slug = (code) => code.toLowerCase();

  for (const lang of LANGS) {
    const t = T[lang];
    const country = (code) => pick(data.codes.countries[code], lang);
    const region = (id) => pick(data.codes.regions[id], lang);
    const head = `<link rel="stylesheet" href="${ROOT}assets/places/style.css">`;

    // 国の一覧
    const regs = [...new Set(countries.map((k) => k.region))];
    const filters = `<div class="pl-filters"><div class="pl-filter" role="group" aria-label="${esc(t.placesRegion)}"><span class="pl-label">${esc(t.placesRegion)}</span><a href="./" aria-current="page">${esc(t.placesAll)}</a>${regs.map((r) => `<a href="${r}/">${esc(region(r))}</a>`).join('')}</div></div>`;
    // 世界地図：国ごとに1つの点（置く場所は、その国の地図の範囲の真ん中。範囲がなければ都市の平均）
    const center = (k) => {
      const b = data.places.maps?.[k.code];
      return b ? [(b[0] + b[1]) / 2, (b[2] + b[3]) / 2] : [k.cities.reduce((s, c) => s + c.lon, 0) / k.cities.length, k.cities.reduce((s, c) => s + c.lat, 0) / k.cities.length];
    };
    const world = countryMap({ box: [-170, 180, 78, -56], title: t.placesWorldLabel, countLabel: t.placesCount, dotMin: 10, dotK: 0.5, uid: 'world', names: false,
      pins: countries.map((k) => { const [lon, lat] = center(k); return { id: k.code, name: country(k.code), lon, lat, count: k.total, href: `${slug(k.code)}/`, region: k.region }; }) });
    // 地域の地図：その地域の国の地図の範囲を合わせた範囲に寄せて、国ではなく都市に点を置く（東アジアのように国が近い地域でも、読める）
    const regionBox = (r) => {
      const ks = countries.filter((k) => k.region === r);
      const bs = ks.map((k) => mapBox(k.code, k.cities, data.places.maps));
      // 端の点が縁にくっつかないよう、少し広げる
      return [Math.min(...bs.map((b) => b[0])) - 2, Math.max(...bs.map((b) => b[1])) + 2, Math.min(90, Math.max(...bs.map((b) => b[2])) + 2), Math.max(-90, Math.min(...bs.map((b) => b[3])) - 2)];
    };
    const regionMap = (r, base = '') => countryMap({ box: regionBox(r), title: t.placesRegionMapLabel(region(r)), countLabel: t.placesCount, uid: r, names: false,
      pins: countries.filter((k) => k.region === r).flatMap((k) => k.cities.map((c) => ({ id: c.id, name: pick(c, lang), lon: c.lon, lat: c.lat, count: c.films.length, href: `${base}${slug(k.code)}/#${c.id}` }))) });
    const maps = world;
    const card = (k) => `<article class="pl-card" data-region="${k.region}">
  <h2><a href="${slug(k.code)}/">${esc(country(k.code))}</a></h2>
  <p class="pl-meta">${esc(region(k.region))} ・ ${esc(t.placesCount(k.total))}</p>
</article>`;
    writePage(out, [lang, 'map'], layout({
      lang, title: `${t.placesTitle}｜${SITE}`, root: ROOT, path: 'map/', current: 'places', description: t.placesLead, head,
      body: `
<section class="page-intro awards-intro">
  <h1>${esc(t.placesTitle)}</h1>
  <p>${esc(t.placesLead)}</p>
</section>
${filters}
${maps}
<div class="pl-cards">${countries.map(card).join('\n')}</div>`,
    }));

    // 国のページ・地域のページ（1つ深いので、ルートへは ../ が1つ多い）
    const UP = `${ROOT}../`;
    // 旅の棚：棚の places に、この国（または地域）が入っているもの
    const shelvesFor = (slugs) => {
      const list = (data.shelves || []).filter((s) => (s.places || []).some((p) => slugs.includes(p)));
      return list.length ? `<section class="pl-shelves"><h2>${esc(t.placesShelves)}</h2><ul>${list.map((s) => `<li><a href="${UP}${lang}/shelves/#${s.id}">${esc(pick(s.name, lang))}</a><span>${esc(pick(s.about, lang))}</span></li>`).join('')}</ul></section>` : '';
    };
    // 地域のページ：左に地図、右に国の一覧。国は＋で開くと、その国の都市（押すと国のページの都市へ）
    for (const r of regs) {
      const ks = countries.filter((k) => k.region === r);
      const total = new Set(ks.flatMap((k) => k.cities.flatMap((c) => c.films.map((x) => x.f)))).size;
      const item = (k) => `<details class="place" id="${slug(k.code)}">
  <summary><span class="pl-city">${esc(country(k.code))}</span><span class="pl-n">${esc(t.placesCount(k.total))}</span></summary>
  <p class="pl-more"><a href="../${slug(k.code)}/">${esc(t.placesCountryPage(country(k.code)))}</a></p>
  <p class="pl-cities">${k.cities.map((c) => `<a href="../${slug(k.code)}/#${c.id}">${esc(pick(c, lang))}<small>${c.films.length}</small></a>`).join('')}</p>
</details>`;
      writePage(out, [lang, 'map', r], layout({
        lang, title: `${region(r)}｜${t.placesTitle}｜${SITE}`, root: `${ROOT}../`, path: `map/${r}/`, current: 'places', head: head.replace(ROOT, `${ROOT}../`),
        description: t.placesRegionLead(region(r)),
        body: `
<section class="page-intro awards-intro">
  <p class="pl-back"><a href="../">${esc(t.placesBack)}</a></p>
  <h1>${esc(region(r))}</h1>
  <p>${esc(t.placesCountries(ks.length))} ・ ${esc(t.placesCount(total))}</p>
</section>
<div class="pl-split">
  <div class="pl-left" id="map">${regionMap(r, '../')}</div>
  <div class="pl-right">${ks.map(item).join('\n')}${shelvesFor([r])}</div>
</div>`,
        tail: OPEN_SCRIPT,
      }));
    }
    for (const k of countries) {
      const section = (c) => {
        // この街を撮った監督（本数の多い順）
        const by = new Map();
        for (const { dirs } of c.films) for (const d of dirs) by.set(d.id, { d, n: (by.get(d.id)?.n || 0) + 1 });
        const share = [...by.values()].sort((a, b) => b.n - a.n || pick(a.d.name, lang).localeCompare(pick(b.d.name, lang)));
        // どの監督が何本撮ったか（本数の多い順に上位3人。残りは「ほか◯人 ◯本」）
        const bar = c.films.length >= 2 ? `<p class="pl-legend">${share.slice(0, 3).map((s) => `<span><a href="${UP}${lang}/d/${s.d.id}/">${esc(pick(s.d.name, lang))}</a> ${esc(t.placesCount(s.n))}</span>`).join('')}${share.length > 3 ? `<span class="pl-legend-more">${esc(t.placesShareMore(share.length - 3, share.slice(3).reduce((a, s) => a + s.n, 0)))}</span>` : ''}</p>` : '';
        // この街を撮った仲間（映画運動）。仲間の監督の作品が3本以上あるものを、多い順に2つまで
        const mvs = (data.movements || []).map((m) => ({ m, n: c.films.filter(({ dirs }) => dirs.some((d) => m.members.includes(d.id))).length })).filter((x) => x.n >= 3).sort((a, b) => b.n - a.n).slice(0, 2);
        const mvLine = mvs.length ? `<p class="pl-moves"><span class="pl-moves-l">${esc(t.placesMoves)}</span>${mvs.map(({ m, n }) => `<a class="pl-mv" style="--g:${m.color}" href="${UP}${lang}/m/${m.id}/"><span class="gdot"></span>${esc(pick(m.name, lang))}<b>${esc(t.placesCount(n))}</b></a>`).join('')}</p>` : '';
        const rows = c.films.map(({ f, dirs }) => {
          const names = dirs.map((d) => `<a href="${UP}${lang}/d/${d.id}/">${esc(pick(d.name, lang))}</a>`).join(t.listSep);
          const away = dirs.every((d) => d.country !== c.country) ? `<span class="pl-away">${esc(t.placesAway)}</span>` : '';
          const also = (f._places || []).filter((p) => p.id !== c.id).map((p) => `<a class="place-tag" href="${p.country === k.code ? '' : `${UP}${lang}/map/${slug(p.country)}/`}#map:${p.id}">${esc(pick(p, lang))}</a>`).join('');
          return `<li><span class="y">${f.year}</span><span class="tt">${esc(filmTitle(f, lang))}</span><span class="who">${names}</span>${away}${also}</li>`;
        }).join('');
        // 都市ごとの作品は、＋で開く（ふだんは閉じている）。#都市 のリンクで開く（下の OPEN_SCRIPT）
        return `<details class="place" id="${c.id}">
  <summary><span class="pl-city">${esc(pick(c, lang))}</span>${c.tag ? `<span class="pl-tag">${esc(pick(c.tag, lang))}</span>` : ''}<span class="pl-n">${esc(t.placesCount(c.films.length))}</span></summary>
  ${bar}
  ${mvLine}
  <ul class="pl-films">${rows}</ul>
</details>`;
      };
      // 少ない都市は「その他」にまとめる（OTHER_COUNTRIES の国は最低本数を指定、ほかは OTHER_DEFAULT）
      const rightCities = (kk) => {
        const min = OTHER_COUNTRIES.get(kk.code) ?? OTHER_DEFAULT;
        const keep = (c) => c.films.length >= min || OTHER_KEEP.has(c.id);
        const main = kk.cities.filter(keep), rest = kk.cities.filter((c) => !keep(c));
        if (!rest.length) return kk.cities.map(section).join('\n');
        const n = new Set(rest.flatMap((c) => c.films.map((x) => x.f))).size;
        return main.map(section).join('\n') + `<details class="place pl-other" id="other"><summary><span class="pl-city">${esc(t.placesOther)}</span><span class="pl-n">${esc(t.placesCount(n))}</span></summary>${rest.map(section).join('\n')}</details>`;
      };
      const map = countryMap({ box: mapBox(k.code, k.cities, data.places.maps), title: t.placesMapLabel(country(k.code)), countLabel: t.placesCount,
        pins: k.cities.map((c) => ({ id: c.id, name: pick(c, lang), lon: c.lon, lat: c.lat, count: c.films.length })) });
      writePage(out, [lang, 'map', slug(k.code)], layout({
        lang, title: `${country(k.code)}｜${t.placesTitle}｜${SITE}`, root: `${ROOT}../`, path: `map/${slug(k.code)}/`, current: 'places', head: head.replace(ROOT, `${ROOT}../`),
        description: t.placesCountryLead(country(k.code)),
        body: `
<section class="page-intro awards-intro">
  <p class="pl-back"><a href="../">${esc(t.placesBack)}</a></p>
  <h1>${esc(country(k.code))}</h1>
  <p><a href="../${k.region}/">${esc(region(k.region))}</a> ・ ${esc(t.placesCount(k.total))}</p>
</section>
<div class="pl-split">
  <div class="pl-left pl-country" id="map">${map}</div>
  <div class="pl-right">${rightCities(k)}
  <p class="pl-share-note">${esc(t.placesShareNote)}</p>${shelvesFor([slug(k.code), k.region])}</div>
</div>`,
        tail: OPEN_SCRIPT,
      }));
    }
  }
  return countries.length;
}
