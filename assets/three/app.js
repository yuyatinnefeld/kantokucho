// 好きな5人：選んだ監督（最大5人）の影響元を、それぞれ4世代までさかのぼって1枚にまとめる。
// 選んだ監督は右端の列、影響元はさかのぼるほど左。同じ監督は1回だけ置き、どの線も左から右へ流れる列に入れる。
// 2人以上の源流になっている監督は赤い枠と人数の印で目立たせる。選んだ監督は URL の # に入れる。
(function () {
  'use strict';
  // ページに埋めこむのは文言だけ。監督と線は assets/data/ から読む（sites/data/kdata.js）
  var CFG = JSON.parse(document.getElementById('data').textContent);
  KDATA.core().then(function (C) {
  // 向きのない協働（脚本・原案・共同監督）は「推しの推し」ではないので、源流探しに使わない
  var DATA = { directors: C.directors, influences: C.influences.filter(function (e) { return !e.mutual; }), movements: C.movements, lang: CFG.lang, t: CFG.t };
  var LANG = DATA.lang || 'en';
  var T = DATA.t;
  function pick(o) { return o ? (o[LANG] || o.ja || o.en || '') : ''; }
  var byId = {};
  DATA.directors.forEach(function (d) { byId[d.id] = d; });
  function name(id) { return pick(byId[id].name); }

  var MAX = 5, DEPTH = 4;
  var TW = 164, TH = 36, GAP = 52, ROW = 46, TOP = 12, PAD = 4;
  var NS = 'http://www.w3.org/2000/svg';
  var svg = document.getElementById('three');
  var result = document.querySelector('.result');
  var sharedEl = document.querySelector('.shared'), sharedOpen = false;
  var pickedEl = document.querySelector('.picked');
  var hintEl = document.querySelector('.hint');
  var buttons = document.querySelectorAll('.choices button[data-id]');
  var picks = [];
  var LEADS = {};
  var baseTitle = document.title;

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
  function fitSize(str, width, base) {
    var w = 0;
    for (var i = 0; i < str.length; i++) w += str.charCodeAt(i) > 0x2000 ? 1 : 0.55;
    return Math.max(9, Math.min(base, Math.floor((width - 20) / w)));
  }
  function joinNames(ids) {
    var n = ids.map(name);
    if (LANG === 'ja') return n.join('・');
    return n.length < 3 ? n.join(' & ') : n.slice(0, -1).join(', ') + ' & ' + n[n.length - 1];
  }
  function lineageHref(id) { return '../roots/#' + id; }

  // 影響元を幅優先でさかのぼる。gen = 選んだ誰かから何世代前か（いちばん近いもの）、reach = どの選んだ監督の源流か
  function collect() {
    var gen = {}, reach = {};
    picks.forEach(function (p, i) {
      gen[p] = 0;
      var seen = {}, queue = [[p, 0]];
      seen[p] = true;
      while (queue.length) {
        var cur = queue.shift();
        if (cur[1] >= DEPTH) continue;
        DATA.influences.forEach(function (e) {
          if (e.to !== cur[0] || seen[e.from]) return;
          seen[e.from] = true;
          var d = cur[1] + 1;
          if (picks.indexOf(e.from) < 0) {
            if (gen[e.from] === undefined || d < gen[e.from]) gen[e.from] = d;
            (reach[e.from] = reach[e.from] || {})[i] = true;
          }
          queue.push([e.from, d]);
        });
      }
    });
    // 列は「選んだ監督から最も遠い道のり」で決める。こうするとどの線も必ず左から右へ流れ、
    // 赤い枠の監督が誰の源流なのかを線でたどれる（選んだ監督が別の選んだ監督の源流なら、その左に並ぶ）。
    var col = {};
    Object.keys(gen).forEach(function (id) { col[id] = 0; });
    var ids = Object.keys(gen);
    for (var round = 0; round < ids.length; round++) {
      var changed = false;
      DATA.influences.forEach(function (e) {
        if (col[e.from] === undefined || col[e.to] === undefined) return;
        if (col[e.to] + 1 > col[e.from] && col[e.to] + 1 <= ids.length) { col[e.from] = col[e.to] + 1; changed = true; }
      });
      if (!changed) break;
    }
    // 共通の源流（2人以上の推しにつながる監督）へ向かう道だけを残す。
    // 残すのは、推し・共通の源流・推しから共通の源流までの道の途中にいる監督
    var isShared = function (id) { return reach[id] && Object.keys(reach[id]).length >= 2; };
    var leads = {};
    var keys = Object.keys(col);
    keys.forEach(function (id) { if (isShared(id)) leads[id] = true; });
    for (var r2 = 0; r2 < keys.length; r2++) {
      var grew = false;
      DATA.influences.forEach(function (e) {
        if (col[e.to] === undefined || col[e.from] === undefined) return;
        if (leads[e.from] && !leads[e.to]) { leads[e.to] = true; grew = true; }
      });
      if (!grew) break;
    }
    var kept = {};
    keys.forEach(function (id) { if (leads[id] || picks.indexOf(id) >= 0) kept[id] = col[id]; });
    // 線を減らした分、列を詰め直す（どの線も左から右へ流れるように）
    Object.keys(kept).forEach(function (id) { kept[id] = 0; });
    var kk = Object.keys(kept);
    // 残した監督のあいだの線。輪（互いに影響し合う2人など）に入っている線かどうかを調べる
    var keptEdges = DATA.influences.filter(function (e) {
      return kept[e.from] !== undefined && kept[e.to] !== undefined && (leads[e.from] || picks.indexOf(e.from) >= 0) && (leads[e.to] || picks.indexOf(e.to) >= 0);
    });
    var cycleMemo = {};
    function inCycle(e) {
      var key = e.from + '>' + e.to;
      if (cycleMemo[key] !== undefined) return cycleMemo[key];
      var seen = {}, q = [e.to], found = false;
      seen[e.to] = true;
      while (q.length && !found) {
        var c = q.shift();
        for (var i = 0; i < keptEdges.length; i++) {
          if (keptEdges[i].from !== c || seen[keptEdges[i].to]) continue;
          if (keptEdges[i].to === e.from) { found = true; break; }
          seen[keptEdges[i].to] = true; q.push(keptEdges[i].to);
        }
      }
      return (cycleMemo[key] = found);
    }
    for (var r3 = 0; r3 < kk.length; r3++) {
      var ch = false;
      DATA.influences.forEach(function (e) {
        if (kept[e.from] === undefined || kept[e.to] === undefined) return;
        if (!((leads[e.from] || picks.indexOf(e.from) >= 0) && (leads[e.to] || picks.indexOf(e.to) >= 0))) return;
        // 輪になる線で列がずれ続けないよう、輪に入っている線は、推しから遠い側へ向かうものだけで詰める。
        // 輪に入っていない線は、世代が同じでも必ず左から右へ流す（小津→田中絹代→溝口のように、同じ世代の2人をつなぐ線が消えないように）
        var gf = picks.indexOf(e.from) >= 0 ? 0 : gen[e.from], gt = picks.indexOf(e.to) >= 0 ? 0 : gen[e.to];
        var bothPicks = picks.indexOf(e.from) >= 0 && picks.indexOf(e.to) >= 0; // 推しが別の推しの源流なら、その左に並べる
        if (!(gf > gt) && !bothPicks && inCycle(e)) return;
        if (picks.indexOf(e.from) >= 0 && !bothPicks) return; // 推しは、ほかの源流へ向かう線のために右端から動かさない（図が横に伸びすぎないように）
        if (kept[e.to] + 1 > kept[e.from] && kept[e.to] + 1 <= kk.length) { kept[e.from] = kept[e.to] + 1; ch = true; }
      });
      if (!ch) break;
    }
    return { gen: kept, reach: reach, leads: leads };
  }

  function layout(gen) {
    var cols = [], maxG = 0;
    Object.keys(gen).forEach(function (id) { var g = gen[id]; (cols[g] = cols[g] || []).push(id); if (g > maxG) maxG = g; });
    cols[0] = picks.filter(function (p) { return gen[p] === 0; });
    var edges = DATA.influences.filter(function (e) { return gen[e.from] !== undefined && gen[e.to] !== undefined && (LEADS[e.from] || picks.indexOf(e.from) >= 0); });
    var y = {};
    // 重ならないように詰め、全体の重心は希望の位置に合わせる
    function settle(list, want) {
      list.sort(function (a, b) { return want[a] - want[b]; });
      var sumW = 0, sumY = 0, prev = -Infinity;
      list.forEach(function (id) { var v = Math.max(want[id], prev + ROW); y[id] = v; prev = v; sumW += want[id]; sumY += v; });
      var shift = (sumW - sumY) / (list.length || 1);
      list.forEach(function (id) { y[id] += shift; });
    }
    function upstream() {
      for (var g = 1; g <= maxG; g++) {
        var want = {};
        (cols[g] || []).forEach(function (id) {
          var ys = edges.filter(function (e) { return e.from === id && gen[e.to] < g; }).map(function (e) { return y[e.to]; });
          want[id] = ys.length ? ys.reduce(function (a, b) { return a + b; }, 0) / ys.length : 0;
        });
        settle(cols[g] || [], want);
      }
    }
    cols[0].forEach(function (p, i) { y[p] = i * ROW * 2; });
    upstream();
    // 選んだ監督を、それぞれの影響元の真ん中に寄せ直してから、もう一度並べる
    var want0 = {};
    cols[0].forEach(function (p) {
      var ys = edges.filter(function (e) { return e.to === p; }).map(function (e) { return y[e.from]; });
      want0[p] = ys.length ? ys.reduce(function (a, b) { return a + b; }, 0) / ys.length : y[p];
    });
    var order = cols[0].slice();
    order.sort(function (a, b) { return want0[a] - want0[b]; });
    var prev = -Infinity;
    order.forEach(function (p) { y[p] = Math.max(want0[p], prev + ROW * 1.4); prev = y[p]; });
    upstream();
    var min = Infinity, max = -Infinity;
    Object.keys(y).forEach(function (id) { min = Math.min(min, y[id]); max = Math.max(max, y[id]); });
    Object.keys(y).forEach(function (id) { y[id] += TOP + TH / 2 - min; });
    return { y: y, maxG: maxG, edges: edges, H: max - min + TOP * 2 + TH };
  }

  // みんなの源流：世代の数を限らずにさかのぼり、いちばん多くの推しにつながる監督を1人選ぶ。
  // 同じ人数なら、いちばん遠い推しからの世代が少ない人、それも同じなら合計の世代が少ない人。
  // 源流（rootId）から、つながる推しへの「いちばん短い道すじ」だけを取り出す（源流ごとに、小さな図を1つ作るため）
  function forRoot(rootId, reachIdx) {
    var targets = reachIdx.map(function (i) { return picks[i]; });
    var par = {}, q = [[rootId, 0]];
    par[rootId] = null;
    while (q.length) {
      var cur = q.shift();
      if (cur[1] >= DEPTH) continue;
      DATA.influences.forEach(function (e) { if (e.from === cur[0] && par[e.to] === undefined) { par[e.to] = cur[0]; q.push([e.to, cur[1] + 1]); } });
    }
    var S = {};
    S[rootId] = true;
    targets.forEach(function (p) {
      if (par[p] === undefined) return;
      for (var n = p; n !== null && n !== undefined; n = par[n]) S[n] = true;
    });
    var ids = Object.keys(S), col = {};
    ids.forEach(function (id) { col[id] = 0; });
    for (var round = 0; round < ids.length; round++) {
      var changed = false;
      DATA.influences.forEach(function (e) {
        if (S[e.from] === undefined || S[e.to] === undefined) return;
        if (col[e.to] + 1 > col[e.from] && col[e.to] + 1 <= ids.length) { col[e.from] = col[e.to] + 1; changed = true; }
      });
      if (!changed) break;
    }
    return { gen: col, leads: S };
  }

  var treeNavEl = document.querySelector('.tree-nav');
  var hasShared = false;
  // 共通の源流がないとき：選んだ人どうしを、影響の線でつなぐいちばん短い道すじを出す（線の向きは問わない）
  var bridgeEl = document.querySelector('.bridge');
  var ALL = C.influences, adj = {};
  ALL.forEach(function (e) {
    (adj[e.from] = adj[e.from] || []).push({ to: e.to, dir: e.mutual ? '↔' : '→' });
    (adj[e.to] = adj[e.to] || []).push({ to: e.from, dir: e.mutual ? '↔' : '←' });
  });
  var BRIDGE_MAX = 6; // 最大何本の線を経由してよいか
  function shortestPath(a, b) { // a から b へ、いちばん少ない線で行く道すじ（監督と、線の向きの列）。なければ null
    var prev = {}, q = [a], depth = { }; prev[a] = null; depth[a] = 0;
    while (q.length) {
      var c = q.shift();
      if (c === b) break;
      if (depth[c] >= BRIDGE_MAX) continue;
      (adj[c] || []).forEach(function (n) { if (prev[n.to] === undefined) { prev[n.to] = { from: c, dir: n.dir }; depth[n.to] = depth[c] + 1; q.push(n.to); } });
    }
    if (prev[b] === undefined) return null;
    var nodes = [b], dirs = [];
    for (var cur = b; prev[cur]; cur = prev[cur].from) { nodes.unshift(prev[cur].from); dirs.unshift(prev[cur].dir); }
    return { nodes: nodes, dirs: dirs };
  }
  // 選んだ全員が1つにつながるよう、短い道すじから順に採る（つながった人どうしの道すじは省く）
  function bridgePaths() {
    var pairs = [];
    for (var i = 0; i < picks.length; i++) for (var j = i + 1; j < picks.length; j++) {
      var p = shortestPath(picks[i], picks[j]);
      if (p) pairs.push({ a: picks[i], b: picks[j], p: p });
    }
    pairs.sort(function (x, y) { return x.p.dirs.length - y.p.dirs.length; });
    var grp = {};
    picks.forEach(function (id) { grp[id] = id; });
    function find(id) { while (grp[id] !== id) id = grp[id]; return id; }
    var out = [];
    pairs.forEach(function (x) { var ra = find(x.a), rb = find(x.b); if (ra !== rb) { grp[ra] = rb; out.push(x); } });
    return { paths: out, linked: out.length === picks.length - 1 };
  }
  function drawBridge() {
    if (!bridgeEl) return;
    bridgeEl.textContent = '';
    if (picks.length < 2 || hasShared) { bridgeEl.hidden = true; return; }
    var r = bridgePaths();
    bridgeEl.appendChild(h('h3', 'bridge-h', T.bridgeHead));
    if (!r.paths.length) bridgeEl.appendChild(h('p', 'bridge-none', T.bridgeNone));
    r.paths.forEach(function (x) {
      var row = h('div', 'bridge-path');
      x.p.nodes.forEach(function (id, i) {
        if (i > 0) row.appendChild(h('span', 'bridge-arrow', x.p.dirs[i - 1]));
        var isPick = picks.indexOf(id) >= 0, n = h(isPick ? 'span' : 'a', 'bridge-node' + (isPick ? ' pick' : ''), name(id));
        if (!isPick) n.href = lineageHref(id);
        row.appendChild(n);
      });
      row.appendChild(h('span', 'bridge-hops', T.bridgeHops.replace('{n}', x.p.dirs.length)));
      bridgeEl.appendChild(row);
    });
    if (r.paths.length && !r.linked) bridgeEl.appendChild(h('p', 'bridge-none', T.bridgeSome));
    bridgeEl.hidden = false;
  }

  var rootSel = null; // いま図に出している源流
  function selectRoot(id) { rootSel = id; draw(); }

  function draw() {
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    var base = collect();
    // 共通の源流（いちばん多くの推しにつながるもの）を、近い順に。図は、このうち1つずつ見せる
    var topCount = 0;
    Object.keys(base.reach).forEach(function (id) { topCount = Math.max(topCount, Object.keys(base.reach[id]).length); });
    var shared = Object.keys(base.reach).filter(function (id) { return topCount >= 2 && Object.keys(base.reach[id]).length === topCount; });
    shared.sort(function (a, b) { return base.gen[a] - base.gen[b] || (a < b ? -1 : 1); });
    while (sharedEl.firstChild) sharedEl.removeChild(sharedEl.firstChild);
    hasShared = shared.length > 0;
    // 共通の源流が1つもないときは、図に推しの名前は出さず、その旨だけを書く
    if (!shared.length) {
      svg.setAttribute('viewBox', '0 0 320 80'); // 携帯でも読める大きさになる幅
      svg.style.minWidth = '';
      svg.appendChild(el('text', { x: 160, y: 40, 'text-anchor': 'middle', 'dominant-baseline': 'central', class: 'none' }, T.noShared));
      if (treeNavEl) { treeNavEl.hidden = true; treeNavEl.textContent = ''; }
      return;
    }
    if (!rootSel || shared.indexOf(rootSel) < 0) rootSel = shared[0];
    var idx = shared.indexOf(rootSel);
    var c = forRoot(rootSel, Object.keys(base.reach[rootSel]).map(Number)), gen = c.gen;
    LEADS = c.leads;
    var L = layout(gen), y = L.y;
    // 狭い画面では、列のあいだを詰める（文字の大きさは、できるだけ変えない）
    var narrow = window.matchMedia('(max-width: 700px)').matches, gapW = narrow ? 28 : GAP;
    var W = PAD * 2 + (L.maxG + 1) * TW + L.maxG * gapW;
    function x(id) { return PAD + (L.maxG - gen[id]) * (TW + gapW); }
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + L.H);
    // 狭い画面では、図を少し縮める（画面の幅に合わせる。ただし文字が小さくなりすぎないよう、8割までに止める。入りきらない分は横に動かす）
    var avail = (svg.parentNode && svg.parentNode.clientWidth) || (window.innerWidth - 32);
    var shrink = narrow ? Math.max(0.8, Math.min(1, (avail - 16) / W)) : 1;
    svg.style.minWidth = Math.round(W * shrink) + 'px';
    svg.setAttribute('aria-label', T.graphLabel + ' — ' + name(rootSel));

    // 源流ナビ：前へ・次へ、いまの源流の名前と誰の源流か、源流の一覧（横にスクロール）
    if (treeNavEl) {
      treeNavEl.textContent = '';
      var who = Object.keys(base.reach[rootSel]).map(function (i) { return picks[i]; });
      var row = h('div', 'tree-nav-row');
      var prev = h('button', 'tree-nav-btn', '← ' + T.navPrev); prev.type = 'button'; prev.disabled = shared.length < 2;
      var next = h('button', 'tree-nav-btn', T.navNext + ' →'); next.type = 'button'; next.disabled = shared.length < 2;
      prev.addEventListener('click', function () { selectRoot(shared[(idx - 1 + shared.length) % shared.length]); });
      next.addEventListener('click', function () { selectRoot(shared[(idx + 1) % shared.length]); });
      // 「3人のうち2人（濱口竜介・三宅唱）は、小津安二郎につながる。」の形。源流の名前は系譜ページへのリンク
      var cur2 = h('p', 'tree-nav-cur');
      var sentence = (who.length === picks.length ? T.rootAll : T.rootSome).replace('{n}', picks.length).replace('{k}', who.length).replace('{names}', joinNames(who));
      var parts = sentence.split('{name}');
      cur2.appendChild(document.createTextNode(parts[0]));
      var ra = h('a', 'tree-nav-name', name(rootSel)); ra.href = lineageHref(rootSel); cur2.appendChild(ra);
      cur2.appendChild(document.createTextNode(parts[1] || ''));
      row.appendChild(prev); row.appendChild(cur2); row.appendChild(next);
      treeNavEl.appendChild(row);
      if (shared.length > 1) {
        var strip = h('div', 'tree-nav-strip'); strip.setAttribute('role', 'group');
        shared.forEach(function (id) {
          var b = h('button', 'tree-nav-chip', name(id)); b.type = 'button';
          b.setAttribute('aria-pressed', id === rootSel ? 'true' : 'false');
          b.addEventListener('click', function () { selectRoot(id); });
          strip.appendChild(b);
        });
        treeNavEl.appendChild(strip);
        var on = strip.querySelector('[aria-pressed="true"]');
        if (on && on.scrollIntoView) { strip.scrollLeft = Math.max(0, on.offsetLeft - strip.clientWidth / 2 + on.offsetWidth / 2); }
      }
      treeNavEl.hidden = false;
    }

    // 見ている源流から、推しへ向かう線は、色を変える
    var lines = el('g', { class: 'lines' });
    L.edges.forEach(function (e) {
      if (gen[e.from] <= gen[e.to]) return; // 列の決め方から、ここには来ないはず
      var a = { x: x(e.from) + TW, y: y[e.from] }, b = { x: x(e.to), y: y[e.to] };
      var mid = (a.x + b.x) / 2;
      var d = 'M' + a.x + ' ' + a.y + ' C ' + mid + ' ' + a.y + ', ' + mid + ' ' + b.y + ', ' + b.x + ' ' + b.y;
      lines.appendChild(el('path', { d: d, class: 'top' }));
    });
    svg.appendChild(lines);

    var nodes = el('g');
    Object.keys(gen).forEach(function (id) {
      var cls = 'node' + (picks.indexOf(id) >= 0 ? ' pick' : '') + (id === rootSel ? ' top' : '');
      var g = el('a', { class: cls, href: lineageHref(id), 'aria-label': name(id) });
      g.appendChild(el('rect', { x: x(id), y: y[id] - TH / 2, width: TW, height: TH, rx: TH / 2 }));
      g.appendChild(el('text', { x: x(id) + TW / 2, y: y[id], 'text-anchor': 'middle', 'dominant-baseline': 'central', style: 'font-size:' + fitSize(name(id), TW, 13) + 'px' }, name(id)));
      nodes.appendChild(g);
    });
    svg.appendChild(nodes);
    var box = svg.parentNode;
    if (box) box.scrollLeft = 0; // 図が画面より広いときは、いま見ている源流（左端）から見せる
  }

  // 並べて比べる：選んだ2〜5人のタグを行ごとに並べる。全員に共通のタグは塗り、一部に共通のタグは枠だけ。
  // 同じテーマなのに表現上の個性がちがう組は、その下に1行で書く
  var compareEl = document.querySelector('.compare');
  var BROAD = { power: 1, family: 1, identity: 1 }; // ほぼ全員に付いているテーマは、共通に数えない
  // 「こんな監督もいます」：選んだ人と、ジャンル・形式・テーマ・個性・世界観が重なる監督。新しいデータは使わず、タグの重なりだけで選ぶ
  var suggestEl = document.querySelector('.suggest');
  var SUG_FIRST = 6, SUG_MAX = 18, sugShown = SUG_FIRST;
  var CATW = { 0: 1, 1: 2, 2: 3, 3: 3, 4: 2 }; // 0=ジャンル 1=形式 2=テーマ 3=個性 4=世界観
  var CATKEY = ['g', 'f', 't', 'i', 's'];
  function drawSuggest(J) {
    if (!suggestEl) return;
    if (picks.length < 2) { suggestEl.hidden = true; suggestEl.textContent = ''; return; }
    var L = LANG === 'ja' ? 0 : 1;
    function lab(cat, id) { var v = J.labels[cat] && J.labels[cat][id]; return v ? v[L] : id; }
    function tagsOf(id, k) { return (J.d[id] && J.d[id][k]) || []; }
    // 珍しいタグほど重く数える（「ドラマ」より「不条理主義」のほうが、似ていることを示す）
    var ids = Object.keys(J.d), N = ids.length, df = {};
    ids.forEach(function (id) { for (var k = 0; k < 5; k++) tagsOf(id, k).forEach(function (t) { df[k + ':' + t] = (df[k + ':' + t] || 0) + 1; }); });
    function w(k, t) { return CATW[k] * Math.log(1 + N / (df[k + ':' + t] || 1)); }
    // 選んだ全員に共通するタグ。2つ以上あれば、それを2つ以上持つ監督だけを出す（人ごとにバラバラに重なる監督は出さない）。
    // 共通するタグが2つに満たないときだけ、2人以上と重なる監督で代える
    var common = [];
    for (var kc = 0; kc < 5; kc++) tagsOf(picks[0], kc).forEach(function (tg) {
      if (kc === 2 && BROAD[tg]) return;
      if (picks.every(function (p) { return tagsOf(p, kc).indexOf(tg) >= 0; })) common.push({ k: kc, t: tg, n: picks.length, w: w(kc, tg) });
    });
    var strict = common.length >= 2, commonKinds = {};
    common.forEach(function (c) { commonKinds[c.k] = true; });
    var list = [], strictAll = [], need = common.length;
    ids.forEach(function (id) {
      var d = byId[id];
      if (!d || !d.hasPage || picks.indexOf(id) >= 0) return;
      if (strict) {
        var held = common.filter(function (c) { return tagsOf(id, c.k).indexOf(c.t) >= 0; });
        var heldKinds = {}; held.forEach(function (c) { heldKinds[c.k] = true; });
        if (held.length < 2) return;
        // 「いちばん近い人」と●は、タグ全体の重なりで決める（共通のタグは全員同じなので、これでは差が出ない）
        var perS = picks.map(function (p) {
          var s = 0;
          for (var k2 = 0; k2 < 5; k2++) tagsOf(id, k2).forEach(function (tg2) { if (!(k2 === 2 && BROAD[tg2]) && tagsOf(p, k2).indexOf(tg2) >= 0) s += w(k2, tg2); });
          return s;
        });
        strictAll.push({ d: d, per: perS, total: perS.reduce(function (x, y) { return x + y; }, 0), matched: held.length, reasons: held.slice().sort(function (x, y) { return y.w - x.w; }) });
        return;
      }
      var per = [], total = 0, matched = 0, shared = {};
      picks.forEach(function (p) {
        var s = 0;
        for (var k = 0; k < 5; k++) tagsOf(id, k).forEach(function (t) {
          if (k === 2 && BROAD[t]) return; // ほぼ全員に付いているテーマは数えない
          if (tagsOf(p, k).indexOf(t) < 0) return;
          s += w(k, t);
          (shared[k + ':' + t] = shared[k + ':' + t] || { k: k, t: t, n: 0, w: w(k, t) }).n++;
        });
        per.push(s); total += s; if (s >= 6) matched++;
      });
      if (matched < Math.min(2, picks.length)) return;
      var reasons = Object.keys(shared).map(function (key) { return shared[key]; }).filter(function (r) { return r.n >= 2; })
        .sort(function (a, b) { return b.n * b.w - a.n * a.w; });
      // 2つ以上の項目（たとえばテーマと個性）で重なる人だけ。1種類のタグだけで重なる人は出さない
      var kinds = {}; reasons.forEach(function (r) { kinds[r.k] = true; });
      if (reasons.length < 2 || Object.keys(kinds).length < 2) return;
      // 理由のチップは、項目ごとに1つずつ先に選び、残りを重みの順に足す
      var seenK = {}, ordered = [];
      reasons.forEach(function (r) { if (!seenK[r.k]) { seenK[r.k] = true; ordered.push(r); } });
      reasons.forEach(function (r) { if (ordered.indexOf(r) < 0) ordered.push(r); });
      list.push({ d: d, per: per, total: total, matched: matched, reasons: ordered });
    });
    // 共通するタグを「すべて」持つ監督だけ。1人もいなければ、1つずつ条件を下げる（ただし2つまで）
    if (strict) {
      while (need > 2 && !strictAll.some(function (c) { return c.matched >= need; })) need--;
      list = strictAll.filter(function (c) { return c.matched >= need; });
    }
    list.sort(function (a, b) { return b.matched - a.matched || b.total - a.total || (a.d.id < b.d.id ? -1 : 1); });
    list = list.slice(0, SUG_MAX);
    suggestEl.textContent = '';
    if (!list.length) { suggestEl.hidden = true; return; }
    suggestEl.appendChild(h('h2', 'rt-h', T.suggestHeading));
    var tagText = common.map(function (c) { return lab(CATKEY[c.k], c.t); }).join(LANG === 'ja' ? '・' : ', ');
    suggestEl.appendChild(h('p', 'suggest-lead', strict
      ? (need >= common.length ? T.suggestLeadAll : T.suggestLeadSome).replace('{n}', picks.length).replace('{tags}', tagText).replace('{k}', need)
      : T.suggestLead.replace('{n}', picks.length)));
    var ul = h('ul', 'suggest-list');
    list.slice(0, sugShown).forEach(function (it) {
      var d = it.d, li = h('li', 'suggest-card');
      var a = h('a', 'suggest-name', pick(d.name)); a.href = '../d/' + d.id + '/'; li.appendChild(a);
      li.appendChild(h('span', 'suggest-meta', [d.country ? pick(d.country) : '', d.born ? d.born + '–' + (d.died || '') : ''].filter(Boolean).join(' · ')));
      var line = LANG === 'ja' ? d.line : d.lineEn;
      if (line) li.appendChild(h('span', 'suggest-line', line));
      // 選んだ人のうち、いちばん重なりが大きい人（同点なら全員）
      var best = Math.max.apply(null, it.per), near = picks.filter(function (p, i) { return it.per[i] >= best - 0.01; });
      li.appendChild(h('span', 'suggest-near', T.suggestClosest.replace('{names}', joinNames(near))));
      var chips2 = h('span', 'suggest-chips');
      it.reasons.slice(0, strict ? 8 : 4).forEach(function (r) { chips2.appendChild(h('span', 'cmp-tag' + (r.n === picks.length ? ' all' : ' some'), lab(CATKEY[r.k], r.t))); });
      li.appendChild(chips2);
      var dots = h('span', 'suggest-dots'); dots.setAttribute('role', 'img');
      var who = [];
      picks.forEach(function (p, i) { var on = it.per[i] >= 6; dots.appendChild(h('i', on ? 'on' : '')); if (on) who.push(p); });
      dots.setAttribute('aria-label', T.suggestWith.replace('{names}', joinNames(who))); dots.title = dots.getAttribute('aria-label');
      li.appendChild(dots);
      ul.appendChild(li);
    });
    suggestEl.appendChild(ul);
    if (list.length > sugShown) {
      var more = h('button', 'suggest-more', T.suggestMore.replace('{n}', Math.min(SUG_FIRST, list.length - sugShown))); more.type = 'button';
      more.addEventListener('click', function () { sugShown = Math.min(sugShown + SUG_FIRST, SUG_MAX); drawSuggest(J); });
      suggestEl.appendChild(more);
    }
    // 選んだ全員に共通するタグで、さがすページを開く
    var hash = [];
    for (var k = 0; k < 5; k++) {
      var common = tagsOf(picks[0], k).filter(function (t) { return !(k === 2 && BROAD[t]) && picks.every(function (p) { return tagsOf(p, k).indexOf(t) >= 0; }); });
      if (common.length) hash.push(CATKEY[k] + '=' + encodeURIComponent(common.join(',')));
    }
    if (hash.length) { var s = h('a', 'suggest-search', T.suggestSearch); s.href = '../search/#' + hash.join('&'); suggestEl.appendChild(s); }
    suggestEl.hidden = false;
  }
  // 何歳で撮ったか：選んだ人ごとに、作品を撮った年齢の位置に点を置く。点を押す（触れる）と、題名を下に出す
  function drawAges(host) {
    var rows = picks.map(function (id) {
      var d = byId[id];
      var fs = (d.films || []).filter(function (f) { return Number.isInteger(f[0]) && Number.isInteger(d.born); });
      return { id: id, d: d, fs: fs };
    }).filter(function (r) { return r.fs.length; });
    if (!rows.length) return;
    var ages = [];
    rows.forEach(function (r) { r.fs.forEach(function (f) { ages.push(f[0] - r.d.born); }); });
    var lo = Math.floor(Math.min.apply(null, ages) / 10) * 10, hi = Math.ceil((Math.max.apply(null, ages) + 1) / 10) * 10;
    function x(a) { return (((a - lo) / (hi - lo)) * 100).toFixed(2) + '%'; }
    function ageText(a) { return T.ageUnit.replace('{n}', a); }
    function ttl(f) { return (LANG === 'ja' ? f[1] || f[2] : f[2] || f[1]) || ''; }
    var box = h('div', 'ages');
    box.appendChild(h('h3', 'compare-h2', T.ageHeading));
    box.appendChild(h('p', 'compare-lead', T.ageLead));
    var chart = h('div', 'peers');
    var caption = h('p', 'age-cap'); caption.setAttribute('aria-live', 'polite'); caption.setAttribute('data-hint', T.ageHint);
    var axis = h('div', 'prow axis'); axis.setAttribute('aria-hidden', 'true'); axis.appendChild(h('span'));
    var at = h('span', 'ptrack');
    for (var a = lo; a <= hi; a += 10) { var tk = h('span', 'ptick', ageText(a)); tk.style.left = x(a); at.appendChild(tk); }
    axis.appendChild(at); chart.appendChild(axis);
    rows.forEach(function (r) {
      var row = h('div', 'prow');
      var who = h('span', 'pwho'); who.appendChild(h('span', 'nm', name(r.id)));
      row.appendChild(who);
      var tr = h('span', 'ptrack');
      for (var g = lo; g <= hi; g += 10) { var gi = h('i', 'pgrid'); gi.style.left = x(g); tr.appendChild(gi); }
      var ar = r.fs.map(function (f) { return f[0] - r.d.born; });
      var sp = h('i', 'pspan'); sp.style.left = x(Math.min.apply(null, ar)); sp.style.width = 'calc(' + x(Math.max.apply(null, ar)) + ' - ' + x(Math.min.apply(null, ar)) + ')'; tr.appendChild(sp);
      var gold = {};
      (r.d.awards || []).forEach(function (w) { if (w.film) { var info = { label: (w.label && w.label[LANG]) || '', year: w.year }; if (w.film.ja) gold[w.film.ja] = info; if (w.film.en) gold[w.film.en] = info; } });
      r.fs.forEach(function (f) {
        var age = f[0] - r.d.born, prize = gold[f[1]] || gold[f[2]] || null, top = !!prize;
        var dot = h('button', 'pdot' + (top ? ' gold' : '')); dot.type = 'button'; dot.style.left = x(age);
        var pz = prize && prize.label ? ' · ' + prize.label + ' ' + prize.year : '';
        var txt = name(r.id) + ' · ' + ageText(age) + ' ' + ttl(f) + pz;
        dot.title = ageText(age) + ' ' + ttl(f) + pz; dot.setAttribute('aria-label', txt);
        function show() {
          var on = chart.querySelector('.pdot.on'); if (on) on.classList.remove('on');
          dot.classList.add('on');
          caption.textContent = '';
          caption.appendChild(h('span', 'age-who', name(r.id)));
          caption.appendChild(h('span', 'age-at', ageText(age)));
          caption.appendChild(h('strong', 'age-film', ttl(f)));
          if (prize && prize.label) caption.appendChild(h('span', 'age-prize', prize.label + ' · ' + prize.year));
          caption.classList.add('has');
        }
        dot.addEventListener('mouseenter', show); dot.addEventListener('focus', show); dot.addEventListener('click', show);
        tr.appendChild(dot);
      });
      row.appendChild(tr); chart.appendChild(row);
    });
    box.appendChild(chart); box.appendChild(caption);
    host.appendChild(box);
  }

  function drawCompare() {
    if (!compareEl) return;
    if (picks.length < 2) { compareEl.hidden = true; compareEl.textContent = ''; if (suggestEl) { suggestEl.hidden = true; suggestEl.textContent = ''; } return; }
    Promise.all([KDATA.tags(), KDATA.detail(picks)]).then(function (r) {
      var J = r[0];
      if (picks.length < 2) return;
      var L = LANG === 'ja' ? 0 : 1;
      function lab(cat, id) { var v = J.labels[cat] && J.labels[cat][id]; return v ? v[L] : id; }
      function tagsOf(id, k) { return (J.d[id] && J.d[id][k]) || []; }
      var ROWS = [['g', 0, T.rowGenre], ['f', 1, T.rowForm], ['t', 2, T.rowTheme], ['i', 3, T.rowIdentity], ['s', 4, T.rowSetting]];
      compareEl.textContent = '';
      compareEl.appendChild(h('h2', 'rt-h', T.compareHeading));
      compareEl.appendChild(h('p', 'compare-lead', T.compareLead));
      var table = h('table', 'compare-table');
      var head = h('tr'); head.appendChild(h('th', 'corner'));
      picks.forEach(function (id) {
        var th = h('th', 'who');
        var d = byId[id];
        if (d.hasPage) { var a = h('a', null, name(id)); a.href = '../d/' + id + '/'; th.appendChild(a); } else th.textContent = name(id);
        head.appendChild(th);
      });
      table.appendChild(head);
      function row(label, cellFn) {
        var tr = h('tr'); tr.appendChild(h('th', 'rowh', label));
        picks.forEach(function (id) { var td = h('td'); td.setAttribute('data-label', name(id)); cellFn(td, id); tr.appendChild(td); });
        table.appendChild(tr);
      }
      row(T.rowBorn, function (td, id) { var d = byId[id]; td.textContent = [d.country ? pick(d.country) : '', d.born ? d.born + '–' + (d.died || '') : ''].filter(Boolean).join(' · '); });
      var mvOf = function (id) { return (DATA.movements || []).filter(function (m) { return m.members.indexOf(id) >= 0; }); };
      if (picks.some(function (id) { return mvOf(id).length; })) row(T.rowMovement, function (td, id) { td.textContent = mvOf(id).map(function (m) { return pick(m.name); }).join(' / '); });
      ROWS.forEach(function (r) {
        if (!picks.some(function (id) { return tagsOf(id, r[1]).length; })) return;
        row(r[2], function (td, id) {
          tagsOf(id, r[1]).forEach(function (tag) {
            var n = picks.filter(function (p) { return tagsOf(p, r[1]).indexOf(tag) >= 0; }).length;
            td.appendChild(h('span', 'cmp-tag' + (n === picks.length ? ' all' : n >= 2 ? ' some' : ''), lab(r[0], tag)));
          });
        });
      });
      var wrap = h('div', 'compare-wrap'); wrap.appendChild(table); compareEl.appendChild(wrap);
      drawAges(compareEl);
      // 同じテーマ × ちがう表現上の個性
      var lines = [];
      for (var i = 0; i < picks.length; i++) for (var j = i + 1; j < picks.length; j++) {
        var a = picks[i], b = picks[j];
        var themes = tagsOf(a, 2).filter(function (x) { return !BROAD[x] && tagsOf(b, 2).indexOf(x) >= 0; });
        var ai = tagsOf(a, 3).filter(function (x) { return tagsOf(b, 3).indexOf(x) < 0; });
        var bi = tagsOf(b, 3).filter(function (x) { return tagsOf(a, 3).indexOf(x) < 0; });
        if (!themes.length || !ai.length || !bi.length) continue;
        var sep = LANG === 'ja' ? '・' : ', ';
        lines.push(T.contrastLine.replace('{themes}', themes.map(function (x) { return lab('t', x); }).join(sep)).replace('{a}', name(a)).replace('{b}', name(b))
          .replace('{ai}', ai.map(function (x) { return lab('i', x); }).join(sep)).replace('{bi}', bi.map(function (x) { return lab('i', x); }).join(sep)));
      }
      if (lines.length) {
        compareEl.appendChild(h('h3', 'compare-h2', T.contrastHeading));
        var ul = h('ul', 'compare-contrast');
        lines.slice(0, 4).forEach(function (l) { ul.appendChild(h('li', null, l)); });
        compareEl.appendChild(ul);
      }
      var help = h('p', 'compare-lead', T.identityHelp + ' ');
      var ha = h('a', null, T.identityHelpLink); ha.href = '../identity/'; help.appendChild(ha);
      compareEl.appendChild(help);
      compareEl.hidden = false;
      sugShown = SUG_FIRST; drawSuggest(J);
    });
  }

  function render() {
    // 選ぶ枠：選んだ人は塗りのボタン（押すと外れる）。空いている枠は「＋ N人目」（押すと検索欄へ）。3人まで空きを見せ、3人そろったら、もう1人ぶんだけ出す
    pickedEl.textContent = '';
    var slotsN = picks.length < 3 ? 3 : Math.min(MAX, picks.length + 1);
    for (var si = 0; si < slotsN; si++) {
      if (si < picks.length) {
        (function (id) {
          var b = document.createElement('button');
          b.type = 'button'; b.className = 'on';
          b.textContent = name(id);
          b.setAttribute('aria-label', name(id) + ' — ' + T.remove);
          b.addEventListener('click', function () { picks.splice(picks.indexOf(id), 1); save(); render(); });
          pickedEl.appendChild(b);
        })(picks[si]);
      } else {
        var s = document.createElement('button');
        s.type = 'button'; s.className = 'slot';
        s.textContent = si < 3 ? T.slotN.replace('{n}', si + 1) : T.slotMore;
        s.addEventListener('click', function () { var f = document.getElementById('find'); if (f) { f.focus(); if (f.scrollIntoView) f.scrollIntoView({ block: 'center', behavior: 'smooth' }); } });
        pickedEl.appendChild(s);
      }
    }
    if (picks.length) {
      var c = document.createElement('button');
      c.type = 'button'; c.className = 'clear'; c.textContent = T.clear;
      c.addEventListener('click', function () { picks = []; save(); render(); });
      pickedEl.appendChild(c);
    }
    pickedEl.hidden = false;
    if (exLine) exLine.hidden = picks.length >= 2;
    hintEl.textContent = [T.hint0, T.hint1][picks.length] || (picks.length >= MAX ? T.hintFull : T.hintMore);
    hintEl.classList.toggle('next', picks.length === 1);
    buttons.forEach(function (b) {
      var on = picks.indexOf(b.getAttribute('data-id')) >= 0;
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      b.disabled = !on && picks.length >= MAX;
    });
    document.title = picks.length ? T.title.replace('{names}', joinNames(picks)) : baseTitle;
    if (picks.length >= 2) draw();
    drawBridge();
    drawCompare();
    syncPanels();
  }
  function save() {
    var url = location.pathname + location.search + (picks.length ? '#' + picks.join(',') : '');
    try { history.replaceState(null, '', url); } catch (e) { location.hash = picks.join(','); }
    // 次に開いたときのために、このブラウザに覚えておく（使えない環境では何もしない）
    try { localStorage.setItem(KEY, picks.join(',')); } catch (e) { /* 保存できなくても困らない */ }
  }
  var KEY = 'kantokucho.picks';
  function load(first) {
    var raw = decodeURIComponent(location.hash.slice(1));
    // リンクに推しが無いまま開いたら、前回このブラウザで選んだ推しを戻す
    if (!raw && first === true) { try { raw = localStorage.getItem(KEY) || ''; } catch (e) { raw = ''; } }
    picks = raw.split(',').filter(function (id, i, a) { return byId[id] && a.indexOf(id) === i; }).slice(0, MAX);
    render();
  }

  // 例：押すと3人が選ばれて、結果がすぐ出る。2人以上選んだら隠す
  var exLine = document.querySelector('.try-line'), exBtn = document.querySelector('.try-set');
  if (exBtn) {
    var exIds = exBtn.getAttribute('data-ids').split(',').filter(function (id) { return byId[id]; });
    exBtn.textContent = joinNames(exIds);
    exBtn.addEventListener('click', function () {
      picks = exIds.slice(0, MAX);
      save(); render();
      showPanel('cmp', true);
    });
  }

  // 旅の4つの歩み：押した1つの中身だけを出す（別のを押すと切り替わる。もう一度押すと閉じる）。監督ページと同じ
  // 画面の上に固定している「選んだ監督」の欄の高さぶん（スマホでは折り返して高くなる）あけて、見出しが隠れないように送る
  function scrollBelowBar(el) {
    if (!el || el.hidden || !el.scrollIntoView) return;
    var bar = document.querySelector('.pick-bar');
    el.style.scrollMarginTop = ((bar ? bar.offsetHeight : 0) + 16) + 'px';
    el.scrollIntoView({ block: 'start', behavior: 'smooth' });
  }
  // 選んだ監督の欄は、画面の上に張りついたときだけ紙色の面にする（ふだんは背景の絵が透ける）
  (function () {
    var pb = document.querySelector('.pick-bar');
    if (!pb) return;
    var sync = function () { pb.classList.toggle('stuck', pb.getBoundingClientRect().top <= 0.5); };
    window.addEventListener('scroll', sync, { passive: true });
    sync();
  })();
  var stepBtns = [].slice.call(document.querySelectorAll('.three-nav .dir-step'));
  var treeSec = document.getElementById('tree'), PN = ['cmp', 'tree', 'sug'];
  var openName = 'pick';
  // 2人選ぶまでは、結果の中身は出さず、仮の見出しを出す
  function syncPanels() {
    var few = picks.length < 2;
    PN.forEach(function (k) {
      var e = document.getElementById({ cmp: 'cmpE', tree: 'treeE', sug: 'sugE' }[k]); if (e) e.hidden = !few;
    });
    if (few) { compareEl.hidden = true; suggestEl.hidden = true; }
    if (treeSec) treeSec.hidden = few;
  }
  function showPanel(name, scroll) {
    openName = name;
    // 「選んだ監督」の欄は、「好きな監督を選ぶ」を開いているときだけ出す
    var pb = document.querySelector('.pick-bar'); if (pb) pb.hidden = name !== 'pick';
    stepBtns.forEach(function (b) { b.setAttribute('aria-expanded', b.getAttribute('data-panel') === name ? 'true' : 'false'); });
    ['pick'].concat(PN).forEach(function (k) { var p = document.getElementById('p-' + k); if (p) p.hidden = k !== name; });
    if (name === 'tree' && picks.length >= 2) draw(); // 開いてから描く（隠れているあいだは幅が測れない）
    if (scroll && name) scrollBelowBar(document.getElementById('p-' + name));
  }
  stepBtns.forEach(function (b) {
    b.addEventListener('click', function () {
      var name = b.getAttribute('data-panel');
      showPanel(openName === name ? '' : name, openName !== name);
    });
  });

  buttons.forEach(function (b) {
    b.addEventListener('click', function () {
      var id = b.getAttribute('data-id'), i = picks.indexOf(id);
      var before = picks.length;
      if (i >= 0) picks.splice(i, 1); else if (picks.length < MAX) picks.push(id);
      save(); render();
      if (before === 1 && picks.length === 2) showPanel('cmp', true); // 2人そろったら、「共通点を比べる」を開く
    });
  });


  // 名前・国で候補を絞り込む（名前か国を打つと、監督が並ぶ。何も打たなければ誰も出さない）
  var find = document.getElementById('find');
  var found = document.getElementById('found');
  function norm(s) { return s.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/澤/g, '沢').replace(/[邊邉]/g, '辺').replace(/[﨑嵜]/g, '崎').replace(/髙/g, '高'); }
  var all = [].slice.call(document.querySelectorAll('.choices button'));
  all.forEach(function (b) { b._k = norm(b.getAttribute('data-find') || b.textContent); b.hidden = true; });
  function run() {
    var words = norm(find.value).split(/[\s　]+/).filter(Boolean), n = 0;
    var any = words.length;
    all.forEach(function (b) {
      var hit = !!any && words.every(function (w) { return b._k.indexOf(w) >= 0; });
      b.hidden = !hit; if (hit) n++;
    });
    found.textContent = any ? n + T.peopleUnit : ''; found.hidden = !any;
  }
  find.addEventListener('input', run);
  window.addEventListener('hashchange', load);
  load(true);
  showPanel(picks.length >= 2 ? 'cmp' : 'pick');
  if (picks.length) save(); // 戻した推しをリンクにも反映して、そのまま共有できるようにする
  });
})();
