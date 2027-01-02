// さがす：タグを掛け合わせて監督を絞り込む。カテゴリの中は「どれか」、カテゴリどうしは「かつ」。
// 選んだタグをもう一度押すと「必須」（そのタグを必ず持つ）になり、3回目で外れる。選択は URL の # に入る。
(function () {
  var CFG = JSON.parse(document.getElementById('data').textContent);
  var LANG = CFG.lang, T = CFG.t, L = LANG === 'ja' ? 0 : 1;
  var CATS = ['g', 'f', 't', 'i', 's', 'm', 'p', 'r', 'c'];
  var REGIONS = ['europe', 'middle-east', 'africa', 'south-southeast-asia', 'east-asia', 'oceania', 'north-america', 'latin-america'];
  var SHOW_TAGS = 12, PAGE = 60, COUNTRY_STEP = 10; // 国は数が多いので、10か国ずつ開く
  function h(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
  function $(id) { return document.getElementById(id); }
  function pick(o) { return (o && (o[LANG] || o.ja || o.en)) || ''; }
  function norm(s) { return String(s || '').normalize('NFKC').toLowerCase().replace(/\s+/g, ''); }

  Promise.all([KDATA.core(), KDATA.tags()]).then(function (res) {
    var C = res[0], J = res[1];
    var renown = {};
    C.influences.forEach(function (e) { renown[e.from] = (renown[e.from] || 0) + 1; });

    // 監督ごとのタグの集まり { カテゴリ: [タグid] }
    var dirs = [];
    Object.keys(J.d).forEach(function (id) {
      var d = C.byId[id]; if (!d || !d.hasPage) return;
      var row = J.d[id];
      dirs.push({ d: d, tags: { g: row[0], f: row[1], t: row[2], i: row[3], s: row[4], m: row[5] || [], p: row[6] || [], r: d.region ? [d.region.code] : [], c: d.country ? [d.country.code] : [] } });
    });

    // タグの一覧（カテゴリごと）：id・ラベル・該当人数
    var labelOf = { g: {}, f: {}, t: {}, i: {}, s: {}, m: {}, p: {}, r: {}, c: {} };
    ['g', 'f', 't', 'i', 's', 'm', 'p'].forEach(function (c) { Object.keys(J.labels[c] || {}).forEach(function (k) { labelOf[c][k] = J.labels[c][k][L]; }); });
    C.directors.forEach(function (d) { if (d.region) labelOf.r[d.region.code] = pick(d.region); if (d.country) labelOf.c[d.country.code] = pick(d.country); });
    var count = {};
    CATS.forEach(function (c) { count[c] = {}; });
    dirs.forEach(function (x) {
      CATS.forEach(function (c) {
        x.tags[c].forEach(function (k) {
          count[c][k] = (count[c][k] || 0) + 1;
        });
      });
    });
    var tagList = {};
    CATS.forEach(function (c) {
      var ks = Object.keys(count[c]).filter(function (k) { return labelOf[c][k]; });
      if (c === 'r') ks.sort(function (a, b) { return REGIONS.indexOf(a) - REGIONS.indexOf(b); });
      else ks.sort(function (a, b) { return count[c][b] - count[c][a] || (labelOf[c][a] < labelOf[c][b] ? -1 : 1); });
      tagList[c] = ks;
    });

    // 選択：sel[c][tag] = 'any' | 'must'
    var sel = {}, sortBy = 'match', shown = PAGE, expanded = {};
    // 監督名・映画名での絞り込み。映画の題名は初めて入力されたときに読む
    var nameQ = '', hadName = false, filmRows = null, filmsOf = null;
    function loadFilms() {
      if (filmRows) return filmRows;
      filmRows = KDATA.films('all').then(function (rows) {
        filmsOf = {};
        rows.forEach(function (x) { (filmsOf[x[3]] = filmsOf[x[3]] || []).push({ t: x[L] || x[1 - L] || '', k: norm((x[0] || '') + ' ' + (x[1] || '')) }); });
      }).catch(function () { filmsOf = {}; });
      return filmRows;
    }
    function nameMatch(x) {
      x.film = '';
      if (!nameQ) return true;
      var d = x.d;
      if (norm(pick(d.name) + ' ' + (d.name && d.name.ja || '') + ' ' + (d.name && d.name.en || '')).indexOf(nameQ) >= 0) return true;
      var fs = (filmsOf && filmsOf[d.id]) || [];
      for (var i = 0; i < fs.length; i++) if (fs[i].k.indexOf(nameQ) >= 0) { x.film = fs[i].t; return true; }
      return false;
    }
    CATS.forEach(function (c) { sel[c] = {}; });
    function readHash() {
      CATS.forEach(function (c) { sel[c] = {}; });
      location.hash.slice(1).split('&').forEach(function (kv) {
        var p = kv.split('='); if (CATS.indexOf(p[0]) < 0 || !p[1]) return;
        decodeURIComponent(p[1]).split(',').forEach(function (v) {
          var must = v.slice(-1) === '!', k = must ? v.slice(0, -1) : v;
          if (labelOf[p[0]][k]) sel[p[0]][k] = must ? 'must' : 'any';
        });
      });
    }
    function writeHash() {
      var parts = [];
      CATS.forEach(function (c) {
        var ks = Object.keys(sel[c]); if (!ks.length) return;
        parts.push(c + '=' + encodeURIComponent(ks.map(function (k) { return k + (sel[c][k] === 'must' ? '!' : ''); }).join(',')));
      });
      history.replaceState(null, '', location.pathname + (parts.length ? '#' + parts.join('&') : ''));
    }
    function nSel() { return CATS.reduce(function (n, c) { return n + Object.keys(sel[c]).length; }, 0); }

    // カテゴリごとに：必須は全部持っていること。「どれか」は必須がなければ、そのうち1つを持っていること
    function matches(x) {
      for (var i = 0; i < CATS.length; i++) {
        var c = CATS[i], ks = Object.keys(sel[c]); if (!ks.length) continue;
        var anyKeys = [], hasMust = false;
        for (var j = 0; j < ks.length; j++) {
          var has = x.tags[c].indexOf(ks[j]) >= 0;
          if (sel[c][ks[j]] === 'must') { hasMust = true; if (!has) return false; } else anyKeys.push(has);
        }
        if (!hasMust && anyKeys.length && anyKeys.indexOf(true) < 0) return false;
      }
      return true;
    }
    function hits(x) { return CATS.reduce(function (n, c) { return n + Object.keys(sel[c]).filter(function (k) { return x.tags[c].indexOf(k) >= 0; }).length; }, 0); }

    function chip(c, k, on) {
      var b = h('button', 'tag' + (on ? ' on' : '') + (on === 'must' ? ' must' : ''), labelOf[c][k]);
      b.type = 'button'; b.setAttribute('aria-pressed', on ? 'true' : 'false');
      if (on === 'must') b.title = T.mustTip;
      var n = h('span', 'n', on ? (on === 'must' ? T.must : '') : String(count[c][k])); if (n.textContent) b.appendChild(n);
      b.addEventListener('click', function () {
        var cur = sel[c][k];
        if (!cur) sel[c][k] = 'any'; else if (cur === 'any') sel[c][k] = 'must'; else delete sel[c][k];
        update();
      });
      return b;
    }

    var opened = {}, SMALL = window.matchMedia('(max-width: 800px)');
    function drawPanel() {
      var panel = $('spanel'); panel.textContent = '';
      var q = '';
      CATS.forEach(function (c) {
        var ks = tagList[c].filter(function (k) { return !q || norm(labelOf[c][k]).indexOf(q) >= 0; });
        if (!ks.length) return;
        var det = h('details', 'scat');
        // スマホでは、ジャンルと形式だけ開いておく。開け閉めは覚えておき、描き直しても戻さない。絞り込み中は全部開く
        if (!(c in opened)) opened[c] = !SMALL.matches || c === 'g' || c === 'f';
        det.open = !!q || opened[c];
        det.addEventListener('toggle', function () { if (!q) opened[c] = det.open; });
        det.appendChild(h('summary', null, T.cats[c]));
        var box = h('div', 'tags');
        var lim = (q || c === 'r') ? ks.length : c === 'c' ? COUNTRY_STEP * (1 + (expanded[c] || 0)) : expanded[c] ? ks.length : SHOW_TAGS;
        // 選んだタグは、折りたたみの外にいても必ず見せる
        var vis = ks.slice(0, lim);
        ks.slice(lim).forEach(function (k) { if (sel[c][k]) vis.push(k); });
        vis.forEach(function (k) { box.appendChild(chip(c, k, sel[c][k])); });
        det.appendChild(box);
        if (ks.length > vis.length) {
          var more = h('button', 'smore-tags', T.moreTags.replace('{n}', c === 'c' ? Math.min(COUNTRY_STEP, ks.length - vis.length) : ks.length - vis.length)); more.type = 'button';
          more.addEventListener('click', function () { expanded[c] = c === 'c' ? (expanded[c] || 0) + 1 : true; drawPanel(); });
          det.appendChild(more);
        }
        panel.appendChild(det);
      });
      if (!panel.firstChild) panel.appendChild(h('p', 'none', T.noTag));
    }

    function drawChips() {
      var box = $('schips'); box.textContent = '';
      CATS.forEach(function (c) {
        Object.keys(sel[c]).forEach(function (k) {
          var b = h('button', 'tag on' + (sel[c][k] === 'must' ? ' must' : ''), T.cats[c] + '：' + labelOf[c][k] + (sel[c][k] === 'must' ? '（' + T.must + '）' : ''));
          b.type = 'button'; b.setAttribute('aria-label', T.remove + ' ' + labelOf[c][k]);
          b.appendChild(h('span', 'x', '×'));
          b.addEventListener('click', function () { delete sel[c][k]; update(); });
          box.appendChild(b);
        });
      });
      $('sclear').hidden = !nSel();
    }

    function drawList() {
      var list = dirs.filter(function (x) { return matches(x) && nameMatch(x); });
      list.forEach(function (x) { x.hit = hits(x); });
      if (sortBy === 'born') list.sort(function (a, b) { return (a.d.born || 9999) - (b.d.born || 9999); });
      else list.sort(function (a, b) { return b.hit - a.hit || (renown[b.d.id] || 0) - (renown[a.d.id] || 0) || (a.d.id < b.d.id ? -1 : 1); });
      $('scount').textContent = T.count.replace('{n}', list.length);
      var ul = $('slist'); ul.textContent = '';
      list.slice(0, shown).forEach(function (x) {
        var d = x.d, li = h('li'), a = h('a'); a.href = '../d/' + d.id + '/';
        a.appendChild(h('span', 'nm', pick(d.name)));
        a.appendChild(h('span', 'meta', [d.country ? pick(d.country) : '', d.born ? d.born + (d.died ? '–' + d.died : '–') : ''].filter(Boolean).join(' · ')));
        var ts = [];
        ['g', 't', 'i', 'f', 's', 'm', 'p'].forEach(function (c) { x.tags[c].forEach(function (k) { if (sel[c][k] && labelOf[c][k]) ts.push(labelOf[c][k]); }); });
        if (x.film) ts.unshift('『' + x.film + '』');
        if (ts.length) a.appendChild(h('span', 'hit', ts.join(' · ')));
        li.appendChild(a); ul.appendChild(li);
      });
      if (!list.length) ul.appendChild(h('li', 'none', T.empty));
      var more = $('smore'); more.hidden = list.length <= shown;
      more.textContent = T.more.replace('{n}', list.length - shown);
      jumpCount = list.length; syncJump();
    }

    // スマホ：結果は画面の下のほうに出るので、絞り込み中は「N人を見る ↓」を画面の下に出す。押すと結果の先頭まで動く。結果が見えているあいだは隠す
    var jumpCount = 0, headVisible = false, jump = $('sjump');
    function syncJump() {
      if (!jump) return;
      var active = nSel() > 0 || !!nameQ;
      jump.hidden = !(SMALL.matches && active && jumpCount > 0 && !headVisible);
      jump.textContent = T.jump.replace('{n}', jumpCount);
    }
    if (jump) {
      jump.addEventListener('click', function () {
        var y = document.querySelector('.shead').getBoundingClientRect().top + window.pageYOffset - 12;
        window.scrollTo({ top: Math.max(0, y), behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
      });
      if ('IntersectionObserver' in window) {
        new IntersectionObserver(function (es) { headVisible = es[0].isIntersecting; syncJump(); }).observe(document.querySelector('.shead'));
      }
    }

    function update() { shown = PAGE; writeHash(); drawChips(); drawPanel(); drawList(); }
    $('sname').addEventListener('input', function (ev) {
      nameQ = norm(ev.target.value); shown = PAGE; drawList();
      document.querySelector('.search-page').classList.toggle('naming', !!nameQ); // 狭い画面では、名前で探しているあいだ結果をタグの上に出す
      // スマホでは、文字を打ち始めたとき一度だけ、検索欄が画面の上に来るまで少し下へ送る
      if (nameQ && !hadName && SMALL.matches) requestAnimationFrame(function () { var r = document.querySelector('.sbar').getBoundingClientRect(); if (r.top > 24) window.scrollTo({ top: window.pageYOffset + r.top - 12, behavior: 'smooth' }); });
      hadName = !!nameQ;
      if (nameQ && !filmsOf) loadFilms().then(function () { drawList(); });
    });
    $('sclear').addEventListener('click', function () { CATS.forEach(function (c) { sel[c] = {}; }); update(); });
    $('ssort').addEventListener('change', function (ev) { sortBy = ev.target.value; drawList(); });
    $('smore').addEventListener('click', function () { shown += PAGE; drawList(); });
    window.addEventListener('hashchange', function () { readHash(); drawChips(); drawPanel(); drawList(); });
    readHash(); drawChips(); drawPanel(); drawList();
  }).catch(function () { var p = document.getElementById('scount'); if (p) p.textContent = T.error; });
})();
