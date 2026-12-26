// 国のページの地図：点でできた大陸（JS なしの SVG）の上に、都市の点を置く。
// 陸地は点で埋めた絵にして、地図の細かさを競わず、「だいたいどこか」を見せる。
// 点と名前は HTML（押せる大きさ・画面が狭くても同じ字の大きさ）、大陸の絵だけを SVG にする。
import { readFileSync } from 'node:fs';
import { esc } from '../../scripts/lib.mjs';

// 陸地：Natural Earth（パブリックドメイン）の 1:50m land を、南極と小さな島を除いて間引いたもの（sites/places/land.json）。
// 各要素は 1つの輪で、[経度, 緯度, 経度, 緯度, …] の並び
const LAND = JSON.parse(readFileSync(new URL('./land.json', import.meta.url), 'utf8'));

// 国の地図の範囲 [西, 東, 北, 南]。data の maps にあればそれ、なければ都市の位置を囲んで、広めにとる
export function mapBox(code, cities, maps = {}) {
  if (maps[code]) return maps[code];
  const lons = cities.map((c) => c.lon), lats = cities.map((c) => c.lat);
  const cx = (Math.min(...lons) + Math.max(...lons)) / 2, cy = (Math.min(...lats) + Math.max(...lats)) / 2;
  const w = Math.max((Math.max(...lons) - Math.min(...lons)) * 1.8, 20), h = Math.max((Math.max(...lats) - Math.min(...lats)) * 1.8, w / 2);
  return [cx - w / 2, cx + w / 2, Math.min(cy + h / 2, 84), Math.max(cy - h / 2, -58)];
}

