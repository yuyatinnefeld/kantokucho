(function () {
  // ページに埋めこむのは棚の一本・受賞・文言だけ。監督と線は assets/data/ から読む（sites/data/kdata.js）
  var D = JSON.parse(document.getElementById('data').textContent);
  KDATA.core().then(function (C) {
  // 線（共作と参加は出題しない）: [from, to, 線]。線の説明は答えたあとに出すので、出題したときに読んでおく
  D.edges = C.influences.filter(function (e) { return !e.mutual && e.kind !== 'work'; }).map(function (e) { return [e.from, e.to, e]; });
  // 監督：[名前ja, 名前en, 生年, 地域, ページあり]（線か棚にいる監督だけ）
  D.dirs = {};
  function addDir(id) { var d = C.byId[id]; if (d) D.dirs[id] = [d.name.ja || d.name.en, d.name.en || d.name.ja, d.born, d.region ? d.region.code : '', d.hasPage ? 1 : 0]; }
  D.edges.forEach(function (e) { addDir(e[0]); addDir(e[1]); });
  D.shelf.forEach(function (x) { addDir(x[0]); });
  var L = D.lang, t = D.t, box = document.getElementById('quiz');
  var N = 5, par = {}, kid = {};
  D.edges.forEach(function (e) { (par[e[1]] = par[e[1]] || []).push(e); (kid[e[0]] = kid[e[0]] || []).push(e); });
  function nm(id) { var d = D.dirs[id]; return d ? d[L === 'ja' ? 0 : 1] : id; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), x = a[i]; a[i] = a[j]; a[j] = x; } return a; }
  // 線か棚にいる監督（外れの選択肢はこの順で足りる）
  var all = Object.keys(D.dirs);
  // 受賞・生まれ年・映画運動の問題には、それ以外の監督も正解として出る
  D.awards.forEach(function (a) { a[0].forEach(addDir); });
  var moves = C.movements.map(function (m) { return { m: m, ids: m.members.filter(function (id) { return C.byId[id]; }) }; })
    .filter(function (x) { return x.ids.length; });
  moves.forEach(function (x) { x.ids.forEach(addDir); });
  var byYear = {};
  C.directors.forEach(function (d) { if (d.born && d.hasPage) { addDir(d.id); (byYear[d.born] = byYear[d.born] || []).push(d.id); } });
  var years = Object.keys(byYear);
  // 外れ：正解と同じ時代の監督。答えになり得る人（同じ問いの正解たち）と本人は除く
  function decoys(ans, ok, self) {
    var b = D.dirs[ans][2], pool = all.filter(function (id) {
      if (ok[id] || id === self) return false;
      var y = D.dirs[id][2]; return b ? (y ? Math.abs(y - b) <= 20 : false) : true;
    });
    if (pool.length < 3) pool = all.filter(function (id) { return !ok[id] && id !== self; });
    return shuffle(pool).slice(0, 3);
  }
  // 答えの監督のリンク先。ページも線もない監督はリンクにしない
  function hrefOf(id) { return D.dirs[id][4] ? '../d/' + id + '/' : (par[id] || kid[id]) ? '../lineage/#' + id : null; }
  function setOf(ids) { var o = {}; ids.forEach(function (id) { o[id] = true; }); return o; }
  // 正解が何人もいる問題：ids の一人を正解にし、not の監督は外れの選択肢に出さない
  function oneOf(type, ids, not, used, extra) {
    var free = ids.filter(function (id) { return D.dirs[id] && !used[id]; });
    if (!free.length) return null;
    var a = pick(free);
    used[a] = true;
    extra.type = type; extra.a = a; extra.opts = shuffle(decoys(a, setOf(not), null).concat([a]));
    return extra;
  }
  // 作品から年：正解の前後の年を外れにする（未来の年は出さない）
  function yearQ(used) {
    var s = pick(D.shelf), y = s[5], now = new Date().getFullYear();
    if (used[s[0]] || !y) return null;
    used[s[0]] = true;
    var near = [];
    for (var n = -12; n <= 12; n++) if (Math.abs(n) >= 2 && y + n <= now) near.push(y + n);
    return { type: 'year', a: String(y), s: s, opts: shuffle(shuffle(near).slice(0, 3).concat([y])).map(String) };
  }
  // 仲間はずれ：仲間3人と、そうでない1人。どちらとも言える人を避けるため、1人は別の映画運動の監督から選ぶ
  function oddQ(used) {
    var mv = pick(moves), inside = setOf(mv.ids);
    var three = shuffle(mv.ids.filter(function (id) { return D.dirs[id]; })).slice(0, 3);
    if (three.length < 3) return null;
    var born = three.map(function (id) { return D.dirs[id][2]; }).filter(Boolean);
    var mid = born.reduce(function (a, b) { return a + b; }, 0) / born.length;
    var others = [];
    moves.forEach(function (x) {
      x.ids.forEach(function (id) { if (!inside[id] && !used[id] && D.dirs[id] && Math.abs(D.dirs[id][2] - mid) <= 20) others.push(id); });
    });
    if (!others.length) return null;
    var a = pick(others);
    used[a] = true;
    return { type: 'odd', a: a, m: mv.m, opts: shuffle(three.concat([a])) };
  }
  // 組み合わせ：生まれた年代・国・受賞のうち2つ。外れはどちらか片方だけに当てはまる監督
  var winners = {};
  D.awards.forEach(function (w) { w[0].forEach(function (id) { (winners[w[2]] = winners[w[2]] || {})[id] = true; }); });
  var people = C.directors.filter(function (d) { return d.hasPage && d.born && d.country; });
  function decade(d) { return Math.floor(d.born / 10) * 10; }
  function conds(d) {
    var list = [
      { k: 'decade', v: decade(d), test: function (x) { return decade(x) === decade(d); } },
      { k: 'country', v: d.country, test: function (x) { return x.country.code === d.country.code; } },
    ];
    Object.keys(winners).forEach(function (f) { if (winners[f][d.id]) list.push({ k: 'fest', v: f, test: function (x) { return !!winners[f][x.id]; } }); });
    return list;
  }
  function comboQ(used) {
    var d = pick(people);
    if (used[d.id]) return null;
    var list = shuffle(conds(d)), other = list.filter(function (x) { return x.k !== list[0].k; })[0];
    var two = [list[0], other], one = [[], []];
    people.forEach(function (x) {
      var p = two[0].test(x), q = two[1].test(x);
      if (p !== q) one[p ? 0 : 1].push(x.id);
    });
    // 両方の条件から外れを出して、片方だけでは解けないようにする
    if (!one[0].length || !one[1].length || one[0].length + one[1].length < 3) return null;
    shuffle(one[0]); shuffle(one[1]);
    var out = [one[0].shift(), one[1].shift()], rest = shuffle(one[0].concat(one[1]));
    out.push(rest[0]);
    used[d.id] = true;
    addDir(d.id); out.forEach(addDir);
    var c = {}; two.forEach(function (x) { c[x.k] = x.v; });
    return { type: 'combo', a: d.id, c: c, opts: shuffle(out.concat([d.id])) };
  }
  // 問題の型：線（誰から学んだか）／受賞／生まれ年／映画運動／作品から年／仲間はずれ／組み合わせ／作品名（誰が撮ったか）／棚のひとこと（誰の一本か）
  function make(used) {
    for (var k = 0; k < 80; k++) {
      var r = Math.random();
      if (r < .25) {
        var up = Math.random() < .6, e = pick(D.edges), q = up ? e[1] : e[0], a = up ? e[0] : e[1];
        if (used[q] || used[a]) continue;
        var ok = {}; (up ? par[q] : kid[q]).forEach(function (x) { ok[up ? x[0] : x[1]] = true; });
        used[q] = used[a] = true;
        KDATA.detail(e[1]);
        return { type: 'edge', q: q, a: a, up: up, edge: e[2], opts: shuffle(decoys(a, ok, q).concat([a])) };
      }
      if (r < .35) {
        // 同じ年・同じ賞のほかの受賞者は、外れの選択肢に出さない
        var w = pick(D.awards), same = [];
        D.awards.forEach(function (x) { if (x[1] === w[1] && x[2] === w[2]) same = same.concat(x[0]); });
        var qa = oneOf('award', w[0], same, used, { w: w });
        if (qa) return qa; continue;
      }
      if (r < .42) {
        var y = pick(years), qb = oneOf('born', byYear[y], byYear[y], used, { year: y });
        if (qb) return qb; continue;
      }
      if (r < .49) {
        var mv = pick(moves), qm = oneOf('move', mv.ids, mv.ids, used, { m: mv.m });
        if (qm) return qm; continue;
      }
      if (r < .85) {
        var qx = (r < .61 ? yearQ : r < .73 ? oddQ : comboQ)(used);
        if (qx) return qx; continue;
      }
      var s = pick(D.shelf), line = r >= .93;
      if (used[s[0]] || (line && !s[2])) continue;
      used[s[0]] = true;
      var ok2 = {}; ok2[s[0]] = true;
      return { type: line ? 'line' : 'film', a: s[0], s: s, opts: shuffle(decoys(s[0], ok2, null).concat([s[0]])) };
    }
  }
  function tl(o) { return o ? (o[L] || o.ja || o.en) : ''; }
  function film(s) { return L === 'ja' ? '『' + (s[3] || s[4]) + '』（' + s[5] + '）' : (s[4] || s[3]) + ' (' + s[5] + ')'; }
  function awardFilm(w) { return L === 'ja' ? '『' + (w[3] || w[4]) + '』' : (w[4] || w[3]); }
  function qText(q) {
    if (q.type === 'edge') {
      // 問題に出た監督は、その場で調べられるボタンに（クイズは途中のまま残るよう、別タブで開く）
      var href = D.dirs[q.q][4] ? '../d/' + q.q + '/' : '../lineage/#' + q.q;
      var who = '<a class="qz-who" href="' + esc(href) + '" target="_blank" rel="noopener">' + esc(nm(q.q)) + '</a>';
      return esc(q.up ? t.qUp : t.qDown).replace('{x}', who);
    }
    if (q.type === 'award') {
      var oscar = q.w[2] === 'oscars';
      return esc((oscar ? t.qOscar : t.qFest).replace('{y}', q.w[1]).replace('{f}', oscar ? '' : tl(D.fests[q.w[2]])));
    }
    if (q.type === 'born') return esc(t.qBorn.replace('{y}', q.year));
    if (q.type === 'move') return esc(t.qMove.replace('{m}', tl(q.m.name)));
    if (q.type === 'year') return esc(t.qYear.replace('{d}', nm(q.s[0])).replace('{f}', L === 'ja' ? '『' + (q.s[3] || q.s[4]) + '』' : (q.s[4] || q.s[3])));
    if (q.type === 'odd') return esc(t.qOdd.replace('{m}', tl(q.m.name)));
    if (q.type === 'combo') {
      var c = q.c, key = c.fest === undefined ? 'qDecadeCountry' : c.country === undefined ? 'qDecadeFest' : 'qCountryFest';
      var won = c.fest === undefined ? '' : c.fest === 'oscars' ? t.wonOscar : t.wonFest.replace('{f}', tl(D.fests[c.fest]));
      return esc(t[key].replace('{d}', c.decade).replace('{c}', c.country ? tl(c.country) : '').replace('{w}', won));
    }
    if (q.type === 'film') return esc(t.qFilm.replace('{f}', film(q.s)));
    return '<span class="qz-quote">' + esc(tl(q.s[2])) + '</span><span class="qz-sub">' + esc(t.qLine.replace('{s}', tl(q.s[1]))) + '</span>';
  }
  var qs, i, score;
  function start() { var used = {}; qs = []; for (var k = 0; k < N; k++) qs.push(make(used)); i = 0; score = 0; show(); }
  function show() {
    var q = qs[i];
    box.innerHTML = '<p class="qz-n">' + (i + 1) + ' / ' + N + '</p>' +
      '<p class="qz-q">' + qText(q) + '</p>' +
      '<div class="qz-opts">' + q.opts.map(function (id) { return '<button type="button" data-id="' + esc(id) + '">' + esc(nm(id)) + '</button>'; }).join('') + '</div>' +
      '<div class="qz-after" hidden></div>';
    box.querySelectorAll('.qz-opts button').forEach(function (b) { b.addEventListener('click', function () { answer(b); }); });
  }
  function answer(b) {
    var q = qs[i], right = b.getAttribute('data-id') === q.a;
    q.chosen = b.getAttribute('data-id'); q.right = right;
    if (right) score++;
    box.querySelectorAll('.qz-opts button').forEach(function (x) {
      x.disabled = true; if (x.getAttribute('data-id') === q.a) x.className = 'ok'; else if (x === b) x.className = 'ng';
    });
    var after = box.querySelector('.qz-after'), info;
    if (q.type === 'edge') {
      var from = q.up ? q.a : q.q, to = q.up ? q.q : q.a, w = q.edge.what && tl(q.edge.what);
      info = '<p class="qz-line">' + esc(nm(from)) + ' → ' + esc(nm(to)) + (w ? '<span>' + esc(w) + '</span>' : '') + '</p>' +
        '<p class="qz-links"><a href="../lineage/#' + esc(to) + '">' + t.seeLineage + '</a></p>';
    } else if (q.type === 'award' || q.type === 'born' || q.type === 'move') {
      var h = hrefOf(q.a);
      info = '<p class="qz-line">' + esc(nm(q.a)) + (q.type === 'award' ? '　' + esc(awardFilm(q.w)) : '') + '</p>' +
        '<p class="qz-links">' + (h ? '<a href="' + esc(h) + '">' + (D.dirs[q.a][4] ? t.seeDirector : t.seeLineage) + '</a>　' : '') +
        (q.type === 'move' ? '<a href="../movements/">' + t.seeMove + '</a>' : '') + '</p>';
    } else if (q.type === 'year') {
      var s0 = q.s[0];
      info = '<p class="qz-line">' + esc(nm(s0)) + '　' + esc(film(q.s)) + '</p>' +
        '<p class="qz-links">' + (D.dirs[s0][4] ? '<a href="../d/' + esc(s0) + '/">' + t.seeDirector + '</a>' : '') + '</p>';
    } else if (q.type === 'odd' || q.type === 'combo') {
      var hx = hrefOf(q.a), d = C.byId[q.a];
      var note = q.type === 'odd'
        ? moves.filter(function (x) { return x.ids.indexOf(q.a) >= 0; }).map(function (x) { return tl(x.m.name); }).join(' / ')
        : d.born + ' / ' + tl(d.country);
      info = '<p class="qz-line">' + esc(nm(q.a)) + '<span>' + esc(note) + '</span></p>' +
        '<p class="qz-links">' + (hx ? '<a href="' + esc(hx) + '">' + (D.dirs[q.a][4] ? t.seeDirector : t.seeLineage) + '</a>　' : '') +
        (q.type === 'odd' ? '<a href="../movements/">' + t.seeMove + '</a>' : '') + '</p>';
    } else {
      var w2 = q.type === 'film' && q.s[2] ? tl(q.s[2]) : '';
      info = '<p class="qz-line">' + esc(nm(q.a)) + '　' + esc(film(q.s)) + (w2 ? '<span>' + esc(w2) + '</span>' : '') + '</p>' +
        '<p class="qz-links">' + (D.dirs[q.a][4] ? '<a href="../d/' + esc(q.a) + '/">' + t.seeDirector + '</a>　' : '') + '<a href="../shelves/">' + esc(t.seeShelf.replace('{s}', tl(q.s[1]))) + '</a></p>';
    }
    after.innerHTML = '<p class="qz-verdict">' + (right ? t.right : t.wrong) + '</p>' + info +
      '<button type="button" class="qz-next">' + (i + 1 < N ? t.next : t.result) + '</button>';
    after.hidden = false;
    after.querySelector('.qz-next').addEventListener('click', function () { i++; if (i < N) show(); else end(); });
  }
  // 結果：5問をもう一度。問題・正解・自分の答えと、正解の監督へのリンク
  function end() {
    var rows = qs.map(function (q, n) {
      var href = q.type === 'year' ? null : hrefOf(q.a);
      var f = q.type === 'line' ? film(q.s) : q.type === 'award' ? awardFilm(q.w) : '';
      var extra = f ? '<span class="qz-r-film">' + esc(f) + '</span>' : '';
      return '<li class="' + (q.right ? 'r-ok' : 'r-ng') + '"><span class="qz-r-mark" aria-label="' + (q.right ? t.right : t.wrong) + '">' + (q.right ? '○' : '×') + '</span>' +
        '<div><p class="qz-r-q">' + (n + 1) + '. ' + qText(q) + '</p>' +
        '<p class="qz-r-a">' + t.answerIs + (href ? '<a href="' + esc(href) + '">' + esc(nm(q.a)) + '</a>' : esc(nm(q.a))) + extra +
        (q.right ? '' : '<span class="qz-r-you">' + t.yourAnswer + esc(nm(q.chosen)) + '</span>') + '</p></div></li>';
    }).join('');
    box.innerHTML = '<p class="qz-q">' + esc(t.score.replace('{n}', score).replace('{all}', N)) + '</p>' +
      '<ol class="qz-review">' + rows + '</ol>' +
      '<p class="qz-end">' + t.endLead + '</p><button type="button" class="qz-next">' + t.again + '</button>';
    box.querySelector('.qz-next').addEventListener('click', function () { start(); window.scrollTo(0, box.offsetTop - 80); });
  }
  start();
  });
})();
