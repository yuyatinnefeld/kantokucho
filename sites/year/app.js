// 同じ年：横が西暦、段が地域の点図。赤い点は作品1本、青い点は監督が生まれた年。
// 点を押すとその1本だけ、点のないところを押すとその年の全部が下に出る。
// #1959 で開くとその年の前後が、#d=監督id で開くとその監督が選ばれた状態になる。
(function () {
  // ページに埋めこむのは文言だけ。監督は assets/data/core.json、作品は年代ごとのファイルから読む（sites/data/kdata.js）
  var CFG = JSON.parse(document.getElementById('data').textContent);
  KDATA.core().then(function (C) {
  KDATA.films('all').then(function (rows) {
  var LANG = CFG.lang, T = CFG.t;
  var byId = C.byId;
  var REGIONS = ['east-asia', 'south-southeast-asia', 'middle-east', 'africa', 'europe', 'north-america', 'latin-america', 'oceania'];
  var DEFAULT_FROM = 1950;
  function pick(o) { return (o && (o[LANG] || o.ja || o.en)) || ''; }
  function fill(s, o) { return s.replace(/\{(\w+)\}/g, function (m, k) { return k in o ? o[k] : m; }); }
  function h(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
  function s(tag, attrs, text) { var n = document.createElementNS('http://www.w3.org/2000/svg', tag); for (var k in attrs) n.setAttribute(k, attrs[k]); if (text != null) n.textContent = text; return n; }
  function $(sel) { return document.querySelector(sel); }
  function button(box, text, on) { var b = h('button', 'chip', text); b.type = 'button'; b.addEventListener('click', on); box.appendChild(b); return b; }

  var films = rows.filter(function (x) { return byId[x[3]]; }).map(function (x) { return { birth: false, y: x[2], d: byId[x[3]], ja: x[0], en: x[1] }; });
  var births = C.directors.filter(function (d) { return d.born; }).map(function (d) { return { birth: true, y: d.born, d: d }; });
  var FIRST = births.reduce(function (m, i) { return Math.min(m, i.y); }, 1850);
  var LAST = films.reduce(function (m, i) { return Math.max(m, i.y); }, new Date().getFullYear());

  var from, to, year = null, kind = 'all', mv = null, dir = null, picked = null, before = null;
  var regions = {};
  var dots = [], items = [], geo = null;

  function code(d) { return d.region ? d.region.code : ''; }
  function shown(r) { return !Object.keys(regions).length || regions[r]; }
  function movement() { return C.movements.filter(function (m) { return m.id === mv; })[0]; }
  // 仲間や監督を指定している間、その人たちかどうか
  function member(d) { return (!mv || movement().members.indexOf(d.id) >= 0) && (!dir || d.id === dir); }
  function titleOf(f) { return LANG === 'ja' ? (f.ja || f.en) : (f.en || f.ja); }
  function keyOf(i) { return (i.birth ? 'b' : 'f') + '|' + i.d.id + '|' + i.y + '|' + (i.birth ? '' : i.en || i.ja); }
  function collect() {
    var list = kind === 'birth' ? [] : films.slice();
    if (kind !== 'film') list = list.concat(births);
    return list.filter(function (i) { return i.y >= from && i.y <= to && shown(code(i.d)); });
  }

  // ───── 絞り込みの部品 ─────
  var fromSel = $('#yfrom'), toSel = $('#yto'), prev = $('.prev'), next = $('.next');
  for (var y = FIRST; y <= LAST; y++) { fromSel.appendChild(new Option(y, y)); toSel.appendChild(new Option(y, y)); }
  var regionName = {};
  C.directors.forEach(function (d) { if (d.region) regionName[d.region.code] = d.region; });
  var order = REGIONS.filter(function (r) { return regionName[r]; });
  var regionBox = $('#yregions'), kindBox = $('#ykinds');
  var allRegions = button(regionBox, T.all, function () { regions = {}; changed(); });
  var regionBtns = order.map(function (r) {
    return [r, button(regionBox, pick(regionName[r]), function () { if (regions[r]) delete regions[r]; else regions[r] = true; changed(); })];
  });
  var kindBtns = [['all', T.all], ['film', T.films], ['birth', T.births]].map(function (k) {
    return [k[0], button(kindBox, k[1], function () { kind = k[0]; year = null; changed(); })];
  });
  var mvSel = $('#ymv');
  C.movements.forEach(function (m) { mvSel.appendChild(new Option(pick(m.name), m.id)); });

  function changed() { picked = null; draw(); }
  // 仲間か監督を選ぶと（どちらか一方）、その人たちの期間に合わせる。外すと元の期間に戻る
  function narrow(nextMv, nextDir) {
    var was = mv || dir, now = nextMv || nextDir;
    if (now && !was) before = [from, to];
    if (!now && before) { from = before[0]; to = before[1]; }
    mv = nextMv; dir = nextDir; year = null;
    mvSel.value = mv || '';
    q.value = dir ? pick(byId[dir].name) : '';
    clearDir.hidden = !dir;
    if (now) {
      var ys = films.filter(function (i) { return member(i.d) && shown(code(i.d)); }).map(function (i) { return i.y; });
      if (dir && byId[dir].born) ys.push(byId[dir].born);
      if (ys.length) { from = Math.min.apply(null, ys); to = Math.max.apply(null, ys); }
    }
    changed();
  }
  fromSel.addEventListener('change', function () { from = +fromSel.value; if (to < from) to = from; year = null; changed(); });
  toSel.addEventListener('change', function () { to = +toSel.value; if (from > to) from = to; year = null; changed(); });
  // ← → は今の期間の長さだけずらす
  function shift(step) { var len = to - from; from = Math.max(FIRST, Math.min(LAST - len, from + step * (len + 1))); to = from + len; year = null; changed(); }
  prev.addEventListener('click', function () { shift(-1); });
  next.addEventListener('click', function () { shift(1); });
  mvSel.addEventListener('change', function () { narrow(mvSel.value || null, null); });

  // ───── 監督を探す（名前・国） ─────
  var q = $('#q'), sugg = $('#sugg'), clearDir = $('#dirclear');
  function norm(v) { return String(v || '').normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/澤/g, '沢').replace(/[邊邉]/g, '辺').replace(/[﨑嵜]/g, '崎').replace(/髙/g, '高'); }
  var findable = C.directors.filter(function (d) { return d.nFilms || d.born; });
  findable.forEach(function (d) { d._k = norm([d.name.ja, d.name.en, d.country && d.country.ja, d.country && d.country.en].join(' ')); });
  var hits = [], cur = -1;
  function closeS() { sugg.hidden = true; sugg.textContent = ''; q.setAttribute('aria-expanded', 'false'); hits = []; cur = -1; }
  function findS(raw) {
    var words = norm(raw).split(/[\s　]+/).filter(Boolean);
    if (!words.length) return [];
    return findable.filter(function (d) { return words.every(function (w) { return d._k.indexOf(w) >= 0; }); }).slice(0, 10);
  }
  function chooseS(d) { closeS(); q.blur(); history.replaceState(null, '', '#d=' + d.id); narrow(null, d.id); }
  function markS() { Array.prototype.forEach.call(sugg.children, function (li, i) { li.setAttribute('aria-selected', i === cur ? 'true' : 'false'); }); }
  function showS() {
    hits = findS(q.value); sugg.textContent = ''; cur = -1;
    if (!q.value.trim()) { closeS(); return; }
    if (!hits.length) sugg.appendChild(h('li', 'none', T.noMatch));
    hits.forEach(function (d, i) {
      var li = h('li');
      li.setAttribute('role', 'option');
      li.appendChild(h('span', 'n', pick(d.name)));
      if (d.country) li.appendChild(h('span', 'o', pick(d.country)));
      li.addEventListener('pointerdown', function (ev) { ev.preventDefault(); chooseS(d); });
      li.addEventListener('mouseenter', function () { cur = i; markS(); });
      sugg.appendChild(li);
    });
    sugg.hidden = false; q.setAttribute('aria-expanded', 'true');
  }
  function dropDir() { history.replaceState(null, '', location.pathname + location.search); narrow(mv, null); }
  q.addEventListener('input', function () { if (!q.value.trim() && dir) { closeS(); dropDir(); } else showS(); });
  q.addEventListener('blur', function () { setTimeout(closeS, 150); });
  q.addEventListener('keydown', function (ev) {
    if (sugg.hidden || !hits.length) return;
    if (ev.key === 'ArrowDown') { ev.preventDefault(); cur = (cur + 1) % hits.length; markS(); }
    else if (ev.key === 'ArrowUp') { ev.preventDefault(); cur = (cur - 1 + hits.length) % hits.length; markS(); }
    else if (ev.key === 'Escape') { closeS(); }
  });
  q.form.addEventListener('submit', function (ev) { ev.preventDefault(); var list = hits.length ? hits : findS(q.value); if (list.length) chooseS(list[cur >= 0 ? cur : 0]); });
  clearDir.addEventListener('click', dropDir);

  // ───── 図 ─────
  var chart = $('#ychart');
  function draw() {
    fromSel.value = from; toSel.value = to; prev.disabled = from <= FIRST; next.disabled = to >= LAST;
    allRegions.setAttribute('aria-pressed', !Object.keys(regions).length);
    regionBtns.forEach(function (b) { b[1].setAttribute('aria-pressed', !!regions[b[0]]); });
    kindBtns.forEach(function (b) { b[1].setAttribute('aria-pressed', kind === b[0]); });
    items = collect(); dots = [];
    var mine = items.filter(function (i) { return member(i.d); });
    if (year == null || year < from || year > to) {
      // 最初は、いちばん古い作品の年を開く
      var ys = mine.filter(function (i) { return !i.birth; });
      if (!ys.length) ys = mine;
      year = ys.length ? ys.reduce(function (m, i) { return Math.min(m, i.y); }, ys[0].y) : from;
    }
    var nFilms = items.filter(function (i) { return !i.birth; }).length;
    var line = fill(kind === 'birth' ? T.rangeBirths : T.rangeFilms, { from: from, to: to, n: kind === 'birth' ? mine.length : nFilms });
    if (mv && kind !== 'birth') line += fill(T.ofGroup, { n: mine.filter(function (i) { return !i.birth; }).length });
    $('.ycount').textContent = line;

    var W = chart.clientWidth, narrowScreen = W < 560, L = narrowScreen ? 10 : 188, R = 14, col = (W - L - R) / (to - from + 1);
    // 点の大きさと、1年の列に横に何個並べるかは、期間の長さで決まる
    var size = Math.max(3, Math.min(9, col)), per = Math.max(1, Math.floor((col - 1) / size));
    function x(v) { return L + (v - from) * col; }
    var svg = s('svg', { role: 'img', tabindex: '0', 'aria-label': fill(T.chartLabel, { from: from, to: to }) });
    var top = 22;
    var bands = order.filter(shown).map(function (r) {
      var own = items.filter(function (i) { return code(i.d) === r; }), byY = {};
      own.forEach(function (i) { (byY[i.y] = byY[i.y] || []).push(i); });
      var tall = Object.keys(byY).reduce(function (m, k) { return Math.max(m, Math.ceil(byY[k].length / per)); }, 0);
      var b = { name: pick(regionName[r]), n: own.filter(function (i) { return i.birth === (kind === 'birth'); }).length, empty: !own.length, byY: byY, top: top, h: Math.max(40, tall * size + 12) + (narrowScreen ? 22 : 0) };
      top += b.h;
      return b;
    });
    var H = top + 6;
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H); svg.setAttribute('height', H);
    var gaps = [1, 2, 5, 10, 20, 25, 50], gap = 50;
    for (var g = 0; g < gaps.length; g++) if (gaps[g] * col >= (narrowScreen ? 44 : 56)) { gap = gaps[g]; break; }
    for (var v = Math.ceil(from / gap) * gap; v <= to; v += gap) {
      svg.appendChild(s('line', { class: 'grid', x1: x(v) + col / 2, x2: x(v) + col / 2, y1: 18, y2: H - 4 }));
      svg.appendChild(s('text', { x: x(v) + col / 2, y: 12, 'text-anchor': 'middle' }, v));
    }
    var band = s('rect', { class: 'band', x: x(year), y: 18, width: col, height: H - 22 });
    svg.appendChild(band);
    bands.forEach(function (b) {
      svg.appendChild(s('line', { class: 'rule', x1: 0, x2: W, y1: b.top, y2: b.top }));
      var base = b.top + b.h - 6;
      svg.appendChild(s('text', { class: 'r', x: narrowScreen ? 4 : 0, y: narrowScreen ? b.top + 17 : b.top + b.h / 2 + 4 }, b.name + '　' + b.n));
      if (b.empty) svg.appendChild(s('text', { x: L + 10, y: b.top + b.h / 2 + (narrowScreen ? 14 : 4) }, T.empty));
      Object.keys(b.byY).forEach(function (k) {
        b.byY[k].forEach(function (i, n) {
          var cx = x(+k) + (col - per * size) / 2 + (n % per + .5) * size, cy = base - (Math.floor(n / per) + .5) * size;
          var node = s('circle', { class: 'dot' + (i.birth ? ' birth' : ''), cx: cx, cy: cy, r: size * .42 });
          dots.push({ cx: cx, cy: cy, r: size * .42, i: i, node: node });
          svg.appendChild(node);
        });
      });
    });
    // 点は小さいので、押した場所にいちばん近い点を選ぶ。近くに点がなければ年の列
    var area = s('rect', { class: 'area', x: L, y: 18, width: W - L - R, height: H - 22 });
    area.addEventListener('click', function (ev) {
      var box = svg.getBoundingClientRect(), px = (ev.clientX - box.left) * W / box.width, py = (ev.clientY - box.top) * H / box.height;
      var best = null, near = 11;
      dots.forEach(function (o) {
        if (!member(o.i.d)) return;
        var dist = Math.hypot(o.cx - px, o.cy - py);
        if (dist < near) { near = dist; best = o; }
      });
      if (best) { picked = keyOf(best.i); year = best.i.y; paint(); }
      else selectYear(Math.floor((px - L) / col) + from);
    });
    svg.appendChild(area);
    // キーボードでは ← → で年を動かす
    svg.addEventListener('keydown', function (ev) {
      if (ev.key !== 'ArrowLeft' && ev.key !== 'ArrowRight') return;
      ev.preventDefault(); selectYear(year + (ev.key === 'ArrowLeft' ? -1 : 1));
    });
    geo = { band: band, x: x };
    var focused = chart.contains(document.activeElement);
    chart.textContent = ''; chart.appendChild(svg);
    if (focused) svg.focus();
    paint();
  }
  function selectYear(v) {
    year = Math.max(from, Math.min(to, v)); picked = null;
    if (!dir) history.replaceState(null, '', '#' + year);
    paint();
  }

  // ───── 下に出すもの ─────
  var card = $('#ycard'), list = $('#ylist');
  function link(d) {
    if (d.hasPage) { var a = h('a', 'who', pick(d.name)); a.href = '../d/' + d.id + '/'; return a; }
    return h('span', 'who', pick(d.name));
  }
  // 観帳の＋（ほかのページと同じ鍵。押した後の保存は kancho.js がする）
  var KAN = {};
  function loadKan() { try { KAN = (JSON.parse(localStorage.getItem('kancho-v1') || '{}').items) || {}; } catch (e) { KAN = {}; } }
  function kan(f) {
    var d = f.d;
    var key = d.id + '~' + f.y + '~' + String(f.en || f.ja || '').toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^\p{L}\p{N}]+/gu, '');
    var b = h('button', 'kan'); b.type = 'button';
    var at = { 'data-k': key, 'data-y': f.y, 'data-ja': f.ja || '', 'data-en': f.en || '', 'data-d': d.id, 'data-dja': d.name.ja || d.name.en, 'data-den': d.name.en || d.name.ja, 'aria-pressed': KAN[key] ? 'true' : 'false', 'data-s': KAN[key] ? (KAN[key].seen ? 'seen' : 'want') : '' };
    Object.keys(at).forEach(function (k) { b.setAttribute(k, at[k]); });
    b.appendChild(h('span', 'kan-off', '＋')); b.appendChild(h('span', 'kan-want', '★')); b.appendChild(h('span', 'kan-seen', '✓'));
    return b;
  }
  function row(i, withYear) {
    var li = h('li', i.birth ? 'birth' : ''), d = i.d;
    if (withYear) li.appendChild(h('span', 'yr', String(i.y)));
    var by = h('span', 'by');
    if (!i.birth) {
      var title = h('span', 'ft', titleOf(i)), other = LANG === 'ja' ? i.en : i.ja;
      title.appendChild(kan(i));
      if (other && other !== titleOf(i)) title.appendChild(h('span', 'orig', other));
      li.appendChild(title);
    }
    by.appendChild(link(d));
    if (d.country) by.appendChild(h('span', 'ctry', pick(d.country)));
    if (i.birth) by.appendChild(h('span', 'ev', T.bornEv));
    else if (d.born) by.appendChild(h('span', 'age', fill(T.age, { n: i.y - d.born })));
    li.appendChild(by);
    return li;
  }
  function paint() {
    var one = picked && items.filter(function (i) { return keyOf(i) === picked; })[0];
    if (!one) picked = null;
    dots.forEach(function (o) {
      var on = !!one && keyOf(o.i) === picked;
      o.node.classList.toggle('dim', one ? !on : !member(o.i.d));
      o.node.classList.toggle('on', on);
      o.node.setAttribute('r', on ? o.r + 1.5 : o.r);
    });
    geo.band.setAttribute('x', geo.x(year));
    geo.band.style.display = one || dir ? 'none' : '';
    document.title = dir ? fill(T.dTitle, { name: pick(byId[dir].name) }) : fill(T.title, { year: year });
    loadKan();
    card.textContent = ''; list.textContent = '';

    if (one) { // 押した1本だけ
      var ul1 = h('ul', 'yfilms'); ul1.appendChild(row(one, true)); card.appendChild(ul1);
      var back = h('button', 'chip back', dir ? fill(T.backDir, { name: pick(byId[dir].name) }) : fill(T.backYear, { year: year }));
      back.type = 'button'; back.addEventListener('click', function () { picked = null; paint(); });
      card.appendChild(back);
      return;
    }
    if (dir) { // 監督を指定している間は、その人の全部を年の順に
      var d = byId[dir], own = items.filter(function (i) { return i.d.id === dir; }).sort(function (a, b) { return b.birth - a.birth || a.y - b.y; });
      card.appendChild(h('b', null, pick(d.name)));
      card.appendChild(h('p', null, fill(T.rangeFilms, { from: from, to: to, n: own.filter(function (i) { return !i.birth; }).length })));
      var ul2 = h('ul', 'yfilms');
      own.forEach(function (i) { ul2.appendChild(row(i, true)); });
      if (d.died && d.died >= from) { var li = h('li', 'birth'); li.appendChild(h('span', 'yr', String(d.died))); li.appendChild(h('span', 'by', T.diedEv)); ul2.appendChild(li); }
      list.appendChild(ul2);
      return;
    }
    var now = items.filter(function (i) { return i.y === year && member(i.d); });
    var nF = now.filter(function (i) { return !i.birth; }).length;
    card.appendChild(h('b', null, fill(T.yearHead, { year: year }) + (mv ? '　' + pick(movement().name) : '')));
    card.appendChild(h('p', null, fill(T.yearSum, { n: nF, m: now.length - nF })));
    if (!now.length) list.appendChild(h('p', 'none', T.emptyYear));
    order.filter(shown).forEach(function (r) {
      var own = now.filter(function (i) { return code(i.d) === r; });
      if (!own.length) return;
      // 作品は撮ったときの年齢の若い順、そのあとに生まれた監督
      own.sort(function (a, b) { return a.birth - b.birth || (b.d.born || 0) - (a.d.born || 0) || pick(a.d.name).localeCompare(pick(b.d.name)); });
      var sec = h('section'), ul = h('ul', 'yfilms');
      sec.appendChild(h('h2', null, pick(regionName[r]) + '　' + own.filter(function (i) { return i.birth === (kind === 'birth'); }).length));
      own.forEach(function (i) { ul.appendChild(row(i)); });
      sec.appendChild(ul); list.appendChild(sec);
    });
  }

  // ───── URL の # を読む ─────
  function fromHash() {
    var dm = location.hash.match(/^#d=([a-z0-9-]+)$/);
    if (dm && byId[dm[1]]) { if (from == null) { from = DEFAULT_FROM; to = LAST; } narrow(null, dm[1]); return; }
    var want = parseInt(location.hash.slice(1), 10);
    mv = null; dir = null; before = null; picked = null; mvSel.value = ''; q.value = ''; clearDir.hidden = true;
    if (isNaN(want)) { from = DEFAULT_FROM; to = LAST; year = null; }
    else { year = Math.max(FIRST, Math.min(LAST, want)); from = Math.max(FIRST, year - 5); to = Math.min(LAST, year + 5); }
    draw();
  }
  window.addEventListener('hashchange', fromHash);
  fromHash();
  var width = chart.clientWidth;
  new ResizeObserver(function () { if (chart.clientWidth !== width) { width = chart.clientWidth; draw(); } }).observe(chart);
  });
  });
})();
