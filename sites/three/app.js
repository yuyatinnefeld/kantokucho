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
  var rootEl = document.querySelector('.root');
  var pickedEl = document.querySelector('.picked');
  var hintEl = document.querySelector('.hint');
  var buttons = document.querySelectorAll('.choices button, .tries button');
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
  function lineageHref(id) { return '../lineage/#' + id; }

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
  function commonRoot() {
    var dist = {};
    picks.forEach(function (p, i) {
      var seen = {}, queue = [[p, 0]];
      seen[p] = true;
      while (queue.length) {
        var cur = queue.shift();
        DATA.influences.forEach(function (e) {
          if (e.to !== cur[0] || seen[e.from]) return;
          seen[e.from] = true;
          if (picks.indexOf(e.from) < 0) (dist[e.from] = dist[e.from] || {})[i] = cur[1] + 1;
          queue.push([e.from, cur[1] + 1]);
        });
      }
    });
    var best = null;
    Object.keys(dist).forEach(function (id) {
      var ds = Object.keys(dist[id]).map(function (i) { return dist[id][i]; });
      var c = { id: id, who: Object.keys(dist[id]).map(Number), k: ds.length, far: Math.max.apply(null, ds), sum: ds.reduce(function (a, b) { return a + b; }, 0) };
      if (c.k < 2) return;
      if (!best || c.k > best.k || (c.k === best.k && (c.far < best.far || (c.far === best.far && c.sum < best.sum)))) best = c;
    });
    return best;
  }
  function showRoot() {
    rootEl.textContent = '';
    var r = commonRoot();
    if (!r) { rootEl.appendChild(document.createTextNode(T.rootNone)); rootEl.hidden = false; return; }
    var text = r.k === picks.length ? T.rootAll : T.rootSome;
    text = text.replace('{n}', picks.length).replace('{k}', r.k).replace('{names}', joinNames(r.who.sort().map(function (i) { return picks[i]; })));
    var parts = text.split('{name}');
    rootEl.appendChild(document.createTextNode(parts[0]));
    var a = h('a', null, name(r.id)); a.href = lineageHref(r.id);
    rootEl.appendChild(a);
    rootEl.appendChild(document.createTextNode(parts[1] || ''));
    rootEl.appendChild(h('small', null, r.far === 1 ? T.rootGen1 : T.rootGen.replace('{g}', r.far)));
    rootEl.hidden = false;
  }

  function draw() {
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    var c = collect(), gen = c.gen, reach = c.reach;
    LEADS = c.leads;
    // 共通の源流が1つもないときは、図に推しの名前は出さず、その旨だけを書く
    var anyShared = Object.keys(reach).some(function (id) { return Object.keys(reach[id]).length >= 2; });
    if (!anyShared) {
      svg.setAttribute('viewBox', '0 0 320 80'); // 携帯でも読める大きさになる幅
      svg.style.minWidth = '';
      svg.appendChild(el('text', { x: 160, y: 40, 'text-anchor': 'middle', 'dominant-baseline': 'central', class: 'none' }, T.noShared));
      while (sharedEl.firstChild) sharedEl.removeChild(sharedEl.firstChild);
      return;
    }
    var L = layout(gen), y = L.y;
    var W = PAD * 2 + (L.maxG + 1) * TW + L.maxG * GAP;
    function x(id) { return PAD + (L.maxG - gen[id]) * (TW + GAP); }
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + L.H);
    svg.style.minWidth = W + 'px';
    svg.setAttribute('aria-label', T.graphLabel + ' — ' + joinNames(picks));

    // いちばん多くの推しにつながる源流（共通が最多）。その枠と、そこから推しへ向かう線は、ほかと色を変える
    var maxN = 0;
    Object.keys(reach).forEach(function (id) { maxN = Math.max(maxN, Object.keys(reach[id]).length); });
    var topIds = {};
    if (maxN >= 2) Object.keys(reach).forEach(function (id) { if (Object.keys(reach[id]).length === maxN) topIds[id] = true; });
    var fromTop = {};
    Object.keys(topIds).forEach(function (id) { fromTop[id] = true; });
    for (var rr = 0; rr < Object.keys(gen).length; rr++) {
      var more = false;
      L.edges.forEach(function (e) { if (fromTop[e.from] && !fromTop[e.to]) { fromTop[e.to] = true; more = true; } });
      if (!more) break;
    }
    // 2番目に多い源流（最多より少なく、2人以上につながる）も、別の色にする。最多の道すじと重なる線は、最多の色のまま
    var secN = 0;
    Object.keys(reach).forEach(function (id) { var k = Object.keys(reach[id]).length; if (k < maxN && k >= 2) secN = Math.max(secN, k); });
    var secIds = {};
    if (secN >= 2) Object.keys(reach).forEach(function (id) { if (Object.keys(reach[id]).length === secN) secIds[id] = true; });
    var fromSec = {};
    Object.keys(secIds).forEach(function (id) { fromSec[id] = true; });
    for (var r4 = 0; r4 < Object.keys(gen).length; r4++) {
      var more2 = false;
      L.edges.forEach(function (e) { if (fromSec[e.from] && !fromSec[e.to]) { fromSec[e.to] = true; more2 = true; } });
      if (!more2) break;
    }
    var lines = el('g', { class: 'lines' });
    L.edges.forEach(function (e) {
      if (gen[e.from] <= gen[e.to]) return; // 列の決め方から、ここには来ないはず
      var a = { x: x(e.from) + TW, y: y[e.from] }, b = { x: x(e.to), y: y[e.to] };
      var mid = (a.x + b.x) / 2;
      var d = 'M' + a.x + ' ' + a.y + ' C ' + mid + ' ' + a.y + ', ' + mid + ' ' + b.y + ', ' + b.x + ' ' + b.y;
      lines.appendChild(el('path', fromTop[e.from] ? { d: d, class: 'top' } : fromSec[e.from] ? { d: d, class: 'second' } : { d: d }));
    });
    svg.appendChild(lines);

    var nodes = el('g');
    Object.keys(gen).forEach(function (id) {
      var n = reach[id] ? Object.keys(reach[id]).length : 0;
      var cls = 'node' + (picks.indexOf(id) >= 0 ? ' pick' : '') + (n >= 2 ? ' shared' : '') + (topIds[id] ? ' top' : secIds[id] ? ' second' : '');
      var g = el('a', { class: cls, href: lineageHref(id), 'aria-label': name(id) });
      g.appendChild(el('rect', { x: x(id), y: y[id] - TH / 2, width: TW, height: TH, rx: TH / 2 }));
      g.appendChild(el('text', { x: x(id) + TW / 2, y: y[id], 'text-anchor': 'middle', 'dominant-baseline': 'central', style: 'font-size:' + fitSize(name(id), TW, 13) + 'px' }, name(id)));
      if (n >= 2) {
        var b = el('g', { class: 'badge' });
        b.appendChild(el('circle', { cx: x(id) + TW - 6, cy: y[id] - TH / 2 + 2, r: 9 }));
        b.appendChild(el('text', { x: x(id) + TW - 6, y: y[id] - TH / 2 + 2, 'text-anchor': 'middle', 'dominant-baseline': 'central' }, String(n)));
        g.appendChild(b);
      }
      nodes.appendChild(g);
    });
    svg.appendChild(nodes);
    var box = svg.parentNode;
    if (box) box.scrollLeft = box.scrollWidth; // 選んだ監督（右端）が見えるように

    // 共通の源流（2人以上）を、多い順・近い順に
    while (sharedEl.firstChild) sharedEl.removeChild(sharedEl.firstChild);
    var shared = Object.keys(reach).filter(function (id) { return Object.keys(reach[id]).length >= 2; });
    shared.sort(function (a, b) { return Object.keys(reach[b]).length - Object.keys(reach[a]).length || gen[a] - gen[b]; });
    if (shared.length) {
      // 長くなるので、ふだんは折りたたむ（開いたかどうかは選び直しても覚えておく）
      var det = h('details', 'shared-fold'); det.open = sharedOpen;
      det.addEventListener('toggle', function () { sharedOpen = det.open; });
      var sum = h('summary'), h2 = h('h2', null, T.sharedHeading);
      h2.appendChild(h('span', 'count', String(shared.length)));
      sum.appendChild(h2); det.appendChild(sum); sharedEl.appendChild(det);
      var ul = h('ul');
      shared.forEach(function (id) {
        var who = Object.keys(reach[id]).map(function (i) { return picks[i]; });
        var li = h('li');
        var a = h('a', null, name(id)); a.href = lineageHref(id);
        li.appendChild(a);
        li.appendChild(h('span', null, who.length === picks.length && picks.length > 2 ? T.all : T.sharedBy.replace('{names}', joinNames(who))));
        ul.appendChild(li);
      });
      det.appendChild(ul);
    }
  }

  // 並べて比べる：選んだ2〜5人のタグを行ごとに並べる。全員に共通のタグは塗り、一部に共通のタグは枠だけ。
  // 同じテーマなのに表現上の個性がちがう組は、その下に1行で書く
  var compareEl = document.querySelector('.compare');
  var BROAD = { power: 1, family: 1, identity: 1 }; // ほぼ全員に付いているテーマは、共通に数えない
  function drawCompare() {
    if (!compareEl) return;
    if (picks.length < 2) { compareEl.hidden = true; compareEl.textContent = ''; return; }
    Promise.all([KDATA.tags(), KDATA.detail(picks)]).then(function (r) {
      var J = r[0];
      if (picks.length < 2) return;
      var L = LANG === 'ja' ? 0 : 1;
      function lab(cat, id) { var v = J.labels[cat] && J.labels[cat][id]; return v ? v[L] : id; }
      function tagsOf(id, k) { return (J.d[id] && J.d[id][k]) || []; }
      var ROWS = [['g', 0, T.rowGenre], ['f', 1, T.rowForm], ['t', 2, T.rowTheme], ['i', 3, T.rowIdentity], ['s', 4, T.rowSetting]];
      compareEl.textContent = '';
      compareEl.appendChild(h('h2', 'compare-h', T.compareHeading));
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
        picks.forEach(function (id) { var td = h('td'); cellFn(td, id); tr.appendChild(td); });
        table.appendChild(tr);
      }
      row(T.rowBorn, function (td, id) { var d = byId[id]; td.textContent = [d.country ? pick(d.country) : '', d.born ? d.born + '–' + (d.died || '') : ''].filter(Boolean).join(' · '); });
      row(T.rowWorks, function (td, id) {
        var fs = (byId[id].films || []).filter(function (f) { return f[4]; }).slice(0, 3);
        td.textContent = fs.map(function (f) { return (LANG === 'ja' ? f[1] : f[2]) || f[1] || f[2]; }).join(' / ');
      });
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
      compareEl.hidden = false;
    });
  }

  function render() {
    // 選んだ監督だけを並べる。押すと外れる
    pickedEl.textContent = '';
    picks.forEach(function (id) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'on';
      b.textContent = name(id);
      b.setAttribute('aria-label', name(id) + ' — ' + T.remove);
      b.addEventListener('click', function () { picks.splice(picks.indexOf(id), 1); save(); render(); });
      pickedEl.appendChild(b);
    });
    if (picks.length) {
      var c = document.createElement('button');
      c.type = 'button'; c.className = 'clear'; c.textContent = T.clear;
      c.addEventListener('click', function () { picks = []; save(); render(); });
      pickedEl.appendChild(c);
    }
    pickedEl.hidden = !picks.length;
    hintEl.textContent = [T.hint0, T.hint1][picks.length] || (picks.length >= MAX ? T.hintFull : T.hintMore);
    hintEl.classList.toggle('next', picks.length === 1);
    buttons.forEach(function (b) {
      var on = picks.indexOf(b.getAttribute('data-id')) >= 0;
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      b.disabled = !on && picks.length >= MAX;
    });
    result.hidden = picks.length < 2; // 1人だけでは共通の源流がないので、結果は2人目から
    document.title = picks.length ? T.title.replace('{names}', joinNames(picks)) : baseTitle;
    if (picks.length >= 2) { showRoot(); draw(); }
    drawCompare();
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

  buttons.forEach(function (b) {
    b.addEventListener('click', function () {
      var id = b.getAttribute('data-id'), i = picks.indexOf(id);
      if (i >= 0) picks.splice(i, 1); else if (picks.length < MAX) picks.push(id);
      save(); render();
    });
  });

  // 名前・国で候補を絞り込む（トップの監督一覧と同じ探し方）
  var find = document.getElementById('find');
  // 地域のボタンか名前で探すと、監督が並ぶ（監督帳ページと同じ）。どちらもなければ誰も出さない
  var found = document.getElementById('found');
  function norm(s) { return s.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/澤/g, '沢').replace(/[邊邉]/g, '辺').replace(/[﨑嵜]/g, '崎').replace(/髙/g, '高'); }
  var all = [].slice.call(document.querySelectorAll('.choices button'));
  all.forEach(function (b) { b._k = norm(b.getAttribute('data-find') || b.textContent); b._c = b.getAttribute('data-c'); b.hidden = true; });
  var cc = null, chips = [].slice.call(document.querySelectorAll('.cchip'));
  chips.forEach(function (c) {
    c.addEventListener('click', function () {
      cc = cc === c.getAttribute('data-c') ? null : c.getAttribute('data-c');
      chips.forEach(function (x) { x.setAttribute('aria-pressed', x.getAttribute('data-c') === cc ? 'true' : 'false'); });
      run();
    });
  });
  function run() {
    var words = norm(find.value).split(/[\s　]+/).filter(Boolean), n = 0;
    var any = cc || words.length;
    all.forEach(function (b) {
      var hit = !!any && (!cc || cc === '*' || b._c === cc) && words.every(function (w) { return b._k.indexOf(w) >= 0; });
      b.hidden = !hit; if (hit) n++;
    });
    found.textContent = any ? n + T.peopleUnit : ''; found.hidden = !any;
  }
  find.addEventListener('input', run);
  window.addEventListener('hashchange', load);
  load(true);
  if (picks.length) save(); // 戻した推しをリンクにも反映して、そのまま共有できるようにする
  });
})();
