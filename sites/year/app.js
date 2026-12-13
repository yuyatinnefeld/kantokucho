// 同じ年：1年を年鑑のように一枚で見せる。大きな年と前後への矢印、年を選ぶための目盛り、
// 違う地域の作品をつないだ一文、地域ごとの数本（残りは「ほか○本」）、この年に生まれた監督。
// #1959 で開くとその年になる。監督ページと棚の作品の年からここへ飛べる。
(function () {
  // ページに埋めこむのは文言と作品の点数だけ。監督は assets/data/core.json、作品は年代ごとのファイルから読む（sites/data/kdata.js）
  var CFG = JSON.parse(document.getElementById('data').textContent);
  KDATA.core().then(function (C) {
  KDATA.films('all').then(function (rows) {
  var LANG = CFG.lang, T = CFG.t, FAME = CFG.fame;
  var byId = C.byId;
  // 地域は西から東へ、世界を一周する順
  var REGIONS = ['europe', 'middle-east', 'africa', 'south-southeast-asia', 'east-asia', 'oceania', 'north-america', 'latin-america'];
  var DEFAULT_YEAR = 1959, SHOW = 2, BORN_SHOW = 6, SPAN = 11;
  function pick(o) { return (o && (o[LANG] || o.ja || o.en)) || ''; }
  function fill(s, o) { return s.replace(/\{(\w+)\}/g, function (m, k) { return k in o ? o[k] : m; }); }
  function h(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
  function btn(cls, text, on) { var b = h('button', cls, text); b.type = 'button'; if (on) b.addEventListener('click', on); return b; }
  function $(sel) { return document.querySelector(sel); }

  // 監督のよく知られている度合い：影響の線で「影響を与えた側」に出てくる回数
  var renown = {};
  C.influences.forEach(function (e) { renown[e.from] = (renown[e.from] || 0) + 1; });
  function titleOf(f) { return LANG === 'ja' ? (f.ja || f.en) : (f.en || f.ja); }
  var films = rows.filter(function (x) { return byId[x[3]]; }).map(function (x) {
    var f = { ja: x[0], en: x[1], y: x[2], d: byId[x[3]] };
    // 作品の点数が先、同じなら監督の知られ方。表示する言語の題名がある作品を少し上に
    f.score = (FAME[f.d.id + '|' + (f.ja || f.en)] || 0) * 1000 + (f[LANG] ? 100 : 0) + (renown[f.d.id] || 0);
    return f;
  });
  var FIRST = films.reduce(function (m, f) { return Math.min(m, f.y); }, 3000);
  var LAST = films.reduce(function (m, f) { return Math.max(m, f.y); }, 0);

  var year = DEFAULT_YEAR, region = '', open = {};
  function code(d) { return d.region ? d.region.code : ''; }
  function inRegion(d) { return !region || code(d) === region; }
  var regionName = {};
  C.directors.forEach(function (d) { if (d.region) regionName[d.region.code] = d.region; });
  var order = REGIONS.filter(function (r) { return regionName[r]; });

  // ───── 年を選ぶ ─────
  var sel = $('#ypick'), prev = $('.yprev'), next = $('.ynext'), bars = $('.ybars'), ends = $('.yends');
  for (var y = LAST; y >= FIRST; y--) sel.appendChild(new Option(y, y));
  function go(v) {
    year = Math.max(FIRST, Math.min(LAST, v)); open = {};
    history.replaceState(null, '', '#' + year);
    render();
  }
  sel.addEventListener('change', function () { go(+sel.value); });
  prev.addEventListener('click', function () { go(year - 1); });
  next.addEventListener('click', function () { go(year + 1); });
  var swipeStart = null;
  bars.addEventListener('touchstart', function (e) {
    if (e.touches.length !== 1) { swipeStart = null; return; }
    swipeStart = { x: e.touches[0].clientX, y: e.touches[0].clientY };
  }, { passive: true });
  bars.addEventListener('touchend', function (e) {
    if (!swipeStart || e.changedTouches.length !== 1) { swipeStart = null; return; }
    var dx = e.changedTouches[0].clientX - swipeStart.x;
    var dy = e.changedTouches[0].clientY - swipeStart.y;
    swipeStart = null;
    if (Math.abs(dx) < 40 || Math.abs(dx) < Math.abs(dy) * 1.2) return;
    go(year + (dx < 0 ? 1 : -1));
  }, { passive: true });
  bars.addEventListener('touchcancel', function () { swipeStart = null; }, { passive: true });
  function renderYear(count) {
    sel.value = year;
    [[prev, year - 1, '‹ ' + (year - 1)], [next, year + 1, (year + 1) + ' ›']].forEach(function (x) {
      var off = x[1] < FIRST || x[1] > LAST;
      x[0].textContent = x[2]; x[0].disabled = off; x[0].style.visibility = off ? 'hidden' : '';
    });
    // 目盛り：選んでいる年のまわりだけを出す。高さはその年の本数
    var from = Math.max(FIRST, Math.min(LAST - SPAN + 1, year - Math.floor(SPAN / 2))), to = from + SPAN - 1;
    var max = 1;
    for (var v = from; v <= to; v++) max = Math.max(max, count[v] || 0);
    var focused = bars.contains(document.activeElement);
    bars.textContent = '';
    for (v = from; v <= to; v++) (function (v) {
      var b = btn(v === year ? 'on' : '', null, function () { go(v); });
      b.setAttribute('aria-label', fill(T.bar, { year: v, n: count[v] || 0 }));
      b.title = fill(T.bar, { year: v, n: count[v] || 0 });
      if (v === year) b.setAttribute('aria-current', 'true');
      var i = h('i'); i.style.height = (6 + Math.round(60 * (count[v] || 0) / max)) + 'px'; b.appendChild(i);
      bars.appendChild(b);
    })(v);
    if (focused) bars.querySelector('.on').focus();
    ends.firstChild.textContent = from; ends.lastChild.textContent = to;
  }

  // ───── 地域でしぼる ─────
  var box = $('#yregions');
  var chips = [''].concat(order).map(function (r) {
    var b = btn('chip', r ? pick(regionName[r]) : T.all, function () {
      region = r; open = {}; render();
    });
    box.appendChild(b);
    return [r, b];
  });

  // ───── 冒頭の一文 ─────
  // 違う地域から、点の高い作品を3本まで。地域をしぼっているときは、違う監督で3本
  function opening(list) {
    var picks = [], used = {};
    list.slice().sort(function (a, b) { return b.score - a.score; }).forEach(function (f) {
      var k = region ? f.d.id : code(f.d);
      if (picks.length < 3 && !used[k]) { used[k] = true; picks.push(f); }
    });
    if (!picks.length) return T.noFilms;
    picks.sort(function (a, b) { return order.indexOf(code(a.d)) - order.indexOf(code(b.d)); });
    var o = {};
    picks.forEach(function (f, i) { o['d' + (i + 1)] = pick(f.d.name); o['f' + (i + 1)] = titleOf(f); });
    return fill(T['line' + picks.length], o);
  }

  // ───── 作品 ─────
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
  function link(d) {
    if (d.hasPage) { var a = h('a', 'who', pick(d.name)); a.href = '../d/' + d.id + '/'; return a; }
    return h('span', 'who', pick(d.name));
  }
  function row(f) {
    var li = h('li'), body = h('div'), by = h('span', 'by');
    body.appendChild(h('b', 'ft', titleOf(f)));
    by.appendChild(link(f.d));
    if (f.d.born) by.appendChild(document.createTextNode(' ・ ' + fill(T.age, { n: f.y - f.d.born })));
    body.appendChild(by); li.appendChild(body); li.appendChild(kan(f));
    return li;
  }
  function renderList(list) {
    var out = $('.ylist');
    out.textContent = '';
    order.forEach(function (r) {
      var own = list.filter(function (f) { return code(f.d) === r; }).sort(function (a, b) { return b.score - a.score || pick(a.d.name).localeCompare(pick(b.d.name)); });
      if (!own.length) return;
      var sec = h('section'), ul = h('ul');
      sec.appendChild(h('h2', null, pick(regionName[r])));
      // 残りが1本だけなら、隠さずに出す
      var n = open[r] || own.length <= SHOW + 1 ? own.length : SHOW;
      own.slice(0, n).forEach(function (f) { ul.appendChild(row(f)); });
      sec.appendChild(ul);
      if (own.length > SHOW + 1) {
        var more = btn('ymore', open[r] ? T.less : fill(T.more, { n: own.length - SHOW }), function () {
          open[r] = !open[r]; renderList(list);
          var again = out.querySelector('[data-r="' + r + '"]'); if (again) again.focus();
        });
        more.setAttribute('data-r', r); more.setAttribute('aria-expanded', !!open[r]);
        sec.appendChild(more);
      }
      out.appendChild(sec);
    });
  }

  // ───── この年に生まれた監督 ─────
  function renderBorn(born) {
    var out = $('.yborn');
    out.textContent = ''; out.hidden = !born.length;
    if (!born.length) return;
    out.appendChild(h('h2', null, T.bornHead));
    var p = h('p'), all = open.born || born.length <= BORN_SHOW + 1;
    (all ? born : born.slice(0, BORN_SHOW)).forEach(function (d, i) {
      if (i) p.appendChild(document.createTextNode(T.sep));
      p.appendChild(link(d));
    });
    if (born.length > BORN_SHOW + 1) {
      p.appendChild(document.createTextNode(' '));
      var more = btn('ymore', open.born ? T.less : fill(T.bornMore, { n: born.length - BORN_SHOW }), function () {
        open.born = !open.born; renderBorn(born);
        out.querySelector('.ymore').focus();
      });
      more.setAttribute('aria-expanded', !!open.born);
      p.appendChild(more);
    }
    out.appendChild(p);
  }

  function render() {
    var count = {};
    films.forEach(function (f) { if (inRegion(f.d)) count[f.y] = (count[f.y] || 0) + 1; });
    var list = films.filter(function (f) { return f.y === year && inRegion(f.d); });
    var born = C.directors.filter(function (d) { return d.born === year && inRegion(d); })
      .sort(function (a, b) { return (renown[b.id] || 0) - (renown[a.id] || 0) || pick(a.name).localeCompare(pick(b.name)); });
    document.title = fill(T.title, { year: year });
    renderYear(count);
    $('.yline').textContent = opening(list);
    $('.ycount').textContent = fill(T.count, { n: list.length, m: born.length });
    chips.forEach(function (c) { c[1].setAttribute('aria-pressed', region === c[0]); });
    loadKan();
    renderList(list);
    renderBorn(born);
  }

  // ───── URL の # を読む ─────
  function fromHash() {
    var want = parseInt(location.hash.slice(1), 10);
    year = Math.max(FIRST, Math.min(LAST, isNaN(want) ? DEFAULT_YEAR : want)); open = {};
    render();
  }
  window.addEventListener('hashchange', fromHash);
  fromHash();
  });
  });
})();
