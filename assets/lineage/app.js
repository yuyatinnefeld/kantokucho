// 系譜（Lineage）: 選んだ監督を真ん中に置き、左へ影響を受けた監督（さかのぼる方向）、
// 右へ影響を与えた監督（受け継がれていく方向）を、それぞれ4世代まで枝分かれで広げる。
// 図の監督を押すと、その先の層を開いたり閉じたりできる（真ん中の監督は替えない）。
// 同じ映画運動の仲間は線にせず、枠の色で見せる（運動の名前を押すと、その仲間だけが浮かび上がる）。
(function () {
  'use strict';
  // ページに埋めこむのは文言と最初の監督だけ。監督と線は assets/data/ から読む（sites/data/kdata.js）
  var CFG = JSON.parse(document.getElementById('data').textContent);
  KDATA.core().then(function (C) {
  var DATA = { directors: C.directors, influences: C.influences, movements: C.movements, start: CFG.start, regionOrder: CFG.regionOrder || [], lang: CFG.lang, t: CFG.t };
  var LANG = DATA.lang || 'en'; // ページの言語（en / ja）
  var T = DATA.t;               // そのページの文言
  // 言語ごとの表示名（なければ日本語、それもなければ英語）
  function pick(o) { return o ? (o[LANG] || o.ja || o.en || '') : ''; }
  var byId = {};
  DATA.directors.forEach(function (d) { byId[d.id] = d; });

  var svg = document.getElementById('graph');
  var panel = document.getElementById('panel');
  var NS = 'http://www.w3.org/2000/svg';

  var DEPTH = 4;       // 左右それぞれ、何世代まで広げるか
  var SIDE_MAX = 80;   // 片側に並べる監督の上限（枝が増えすぎたら止める）
  var TW = 150, TH = 26, GAP = 36, ROW = 34, TOP = 44, PAD = 14; // PAD は端の＋印が切れない幅
  // 仲間（同じ運動）。監督ごとに、入っている運動を引けるようにしておく
  var MOVES = DATA.movements || [];
  var moveById = {}, movesOf = {};
  MOVES.forEach(function (m) {
    moveById[m.id] = m;
    m.members.forEach(function (id) { (movesOf[id] = movesOf[id] || []).push(m); });
  });
  var active = null;   // いま浮かび上がらせている運動の id
  var groupsEl = document.querySelector('.groups');

  function el(tag, attrs, text) {
    var n = document.createElementNS(NS, tag);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    if (text != null) n.textContent = text;
    return n;
  }
  function h(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  // 枠に収まる文字の大きさ。全角は1文字、半角は0.55文字として数える
  function fitSize(str, width, base) {
    var w = 0;
    for (var i = 0; i < str.length; i++) w += str.charCodeAt(i) > 0x2000 ? 1 : 0.55;
    return Math.max(8, Math.min(base, Math.floor((width - 20) / w)));
  }
  function years(d) { return (d.born || '?') + '–' + (d.died || ''); }
  function go(id) { if (byId[id]) location.hash = id; }
  // 検索やランキングで選んだときは、図の位置までスクロールする（図は監督を選ぶまで隠れている）
  function goShow(id) {
    if (!byId[id]) return;
    if (decodeURIComponent(location.hash.slice(1)) === id) { var gb = document.getElementById('rtMap'); if (gb && gb.scrollIntoView) gb.scrollIntoView({ block: 'start', behavior: 'smooth' }); return; }
    wantScroll = true; go(id);
  }

  // a が b に影響を与えた線があるか

  // 片側の枝を作る。up = 影響元（左）、down = 影響先（右）。
  // 本物の家系図と同じく道ごとに枝分かれさせ、同じ枝の中で輪になる線はたどらない。
  // 押して開いた（true）・閉じた（false）監督。図の真ん中を替えたら空に戻す
  var opened = {}, rootId = null;
  // 真ん中の監督の隣は、左右それぞれ FIRST_MAX 人（影響の強い順）まで。残りは「ほかN人」にたたむ（押すと全員）
  var FIRST_MAX = 2, showAll = { up: false, down: false }, groupsOpen = false;
  var deg = {};
  DATA.influences.forEach(function (e) { deg[e.from] = (deg[e.from] || 0) + 1; deg[e.to] = (deg[e.to] || 0) + 1; });
  var KRANK = { mentor: 0, work: 2 };
  function grow(id, up) {
    var count = 0;
    function node(nodeId, depth, path) {
      var n = { id: nodeId, depth: depth, kids: [], up: up };
      count++;
      // この先にまだ監督がいるか（押すと開ける印に使う）
      var more = DATA.influences.some(function (e) {
        if (e.mutual) return; // 共作は向きがないので、影響の図（左＝受けた、右＝与えた）には描かない
        var next = up ? (e.to === nodeId && e.from) : (e.from === nodeId && e.to);
        return next && path.indexOf(next) < 0;
      });
      n.more = more;
      // 普段は真ん中の監督のすぐ隣（1世代）だけ。名前を押すと、その先の層が開く
      var open = depth === 0 || opened[nodeId] === true;
      if (!open) return n;
      var cand = DATA.influences.filter(function (e) {
        if (e.mutual) return false;
        var next = up ? (e.to === nodeId && e.from) : (e.from === nodeId && e.to);
        return next && path.indexOf(next) < 0;
      });
      var hidden = 0;
      if (depth === 0) {
        // 師弟 → 影響 → 参加 の順、同じなら線の多い（よく知られた）監督から
        cand.sort(function (a, b) {
          var ka = KRANK[a.kind] === undefined ? 1 : KRANK[a.kind], kb = KRANK[b.kind] === undefined ? 1 : KRANK[b.kind];
          var ia = up ? a.from : a.to, ib = up ? b.from : b.to;
          return ka - kb || (deg[ib] || 0) - (deg[ia] || 0);
        });
        if (!showAll[up ? 'up' : 'down'] && cand.length > FIRST_MAX) { hidden = cand.length - FIRST_MAX; cand = cand.slice(0, FIRST_MAX); }
      }
      cand.forEach(function (e) {
        var next = up ? e.from : e.to;
        if (count >= SIDE_MAX) return;
        var kid = node(next, depth + 1, path.concat(next));
        kid.kind = e.kind || null;
        n.kids.push(kid);
      });
      // 「ほかN人」（または全員を出しているときの「たたむ」）を、最後の1行に置く
      if (depth === 0 && (hidden || (showAll[up ? 'up' : 'down'] && cand.length > FIRST_MAX)))
        n.kids.push({ id: null, pseudo: true, hidden: hidden, depth: 1, kids: [], up: up });
      return n;
    }
    return node(id, 0, [id]);
  }

  // 葉を上から1行ずつ置き、親はつながる枝の真ん中に置く。すべての節を返す。
  function place(root) {
    var row = 0, all = [], maxD = 0;
    (function walk(n) {
      all.push(n);
      if (n.depth > maxD) maxD = n.depth;
      if (!n.kids.length) { n.y = row * ROW + ROW / 2; row++; return; }
      n.kids.forEach(walk);
      n.y = (n.kids[0].y + n.kids[n.kids.length - 1].y) / 2;
    })(root);
    return { all: all, rows: row, maxD: maxD, rootY: root.y };
  }

  function nodeEl(id, x, y, cls) {
    var d = byId[id];
    var g = el('g', { class: 'node' + cls, tabindex: '0', role: 'button', 'aria-label': pick(d.name), 'data-id': id });
    g.appendChild(el('rect', { x: x, y: y - TH / 2, width: TW, height: TH, rx: TH / 2 }));
    // 運動に入っている監督は、左端に小さな色の点（2つ以上なら最初の運動の色）
    var ms = movesOf[id];
    if (ms) g.appendChild(el('circle', { class: 'mdot', cx: x + 11, cy: y, r: 3.5, fill: ms[0].color }));
    // 点がある枠は、名前を少し右へ寄せ、点とかぶらない幅で文字の大きさを決める
    var tw = ms ? TW - 16 : TW, tx = ms ? x + 16 + tw / 2 : x + TW / 2;
    g.appendChild(el('text', { x: tx, y: y, 'text-anchor': 'middle', 'dominant-baseline': 'central', style: 'font-size:' + fitSize(pick(d.name), tw, 13) + 'px' }, pick(d.name)));
    // 名前を押すと、その監督の系譜へ移る（先の層を開くのは＋の印）
    function act() { if (cls.indexOf('focus') < 0) go(id); }
    g.addEventListener('click', act);
    g.addEventListener('keydown', function (ev) { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); act(); } });
    return g;
  }

  // 開いた・閉じたを切り替えて、図を描き直す。押した監督が画面の同じ位置に残るよう、スクロールを合わせる
  function toggle(id, g) {
    var box = svg.parentNode;
    var before = g.getBoundingClientRect().left;
    var n = g._n;
    opened[id] = n && n.kids.length ? false : true;
    drawGraph(rootId, true);
    var again = svg.querySelector('.node[data-id="' + id + '"]:not(.dup)') || svg.querySelector('.node[data-id="' + id + '"]');
    if (again && box) box.scrollLeft += again.getBoundingClientRect().left - before;
  }

  // 「ほかN人 ＋」／「たたむ －」のボタン（図の中の点線の枠）
  function moreEl(n, x, y) {
    var side = n.up ? 'up' : 'down';
    var g = el('g', { class: 'node pmore', tabindex: '0', role: 'button' });
    var label = n.hidden ? T.moreN.replace('{n}', n.hidden) : T.fewer;
    g.setAttribute('aria-label', label);
    g.appendChild(el('rect', { x: x, y: y - TH / 2, width: TW, height: TH, rx: TH / 2 }));
    g.appendChild(el('text', { x: x + TW / 2, y: y, 'text-anchor': 'middle', 'dominant-baseline': 'central' }, label));
    function act() {
      showAll[side] = !!n.hidden;
      var box = svg.parentNode, before = g.getBoundingClientRect().top;
      drawGraph(rootId, true);
      if (!n.hidden) { var top = svg.getBoundingClientRect().top; if (top < 0) window.scrollBy(0, top - 20); }
    }
    g.addEventListener('click', act);
    g.addEventListener('keydown', function (ev) { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); act(); } });
    return g;
  }

  // ---- ズームと、見方（歴史／共通点／対比）の切り替え ----
  var ZOOM_MIN = 0.5, ZOOM_MAX = 2.5, ZOOM_STEP = 0.25;
  // 最初の拡大率：PC は100%、スマホ（幅640px以下）は50%（全体が見渡せる）
  var ZOOM_DEFAULT = window.matchMedia && window.matchMedia('(max-width: 640px)').matches ? 0.5 : 1;
  var zoom = ZOOM_DEFAULT, baseW = 720, lens = 'history';
  function applyZoom() {
    var box = svg.parentNode;
    // 枠の中の幅（左右の余白を除く）
    var cs = box && window.getComputedStyle(box);
    var avail = box ? box.clientWidth - (cs ? parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight) : 24) : 0;
    // 図は枠の幅いっぱいに広げて出す（枠より広い図は、そのままの幅で横にスクロール）。拡大率はそこに掛ける
    var wpx = Math.max(baseW, avail) * zoom;
    // スマホの最初の50%は、図が枠より狭くなるときだけ枠いっぱいにする（左右に余白を作らない）
    if (zoom === ZOOM_DEFAULT && zoom < 1) wpx = Math.max(wpx, avail);
    svg.style.width = wpx + 'px'; svg.style.minWidth = wpx + 'px';
    var pct = document.getElementById('zoomPct');
    if (pct) pct.textContent = Math.round(zoom * 100) + '%';
    var rs = document.getElementById('zoomReset'); if (rs) rs.hidden = zoom === ZOOM_DEFAULT;
  }
  function setZoom(z) {
    z = Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, Math.round(z * 100) / 100));
    if (z === zoom) return;
    var box = svg.parentNode;
    // いま見えている真ん中が動かないよう、拡大率に合わせてスクロールを補正する
    var cx = box.scrollLeft + box.clientWidth / 2, ratio = z / zoom;
    zoom = z; applyZoom();
    box.scrollLeft = cx * ratio - box.clientWidth / 2;
  }
  (function () {
    var box = svg.parentNode;
    var inB = document.getElementById('zoomIn'), outB = document.getElementById('zoomOut'), resB = document.getElementById('zoomReset');
    if (inB) inB.addEventListener('click', function () { setZoom(zoom + ZOOM_STEP); });
    if (outB) outB.addEventListener('click', function () { setZoom(zoom - ZOOM_STEP); });
    if (resB) resB.addEventListener('click', function () { setZoom(ZOOM_DEFAULT); });
    // トラックパッドのピンチ（ctrl+ホイール）でも拡大・縮小
    if (box) box.addEventListener('wheel', function (ev) {
      if (!ev.ctrlKey && !ev.metaKey) return;
      ev.preventDefault();
      setZoom(zoom * (ev.deltaY < 0 ? 1.1 : 1 / 1.1));
    }, { passive: false });
    // スマホ：2本指のピンチで拡大・縮小（指の真ん中が動かないようスクロールを合わせる）
    if (box) {
      var d0 = 0, z0 = 1;
      var dist = function (t) { return Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY); };
      box.addEventListener('touchstart', function (ev) { if (ev.touches.length === 2) { d0 = dist(ev.touches); z0 = zoom; } }, { passive: true });
      box.addEventListener('touchmove', function (ev) {
        if (ev.touches.length !== 2 || !d0) return;
        ev.preventDefault();
        var r = box.getBoundingClientRect(), mx = (ev.touches[0].clientX + ev.touches[1].clientX) / 2 - r.left;
        var z = Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, Math.round(z0 * dist(ev.touches) / d0 * 100) / 100));
        if (z === zoom) return;
        var ax = box.scrollLeft + mx, ratio = z / zoom;
        zoom = z; applyZoom();
        box.scrollLeft = ax * ratio - mx;
      }, { passive: false });
      box.addEventListener('touchend', function (ev) { if (ev.touches.length < 2) d0 = 0; }, { passive: true });
    }
  })();

  // 初回の合図：図の使い方を1行だけ出す。「×」を押すか、監督を選んで図が移ったら消えて、次からは出さない
  (function () {
    var hint = document.getElementById('graphHint'), x = document.getElementById('graphHintClose');
    if (!hint || !x) return;
    var KEY = 'kantoku-lineage-hint-v1';
    try { if (localStorage.getItem(KEY)) return; } catch (e) { /* 保存できないときは、毎回出す */ }
    hint.hidden = false;
    function done() {
      hint.hidden = true;
      try { localStorage.setItem(KEY, '1'); } catch (e) { /* 保存できなくても、この画面では消す */ }
      window.removeEventListener('hashchange', done);
    }
    x.addEventListener('click', done);
    window.addEventListener('hashchange', done);
  })();

  // 線について：道具列の「?」を押すと、どんな線を載せているかの説明が開く（外を押す・Esc で閉じる）
  (function () {
    var btn = document.getElementById('linenoteBtn'), pop = document.getElementById('linenotePop');
    if (!btn || !pop) return;
    function setOpen(on) { pop.hidden = !on; btn.setAttribute('aria-expanded', on ? 'true' : 'false'); }
    btn.addEventListener('click', function () { setOpen(pop.hidden); });
    document.addEventListener('click', function (ev) { if (!pop.hidden && !ev.target.closest('#linenote')) setOpen(false); });
    document.addEventListener('keydown', function (ev) { if (ev.key === 'Escape' && !pop.hidden) { setOpen(false); btn.focus(); } });
  })();

  // 監督名の検索：道具列の虫眼鏡を押すと小さな検索欄が開く。名前（日本語・英語）の一部で探し、選ぶとその監督の系譜へ移る。「/」でも開く
  (function () {
    var btn = document.getElementById('dsearchBtn'), pop = document.getElementById('dsearchPop');
    var input = document.getElementById('dsearchInput'), list = document.getElementById('dsearchList');
    if (!btn || !pop || !input || !list) return;
    function norm(str) { return String(str || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[\s・＝=\-.'’]/g, ''); }
    var index = DATA.directors.map(function (d) { return { id: d.id, key: norm(pick(d.name) + ' ' + (d.name.ja || '') + ' ' + (d.name.en || '')), has: d.hasPage ? 1 : 0 }; });
    var cur = -1, items = [];
    function setOpen(on) {
      pop.hidden = !on; btn.setAttribute('aria-expanded', on ? 'true' : 'false');
      if (on) { input.focus(); } else { input.value = ''; renderList(); }
    }
    function renderList() {
      var q = norm(input.value);
      list.textContent = ''; items = []; cur = -1;
      if (!q) return;
      items = index.filter(function (x) { return x.key.indexOf(q) >= 0; })
        .sort(function (a, b) { return (b.key.indexOf(q) === 0) - (a.key.indexOf(q) === 0) || b.has - a.has || (a.key < b.key ? -1 : 1); })
        .slice(0, 8);
      if (!items.length) { list.appendChild(h('li', 'none', T.searchNone)); return; }
      items.forEach(function (x, i) {
        var li = h('li', null, pick(byId[x.id].name)); li.setAttribute('role', 'option'); li.setAttribute('data-i', i);
        var sub = byId[x.id].born ? h('span', null, String(byId[x.id].born)) : null; if (sub) li.appendChild(sub);
        li.addEventListener('mousedown', function (ev) { ev.preventDefault(); choose(i); });
        list.appendChild(li);
      });
    }
    function mark() { Array.prototype.forEach.call(list.querySelectorAll('li[data-i]'), function (li) { li.classList.toggle('on', +li.getAttribute('data-i') === cur); }); }
    function choose(i) { var x = items[i]; if (!x) return; setOpen(false); goShow(x.id); }
    btn.addEventListener('click', function () { input.focus(); });
    input.addEventListener('input', renderList);
    input.addEventListener('keydown', function (ev) {
      if (ev.key === 'ArrowDown') { ev.preventDefault(); cur = Math.min(items.length - 1, cur + 1); mark(); }
      else if (ev.key === 'ArrowUp') { ev.preventDefault(); cur = Math.max(0, cur - 1); mark(); }
      else if (ev.key === 'Enter') { ev.preventDefault(); choose(cur >= 0 ? cur : 0); }
      else if (ev.key === 'Escape') { setOpen(false); btn.focus(); }
    });
    document.addEventListener('click', function (ev) { if (!pop.hidden && !ev.target.closest('#dsearch')) setOpen(false); });
    document.addEventListener('keydown', function (ev) {
      var tag = (ev.target.tagName || '').toLowerCase();
      if (ev.key === '/' && tag !== 'input' && tag !== 'textarea' && !ev.metaKey && !ev.ctrlKey) { ev.preventDefault(); setOpen(true); }
    });
  })();

  var BROAD = { power: 1, family: 1, identity: 1 }; // ほぼ全員に付いているテーマは、共通に数えない
  function curId() { var hs = decodeURIComponent(location.hash.slice(1)); return byId[hs] ? hs : ''; }
  function drawCurrent(id, keep) { if (!keep) closeAxes(); if (lens === 'history') drawGraph(id, keep); else drawLensGraph(id, lens); }
  (function () {
    var tabs = document.querySelectorAll('.lens-tabs button'), note = document.getElementById('lensNote');
    var NOTES = { history: '', similar: T.lensNoteSimilar + ' ' + T.lensTip, contrast: T.lensNoteContrast + ' ' + T.lensTip };
    Array.prototype.forEach.call(tabs, function (b) {
      b.addEventListener('click', function () {
        lens = b.getAttribute('data-lens');
        Array.prototype.forEach.call(tabs, function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
        if (note) note.textContent = NOTES[lens];
        var legend = document.querySelector('.legend'); if (legend) legend.hidden = lens !== 'history';
        var id = curId(); if (byId[id]) { drawCurrent(id); var box = svg.parentNode; if (box) box.scrollLeft = 0; }
      });
    });
  })();

  // 共通点・対比の図：真ん中の監督から、右の列へ最大6人。線の太さは重なりの大きさ。影響の線とは関係なくタグだけで選ぶ
  function drawLensGraph(id, kind) {
    KDATA.tags().then(function (J) {
      if (curId() !== id || lens !== kind) return;
      var L = LANG === 'ja' ? 0 : 1, sep = LANG === 'ja' ? '・' : ', ';
      function lab(c, x) { var v = J.labels[c] && J.labels[c][x]; return v ? v[L] : x; }
      function tg(x, k) { return (J.d[x] && J.d[x][k]) || []; }
      function cut(str, n) { return str.length > n ? str.slice(0, n - 1) + '…' : str; }
      var CAT = ['g', 'f', 't', 'i', 's'];
      var direct = {};
      DATA.influences.forEach(function (e) { if (e.from === id) direct[e.to] = 1; if (e.to === id) direct[e.from] = 1; });
      var A = byId[id], list = [];
      DATA.directors.forEach(function (o) {
        if (o.id === id || !o.hasPage || !J.d[o.id]) return;
        var both = CAT.map(function (c, k) { return tg(id, k).filter(function (x) { return (c !== 't' || !BROAD[x]) && tg(o.id, k).indexOf(x) >= 0; }); });
        var ai = tg(id, 3).filter(function (x) { return tg(o.id, 3).indexOf(x) < 0; });
        var bi = tg(o.id, 3).filter(function (x) { return tg(id, 3).indexOf(x) < 0; });
        if (kind === 'similar') {
          var score = both[3].length * 3 + both[2].length * 3 + both[4].length * 2 + both[1].length * 2 + both[0].length;
          if (score >= 6) list.push({ o: o, score: score, both: both });
        } else if (both[2].length && ai.length && bi.length) {
          list.push({ o: o, score: both[2].length * 5 + ai.length + bi.length, themes: both[2], ai: ai, bi: bi, mode: 'theme' });
        } else if (A.born && o.born && Math.abs(A.born - o.born) <= 10 && tg(id, 3).length && tg(o.id, 3).length && !both[3].length) {
          list.push({ o: o, score: 3, ai: tg(id, 3), bi: tg(o.id, 3), mode: 'era' });
        }
      });
      list.sort(function (a, b) { return b.score - a.score || (a.o.id < b.o.id ? -1 : 1); });
      list = list.slice(0, 6);

      while (svg.firstChild) svg.removeChild(svg.firstChild);
      var ROWL = 84, rightX = PAD + TW + 130, capX = rightX + TW + 16, W = capX + 440 + PAD, capMax = 440;
      var H = TOP + Math.max(1, list.length) * ROWL + 8, cy = TOP + (Math.max(1, list.length) * ROWL) / 2 - ROWL / 2 + 6;
      svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
      baseW = W; applyZoom();
      svg.setAttribute('aria-label', T.graphLabel + ' — ' + pick(byId[id].name));
      svg.appendChild(el('text', { x: PAD, y: 20, class: 'col' }, pick(byId[id].name)));
      svg.appendChild(el('text', { x: rightX, y: 20, class: 'col' }, kind === 'similar' ? T.lensTitleSimilar : T.lensTitleContrast));
      if (!list.length) { svg.appendChild(el('text', { x: rightX, y: cy + 4, class: 'lens-cap' }, T.lensEmpty)); svg.appendChild(nodeEl(id, PAD, cy, ' focus')); return; }
      var lines = el('g', { class: 'lines' }), nodes = el('g');
      list.forEach(function (it, i) {
        var y = TOP + i * ROWL + 20, a = PAD + TW, mid = (a + rightX) / 2;
        var dpath = 'M' + a + ' ' + cy + ' C ' + mid + ' ' + cy + ', ' + mid + ' ' + y + ', ' + rightX + ' ' + y;
        lines.appendChild(el('path', { d: dpath, class: 'lens-line ' + (kind === 'similar' ? 'sim' : 'con'), style: 'stroke-width:' + (1.2 + Math.min(it.score / 8, 2.6)).toFixed(1) }));
        var lhit = el('path', { d: dpath, class: 'hit' });
        lhit.addEventListener('click', function (ev) { ev.stopPropagation(); openPair(id, it.o.id); });
        lines.appendChild(lhit);
        nodes.appendChild(nodeEl(it.o.id, rightX, y, ''));
        var l1, l2 = '';
        if (kind === 'similar') {
          var main = it.both[3].map(function (x) { return lab('i', x); }).concat(it.both[2].map(function (x) { return lab('t', x); }));
          var rest = it.both[4].map(function (x) { return lab('s', x); }).concat(it.both[1].map(function (x) { return lab('f', x); }), it.both[0].map(function (x) { return lab('g', x); }));
          l1 = T.lensShared + '：' + main.slice(0, 4).join(sep);
          l2 = rest.slice(0, 3).join(sep) + (direct[it.o.id] ? (rest.length ? '　· ' : '') + T.lensLinked : '');
        } else if (it.mode === 'theme') {
          l1 = T.lensSameTheme + '：' + it.themes.map(function (x) { return lab('t', x); }).join(sep);
          l2 = T.lensIdentity + '：' + it.ai.slice(0, 2).map(function (x) { return lab('i', x); }).join(sep) + ' ⇄ ' + it.bi.slice(0, 2).map(function (x) { return lab('i', x); }).join(sep);
        } else {
          l1 = T.lensSameEra + '：' + (Math.floor(it.o.born / 10) * 10) + (LANG === 'ja' ? '年代' : 's');
          l2 = T.lensIdentity + '：' + it.ai.slice(0, 2).map(function (x) { return lab('i', x); }).join(sep) + ' ⇄ ' + it.bi.slice(0, 2).map(function (x) { return lab('i', x); }).join(sep);
        }
        capMax = Math.max(capMax, (l1.length + 2) * 12.5, (l2.length + 2) * 12.5);
        nodes.appendChild(el('text', { x: capX, y: y - 4, class: 'lens-cap' }, l1));
        if (l2) nodes.appendChild(el('text', { x: capX, y: y + 14, class: 'lens-cap sub' }, l2));
      });
      svg.appendChild(lines); svg.appendChild(nodes);
      svg.appendChild(nodeEl(id, PAD, cy, ' focus'));
      W = capX + capMax + PAD; svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H); baseW = W; applyZoom();
    }).catch(function () {});
  }

  function drawGraph(id, keep) {
    if (id !== rootId) { opened = {}; rootId = id; showAll = { up: false, down: false }; groupsOpen = false; }
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    var up = place(grow(id, true));     // 左：影響を受けた
    var down = place(grow(id, false));  // 右：影響を与えた
    // 片側が空でも、メッセージを書く場所として1列ぶん空けておく
    var colsL = Math.max(1, up.maxD), colsR = Math.max(1, down.maxD);
    var W = PAD * 2 + (colsL + colsR + 1) * TW + (colsL + colsR) * GAP;
    var x0 = PAD + colsL * (TW + GAP);    // 真ん中の列
    // 左右の根（選んだ監督）が同じ高さに来るようにずらす
    var rootY = Math.max(up.rootY, down.rootY);
    var offL = TOP + rootY - up.rootY, offR = TOP + rootY - down.rootY;
    var H = Math.max(offL + up.rows * ROW, offR + down.rows * ROW, TOP + ROW) + 8;
    var cy = TOP + rootY;
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    baseW = W; applyZoom();
    svg.setAttribute('aria-label', T.graphLabel + ' — ' + pick(byId[id].name));

    svg.appendChild(el('text', { x: PAD, y: 20, class: 'col' }, T.influencedBy + (up.maxD ? '' : ' 0')));
    svg.appendChild(el('text', { x: x0 + TW + GAP, y: 20, class: 'col' }, T.influenced + (down.maxD ? '' : ' 0')));

    var lines = el('g', { class: 'lines' });
    var dots = el('g', { class: 'lines' }); // 押す点は、どの線の判定よりも上に重ねる（隣の線を押したことにならない）
    var nodes = el('g');
    [[up, offL, -1], [down, offR, 1]].forEach(function (side) {
      var s = side[0], off = side[1], dir = side[2];
      var xOf = function (n) { return x0 + dir * n.depth * (TW + GAP); };
      // 同じ監督が何度か出てくるときは、いちばん近い世代の1つを普通に、残りを点線で薄く
      var nearest = {}, shown = {};
      s.all.forEach(function (n) { if (nearest[n.id] === undefined || n.depth < nearest[n.id]) nearest[n.id] = n.depth; });
      s.all.forEach(function (n) {
        n.kids.forEach(function (k) {
          if (k.pseudo) return; // 「ほかN人」には線を引かない
          // 線はいつも左（影響を与えた側）から右（受けた側）へ
          var a = dir < 0 ? { x: xOf(k) + TW, y: k.y + off } : { x: xOf(n) + TW, y: n.y + off };
          var b = dir < 0 ? { x: xOf(n), y: n.y + off } : { x: xOf(k), y: k.y + off };
          var mid = (a.x + b.x) / 2;
          var attrs = { d: 'M' + a.x + ' ' + a.y + ' C ' + mid + ' ' + a.y + ', ' + mid + ' ' + b.y + ', ' + b.x + ' ' + b.y };
          if (k.kind) attrs['class'] = 'k-' + k.kind;
          var vis = el('path', attrs);
          vis.setAttribute('data-e', (dir < 0 ? k.id : n.id) + '>' + (dir < 0 ? n.id : k.id));
          lines.appendChild(vis);
          // 線の上に来たら説明を出す。細い線でも当てやすいよう、透明の太い線を重ねる
          var hit = el('path', { d: attrs.d, class: 'hit' });
          bindEdgeTip(hit, vis, dir < 0 ? k.id : n.id, dir < 0 ? n.id : k.id);
          lines.appendChild(hit);
          // 指で押しやすいよう、子の側の端に近い線の上に「押す点」を置く（線が重なる親の近くを避け、縦の間隔でも隣と重ならない）
          var tt = dir < 0 ? 0.3 : 0.7, uu = 1 - tt;
          var dx = (uu * uu * uu * a.x + 3 * uu * uu * tt * mid + 3 * uu * tt * tt * mid + tt * tt * tt * b.x).toFixed(1);
          var dy = (uu * uu * uu * a.y + 3 * uu * uu * tt * a.y + 3 * uu * tt * tt * b.y + tt * tt * tt * b.y).toFixed(1);
          lines.appendChild(el('circle', { cx: dx, cy: dy, r: 3.5, class: 'edot' + (k.kind ? ' k-' + k.kind : ''), 'data-e': (dir < 0 ? k.id : n.id) + '>' + (dir < 0 ? n.id : k.id) }));
          var dhit = el('circle', { cx: dx, cy: dy, r: 15, class: 'dhit' });
          bindEdgeTip(dhit, vis, dir < 0 ? k.id : n.id, dir < 0 ? n.id : k.id);
          dots.appendChild(dhit);
        });
        if (n.depth === 0) return; // 真ん中は最後に1回だけ描く
        if (n.pseudo) { nodes.appendChild(moreEl(n, xOf(n), n.y + off)); return; }
        var dup = shown[n.id] || n.depth !== nearest[n.id];
        if (!dup) shown[n.id] = true;
        var ne = nodeEl(n.id, xOf(n), n.y + off, dup ? ' dup' : '');
        ne._n = n;
        // 外側の端に、開ける（＋）・閉じられる（－）印
        if (n.more) {
          var open = n.kids.length > 0;
          var mx = dir < 0 ? xOf(n) - 2 : xOf(n) + TW + 2;
          var mk = el('g', { class: 'more' + (open ? ' open' : '') });
          mk.appendChild(el('circle', { cx: mx, cy: n.y + off, r: 14, class: 'hit' })); // 指で押しやすい広さ
          mk.appendChild(el('circle', { cx: mx, cy: n.y + off, r: 8 }));
          mk.appendChild(el('text', { x: mx, y: n.y + off, 'text-anchor': 'middle', 'dominant-baseline': 'central' }, open ? '−' : '+'));
          // ＋／－を押すと、その先の層を開く・閉じる（名前の移動はしない）
          (function (nid, g2) {
            mk.addEventListener('click', function (ev) { ev.stopPropagation(); toggle(nid, g2); });
          })(n.id, ne);
          mk.setAttribute('role', 'button');
          mk.setAttribute('aria-label', (open ? T.collapse : T.expand) + ' — ' + pick(byId[n.id].name));
          ne.appendChild(mk);
        }
        nodes.appendChild(ne);
      });
    });
    svg.appendChild(lines);
    svg.appendChild(dots);
    svg.appendChild(nodes);
    svg.appendChild(nodeEl(id, x0, cy, ' focus'));
    drawGroups();
    markGraph();
    // 真ん中が見えるように、横スクロールを中央寄せにする（開いた・閉じたときは toggle が合わせる）
    var box = svg.parentNode;
    if (!keep && box && box.scrollWidth > box.clientWidth) {
      var fn = svg.querySelector('.node.focus');
      if (fn) { var fr = fn.getBoundingClientRect(), br = box.getBoundingClientRect(); box.scrollLeft += (fr.left + fr.width / 2) - (br.left + br.width / 2); }
    }
  }

  // 線にマウスを乗せる（タッチでは押す）と、その線の説明を出す。「何を受け継いだか」と、関係の文の両方
  var tip = h('div', 'edge-tip'); tip.hidden = true; tip.setAttribute('role', 'tooltip'); document.body.appendChild(tip);
  var tipKey = '', tipLine = null;
  function edgeBetween(from, to) {
    for (var i = 0; i < DATA.influences.length; i++) if (DATA.influences[i].from === from && DATA.influences[i].to === to) return DATA.influences[i];
    return null;
  }
  function placeTip(ev) {
    var w = tip.offsetWidth, hgt = tip.offsetHeight;
    var x = Math.min(ev.clientX + 14, window.innerWidth - w - 8), y = ev.clientY + 18;
    if (y + hgt > window.innerHeight - 8) y = ev.clientY - hgt - 14;
    tip.style.left = Math.max(8, x) + 'px'; tip.style.top = Math.max(8, y) + 'px';
  }
  function hideTip() {
    tipKey = ''; tip.hidden = true;
    if (tipLine) { tipLine.classList.remove('hot'); tipLine = null; }
  }
  function bindEdgeTip(hit, vis, from, to) {
    var key = from + '>' + to;
    function show(ev) {
      var e = edgeBetween(from, to); if (!e) return;
      if (tipLine && tipLine !== vis) tipLine.classList.remove('hot');
      tipLine = vis; vis.classList.add('hot'); tipKey = key;
      var fill = function () {
        if (tipKey !== key) return;
        tip.textContent = '';
        tip.appendChild(h('p', 'tip-who', pick(byId[from].name) + ' → ' + pick(byId[to].name)));
        // 出典の説明（種類つき）と、タグから決めた関係の文。ある方を両方出す
        var what = pick(e.what);
        if (what) {
          var wp = h('p', 'tip-what');
          if (e.kind && T.kind && T.kind[e.kind]) wp.appendChild(h('span', 'kind kind-' + e.kind, T.kind[e.kind]));
          wp.appendChild(document.createTextNode(what));
          tip.appendChild(wp);
        }
        tip.hidden = false; placeTip(ev);
      };
      if (e.source) fill(); else KDATA.detail(from).then(fill);
    }
    hit.addEventListener('mouseenter', show);
    hit.addEventListener('mousemove', function (ev) { if (!tip.hidden && tipKey === key) placeTip(ev); });
    hit.addEventListener('mouseleave', hideTip);
    // タッチ：押すと出て、もう一度押すか、ほかを押すと消える
    hit.addEventListener('click', function (ev) {
      ev.stopPropagation(); hideTip();
      var e = edgeBetween(from, to); if (!e) return;
      if (e.source) openAxes(e); else KDATA.detail(from).then(function () { openAxes(e); });
    });
  }
  document.addEventListener('click', hideTip);

  // 線ごとの「3つの軸」：歴史的つながり／芸術的共通点（A ∩ B）／変容と対比（B \ A、A \ B）。押したときに、タグを読んで組み立てる
  var BROAD = { power: 1, family: 1, identity: 1 }; // ほぼ全員に付いているテーマは、共通に数えない
  function axesBlock(e) {
    var a = h('button', 'axes-link', T.axisSummary);
    a.type = 'button';
    a.addEventListener('click', function () {
      if (e.source) openAxes(e); else KDATA.detail(e.from).then(function () { openAxes(e); });
    });
    return a;
  }
  // 図の線を押したときの「3つの軸」カード。線の説明と出典を上に、3つの軸をその下に出す
  var axesCard = document.getElementById('axesCard');
  var axesHome = axesCard && axesCard.parentNode; // 詳細は、読んでいる線のカードの中へ移して出す。閉じたら元の場所へ戻す
  function closeAxes() {
    var was = pg.open; pg.open = false; if (was) lineOnly = false;
    if (axesCard) { axesCard.hidden = true; axesCard.textContent = ''; }
    setStep(byId[curId()] ? 2 : 1);
    if (was && pg.groups.length) renderPager();
  }
  function openAxes(e, quiet) {
    if (!axesCard) return;
    var inPager = !e.virtual && findPager(e); pg.open = inPager;
    axesCard.textContent = '';
    if (!inPager) {
    var head = h('div', 'axes-card-head');
    var ttl = h('div', 'axes-title');
    {
      // 名前の組は角ばった枠に入れる。線の一言があれば、その下に見出しとして添える（共通点・対比の線は名前の組だけ）
      var sub = h('p', 'axes-names');
      sub.appendChild(h('span', 'nm', pick(byId[e.from].name)));
      sub.appendChild(h('span', 'arrow', '→'));
      sub.appendChild(h('span', 'nm', pick(byId[e.to].name)));
      ttl.appendChild(sub);
      if (!e.virtual && e.what) ttl.appendChild(h('h3', null, pick(e.what)));
    }
    head.appendChild(ttl);
    var close = h('button', 'axes-close'); close.type = 'button'; close.setAttribute('aria-label', T.axisClose); close.addEventListener('click', closeAxes);
    head.appendChild(close);
    axesCard.appendChild(head);
    }
    if (!e.virtual) {
      if (e.source) {
        var sp = h('p', 'axes-src', T.source);
        if (e.source.url) { var a = h('a', null, e.source.name); a.href = e.source.url; a.rel = 'noopener'; a.target = '_blank'; sp.appendChild(a); } else sp.appendChild(document.createTextNode(e.source.name));
        axesCard.appendChild(sp);
      }
    }
    var body = h('div', 'axes-body'); axesCard.appendChild(body);
    axesCard.hidden = false;
    setStep(3);
    if (inPager) renderPager(true); else if (pg.groups.length) renderPager();
    // 組み立てたあと、「芸術的共通点」の節（.axis-common）が画面の真ん中より少し上に来るよう送る。なければカード全体を基準に
    KDATA.tags().then(function (J) {
      fillAxes(body, e, J);
      if (quiet) return;
      var target = axesCard.querySelector('.axis-common') || axesCard;
      // 真ん中より60px上に（送りすぎない）。節が画面より高いときは、上端が80pxの位置に来るまで
      var r = target.getBoundingClientRect();
      var delta = Math.min(r.top + r.height / 2 - window.innerHeight / 2 - 60, r.top - 80);
      window.scrollBy({ top: delta, behavior: 'smooth' });
    });
  }
  // 共通点・対比の線（影響の線がない組も含む）。ある線ならその線を、なければタグだけの組として開く
  function openPair(a, b) {
    var e = edgeBetween(a, b) || edgeBetween(b, a);
    if (e && e.source) { openAxes(e); return; }
    if (e) { KDATA.detail(e.from).then(function () { openAxes(e); }); return; }
    openAxes({ from: a, to: b, virtual: true });
  }

  function fillAxes(body, e, J) {
    var L = LANG === 'ja' ? 0 : 1;
    var sep = LANG === 'ja' ? '・' : ', ';
    function lab(cat, id) { var v = J.labels[cat] && J.labels[cat][id]; return v ? v[L] : id; }
    function tg(id, k) { return (J.d[id] && J.d[id][k]) || []; }
    var CATS = ['g', 'f', 't', 'i', 's'];
    var a = e.from, b = e.to, an = pick(byId[a].name), bn = pick(byId[b].name);
    function section(title, cls) { var s = h('section', 'axis' + (cls ? ' ' + cls : '')); s.appendChild(h('h4', null, title)); body.appendChild(s); return s; }
    function line(parent, label, ids, cat, cls) {
      if (!ids.length) return;
      var p = h('p', 'axis-line'); p.appendChild(h('strong', null, label));
      ids.forEach(function (id) { p.appendChild(h('span', 'axis-tag' + (cls ? ' ' + cls : ''), lab(cat, id))); });
      parent.appendChild(p);
    }
    // ① 歴史的つながり
    var s1 = section(T.axisHistory, 'axis-history'), facts = 0;
    if (e.virtual) { s1.appendChild(h('p', 'axis-line', T.axisNoLine)); facts++; } else {
      // 線の種類は、師弟・参加などの種類があるときだけ出す（ふつうの「影響」は出さない）
      if (e.kind && T.kind && T.kind[e.kind]) {
        var kp = h('p', 'axis-line', T.axisKind + '：');
        kp.appendChild(h('span', 'kind kind-' + e.kind, T.kind[e.kind]));
        s1.appendChild(kp); facts++;
      }
    }
    var inRow = pg.open; // 表の行の中では、作品・受け継いだもの・つながりの文は行の上側に出ているので、ここでは繰り返さない
    if (!inRow && e.vias && e.vias.length) { s1.appendChild(h('p', 'axis-line', T.axisFilm + '：' + viasText(e.vias))); facts++; }
    else if (!inRow && pick(e.via)) { s1.appendChild(h('p', 'axis-line', T.axisFilm + '：' + pick(e.via))); facts++; }
    if (!inRow && e.carried) { s1.appendChild(carriedP(e.carried)); facts++; }
    var ma = movesOf[a] || [], mb = movesOf[b] || [];
    var sameMove = ma.filter(function (m) { return mb.indexOf(m) >= 0; });
    if (sameMove.length) { s1.appendChild(h('p', 'axis-line', T.axisSameMovement + '：' + sameMove.map(function (m) { return pick(m.name); }).join(sep))); facts++; }
    if (!facts) s1.remove(); // 中身がなければ、見出しだけを残さない
    // ② 芸術的共通点 = A ∩ B
    var s2 = section(T.axisSimilar, 'axis-common'), any = false;
    CATS.forEach(function (c, k) {
      var common = tg(a, k).filter(function (x) { return (c !== 't' || !BROAD[x]) && tg(b, k).indexOf(x) >= 0; });
      if (common.length) { any = true; line(s2, T.axisRows[c], common, c, 'both'); }
    });
    if (!any) s2.appendChild(h('p', 'axis-none', T.axisNoCommon));
    // ③ 変容と対比：B独自（B \ A）、受け継がなかったもの（A \ B）、同じテーマ × ちがう個性
    var s3 = section(T.axisContrast, 'axis-contrast'), any3 = false;
    [['i', 3], ['t', 2]].forEach(function (c) {
      var onlyB = tg(b, c[1]).filter(function (x) { return (c[0] !== 't' || !BROAD[x]) && tg(a, c[1]).indexOf(x) < 0; });
      if (onlyB.length) { any3 = true; line(s3, T.axisNew.replace('{b}', bn) + '（' + T.axisRows[c[0]] + '）', onlyB, c[0], 'new'); }
    });
    var droppedI = tg(a, 3).filter(function (x) { return tg(b, 3).indexOf(x) < 0; });
    if (droppedI.length) { any3 = true; line(s3, T.axisDropped.replace('{a}', an) + '（' + T.axisRows.i + '）', droppedI, 'i', 'drop'); }
    var themes = tg(a, 2).filter(function (x) { return !BROAD[x] && tg(b, 2).indexOf(x) >= 0; });
    var ai = tg(a, 3).filter(function (x) { return tg(b, 3).indexOf(x) < 0; });
    var bi = tg(b, 3).filter(function (x) { return tg(a, 3).indexOf(x) < 0; });
    if (themes.length && ai.length && bi.length) {
      any3 = true;
      s3.appendChild(h('p', 'axis-contrast', T.axisContrastLine.replace('{themes}', themes.map(function (x) { return lab('t', x); }).join(sep)).replace('{a}', an).replace('{b}', bn)
        .replace('{ai}', ai.map(function (x) { return lab('i', x); }).join(sep)).replace('{bi}', bi.map(function (x) { return lab('i', x); }).join(sep))));
    }
    if (!any3) s3.appendChild(h('p', 'axis-none', T.axisNoCommon));
  }

  // 「この線をたどる」の作品。年があれば添える（from 側の作品 → to 側の作品の順に並べて書く）
  // carried に専用の出典（carried.source）があれば、文のあとにリンクで添える
  function carriedP(c) {
    var p = h('p', 'carried', pick(c));
    if (c.source) { var a = h('a', null, '［' + c.source.name + '］'); a.href = c.source.url; a.rel = 'noopener'; a.target = '_blank'; p.appendChild(document.createTextNode(' ')); p.appendChild(a); }
    return p;
  }
  // 作品は、from 側（影響元の作品）を「、」で並べ、to 側（受けた側の作品）があれば「 → 」のあとに並べる（一列の「A → B → C」だと、順にたどる話に見えるため）
  function viasText(vs) {
    var f = vs.filter(function (v) { return v.side !== 'to'; }).map(viaText), t = vs.filter(function (v) { return v.side === 'to'; }).map(viaText);
    var sp = LANG === 'ja' ? '・' : ', ';
    return (f.length && t.length) ? f.join(sp) + ' → ' + t.join(sp) : f.concat(t).join(sp);
  }
  function viaText(v) { return pick(v) + (v.year ? '（' + v.year + '）' : ''); }

  function edgeItem(e, otherId, dir) {
    var o = byId[otherId];
    var box = h('div', 'edge');
    var b = h('button', 'who', e.mutual ? '↔ ' + pick(o.name) : dir === 'in' ? '← ' + pick(o.name) : pick(o.name) + ' →');
    b.type = 'button';
    b.addEventListener('click', function () { go(otherId); });
    box.appendChild(b);
    var what = h('p', 'what', null);
    if (e.kind && T.kind) what.appendChild(h('span', 'kind kind-' + e.kind, e.mutual && e.kind === 'work' && T.kind.mutual ? T.kind.mutual : T.kind[e.kind]));
    what.appendChild(document.createTextNode(pick(e.what)));
    box.appendChild(what);
    if (e.carried) box.appendChild(carriedP(e.carried));
    if (e.through) box.appendChild(h('p', 'through', T.through + '：' + pick(e.through)));
    if (e.vias && e.vias.length > 1) box.appendChild(h('p', 'vias', T.axisFilm + '：' + viasText(e.vias)));
    var src = h('p', 'src');
    if (pick(e.via) && !(e.vias && e.vias.length > 1)) src.appendChild(document.createTextNode(pick(e.via) + ' · '));
    src.appendChild(document.createTextNode(T.source));
    if (e.source.url) {
      var a = h('a', null, e.source.name);
      a.href = e.source.url; a.rel = 'noopener'; a.target = '_blank';
      src.appendChild(a);
    } else src.appendChild(document.createTextNode(e.source.name));
    box.appendChild(src);
    box.appendChild(axesBlock(e));
    return box;
  }

  // 図にいる監督が入っている運動を、押せる名前として並べる。押すと、その運動の仲間だけを色で浮かび上がらせる
  function drawGroups() {
    if (!groupsEl) return;
    var inGraph = {};
    Array.prototype.forEach.call(svg.querySelectorAll('.node'), function (g) { inGraph[g.getAttribute('data-id')] = true; });
    var list = MOVES.map(function (m) {
      return { m: m, n: m.members.filter(function (id) { return inGraph[id]; }).length };
    }).filter(function (o) { return o.n > 0 || o.m.id === active; });
    groupsEl.textContent = '';
    groupsEl.hidden = !list.length;
    if (!list.length) { light(); return; }
    groupsEl.appendChild(h('span', 'glabel', T.groups));
    list.sort(function (a, b) { return (b.m.id === active) - (a.m.id === active) || b.n - a.n; });
    // ふだんは1つだけ。残りは「ほかN」を押すと並ぶ
    var rest = list.length - 1;
    if (!groupsOpen && rest > 0) list = list.slice(0, 1);
    list.forEach(function (o) {
      var b = h('button', 'gchip' + (o.m.id === active ? ' on' : ''), null);
      b.type = 'button';
      b.style.setProperty('--g', o.m.color);
      b.setAttribute('aria-pressed', o.m.id === active ? 'true' : 'false');
      b.appendChild(h('span', 'gdot', null));
      b.appendChild(document.createTextNode(pick(o.m.name) + ' ' + o.n));
      b.addEventListener('click', function () { setGroup(active === o.m.id ? null : o.m.id); });
      groupsEl.appendChild(b);
    });
    if (rest > 0) {
      var mb = h('button', 'gmore', groupsOpen ? T.groupsLess : T.groupsMore.replace('{n}', rest));
      mb.type = 'button';
      mb.setAttribute('aria-expanded', groupsOpen ? 'true' : 'false');
      mb.addEventListener('click', function () { groupsOpen = !groupsOpen; drawGroups(); });
      groupsEl.appendChild(mb);
    }
    light();
  }
  function setGroup(gid) {
    active = gid;
    drawGroups();
  }
  // 選んだ運動の仲間の枠を、その運動の色で塗り、ほかを薄くする
  function light() {
    var m = active && moveById[active];
    svg.classList.toggle('grouped', !!m);
    Array.prototype.forEach.call(svg.querySelectorAll('.node'), function (g) {
      var on = !!m && m.members.indexOf(g.getAttribute('data-id')) >= 0;
      g.classList.toggle('in-group', on);
      if (on) g.style.setProperty('--g', m.color); else g.style.removeProperty('--g');
    });
  }

  function drawPanel(d, ins, outs, mates) {
    panel.textContent = '';
    // 監督の名札。監督ページがある監督は、名札全体がそのページへのリンク
    var card = h(d.hasPage ? 'a' : 'div', 'pcard'), body = h('div', 'pcard-body');
    if (d.hasPage) card.href = '../d/' + d.id + '/';
    body.appendChild(h('h2', null, pick(d.name)));
    card.appendChild(body);
    if (d.hasPage) {
      var go_ = h('span', 'pcard-go');
      if (d.nFilms) { go_.appendChild(h('b', null, String(d.nFilms))); go_.appendChild(h('span', 'pcard-unit', T.filmsUnit)); }
      go_.appendChild(h('span', 'pcard-cta', T.toPage));
      card.appendChild(go_);
    }
    var slot = document.getElementById('card');
    slot.textContent = '';
    slot.appendChild(card);
  }

  // 03：選んだ監督の線を、受けた・与えたの組ごとに1本ずつ見せる。「次へ」で次の線へ。図の同じ線も光る
  var pg = { groups: [], g: 0, i: 0, open: false };
  function pgEdge() { var G = pg.groups[pg.g]; return G ? G.list[pg.i] : null; }
  var lineOnly = false;
  function setCls(x, name, on) {
    var c = (x.getAttribute('class') || '').split(/\s+/).filter(function (v) { return v && v !== name; });
    if (on) c.push(name);
    x.setAttribute('class', c.join(' '));
  }
  function markGraph() {
    var e = pgEdge(), key = e ? e.from + '>' + e.to : '';
    var found = false;
    [].forEach.call(document.querySelectorAll('#graph [data-e]'), function (x) { var on = !!key && x.getAttribute('data-e') === key; if (on) found = true; setCls(x, 'sel', on); });
    // 「ほかN人」にたたまれている線を選んだら、その側を自動で開く
    if (e && !found && !e.mutual && lens === 'history') {
      var side = e.to === rootId ? 'up' : e.from === rootId ? 'down' : '';
      if (side && !showAll[side]) { showAll[side] = true; drawGraph(rootId, true); return; }
    }
    [].forEach.call(document.querySelectorAll('#graph .node'), function (x) { var i = x.getAttribute('data-id'); setCls(x, 'pick', !!e && (i === e.from || i === e.to)); });
    setCls(svg, 'only', lineOnly && !!e);
  }
  function findPager(e) {
    for (var g = 0; g < pg.groups.length; g++) { var i = pg.groups[g].list.indexOf(e); if (i >= 0) { pg.g = g; pg.i = i; return true; } }
    return false;
  }
  function renderPager(user) {
    if (user) lineOnly = true; // 線を選んだら、図のほかの線は自動で薄くする
    if (axesCard && axesHome && axesCard.parentNode !== axesHome) axesHome.appendChild(axesCard); // 作り直す前に、詳細カードを元の場所へ避ける
    drawTable();
    markGraph();
  }
  function drawLineList(id, ins, outs, mates) {
    var all = ins.concat(outs, mates);
    pg.groups = all.length ? [{ label: '', list: all }] : [];
    pg.g = 0; pg.i = 0; lineOnly = false; pg.open = false;
    if (axesCard) { axesCard.hidden = true; axesCard.textContent = ''; }
    cur.id = id;
    renderPager();
  }

  var lineageEl = document.querySelector('.lineage');

  var detailed = {}, wantScroll = false;
  // 源流ランキングは「源流の多い人を見てみる」を押したときだけ出す。監督を選んだとき、最初に戻したときは閉じる
  var rankBox = document.getElementById('rankBox'), rankBtn = document.getElementById('rankOpen');
  function setRank(open) { if (!rankBox || !rankBtn) return; rankBox.hidden = !open; rankBtn.setAttribute('aria-expanded', open ? 'true' : 'false'); }
  if (rankBtn) rankBtn.addEventListener('click', function () { setRank(rankBox.hidden); });
  // 旅の3つの歩み：いまどこにいるかを光らせる。押すと、その場所へ送る
  var stepBtns = [].slice.call(document.querySelectorAll('.rt-steps .dir-step'));
  var stepsEl = document.querySelector('.rt-steps');
  var pickEl = document.getElementById('rtPick');
  function setStep(n) { if (stepsEl) stepsEl.classList.toggle('is-picked', n > 1); if (pickEl) pickEl.hidden = n > 1; stepBtns.forEach(function (b, i) { if (i + 1 === n) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); }); }
  stepBtns.forEach(function (b, i) {
    b.addEventListener('click', function () {
      // 1「源流を選ぶ」は、選んだ監督を外して最初に戻す（図と説明を閉じる）
      if (i === 0) {
        closeAxes();
        try { history.pushState(null, '', location.pathname + location.search); } catch (e) { location.hash = ''; }
        render();
        var pk = document.getElementById('rtPick');
        if (pk && pk.scrollIntoView) pk.scrollIntoView({ block: 'start', behavior: 'smooth' });
        return;
      }
      var sel = byId[curId()];
      var target = i === 0 || !sel ? document.getElementById('rtPick') : i === 1 ? document.getElementById('rtMap') : i === 3 ? document.getElementById('rtCompare') : (!axesCard.hidden ? axesCard : document.getElementById('rtTip'));
      if (target && target.scrollIntoView) target.scrollIntoView({ block: 'start', behavior: 'smooth' });
    });
  });
  // 03：線の一覧（表）。行を押すと、その行の下に詳細（受け継いだもの・作品・出典・3つの軸）が開く。図の同じ線も光る。開く線は1本だけ
  var cur = { id: '' };
  function kindOf(e) { return e.kind || 'influence'; }
  function kindLabel(k) { return k === 'influence' ? T.tblInfluence : (T.kind && T.kind[k]) || k; }
  function dirOf(e) { return e.mutual ? 'mate' : e.to === cur.id ? 'in' : 'out'; }
  function otherOf(e) { return e.from === cur.id ? e.to : e.from; }
  function toggleRow(e) {
    if (pg.open && pgEdge() === e) { closeAxes(); return; }
    if (!findPager(e)) return;
    openAxes(e, true);
    var r = document.querySelector('#tblBody tr.is-open');
    if (r && r.scrollIntoView) r.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }
  function drawTable() {
    var sec = document.getElementById('lineTable'), all = pg.groups.length ? pg.groups[0].list : [];
    if (!sec) return;
    sec.hidden = !all.length;
    var open = pg.open ? pgEdge() : null;
    var head = document.getElementById('tblHead'); head.textContent = '';
    var tr = h('tr'); T.tblCols.forEach(function (c) { tr.appendChild(h('th', null, c)); }); head.appendChild(tr);
    var body = document.getElementById('tblBody'); body.textContent = '';
    var ORDER = { 'in': 0, out: 1, mate: 2 };
    var rows = all.slice().sort(function (a, b) {
      return ORDER[dirOf(a)] - ORDER[dirOf(b)] || (byId[otherOf(a)].born || 9999) - (byId[otherOf(b)].born || 9999);
    });
    if (!rows.length) { var z = h('tr'); var zc = h('td', null, T.tblNone); zc.colSpan = T.tblCols.length; z.appendChild(zc); body.appendChild(z); }
    var DIRT = { 'in': T.tblDirIn, out: T.tblDirOut, mate: T.tblDirMate };
    rows.forEach(function (e, n) {
      var o = byId[otherOf(e)], isOpen = open === e, r = h('tr', 'lt-row' + (isOpen ? ' is-open' : ''));
      var did = 'lt-d' + n;
      var who = h('td', 'n'), b = h('button', 'lt-btn', pick(o.name));
      b.type = 'button'; b.setAttribute('aria-expanded', isOpen ? 'true' : 'false'); if (isOpen) b.setAttribute('aria-controls', did);
      who.appendChild(b); r.appendChild(who);
      var dt_ = h('td'); dt_.appendChild(h('span', 'lt-dir lt-dir-' + dirOf(e), DIRT[dirOf(e)])); r.appendChild(dt_);
      r.appendChild(h('td', null, o.country ? pick(o.country) : '—'));
      r.appendChild(h('td', null, o.born ? String(o.born) : '—'));
      var kt = h('td'); kt.appendChild(h('span', 'kind' + (e.kind ? ' kind-' + e.kind : ''), kindLabel(kindOf(e)))); r.appendChild(kt);
      var vs = (e.vias && e.vias.length) ? e.vias : (e.via ? [e.via] : []);
      r.appendChild(h('td', null, vs.length ? viasText(vs) : '—'));
      var wt = h('td'); wt.appendChild(document.createTextNode(pick(e.what)));
      if (e.carried) wt.appendChild(h('span', 'kind lt-more', T.tblMore));
      r.appendChild(wt);
      [].forEach.call(r.children, function (c, k) { c.setAttribute('data-label', T.tblCols[k]); });
      r.addEventListener('click', function () { toggleRow(e); });
      body.appendChild(r);
      if (isOpen) {
        var dr = h('tr', 'lt-detail'), dc = h('td'); dc.colSpan = T.tblCols.length; dc.id = did;
        var box = h('div', 'lt-detail-body');
        // 受け継いだ内容があればその文を、なければ線の一言（what）を、詳細の冒頭に置く
        if (e.carried) box.appendChild(carriedP(e.carried));
        else if (pick(e.what)) box.appendChild(h('p', 'carried', pick(e.what)));
        if (e.through) box.appendChild(h('p', 'through', T.through + '：' + pick(e.through)));
        if (e.vias && e.vias.length) box.appendChild(h('p', 'vias', T.axisFilm + '：' + viasText(e.vias)));
        if (axesCard) box.appendChild(axesCard);
        var foot = h('p', 'lt-foot');
        var go_ = h('a', null, T.tblCenter.replace('{n}', pick(o.name))); go_.href = '#' + o.id; foot.appendChild(go_);
        var cl = h('button', 'lt-close', T.axisClose); cl.type = 'button'; cl.addEventListener('click', function (ev) { ev.stopPropagation(); closeAxes(); });
        foot.appendChild(cl);
        box.appendChild(foot);
        dc.appendChild(box); dr.appendChild(dc); body.appendChild(dr);
      }
    });
  }

  function render() {
    var raw = decodeURIComponent(location.hash.slice(1));
    var id = raw;
    // 監督が選ばれていないあいだは、図を出さず、源流ランキングだけを見せる
    if (!byId[id]) { setRank(false); setStep(1); lineageEl.hidden = true; document.title = T.titleSuffix; return; }
    // 線の説明・出典は、その監督の頭文字のファイルにある。読んでから描く
    if (!detailed[id]) { KDATA.detail(id).then(function () { detailed[id] = true; if (decodeURIComponent(location.hash.slice(1)) === raw) render(); }); return; }
    lineageEl.hidden = false;
    setRank(false);
    setStep(axesCard && !axesCard.hidden ? 3 : 2);
    // 4「他の監督と比べる」は、いま開いている監督を選んだ状態で、推しのページへ送る
    var cmp = document.getElementById('rtCompareBtn'); if (cmp) cmp.href = '../faves/#' + encodeURIComponent(id);
    // 共作（向きのない線）は影響の左右に入れず、別の欄に並べる
    var ins = DATA.influences.filter(function (e) { return e.to === id && !e.mutual; });
    var outs = DATA.influences.filter(function (e) { return e.from === id && !e.mutual; });
    var mates = DATA.influences.filter(function (e) { return e.mutual && (e.from === id || e.to === id); });
    drawCurrent(id);
    drawPanel(byId[id], ins, outs, mates);
    // 一言（what）は線の「from」側のファイルにある。読んでから一覧を描く
    var froms = {}; ins.concat(outs, mates).forEach(function (e) { froms[e.from] = 1; });
    Promise.all(Object.keys(froms).map(function (f) { return KDATA.detail(f); })).then(function () {
      if (decodeURIComponent(location.hash.slice(1)) === raw) drawLineList(id, ins, outs, mates);
    });
    document.title = pick(byId[id].name) + ' — ' + T.titleSuffix;
    if (wantScroll) { wantScroll = false; var gb = document.getElementById('rtMap'); if (gb && gb.scrollIntoView) gb.scrollIntoView({ block: 'start', behavior: 'smooth' }); }
  }

  // グラフの拡大：画面全体に広げる。Fullscreen API が使えない環境では、画面いっぱいの重ね表示にする。Esc でも閉じる
  (function () {
    var wrap = document.getElementById('graphWrap'), btn = document.getElementById('graphFull');
    if (!wrap || !btn) return;
    var label = btn.querySelector('span');
    var fake = false;
    function isFull() { return !!(document.fullscreenElement === wrap || fake); }
    function sync() {
      var on = isFull();
      wrap.classList.toggle('is-full', on);
      document.documentElement.classList.toggle('graph-lock', on);
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
      label.textContent = on ? T.fullscreenExit : T.fullscreen;
    }
    function open() {
      if (wrap.requestFullscreen) wrap.requestFullscreen().catch(function () { fake = true; sync(); });
      else { fake = true; sync(); }
    }
    function close() {
      fake = false;
      if (document.fullscreenElement) document.exitFullscreen();
      sync();
    }
    btn.addEventListener('click', function () { if (isFull()) close(); else open(); });
    document.addEventListener('fullscreenchange', sync);
    document.addEventListener('keydown', function (ev) { if (ev.key === 'Escape' && fake) close(); });
  })();

  // 源流ランキング：影響を与えた人数の多い順の札。世代で切り替える。押すと、その人を中心にした系譜が開く
  (function () {
    var gensEl = document.querySelector('.rank-gens'), tabsEl = document.querySelector('.rank-tabs');
    if (!gensEl || !tabsEl) return;
    var cnt = {};
    DATA.influences.forEach(function (e) { if (!e.mutual) (cnt[e.from] = cnt[e.from] || {})[e.to] = 1; });
    var list = Object.keys(cnt).filter(function (id) { return byId[id] && byId[id].born; }).map(function (id) {
      return { id: id, n: Object.keys(cnt[id]).filter(function (k) { return byId[k]; }).length, y: byId[id].born };
    }).sort(function (a, b) { return b.n - a.n || a.id.localeCompare(b.id); });
    var groups = [function () { return true; }, function (y) { return y < 1912; }, function (y) { return y >= 1912 && y < 1931; }, function (y) { return y >= 1931; }];
    var tabs = [];
    function show(gi) {
      tabs.forEach(function (t, i) { t.setAttribute('aria-pressed', i === gi ? 'true' : 'false'); });
      gensEl.textContent = '';
      list.filter(function (r) { return groups[gi](r.y); }).slice(0, 12).forEach(function (r, i) {
        var b = h('button', 'rank-card');
        b.type = 'button';
        b.appendChild(h('span', 'rank-no', String(i + 1)));
        b.appendChild(h('span', 'rank-name', pick(byId[r.id].name)));
        b.appendChild(h('span', 'rank-n', T.rankCount.replace('{n}', r.n)));
        b.addEventListener('click', function () {
          goShow(r.id);
        });
        gensEl.appendChild(b);
      });
    }
    [T.rankAll].concat(T.rankGens).forEach(function (label, gi) {
      var t = h('button', null, label);
      t.type = 'button'; t.addEventListener('click', function () { show(gi); });
      tabs.push(t); tabsEl.appendChild(t);
    });
    show(0);
  })();

  window.addEventListener('hashchange', render);
  render();
  if (new URLSearchParams(location.search).get('graph') === '1') {
    requestAnimationFrame(function () {
      var graph = document.getElementById('rtMap');
      if (graph) graph.scrollIntoView({ block: 'start' });
    });
  }
  });
})();
