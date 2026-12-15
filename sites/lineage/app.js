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
  var TW = 172, TH = 30, GAP = 44, ROW = 40, TOP = 44, PAD = 14; // PAD は端の＋印が切れない幅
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
    g.appendChild(el('text', { x: tx, y: y, 'text-anchor': 'middle', 'dominant-baseline': 'central', style: 'font-size:' + fitSize(pick(d.name), tw, 11) + 'px' }, pick(d.name)));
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
  var zoom = 1, baseW = 720, lens = 'history';
  var ZOOM_MIN = 0.5, ZOOM_MAX = 2.5, ZOOM_STEP = 0.25;
  function applyZoom() {
    var box = svg.parentNode;
    var w = Math.max(baseW, box ? box.clientWidth - 24 : 0);
    if (zoom === 1) { svg.style.width = ''; svg.style.minWidth = baseW + 'px'; }
    else { svg.style.width = (w * zoom) + 'px'; svg.style.minWidth = (w * zoom) + 'px'; }
    var pct = document.getElementById('zoomPct');
    if (pct) pct.textContent = Math.round(zoom * 100) + '%';
    var rs = document.getElementById('zoomReset'); if (rs) rs.hidden = zoom === 1;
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
    if (resB) resB.addEventListener('click', function () { setZoom(1); });
    // トラックパッドのピンチ（ctrl+ホイール）でも拡大・縮小
    if (box) box.addEventListener('wheel', function (ev) {
      if (!ev.ctrlKey && !ev.metaKey) return;
      ev.preventDefault();
      setZoom(zoom * (ev.deltaY < 0 ? 1.1 : 1 / 1.1));
    }, { passive: false });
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
    function choose(i) { var x = items[i]; if (!x) return; setOpen(false); go(x.id); }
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
  function curId() { return decodeURIComponent(location.hash.slice(1)); }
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
    svg.appendChild(el('text', { x: W - PAD, y: 20, class: 'col', 'text-anchor': 'end' }, T.influenced + (down.maxD ? '' : ' 0')));

    var lines = el('g', { class: 'lines' });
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
          lines.appendChild(vis);
          // 線の上に来たら説明を出す。細い線でも当てやすいよう、透明の太い線を重ねる
          var hit = el('path', { d: attrs.d, class: 'hit' });
          bindEdgeTip(hit, vis, dir < 0 ? k.id : n.id, dir < 0 ? n.id : k.id);
          lines.appendChild(hit);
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
    svg.appendChild(nodes);
    svg.appendChild(nodeEl(id, x0, cy, ' focus'));
    drawGroups();
    // 真ん中が見えるように、横スクロールを中央寄せにする（開いた・閉じたときは toggle が合わせる）
    var box = svg.parentNode;
    if (!keep && box && box.scrollWidth > box.clientWidth) {
      box.scrollLeft = Math.max(0, (x0 + TW / 2) / W * box.scrollWidth - box.clientWidth / 2);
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
        if (e.rel && e.rel[LANG]) tip.appendChild(h('p', 'tip-rel', e.rel[LANG]));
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
  function closeAxes() { if (axesCard) { axesCard.hidden = true; axesCard.textContent = ''; } }
  function openAxes(e) {
    if (!axesCard) return;
    axesCard.textContent = '';
    var head = h('div', 'axes-card-head');
    head.appendChild(h('h3', null, pick(byId[e.from].name) + ' → ' + pick(byId[e.to].name)));
    var close = h('button', 'axes-close', T.axisClose); close.type = 'button'; close.addEventListener('click', closeAxes);
    head.appendChild(close);
    axesCard.appendChild(head);
    if (!e.virtual) {
      var w = h('p', 'axes-what');
      if (e.kind && T.kind && T.kind[e.kind]) w.appendChild(h('span', 'kind kind-' + e.kind, T.kind[e.kind]));
      w.appendChild(document.createTextNode(pick(e.what)));
      axesCard.appendChild(w);
      if (e.rel && e.rel[LANG]) axesCard.appendChild(h('p', 'axes-rel', e.rel[LANG]));
      if (e.source) {
        var sp = h('p', 'axes-src', T.source);
        if (e.source.url) { var a = h('a', null, e.source.name); a.href = e.source.url; a.rel = 'noopener'; a.target = '_blank'; sp.appendChild(a); } else sp.appendChild(document.createTextNode(e.source.name));
        axesCard.appendChild(sp);
      }
    }
    var body = h('div', 'axes-body'); axesCard.appendChild(body);
    KDATA.tags().then(function (J) { fillAxes(body, e, J); });
    axesCard.hidden = false;
    if (axesCard.scrollIntoView) axesCard.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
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
    function section(title) { var s = h('section', 'axis'); s.appendChild(h('h4', null, title)); body.appendChild(s); return s; }
    function line(parent, label, ids, cat, cls) {
      if (!ids.length) return;
      var p = h('p', 'axis-line'); p.appendChild(h('strong', null, label));
      ids.forEach(function (id) { p.appendChild(h('span', 'axis-tag' + (cls ? ' ' + cls : ''), lab(cat, id))); });
      parent.appendChild(p);
    }
    // ① 歴史的つながり
    var s1 = section(T.axisHistory), facts = 0;
    if (e.virtual) { s1.appendChild(h('p', 'axis-line', T.axisNoLine)); facts++; } else {
      var kindText = e.kind && T.kind && T.kind[e.kind] ? T.kind[e.kind] : T.axisInfluence;
      s1.appendChild(h('p', 'axis-line', T.axisKind + '：' + kindText)); facts++;
    }
    if (pick(e.via)) { s1.appendChild(h('p', 'axis-line', (e.via && pick(e.via)))); facts++; }
    var ma = movesOf[a] || [], mb = movesOf[b] || [];
    var sameMove = ma.filter(function (m) { return mb.indexOf(m) >= 0; });
    if (sameMove.length) { s1.appendChild(h('p', 'axis-line', T.axisSameMovement + '：' + sameMove.map(function (m) { return pick(m.name); }).join(sep))); facts++; }
    // ② 芸術的共通点 = A ∩ B
    var s2 = section(T.axisSimilar), any = false;
    CATS.forEach(function (c, k) {
      var common = tg(a, k).filter(function (x) { return (c !== 't' || !BROAD[x]) && tg(b, k).indexOf(x) >= 0; });
      if (common.length) { any = true; line(s2, T.axisRows[c], common, c, 'both'); }
    });
    if (!any) s2.appendChild(h('p', 'axis-none', T.axisNoCommon));
    // ③ 変容と対比：B独自（B \ A）、受け継がなかったもの（A \ B）、同じテーマ × ちがう個性
    var s3 = section(T.axisContrast), any3 = false;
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

  function edgeItem(e, otherId, dir) {
    var o = byId[otherId];
    var box = h('div', 'edge');
    var b = h('button', 'who', e.mutual ? '↔ ' + pick(o.name) : dir === 'in' ? '← ' + pick(o.name) : pick(o.name) + ' →');
    b.type = 'button';
    b.addEventListener('click', function () { go(otherId); });
    box.appendChild(b);
    var what = h('p', 'what', null);
    if (e.kind && T.kind) what.appendChild(h('span', 'kind kind-' + e.kind, e.mutual && T.kind.mutual ? T.kind.mutual : T.kind[e.kind]));
    what.appendChild(document.createTextNode(pick(e.what)));
    box.appendChild(what);
    if (e.rel && e.rel[LANG]) box.appendChild(h('p', 'rel', e.rel[LANG]));
    var src = h('p', 'src');
    if (pick(e.via)) src.appendChild(document.createTextNode(pick(e.via) + ' · '));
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
    var other = d.name[LANG === 'ja' ? 'en' : 'ja'];
    if (other && other !== pick(d.name)) body.appendChild(h('p', 'pcard-other', other));
    var dl0 = LANG === 'en' && d.lineEn ? d.lineEn : d.line;
    if (dl0) { var q = h('p', 'pcard-line', dl0); q.lang = LANG === 'en' && d.lineEn ? 'en' : 'ja'; body.appendChild(q); }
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
    var cols = h('div', 'panel-cols');
    [[T.influencedBy, ins, 'from', 'in'], [T.influenced, outs, 'to', 'out']].forEach(function (s) {
      var col = h('div', 'panel-col');
      // 影響を受けた・与えた一覧は初期表示で開き、必要なら折りたためる
      if (s[1].length) {
        var list = h('details', 'panel-fold panel-influence'), summary = h('summary'), h3 = h('h3', null, s[0]);
        list.open = true;
        h3.appendChild(h('span', 'count', String(s[1].length)));
        summary.appendChild(h3); list.appendChild(summary);
        // 図と同じ順（師弟 → 影響 → 参加、同じなら線の多い監督から）で、最初の FIRST_MAX 件だけ見せ、残りは「ほかN人」にたたむ
        var sorted = s[1].slice().sort(function (a, b) {
          var ka = KRANK[a.kind] === undefined ? 1 : KRANK[a.kind], kb = KRANK[b.kind] === undefined ? 1 : KRANK[b.kind];
          return ka - kb || (deg[b[s[2]]] || 0) - (deg[a[s[2]]] || 0);
        });
        sorted.slice(0, FIRST_MAX).forEach(function (e) { list.appendChild(edgeItem(e, e[s[2]], s[3])); });
        if (sorted.length > FIRST_MAX) {
          var rest = h('details', 'panel-rest'), rsum = h('summary', null, T.moreN.replace('{n}', sorted.length - FIRST_MAX));
          rest.appendChild(rsum);
          var moreLabel = rsum.textContent;
          rest.addEventListener('toggle', function () { rsum.textContent = rest.open ? T.fewer : moreLabel; });
          sorted.slice(FIRST_MAX).forEach(function (e) { rest.appendChild(edgeItem(e, e[s[2]], s[3])); });
          list.appendChild(rest);
        }
        col.appendChild(list);
      } else {
        var none = h('h3', null, s[0]);
        none.appendChild(h('span', 'count', '0'));
        var wrap = h('div', 'panel-list panel-none');
        wrap.appendChild(none); col.appendChild(wrap);
      }
      cols.appendChild(col);
    });
    panel.appendChild(cols);
    if (mates && mates.length) {
      var mc = h('div', 'panel-col panel-made');
      var md = h('details', 'panel-fold'), msum = h('summary'), mh = h('h3', null, T.madeWith);
      mh.appendChild(h('span', 'count', String(mates.length)));
      msum.appendChild(mh); md.appendChild(msum);
      mates.forEach(function (e) { md.appendChild(edgeItem(e, e.from === d.id ? e.to : e.from, 'in')); });
      mc.appendChild(md);
      panel.appendChild(mc);
    }
    // 「くらべる」への誘いは、影響を受けた・与えた・共作の欄の一番下に置く
    var invite = document.querySelector('.lineage-intro .to-compare').cloneNode(true);
    invite.hidden = false;
    panel.appendChild(invite);
  }

  // 最初の画面：図は出さず、線の見本を1本と「ここから始める」監督を見せる
  var startEl = document.getElementById('start'), listEl = document.getElementById('start-list');
  var lineageEl = document.querySelector('.lineage');
  var SAMPLES = DATA.influences.filter(function (e) {
    return byId[e.from] && byId[e.to] && byId[e.from].hasPage && byId[e.to].hasPage;
  });
  // 見本の線は、説明を読んでから出す（説明のない線なら、別の線を選び直す）
  function drawSample(tries) {
    var box = startEl.querySelector('.sample');
    if (!SAMPLES.length) return;
    var e = SAMPLES[Math.floor(Math.random() * SAMPLES.length)];
    if (!e.source) { KDATA.detail(e.to).then(function () { if (e.source && e.what) drawOne(e); else if ((tries || 0) < 5) drawSample((tries || 0) + 1); }); return; }
    if (!e.what) { if ((tries || 0) < 5) drawSample((tries || 0) + 1); return; }
    drawOne(e);
  }
  function drawOne(e) {
    var box = startEl.querySelector('.sample');
    box.textContent = '';
    box.appendChild(h('p', 'sample-label', T.sample));
    var names = h('p', 'sample-names', null);
    names.appendChild(h('span', null, pick(byId[e.from].name)));
    names.appendChild(h('span', 'arrow', ' → '));
    names.appendChild(h('span', null, pick(byId[e.to].name)));
    box.appendChild(names);
    var what = pick(e.what);
    if (e.via && what.indexOf(pick(e.via)) < 0) what += LANG === 'ja' ? '（『' + pick(e.via) + '』）' : ' (' + pick(e.via) + ')';
    box.appendChild(h('p', 'sample-what', what));
    var src = h('p', 'sample-src', T.source + e.source.name);
    box.appendChild(src);
    var act = h('div', 'sample-act', null);
    var open = h('button', 'primary', T.sampleOpen);
    open.type = 'button';
    open.addEventListener('click', function () { go(e.to); });
    var next = h('button', null, T.sampleNext);
    next.type = 'button';
    next.addEventListener('click', function () { drawSample(0); });
    act.appendChild(open); act.appendChild(next);
    box.appendChild(act);
  }
  // 「監督」か地域のボタンを押すと、その監督を線の多い順に並べる（もう一度押すと閉じる）
  var tryOn = null;
  var LINKED = (function () {
    var n = {};
    DATA.influences.forEach(function (e) { n[e.from] = (n[e.from] || 0) + 1; n[e.to] = (n[e.to] || 0) + 1; });
    return DATA.directors.filter(function (d) { return d.hasPage && n[d.id]; })
      .map(function (d) { return { d: d, n: n[d.id] }; })
      .sort(function (a, b) { return b.n - a.n || pick(a.d.name).localeCompare(pick(b.d.name)); });
  })();
  function drawTries() {
    var chips = listEl.querySelector('.try-chips');
    if (!chips.children.length) {
      var rm = {};
      LINKED.forEach(function (o) { var r = o.d.region; if (!r) return; (rm[r.code] = rm[r.code] || { r: r, n: 0 }).n++; });
      var order = DATA.regionOrder;
      var regs = Object.keys(rm).sort(function (a, b) { return (order.indexOf(a) + 1 || 99) - (order.indexOf(b) + 1 || 99); });
      var mk = function (code, label, n) {
        var b = h('button', 'cchip' + (code === '*' ? ' all' : ''), label);
        b.type = 'button'; b.setAttribute('data-c', code); b.setAttribute('aria-pressed', 'false');
        b.addEventListener('click', function () { tryOn = tryOn === code ? null : code; listTries(); });
        chips.appendChild(b);
      };
      mk('*', T.tryAll, LINKED.length);
      regs.forEach(function (c) { mk(c, pick(rm[c].r), rm[c].n); });
    }
    listTries();
  }
  function listTries() {
    var chips = listEl.querySelector('.try-chips');
    Array.prototype.forEach.call(chips.children, function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-c') === tryOn ? 'true' : 'false'); });
    var box = listEl.querySelector('.tries');
    box.textContent = '';
    var cnt = listEl.querySelector('.try-found');
    if (!cnt) { cnt = h('p', 'try-found', ''); box.parentNode.insertBefore(cnt, box); }
    cnt.hidden = true;
    if (!tryOn) return;
    var n = 0;
    LINKED.forEach(function (o) {
      if (tryOn && tryOn !== '*' && (!o.d.region || o.d.region.code !== tryOn)) return;
      n++;
      // メインページと同じ形：名前・活動期間と国・ひとこと
      var d = o.d, li = h('li', null, null);
      var a = h('a', 'try', pick(d.name));
      a.href = '#' + d.id;
      li.appendChild(a);
      var yrs = d.born ? (d.died ? d.born + '–' + d.died : d.born + '–') : (d.died ? '?–' + d.died : '?–');
      li.appendChild(h('span', 'sub', [yrs, d.country ? pick(d.country) : ''].filter(Boolean).join(' · ')));
      var dlt = LANG === 'en' && d.lineEn ? d.lineEn : d.line;
      if (dlt) { var dl = h('span', 'dline', dlt); dl.setAttribute('lang', LANG === 'en' && d.lineEn ? 'en' : 'ja'); li.appendChild(dl); }
      box.appendChild(li);
    });
    cnt.textContent = n ? n + (LANG === 'ja' ? '人' : ' directors') : (T.noMatch || (LANG === 'ja' ? '見つかりません' : 'No match'));
    cnt.hidden = false;
  }
  function showStart() {
    startEl.hidden = listEl.hidden = false; lineageEl.hidden = true;
    document.querySelector('.lineage-intro .to-compare').hidden = false;
    drawSample(); drawTries();
    document.title = T.titleSuffix;
  }

  var detailed = {};
  function render() {
    var id = decodeURIComponent(location.hash.slice(1));
    if (!byId[id]) { showStart(); return; }
    // 線の説明・出典は、その監督の頭文字のファイルにある。読んでから描く
    if (!detailed[id]) { KDATA.detail(id).then(function () { detailed[id] = true; if (decodeURIComponent(location.hash.slice(1)) === id) render(); }); return; }
    startEl.hidden = listEl.hidden = true; lineageEl.hidden = false;
    document.querySelector('.lineage-intro .to-compare').hidden = true;
    // 共作（向きのない線）は影響の左右に入れず、別の欄に並べる
    var ins = DATA.influences.filter(function (e) { return e.to === id && !e.mutual; });
    var outs = DATA.influences.filter(function (e) { return e.from === id && !e.mutual; });
    var mates = DATA.influences.filter(function (e) { return e.mutual && (e.from === id || e.to === id); });
    drawCurrent(id);
    drawPanel(byId[id], ins, outs, mates);
    document.title = pick(byId[id].name) + ' — ' + T.titleSuffix;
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

  window.addEventListener('hashchange', render);
  render();
  if (new URLSearchParams(location.search).get('graph') === '1') {
    requestAnimationFrame(function () {
      var graph = document.querySelector('.graph-box');
      if (graph) graph.scrollIntoView({ block: 'start' });
    });
  }
  });
})();
