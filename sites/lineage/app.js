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
  var search = document.getElementById('q');
  var NS = 'http://www.w3.org/2000/svg';

  var DEPTH = 4;       // 左右それぞれ、何世代まで広げるか
  var SIDE_MAX = 80;   // 片側に並べる監督の上限（枝が増えすぎたら止める）
  var TW = 172, TH = 36, GAP = 44, ROW = 46, TOP = 44, PAD = 14; // PAD は端の＋印が切れない幅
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
    return Math.max(9, Math.min(base, Math.floor((width - 20) / w)));
  }
  function years(d) { return (d.born || '?') + '–' + (d.died || ''); }
  function go(id) { if (byId[id]) location.hash = id; }

  // a が b に影響を与えた線があるか

  // 片側の枝を作る。up = 影響元（左）、down = 影響先（右）。
  // 本物の家系図と同じく道ごとに枝分かれさせ、同じ枝の中で輪になる線はたどらない。
  // 押して開いた（true）・閉じた（false）監督。図の真ん中を替えたら空に戻す
  var opened = {}, rootId = null;
  // 真ん中の監督の隣は、左右それぞれ FIRST_MAX 人まで。残りは「ほかN人」にまとめる（押すと全員）
  var FIRST_MAX = 6, showAll = { up: false, down: false }, groupsOpen = false;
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
        if (!showAll[up ? 'up' : 'down'] && cand.length > FIRST_MAX + 1) { hidden = cand.length - FIRST_MAX; cand = cand.slice(0, FIRST_MAX); }
      }
      cand.forEach(function (e) {
        var next = up ? e.from : e.to;
        if (count >= SIDE_MAX) return;
        var kid = node(next, depth + 1, path.concat(next));
        kid.kind = e.kind || null;
        n.kids.push(kid);
      });
      // 「ほかN人」（または全員を出しているときの「たたむ」）を、最後の1行に置く
      if (depth === 0 && (hidden || (showAll[up ? 'up' : 'down'] && cand.length > FIRST_MAX + 1)))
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
    // 最高賞をとった監督は、枠の右上に金色の小さな点
    if (d.nAwards) g.appendChild(el('circle', { class: 'adot', cx: x + TW - 12, cy: y - TH / 2, r: 4 }));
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
    svg.style.minWidth = W + 'px';
    svg.setAttribute('aria-label', T.graphLabel + ' — ' + pick(byId[id].name));

    if (up.maxD) svg.appendChild(el('text', { x: PAD, y: 20, class: 'col' }, T.influencedBy));
    if (down.maxD) svg.appendChild(el('text', { x: W - PAD, y: 20, class: 'col', 'text-anchor': 'end' }, T.influenced));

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
          lines.appendChild(el('path', attrs));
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
    var src = h('p', 'src');
    if (pick(e.via)) src.appendChild(document.createTextNode(pick(e.via) + ' · '));
    src.appendChild(document.createTextNode(T.source));
    if (e.source.url) {
      var a = h('a', null, e.source.name);
      a.href = e.source.url; a.rel = 'noopener'; a.target = '_blank';
      src.appendChild(a);
    } else src.appendChild(document.createTextNode(e.source.name));
    box.appendChild(src);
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
    var id = decodeURIComponent(location.hash.slice(1)) || DATA.start;
    if (byId[id]) drawMates(byId[id]);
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
  // パネルに、この監督の運動と、同じ運動の仲間（図にいなくても）を出す
  var matesFor = null, matesOpen = false;
  function drawMates(d) {
    var box = panel.querySelector('.mates');
    if (box) box.remove();
    var ms = movesOf[d.id];
    if (!ms) return;
    // ふだんは折りたたむ（見出しと運動の数だけ）。開いたかどうかは、同じ監督のあいだ覚えておく
    if (matesFor !== d.id) { matesFor = d.id; matesOpen = false; }
    box = h('details', 'mates panel-fold');
    box.open = matesOpen;
    box.addEventListener('toggle', function () { matesOpen = box.open; });
    var sum = h('summary'), h3 = h('h3', null, T.groupMates);
    h3.appendChild(h('span', 'count', String(ms.length)));
    sum.appendChild(h3); box.appendChild(sum);
    ms.forEach(function (m) {
      var row = h('p', 'mrow');
      var b = h('button', 'gchip' + (m.id === active ? ' on' : ''), null);
      b.type = 'button';
      b.style.setProperty('--g', m.color);
      b.appendChild(h('span', 'gdot', null));
      b.appendChild(document.createTextNode(pick(m.name)));
      b.addEventListener('click', function () { setGroup(active === m.id ? null : m.id); });
      row.appendChild(b);
      m.members.filter(function (x) { return x !== d.id && byId[x]; }).forEach(function (x, i) {
        if (i) row.appendChild(document.createTextNode('・'));
        var a = h('button', 'mate', pick(byId[x].name));
        a.type = 'button';
        a.addEventListener('click', function () { go(x); });
        row.appendChild(a);
      });
      var all = h('a', 'msrc', T.groupPage.replace('{name}', pick(m.name)));
      all.href = '../m/' + m.id + '/';
      row.appendChild(all);
      box.appendChild(row);
    });
    var cols = panel.querySelector('.panel-cols');
    panel.insertBefore(box, cols);
  }

  function drawPanel(d, ins, outs, mates) {
    panel.textContent = '';
    panel.appendChild(h('p', 'kicker', [pick(d.country), pick(d.region), years(d)].filter(Boolean).join(' · ').toUpperCase()));
    panel.appendChild(h('h2', null, pick(d.name)));
    // 最高賞。押すと映画祭のページのその映画祭へ
    if (d.awards && d.awards.length) {
      // ふだんは折りたたむ
      var awd = h('details', 'panel-fold awards-fold'), aws = h('summary'), awh = h('h3', null, T.topPrizes);
      awh.appendChild(h('span', 'count', String(d.awards.length)));
      aws.appendChild(awh); awd.appendChild(aws);
      var aw = h('ul', 'awards-of', null);
      aw.setAttribute('aria-label', T.topPrizes);
      d.awards.forEach(function (a) {
        var li = h('li', null, null);
        var link = h('a', 'award', pick(a.label));
        link.href = '../awards/#' + a.festival;
        li.appendChild(link);
        li.appendChild(h('span', 'aw-y', String(a.year)));
        li.appendChild(h('span', 'aw-t', pick(a.film)));
        aw.appendChild(li);
      });
      awd.appendChild(aw);
      panel.appendChild(awd);
    }
    if (d.hasPage) {
      var a = h('a', 'jp', T.toPage);
      a.href = '../d/' + d.id + '/';
      panel.appendChild(a);
    }
    var cols = h('div', 'panel-cols');
    [[T.influencedBy, ins, 'from', 'in'], [T.influenced, outs, 'to', 'out']].forEach(function (s) {
      var col = h('div', 'panel-col');
      // 線がない側は空けておく（見出しも出さない）
      // ふだんは折りたたむ（見出しと人数だけ。押すと開く）
      if (s[1].length) {
        var det = h('details', 'panel-fold'), sum = h('summary'), h3 = h('h3', null, s[0]);
        h3.appendChild(h('span', 'count', String(s[1].length)));
        sum.appendChild(h3); det.appendChild(sum);
        s[1].forEach(function (e) { det.appendChild(edgeItem(e, e[s[2]], s[3])); });
        col.appendChild(det);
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
    drawMates(d);
  }

  // 最初の画面：図は出さず、線の見本を1本と「ここから始める」監督を見せる
  var startEl = document.getElementById('start');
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
    var chips = startEl.querySelector('.try-chips');
    if (!chips.children.length) {
      var rm = {};
      LINKED.forEach(function (o) { var r = o.d.region; if (!r) return; (rm[r.code] = rm[r.code] || { r: r, n: 0 }).n++; });
      var order = DATA.regionOrder;
      var regs = Object.keys(rm).sort(function (a, b) { return (order.indexOf(a) + 1 || 99) - (order.indexOf(b) + 1 || 99); });
      var mk = function (code, label, n) {
        var b = h('button', 'cchip' + (code === '*' ? ' all' : ''), label);
        b.type = 'button'; b.setAttribute('data-c', code); b.setAttribute('aria-pressed', 'false');
        b.appendChild(h('small', null, String(n)));
        b.addEventListener('click', function () { tryOn = tryOn === code ? null : code; listTries(); });
        chips.appendChild(b);
      };
      mk('*', T.tryAll, LINKED.length);
      regs.forEach(function (c) { mk(c, pick(rm[c].r), rm[c].n); });
    }
    listTries();
  }
  function listTries() {
    var chips = startEl.querySelector('.try-chips');
    Array.prototype.forEach.call(chips.children, function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-c') === tryOn ? 'true' : 'false'); });
    var box = startEl.querySelector('.tries');
    box.textContent = '';
    var words = norm(search.value).split(/[\s　]+/).filter(Boolean);
    var cnt = startEl.querySelector('.try-found');
    if (!cnt) { cnt = h('p', 'try-found', ''); box.parentNode.insertBefore(cnt, box); }
    cnt.hidden = true;
    startEl.querySelector('.sample').hidden = words.length > 0; // 探しているあいだは線の見本をしまう
    if (!tryOn && !words.length) return;
    var n = 0;
    LINKED.forEach(function (o) {
      if (tryOn && tryOn !== '*' && (!o.d.region || o.d.region.code !== tryOn)) return;
      if (words.length) { var k = KEY_OF[o.d.id]; if (!k || !words.every(function (w) { return k.indexOf(w) >= 0; })) return; }
      n++;
      // メインページと同じ形：名前・活動期間と国・ひとこと
      var d = o.d, li = h('li', null, null);
      var a = h('a', 'try', pick(d.name));
      a.href = '#' + d.id;
      li.appendChild(a);
      var yrs = d.born ? (d.died ? d.born + '–' + d.died : d.born + '–') : (d.died ? '?–' + d.died : '?–');
      li.appendChild(h('span', 'sub', [yrs, d.country ? pick(d.country) : ''].filter(Boolean).join(' · ')));
      if (d.line) { var dl = h('span', 'dline', d.line); dl.setAttribute('lang', 'ja'); li.appendChild(dl); }
      box.appendChild(li);
    });
    cnt.textContent = n ? n + (LANG === 'ja' ? '人' : ' directors') : (T.noMatch || (LANG === 'ja' ? '見つかりません' : 'No match'));
    cnt.hidden = false;
  }
  function showStart() {
    startEl.hidden = false; lineageEl.hidden = true;
    drawSample(); drawTries();
    document.title = T.titleSuffix;
  }

  var detailed = {};
  function render() {
    var id = decodeURIComponent(location.hash.slice(1));
    if (!byId[id]) { showStart(); return; }
    // 最高賞と線の説明・出典は、その監督の頭文字のファイルにある。読んでから描く
    if (!detailed[id]) { KDATA.detail(id).then(function () { detailed[id] = true; if (decodeURIComponent(location.hash.slice(1)) === id) render(); }); return; }
    startEl.hidden = true; lineageEl.hidden = false;
    // 共作（向きのない線）は影響の左右に入れず、別の欄に並べる
    var ins = DATA.influences.filter(function (e) { return e.to === id && !e.mutual; });
    var outs = DATA.influences.filter(function (e) { return e.from === id && !e.mutual; });
    var mates = DATA.influences.filter(function (e) { return e.mutual && (e.from === id || e.to === id); });
    drawGraph(id);
    drawPanel(byId[id], ins, outs, mates);
    document.title = pick(byId[id].name) + ' — ' + T.titleSuffix;
  }

  // 名前の一部を入れると、当てはまる監督を下に並べる（日本語でも英語でも）。
  // 表記ゆれ（デイビッド／デヴィッド、ひらがな／カタカナ、長音・中黒）は揃えてから比べる。
  function norm(str) {
    var t = String(str).toLowerCase().normalize('NFKC')
      .replace(/[ぁ-ゖ]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) + 0x60); })
      .replace(/[\s・＝=ー\-‐－.,'’]/g, '')
      .replace(/ヴァ/g, 'バ').replace(/ヴィ/g, 'ビ').replace(/ヴェ/g, 'ベ').replace(/ヴォ/g, 'ボ').replace(/ヴ/g, 'ブ')
      .replace(/([エケセテネヘメレゲゼデベペ])イ/g, '$1')
      .normalize('NFD').replace(/[̀-ͯ]/g, '');
    return t;
  }
  var KEYS = DATA.directors.map(function (d) {
    var c = d.country || {};
    return { d: d, ja: norm(d.name.ja), en: norm(d.name.en), c: norm((c.ja || '') + ' ' + (c.en || '')), words: d.name.en.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').split(/[\s\-]+/) };
  });
  var KEY_OF = {};
  KEYS.forEach(function (k) { KEY_OF[k.d.id] = k.ja + ' ' + k.en + ' ' + k.c; });
  var sugg = document.getElementById('sugg');
  var hits = [], cur = -1;
  // 監督（名前・国）で探す
  function find(raw) {
    var q = norm(raw);
    if (!q) return [];
    var out = [];
    KEYS.forEach(function (k) {
      var score = -1;
      if (k.ja.indexOf(q) === 0 || k.en.indexOf(q) === 0) score = 0;
      else if (k.words.some(function (w) { return w.indexOf(q) === 0; })) score = 1;
      else if (k.ja.indexOf(q) >= 0 || k.en.indexOf(q) >= 0) score = 2;
      else if (k.c.indexOf(q) >= 0) score = 3;
      if (score >= 0) out.push({ d: k.d, s: score });
    });
    out.sort(function (a, b) { return a.s - b.s || pick(a.d.name).localeCompare(pick(b.d.name)); });
    var res = out.slice(0, 8).map(function (o) { return { d: o.d }; });
    return res;
  }
  function close() { sugg.hidden = true; sugg.textContent = ''; search.setAttribute('aria-expanded', 'false'); hits = []; cur = -1; }
  function choose(o) { close(); search.value = ''; search.blur(); go(o.d.id); }
  function mark() {
    Array.prototype.forEach.call(sugg.children, function (li, i) { li.setAttribute('aria-selected', i === cur ? 'true' : 'false'); });
  }
  // メインページと同じ探し方：打った言葉（名前・国、日英）と地域のボタンを組み合わせて、下の一覧をしぼる。
  // 図を見ているときに打ちはじめたら、最初の画面に戻って一覧を出す
  function show() {
    close();
    if (search.value.trim() && location.hash.length > 1) { history.pushState(null, '', location.pathname + location.search); render(); return; }
    listTries();
  }
  search.addEventListener('input', show);
  // Enter は一覧のいちばん上の監督へ
  search.form.addEventListener('submit', function (ev) {
    ev.preventDefault();
    var first = startEl.querySelector('.tries .try');
    if (first) { search.blur(); location.hash = first.getAttribute('href').slice(1); }
  });
  window.addEventListener('hashchange', render);
  render();
  });
})();