// uid: 同じページに地図が2つ以上あるとき、点の模様の id がぶつからないための名前
// dotMin・dotK: 点の大きさ（px）＝ dotMin + 作品数 × dotK。世界地図は小さめにする
// pins: [{ id, name, lon, lat, count, href?, region? }]（href は省略すると #id、region は一覧の絞り込み用）。title: 地図の読み上げ名。countLabel: 作品数の文言を返す関数
export function countryMap({ box, pins, title, countLabel, dotMin = 14, dotK = 0.9, uid = 'm', names = true }) {
  const [w0, e0, n0, s0] = box;
  const k = Math.cos((((n0 + s0) / 2) * Math.PI) / 180); // 緯度が高いほど、横を縮める
  const vw = (e0 - w0) * k, vh = n0 - s0;
  const X = (lon) => ((lon - w0) * k).toFixed(2), Y = (lat) => (n0 - lat).toFixed(2);
  // 範囲に入る輪だけを描く。範囲の外の点は、範囲の少し外に寄せて、points を減らす（見える部分の形は変わらない）
  const mx = (e0 - w0) * 0.25, my = (n0 - s0) * 0.25;
  const cl = (v, lo, hi) => Math.min(Math.max(v, lo), hi);
  const paths = LAND.map((flat) => {
    let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
    for (let i = 0; i < flat.length; i += 2) { minX = Math.min(minX, flat[i]); maxX = Math.max(maxX, flat[i]); minY = Math.min(minY, flat[i + 1]); maxY = Math.max(maxY, flat[i + 1]); }
    if (maxX < w0 || minX > e0 || maxY < s0 || minY > n0) return '';
    const seg = []; let last = '';
    for (let i = 0; i < flat.length; i += 2) {
      const p = X(cl(flat[i], w0 - mx, e0 + mx)) + ' ' + Y(cl(flat[i + 1], s0 - my, n0 + my));
      if (p !== last) seg.push(p);
      last = p;
    }
    return seg.length < 3 ? '' : '<path d="M' + seg.join(' L') + ' Z"/>';
  }).join('');
  const cell = Math.max(vw / 120, 0.05); // 点の間隔：地図の幅の約 1/120
  const lonLines = [];
  for (let lo = Math.ceil(w0 / 10) * 10; lo <= e0; lo += 10) lonLines.push('<line x1="' + X(lo) + '" x2="' + X(lo) + '" y1="0" y2="' + vh + '"/>');
  const latLines = [];
  for (let la = Math.ceil(s0 / 10) * 10; la <= n0; la += 10) latLines.push('<line y1="' + Y(la) + '" y2="' + Y(la) + '" x1="0" x2="' + vw.toFixed(2) + '"/>');
  const c2 = (cell / 2).toFixed(3);
  const svg = '<svg class="pm-svg" viewBox="0 0 ' + vw.toFixed(2) + ' ' + vh.toFixed(2) + '" role="img" aria-label="' + esc(title) + '" preserveAspectRatio="xMidYMid slice">'
    + '<defs><pattern id="pm-dots-' + uid + '" width="' + cell.toFixed(3) + '" height="' + cell.toFixed(3) + '" patternUnits="userSpaceOnUse"><circle cx="' + c2 + '" cy="' + c2 + '" r="' + (cell * 0.28).toFixed(3) + '"/></pattern></defs>'
    + '<g class="pm-grid">' + lonLines.join('') + latLines.join('') + '</g><g class="pm-land" fill="url(#pm-dots-' + uid + ')">' + paths + '</g></svg>';
  // 名前の置き場所：上・下・右・左の順に、ほかの名前や点と重ならない向きを選ぶ。どこも空いていなければ、押す・触れるまで隠す
  // （字の大きさは px なので、地図の幅を 900px として、割合に直して見積もる。厳密ではなく、目安）
  const W = 900, H = W / (vw / vh);
  const dotPx = (p) => dotMin + Math.min(p.count, 30) * dotK;
  const pos = pins.map((p) => ({ ...p, x: ((p.lon - w0) / (e0 - w0)) * 100, y: ((n0 - p.lat) / (n0 - s0)) * 100, r: dotPx(p) / 2 }));
  const rects = pos.map((p) => ({ x0: p.x - (p.r / W) * 100, x1: p.x + (p.r / W) * 100, y0: p.y - (p.r / H) * 100, y1: p.y + (p.r / H) * 100 })); // 点そのもの
  const hit = (a, c) => a.x0 < c.x1 && c.x0 < a.x1 && a.y0 < c.y1 && c.y0 < a.y1;
  const placed = [];
  const html = [...pos].sort((p, q) => q.count - p.count).map((p) => {
    const lw = ((p.name.length * 13 + 36) / W) * 100, lh = (22 / H) * 100, gx = (p.r + 3) / W * 100, gy = (p.r + 3) / H * 100;
    const cand = {
      '': { x0: p.x - lw / 2, x1: p.x + lw / 2, y0: p.y - gy - lh, y1: p.y - gy },
      below: { x0: p.x - lw / 2, x1: p.x + lw / 2, y0: p.y + gy, y1: p.y + gy + lh },
      right: { x0: p.x + gx, x1: p.x + gx + lw, y0: p.y - lh / 2, y1: p.y + lh / 2 },
      left: { x0: p.x - gx - lw, x1: p.x - gx, y0: p.y - lh / 2, y1: p.y + lh / 2 },
    };
    let side = 'hidden';
    // 名前を出さない地図（世界・地域）：名前は隠しておき、マウスを載せる・フォーカスしたときだけ出す
    for (const [k, r] of names ? Object.entries(cand) : []) {
      if (r.x0 < 0 || r.x1 > 100 || r.y0 < 0 || r.y1 > 100) continue;
      if (placed.some((c) => hit(r, c)) || rects.some((c, i) => pos[i] !== p && hit(r, c))) continue;
      side = k; placed.push(r); break;
    }
    const label = esc(p.name + '　' + countLabel(p.count));
    return '<a class="pm-pin' + (side ? ' ' + side : '') + '" href="' + esc(p.href || '#' + p.id) + '"' + (p.region ? ' data-region="' + esc(p.region) + '"' : '') + ' style="left:' + p.x.toFixed(2) + '%;top:' + p.y.toFixed(2) + '%;--s:' + Math.round(dotPx(p)) + 'px;--m:' + Math.round(6 + Math.min(p.count, 30) * 0.3) + 'px" aria-label="' + label + '"><i class="pm-dot"></i><span class="pm-name">' + esc(p.name) + '<small>' + p.count + '</small></span></a>';
  }).join('');
  return '<div class="pm" style="aspect-ratio:' + vw.toFixed(2) + ' / ' + vh.toFixed(2) + ';--ar:' + (vw / vh).toFixed(3) + '">' + svg + html + '</div>';
}
