// 同じ年：# の年の作品を、撮ったときの年齢の若い順に一列に並べる。前後の年へは ← → と選択欄で動く。
(function () {
  // ページに埋めこむのは文言だけ。監督は assets/data/core.json、作品は年代ごとのファイルから読む（sites/data/kdata.js）
  var CFG = JSON.parse(document.getElementById('data').textContent);
  KDATA.core().then(function (C) {
  var DATA = { directors: C.directors, lang: CFG.lang, t: CFG.t };
  var LANG = DATA.lang, T = DATA.t;
  var byId = {};
  DATA.directors.forEach(function (d) { byId[d.id] = d; });
  function pick(o) { return (o && (o[LANG] || o.ja || o.en)) || ''; }
  function h(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }

  // 作品のある年だけを選べるようにする
  var count = {};
  Object.keys(C.yearCount).forEach(function (y) { count[y] = C.yearCount[y]; });
  // 年代ごとの作品（読んだものから覚えておく）
  var byDec = {};
  function dec(y) { return Math.floor(y / 10) * 10; }
  function filmsOf(y, then) {
    var k = dec(y);
    if (byDec[k]) return byDec[k];
    KDATA.films(k).then(function (rows) {
      byDec[k] = rows.map(function (x) { return { y: x[2], d: x[3], ja: x[0], en: x[1] }; });
      then();
    });
    return null;
  }
  var years = Object.keys(count).map(Number).sort(function (a, b) { return a - b; });
  var sel = document.getElementById('ypick');
  years.forEach(function (y) { var o = h('option', null, y + '（' + count[y] + '）'); o.value = y; sel.appendChild(o); });
  var list = document.querySelector('.ylist'), cnt = document.querySelector('.ycount'), bornEl = document.querySelector('.yborn');
  var prev = document.querySelector('.prev'), next = document.querySelector('.next');

  function nearest(y) {
    if (count[y]) return y;
    var best = years[0];
    years.forEach(function (v) { if (Math.abs(v - y) < Math.abs(best - y)) best = v; });
    return best;
  }
  function link(d) {
    if (d.hasPage) { var a = h('a', 'who', pick(d.name)); a.href = '../d/' + d.id + '/'; return a; }
    return h('span', 'who', pick(d.name));
  }
  // 観帳の＋（ほかのページと同じ鍵。押した後の保存は kancho.js がする）
  var KAN = {};
  function loadKan() { try { KAN = (JSON.parse(localStorage.getItem('kancho-v1') || '{}').items) || {}; } catch (e) { KAN = {}; } }
  function kan(f, d) {
    var key = d.id + '~' + f.y + '~' + String(f.en || f.ja || '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^\p{L}\p{N}]+/gu, '');
    var b = h('button', 'kan'); b.type = 'button';
    var at = { 'data-k': key, 'data-y': f.y, 'data-ja': f.ja || '', 'data-en': f.en || '', 'data-d': d.id, 'data-dja': d.name.ja || d.name.en, 'data-den': d.name.en || d.name.ja, 'aria-pressed': KAN[key] ? 'true' : 'false', 'data-s': KAN[key] ? (KAN[key].seen ? 'seen' : 'want') : '' };
    Object.keys(at).forEach(function (k) { b.setAttribute(k, at[k]); });
    b.appendChild(h('span', 'kan-off', '＋')); b.appendChild(h('span', 'kan-want', '★')); b.appendChild(h('span', 'kan-seen', '✓'));
    return b;
  }
  // #d=監督id のときは、その監督の出来事（生まれた年・作品・亡くなった年）だけを年の順に並べる
  var lastYear = null;
  function renderDirector(d) {
    if (!d.films) { KDATA.detail(d.id).then(function () { if (!d.films) d.films = []; renderDirector(d); }); return; }
    var mine = d.films.map(function (x) { return { y: x[0], d: d.id, ja: x[1], en: x[2] }; }).sort(function (a, b) { return a.y - b.y; });
    document.title = T.title.replace('{year}', pick(d.name));
    cnt.textContent = T.dCount.replace('{name}', pick(d.name)).replace('{n}', mine.length);
    if (lastYear || mine[0]) sel.value = lastYear || mine[0].y;
    list.textContent = ''; bornEl.textContent = ''; yof.hidden = true;
    var back = h('p', 'dback'), a = h('a', null, '← ' + T.dBack.replace('{year}', lastYear || (mine[0] && mine[0].y) || ''));
    a.href = '#' + (lastYear || (mine[0] && mine[0].y) || ''); back.appendChild(a); list.appendChild(back);
    var head = h('p', 'dhead'); head.appendChild(link(d)); if (d.country) head.appendChild(h('span', 'ctry', pick(d.country))); list.appendChild(head);
    var ul = h('ul', 'yfilms dline'), rows = {};
    // 同じ年の出来事は1行にまとめる
    function row(y, node) {
      if (!rows[y]) { var li = h('li'), ya = h('a', 'dy', String(y)); ya.href = '#' + y; li.appendChild(ya); rows[y] = h('div', 'evs'); li.appendChild(rows[y]); ul.appendChild(li); }
      rows[y].appendChild(node);
    }
    if (d.born) row(d.born, h('span', 'ev', T.dBorn));
    mine.forEach(function (f) {
      var t = h('span', 'ft', f.en || f.ja);
      if (f.en && f.ja && f.en !== f.ja) t.appendChild(h('span', 'orig', f.ja));
      if (d.born) t.appendChild(h('span', 'age', T.age.replace('{n}', f.y - d.born)));
      row(f.y, t);
    });
    if (d.died) row(d.died, h('span', 'ev', T.dDied));
    list.appendChild(ul);
  }
  function render() {
    var dm = location.hash.match(/^#d=([a-z0-9-]+)$/);
    if (dm && byId[dm[1]]) { renderDirector(byId[dm[1]]); return; }
    var want = parseInt(location.hash.slice(1), 10);
    var y = nearest(isNaN(want) ? (count[1959] ? 1959 : years[years.length - 1]) : want);
    if (String(y) !== location.hash.slice(1)) history.replaceState(null, '', '#' + y);
    sel.value = y; lastYear = y;
    var i = years.indexOf(y);
    prev.disabled = i <= 0; next.disabled = i >= years.length - 1;
    document.title = T.title.replace('{year}', y);

    loadKan();
    var inDec = filmsOf(y, render);
    if (!inDec) return; // その年代のファイルを読んでから、もう一度描く
    // となりの年代も先に読んでおく（← → で待たないように）
    [y - 10, y + 10].forEach(function (z) { if (years.indexOf(nearest(z)) >= 0) filmsOf(nearest(z), function () {}); });
    var films = inDec.filter(function (f) { return f.y === y; });
    cnt.textContent = T.count.replace('{n}', films.length).replace('{year}', y);
    // 撮ったときの年齢で、若い順に一列に並べる（生年が分からない監督は最後）
    films.sort(function (a, b) {
      var x = byId[a.d].born, z = byId[b.d].born;
      if (!x !== !z) return x ? -1 : 1;
      return (z || 0) - (x || 0) || pick(byId[a.d].name).localeCompare(pick(byId[b.d].name));
    });
    list.textContent = '';
    var ul = h('ul', 'yfilms yage');
    // この年に生まれた監督は「0歳」として、いちばん上に1行でまとめる
    var babies = DATA.directors.filter(function (d) { return d.born === y; });
    if (babies.length) {
      var li0 = h('li', 'yborn0');
      var ag0 = h('span', 'agecol'); ag0.appendChild(h('b', null, '0')); ag0.appendChild(h('small', null, T.ageUnit)); li0.appendChild(ag0);
      var b0 = h('div', 'yb'), names = h('span', 'babies');
      babies.forEach(function (d) { var n = link(d); n.className = 'baby' + (HLD && d.id === HLD ? ' on' : ''); names.appendChild(n); });
      b0.appendChild(names); b0.appendChild(h('span', 'by', T.bornEv));
      li0.appendChild(b0); ul.appendChild(li0);
    }
    films.forEach(function (f) {
      var d = byId[f.d], li = h('li', [f === HL ? 'hl' : '', HLD && f.d === HLD ? 'hld' : ''].join(' ').trim() || null);
      var ag = h('span', 'agecol');
      if (d.born) { ag.appendChild(h('b', null, String(y - d.born))); ag.appendChild(h('small', null, T.ageUnit)); }
      li.appendChild(ag);
      var body = h('div', 'yb');
      var title = h('span', 'ft', LANG === 'ja' ? (f.ja || f.en) : (f.en || f.ja));
      var other = LANG === 'ja' ? f.en : f.ja;
      var otherTxt = other && other !== title.textContent ? other : '';
      title.appendChild(kan(f, d));
      if (otherTxt) title.appendChild(h('span', 'orig', otherTxt));
      body.appendChild(title);
      var by = h('span', 'by');
      by.appendChild(link(d));
      if (d.country) by.appendChild(h('span', 'ctry', pick(d.country)));
      body.appendChild(by);
      li.appendChild(body);
      ul.appendChild(li);
      if (f === HL) setTimeout(function () { li.scrollIntoView({ block: 'center', behavior: 'smooth' }); }, 50);
    });
    list.appendChild(ul);
    bornEl.textContent = '';
  }
  sel.addEventListener('change', function () { location.hash = sel.value; });
  prev.addEventListener('click', function () { var i = years.indexOf(Number(sel.value)); if (i > 0) location.hash = years[i - 1]; });
  next.addEventListener('click', function () { var i = years.indexOf(Number(sel.value)); if (i < years.length - 1) location.hash = years[i + 1]; });
  // 監督・国で探す。監督を選ぶと、その人の作品を太字にして、作品がある年を並べる
  var HL = null, HLD = null;
  var q = document.getElementById('q'), sugg = document.getElementById('sugg'), yof = document.querySelector('.yof');
  function norm(s) { return String(s || '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/澤/g, '沢').replace(/[邊邉]/g, '辺').replace(/[﨑嵜]/g, '崎').replace(/髙/g, '高'); }
  DATA.directors.forEach(function (d) { d._k = norm([d.name.ja, d.name.en, d.country && d.country.ja, d.country && d.country.en].join(' ')); });
  var hasFilm = {}; DATA.directors.forEach(function (d) { if (d.nFilms) hasFilm[d.id] = true; });
  var hits = [], cur = -1;
  function closeS() { sugg.hidden = true; sugg.textContent = ''; q.setAttribute('aria-expanded', 'false'); hits = []; cur = -1; }
  function findS(raw) {
    var words = norm(raw).split(/[\s　]+/).filter(Boolean);
    if (!words.length) return [];
    var m = function (k) { return words.every(function (w) { return k.indexOf(w) >= 0; }); };
    var ds = DATA.directors.filter(function (d) { return hasFilm[d.id] && m(d._k); }).slice(0, 10).map(function (d) { return { d: d }; });
    return ds;
  }
  function chooseS(o) {
    closeS(); q.blur();
    if (o.f) { HL = o.f; yof.hidden = true; if (String(o.f.y) === location.hash.slice(1)) render(); else location.hash = o.f.y; return; }
    // 監督：ほかの作品はそのまま、その人の作品だけを太字にする。作品がある年も並べて、すぐ飛べるようにする
    HL = null; HLD = o.d.id;
    var ys = {}; (C.filmYears[o.d.id] || []).forEach(function (y) { ys[y] = true; });
    var list_ = Object.keys(ys).map(Number).sort(function (a, b) { return a - b; });
    yof.textContent = '';
    yof.appendChild(h('span', 'lbl', T.yearsOf.replace('{name}', pick(o.d.name))));
    list_.forEach(function (y) { var a = h('a', null, String(y)); a.href = '#' + y; yof.appendChild(a); });
    var x = h('button', 'yclear', '×'); x.type = 'button'; x.setAttribute('aria-label', T.dClear);
    x.addEventListener('click', function () { HLD = null; yof.hidden = true; render(); });
    yof.appendChild(x);
    yof.hidden = false;
    var now = Number(sel.value);
    if (ys[now] || !list_.length) render(); else location.hash = list_.reduce(function (b, y) { return Math.abs(y - now) < Math.abs(b - now) ? y : b; }, list_[0]);
  }
  function markS() { Array.prototype.forEach.call(sugg.children, function (li, i) { li.setAttribute('aria-selected', i === cur ? 'true' : 'false'); }); }
  function showS() {
    hits = findS(q.value); sugg.textContent = ''; cur = -1;
    if (!q.value.trim()) { closeS(); return; }
    if (!hits.length) sugg.appendChild(h('li', 'none', T.noMatch));
    hits.forEach(function (o, i) {
      var li = h('li', o.f ? 'film' : null);
      li.setAttribute('role', 'option');
      if (o.f) {
        li.appendChild(h('span', 'n', (LANG === 'ja' ? (o.f.ja || o.f.en) : (o.f.en || o.f.ja)) + ' (' + o.f.y + ')'));
        li.appendChild(h('span', 'o', pick(byId[o.f.d].name)));
      } else {
        li.appendChild(h('span', 'n', pick(o.d.name)));
        if (o.d.country) li.appendChild(h('span', 'o', pick(o.d.country)));
      }
      li.addEventListener('pointerdown', function (ev) { ev.preventDefault(); chooseS(o); });
      li.addEventListener('mouseenter', function () { cur = i; markS(); });
      sugg.appendChild(li);
    });
    sugg.hidden = false; q.setAttribute('aria-expanded', 'true');
  }
  q.addEventListener('input', showS);
  q.addEventListener('focus', function () { if (q.value.trim()) showS(); });
  q.addEventListener('blur', function () { setTimeout(closeS, 150); });
  q.addEventListener('keydown', function (ev) {
    if (sugg.hidden || !hits.length) return;
    if (ev.key === 'ArrowDown') { ev.preventDefault(); cur = (cur + 1) % hits.length; markS(); }
    else if (ev.key === 'ArrowUp') { ev.preventDefault(); cur = (cur - 1 + hits.length) % hits.length; markS(); }
    else if (ev.key === 'Escape') { closeS(); }
  });
  q.form.addEventListener('submit', function (ev) { ev.preventDefault(); var list = hits.length ? hits : findS(q.value); if (list.length) chooseS(list[cur >= 0 ? cur : 0]); });
  window.addEventListener('hashchange', render);
  render();
  });
})();
