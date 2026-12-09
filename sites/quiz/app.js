(function () {
  // ページに埋めこむのは棚の一本と文言だけ。監督と線は assets/data/ から読む（sites/data/kdata.js）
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
  var all = Object.keys(D.dirs);
  // 外れ：正解と同じ時代の監督。答えになり得る人（同じ問いの正解たち）と本人は除く
  function decoys(ans, ok, self) {
    var b = D.dirs[ans][2], pool = all.filter(function (id) {
      if (ok[id] || id === self) return false;
      var y = D.dirs[id][2]; return b ? (y ? Math.abs(y - b) <= 20 : false) : true;
    });
    if (pool.length < 3) pool = all.filter(function (id) { return !ok[id] && id !== self; });
    return shuffle(pool).slice(0, 3);
  }
  // 問題の型：線（誰から学んだか）／作品名（誰が撮ったか）／棚のひとこと（誰の一本か）
  function make(used) {
    for (var k = 0; k < 80; k++) {
      var r = Math.random();
      if (r < .4) {
        var up = Math.random() < .6, e = pick(D.edges), q = up ? e[1] : e[0], a = up ? e[0] : e[1];
        if (used[q] || used[a]) continue;
        var ok = {}; (up ? par[q] : kid[q]).forEach(function (x) { ok[up ? x[0] : x[1]] = true; });
        used[q] = used[a] = true;
        KDATA.detail(e[1]);
        return { type: 'edge', q: q, a: a, up: up, edge: e[2], opts: shuffle(decoys(a, ok, q).concat([a])) };
      }
      var s = pick(D.shelf), line = r >= .7;
      if (used[s[0]] || (line && !s[2])) continue;
      used[s[0]] = true;
      var ok2 = {}; ok2[s[0]] = true;
      return { type: line ? 'line' : 'film', a: s[0], s: s, opts: shuffle(decoys(s[0], ok2, null).concat([s[0]])) };
    }
  }
  function tl(o) { return o ? (o[L] || o.ja || o.en) : ''; }
  function film(s) { return L === 'ja' ? '『' + (s[3] || s[4]) + '』（' + s[5] + '）' : (s[4] || s[3]) + ' (' + s[5] + ')'; }
  function qText(q) {
    if (q.type === 'edge') {
      // 問題に出た監督は、その場で調べられるボタンに（クイズは途中のまま残るよう、別タブで開く）
      var href = D.dirs[q.q][4] ? '../d/' + q.q + '/' : '../lineage/#' + q.q;
      var who = '<a class="qz-who" href="' + esc(href) + '" target="_blank" rel="noopener">' + esc(nm(q.q)) + '</a>';
      return esc(q.up ? t.qUp : t.qDown).replace('{x}', who);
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
      var href = D.dirs[q.a][4] ? '../d/' + q.a + '/' : '../lineage/#' + q.a;
      var extra = q.type !== 'line' ? '' : '<span class="qz-r-film">' + esc(film(q.s)) + '</span>';
      return '<li class="' + (q.right ? 'r-ok' : 'r-ng') + '"><span class="qz-r-mark" aria-label="' + (q.right ? t.right : t.wrong) + '">' + (q.right ? '○' : '×') + '</span>' +
        '<div><p class="qz-r-q">' + (n + 1) + '. ' + qText(q) + '</p>' +
        '<p class="qz-r-a">' + t.answerIs + '<a href="' + esc(href) + '">' + esc(nm(q.a)) + '</a>' + extra +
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
