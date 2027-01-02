(function () {
  // ページに埋めこむのは棚の一本・受賞・文言・出題する監督（data/quiz.yaml）・読みもの・線の作品だけ。監督と線は assets/data/ から読む（sites/data/kdata.js）
  var D = JSON.parse(document.getElementById('data').textContent);
  KDATA.core().then(function (C) {
  var L = D.lang, t = D.t, box = document.getElementById('quiz');
  var N = 5, LEVELS = ['easy', 'normal', 'hard'];
  function setOf(ids) { var o = {}; ids.forEach(function (id) { o[id] = true; }); return o; }
  var easyS = setOf(D.easy), poolS = setOf(D.pool);
  // 線（共作と参加は出題しない）: [from, to, 線]。線の説明は答えたあとに出すので、出題したときに読んでおく
  var edgesAll = C.influences.filter(function (e) { return !e.mutual && e.kind !== 'work'; }).map(function (e) { return [e.from, e.to, e]; });
  var moveAll = C.movements.map(function (m) { return { m: m, ids: m.members.filter(function (id) { return C.byId[id]; }) }; });
  // 受賞者は、同じ年・同じ賞のほかの受賞者を外れに出さないために、全員を見ておく
  var winners = {};
  D.awards.forEach(function (w) { w[0].forEach(function (id) { (winners[w[2]] = winners[w[2]] || {})[id] = true; }); });

  // レベルごとに変わるもの（setup で作りなおす）
  var level, P, par, kid, all, moves, byYear, years, people, SH, AW;
  function nm(id) { var d = D.dirs[id]; return d ? d[L === 'ja' ? 0 : 1] : id; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), x = a[i]; a[i] = a[j]; a[j] = x; } return a; }
  function tl(o) { return o ? (o[L] || o.ja || o.en) : ''; }

  // 出題する監督（P）の中だけで問題を作る。やさしい＝easy、ふつう・むずかしい＝pool
  function setup(lv) {
    level = lv; P = lv === 'easy' ? easyS : poolS;
    D.dirs = {};
    // 監督：[名前ja, 名前en, 生年, 地域, ページあり]
    function addDir(id) { var d = C.byId[id]; if (d) D.dirs[id] = [d.name.ja || d.name.en, d.name.en || d.name.ja, d.born, d.region ? d.region.code : '', d.hasPage ? 1 : 0]; }
    Object.keys(P).forEach(addDir);
    all = Object.keys(D.dirs);
    D.edges = edgesAll.filter(function (e) { return D.dirs[e[0]] && D.dirs[e[1]]; });
    par = {}; kid = {};
    D.edges.forEach(function (e) { (par[e[1]] = par[e[1]] || []).push(e); (kid[e[0]] = kid[e[0]] || []).push(e); });
    SH = D.shelf.filter(function (x) { return D.dirs[x[0]]; });
    AW = D.awards.map(function (a) { return [a[0].filter(function (id) { return D.dirs[id]; }), a[1], a[2], a[3], a[4]]; }).filter(function (a) { return a[0].length; });
    moves = moveAll.map(function (x) { return { m: x.m, ids: x.ids.filter(function (id) { return D.dirs[id]; }) }; }).filter(function (x) { return x.ids.length >= 2; });
    byYear = {};
    people = C.directors.filter(function (d) { return D.dirs[d.id] && d.hasPage && d.born && d.country; });
    people.forEach(function (d) { (byYear[d.born] = byYear[d.born] || []).push(d.id); });
    years = Object.keys(byYear);
  }

  // 外れ：正解と同じ時代（生年±20年。むずかしいは±12年で同じ地域を優先）の監督。答えになり得る人（同じ問いの正解たち）と本人は除く
  function decoys(ans, ok, self, tight) {
    var b = D.dirs[ans][2], rg = D.dirs[ans][3], span = tight ? 12 : 20, pool = all.filter(function (id) {
      if (ok[id] || id === self) return false;
      var y = D.dirs[id][2]; return b ? (y ? Math.abs(y - b) <= span : false) : true;
    });
    if (tight) { var same = pool.filter(function (id) { return D.dirs[id][3] === rg; }); if (same.length >= 3) pool = same; }
    if (pool.length < 3) pool = all.filter(function (id) { return !ok[id] && id !== self; });
    return shuffle(pool).slice(0, 3);
  }
  // 答えの監督のリンク先。ページも線もない監督はリンクにしない
  function hrefOf(id) { return D.dirs[id] && D.dirs[id][4] ? '../d/' + id + '/' : (par[id] || kid[id]) ? '../roots/#' + id : null; }
  // 正解が何人もいる問題：ids の一人を正解にし、not の監督は外れの選択肢に出さない
  function oneOf(type, ids, not, used, extra) {
    var free = ids.filter(function (id) { return D.dirs[id] && !used[id]; });
    if (!free.length) return null;
    var a = pick(free);
    used[a] = true;
    extra.type = type; extra.a = a; extra.opts = shuffle(decoys(a, setOf(not), null).concat([a]));
    return extra;
  }
  // 線：誰から学んだか／誰に伝わったか
  function edgeQ(used) {
    if (!D.edges.length) return null;
    var up = Math.random() < .6, e = pick(D.edges), q = up ? e[1] : e[0], a = up ? e[0] : e[1];
    if (used[q] || used[a]) return null;
    var ok = {}; (up ? par[q] : kid[q]).forEach(function (x) { ok[up ? x[0] : x[1]] = true; });
    used[q] = used[a] = true;
    KDATA.detail(e[1]);
    return { type: 'edge', q: q, a: a, up: up, edge: e[2], opts: shuffle(decoys(a, ok, q).concat([a])) };
  }
  // 線の作品：「作品でつながる」と書かれた線の、もう一方の監督（むずかしい）
  function viaQ(used) {
    var cand = D.edges.filter(function (e) { return D.via[e[0] + '>' + e[1]]; });
    if (!cand.length) return null;
    var e = pick(cand), up = Math.random() < .5, q = up ? e[1] : e[0], a = up ? e[0] : e[1];
    if (used[q] || used[a]) return null;
    var ok = {}; (par[q] || []).forEach(function (x) { ok[x[0]] = true; }); (kid[q] || []).forEach(function (x) { ok[x[1]] = true; });
    used[q] = used[a] = true;
    KDATA.detail(e[1]);
    return { type: 'via', q: q, a: a, up: up, v: D.via[e[0] + '>' + e[1]], edge: e[2], opts: shuffle(decoys(a, ok, q, true).concat([a])) };
  }
  function awardQ(used) {
    if (!AW.length) return null;
    // 同じ年・同じ賞のほかの受賞者は、外れの選択肢に出さない
    var w = pick(AW), same = [];
    D.awards.forEach(function (x) { if (x[1] === w[1] && x[2] === w[2]) same = same.concat(x[0]); });
    return oneOf('award', w[0], same, used, { w: w });
  }
  function bornQ(used) { if (!years.length) return null; var y = pick(years); return oneOf('born', byYear[y], byYear[y], used, { year: y }); }
  function moveQ(used) { if (!moves.length) return null; var mv = pick(moves); return oneOf('move', mv.ids, mv.ids, used, { m: mv.m }); }
  // 作品から年：正解の前後の年を外れにする（未来の年は出さない）。やさしいは遠く、むずかしいは近く
  function yearQ(used, mode) {
    if (!SH.length) return null;
    var s = pick(SH), y = s[5], now = new Date().getFullYear();
    if (used[s[0]] || !y) return null;
    used[s[0]] = true;
    var lo = mode === 'wide' ? 6 : mode === 'near' ? 1 : 2, hi = mode === 'wide' ? 25 : mode === 'near' ? 5 : 12, near = [];
    for (var n = -hi; n <= hi; n++) if (Math.abs(n) >= lo && y + n <= now) near.push(y + n);
    return { type: 'year', a: String(y), s: s, opts: shuffle(shuffle(near).slice(0, 3).concat([y])).map(String) };
  }
  // 仲間はずれ：仲間3人と、そうでない1人。どちらとも言える人を避けるため、1人は別の映画運動の監督から選ぶ
  function oddQ(used, tight) {
    if (!moves.length) return null;
    var mv = pick(moves), inside = setOf(mv.ids);
    var three = shuffle(mv.ids.slice()).slice(0, 3);
    if (three.length < 3) return null;
    var born = three.map(function (id) { return D.dirs[id][2]; }).filter(Boolean);
    var mid = born.reduce(function (a, b) { return a + b; }, 0) / born.length, span = tight ? 12 : 20;
    var others = [];
    moves.forEach(function (x) {
      x.ids.forEach(function (id) { if (!inside[id] && !used[id] && Math.abs(D.dirs[id][2] - mid) <= span) others.push(id); });
    });
    if (!others.length) return null;
    var a = pick(others);
    used[a] = true;
    return { type: 'odd', a: a, m: mv.m, opts: shuffle(three.concat([a])) };
  }
  // 組み合わせ：生まれた年代・国・受賞のうち2つ。外れはどちらか片方だけに当てはまる監督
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
    if (!people.length) return null;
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
    var c = {}; two.forEach(function (x) { c[x.k] = x.v; });
    return { type: 'combo', a: d.id, c: c, opts: shuffle(out.concat([d.id])) };
  }
  // 読みもの：story の一節から監督を当てる（むずかしい）。名前が出る一節は、ページを作るときに除いてある
  function storyQ(used) {
    var ids = Object.keys(D.story).filter(function (id) { return D.dirs[id] && !used[id]; });
    if (!ids.length) return null;
    var a = pick(ids), ok = {};
    used[a] = true; ok[a] = true;
    return { type: 'story', a: a, text: pick(D.story[a]), opts: shuffle(decoys(a, ok, null, true).concat([a])) };
  }
  // 国：この監督は、どこの国の人か（やさしい）。選択肢は国のコード
  function countryQ(used) {
    if (!people.length) return null;
    var d = pick(people), count = {}, cn = {};
    if (used[d.id]) return null;
    people.forEach(function (x) { count[x.country.code] = (count[x.country.code] || 0) + 1; cn[x.country.code] = x.country; });
    var others = Object.keys(count).filter(function (c) { return c !== d.country.code && count[c] >= 2; });
    if (others.length < 3) return null;
    used[d.id] = true;
    var opts = shuffle(shuffle(others).slice(0, 3).concat([d.country.code]));
    return { type: 'country', who: d.id, a: d.country.code, cn: cn, opts: opts };
  }
  // 棚の一本：作品名（誰が撮ったか）／ひとこと（誰の一本か）
  function shelfQ(used, line, tight) {
    if (!SH.length) return null;
    var s = pick(SH);
    if (used[s[0]] || (line && !s[2])) return null;
    used[s[0]] = true;
    var ok = {}; ok[s[0]] = true;
    return { type: line ? 'line' : 'film', a: s[0], s: s, opts: shuffle(decoys(s[0], ok, null, tight).concat([s[0]])) };
  }

  // レベルごとの出題。やさしい：作品・ひとこと・受賞・国・作品の年（遠い年）／ふつう：全部／むずかしい：読みもの・線の作品・仲間はずれ・組み合わせ・作品の年（近い年）
  var MAKE = {
    easy: function (used) {
      var r = Math.random();
      return r < .28 ? shelfQ(used, false) : r < .5 ? shelfQ(used, true) : r < .68 ? awardQ(used) : r < .86 ? countryQ(used) : yearQ(used, 'wide');
    },
    normal: function (used) {
      var r = Math.random();
      if (r < .25) return edgeQ(used);
      if (r < .35) return awardQ(used);
      if (r < .42) return bornQ(used);
      if (r < .49) return moveQ(used);
      if (r < .61) return yearQ(used);
      if (r < .73) return oddQ(used);
      if (r < .85) return comboQ(used);
      return shelfQ(used, r >= .93);
    },
    hard: function (used) {
      var r = Math.random();
      return r < .3 ? storyQ(used) : r < .55 ? viaQ(used) : r < .72 ? oddQ(used, true) : r < .88 ? comboQ(used) : yearQ(used, 'near');
    },
  };

  function film(s) { return L === 'ja' ? '『' + (s[3] || s[4]) + '』（' + s[5] + '）' : (s[4] || s[3]) + ' (' + s[5] + ')'; }
  function awardFilm(w) { return L === 'ja' ? '『' + (w[3] || w[4]) + '』' : (w[4] || w[3]); }
  function lab(q, id) { return q.type === 'country' ? tl(q.cn[id]) : nm(id); }
  function whoLink(id) {
    // 問題に出た監督は、その場で調べられるボタンに（クイズは途中のまま残るよう、別タブで開く）
    var href = D.dirs[id][4] ? '../d/' + id + '/' : '../roots/#' + id;
    return '<a class="qz-who" href="' + esc(href) + '" target="_blank" rel="noopener">' + esc(nm(id)) + '</a>';
  }
  function qText(q) {
    if (q.type === 'edge') return esc(q.up ? t.qUp : t.qDown).replace('{x}', whoLink(q.q));
    if (q.type === 'via') return esc(t.qVia).replace('{x}', whoLink(q.q)).replace('{f}', esc(L === 'ja' ? '『' + q.v + '』' : q.v));
    if (q.type === 'story') return '<span class="qz-story">' + esc(q.text) + '</span><span class="qz-sub">' + esc(t.qStory) + '</span>';
    if (q.type === 'country') return esc(t.qCountry.replace('{x}', nm(q.who)));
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
  function showLevels() {
    var btn = function (lv) { return '<button type="button" data-lv="' + lv + '"><strong>' + esc(t['lv_' + lv]) + '</strong><span>' + esc(t['lv_' + lv + 'D']) + '</span></button>'; };
    box.innerHTML = '<p class="qz-pick">' + esc(t.lvPick) + '</p><div class="qz-levels">' + LEVELS.map(btn).join('') + '</div>';
    box.querySelectorAll('.qz-levels button').forEach(function (b) { b.addEventListener('click', function () { start(b.getAttribute('data-lv')); }); });
  }
  function start(lv) {
    if (lv) { setup(lv); try { history.replaceState(null, '', '?level=' + lv); } catch (e) {} }
    var used = {}, tries = 0; qs = [];
    // むずかしいは、最初の1問を読みものにする
    if (level === 'hard') { var s0 = storyQ(used); if (s0) qs.push(s0); }
    while (qs.length < N && tries++ < 800) { var q = MAKE[level](used); if (q) qs.push(q); }
    i = 0; score = 0; show();
  }
  function show() {
    var q = qs[i];
    box.innerHTML = '<p class="qz-n">' + esc(t['lv_' + level]) + '　' + (i + 1) + ' / ' + qs.length + '</p>' +
      '<p class="qz-q">' + qText(q) + '</p>' +
      '<div class="qz-opts">' + q.opts.map(function (id) { return '<button type="button" data-id="' + esc(id) + '">' + esc(lab(q, id)) + '</button>'; }).join('') + '</div>' +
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
    if (q.type === 'edge' || q.type === 'via') {
      var from = q.up ? q.a : q.q, to = q.up ? q.q : q.a, w = q.edge.what && tl(q.edge.what);
      info = '<p class="qz-line">' + esc(nm(from)) + ' → ' + esc(nm(to)) + (w ? '<span>' + esc(w) + '</span>' : '') + '</p>' +
        '<p class="qz-links"><a href="../roots/#' + esc(to) + '">' + t.seeLineage + '</a></p>';
    } else if (q.type === 'award' || q.type === 'born' || q.type === 'move' || q.type === 'story') {
      var h = hrefOf(q.a);
      info = '<p class="qz-line">' + esc(nm(q.a)) + (q.type === 'award' ? '　' + esc(awardFilm(q.w)) : '') + '</p>' +
        '<p class="qz-links">' + (h ? '<a href="' + esc(h) + '">' + (D.dirs[q.a][4] ? t.seeDirector : t.seeLineage) + '</a>　' : '') +
        (q.type === 'move' ? '<a href="../movements/">' + t.seeMove + '</a>' : '') + '</p>';
    } else if (q.type === 'country') {
      var hc = hrefOf(q.who);
      info = '<p class="qz-line">' + esc(nm(q.who)) + '<span>' + esc(tl(q.cn[q.a])) + '</span></p>' +
        '<p class="qz-links">' + (hc ? '<a href="' + esc(hc) + '">' + (D.dirs[q.who][4] ? t.seeDirector : t.seeLineage) + '</a>' : '') + '</p>';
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
      '<button type="button" class="qz-next">' + (i + 1 < qs.length ? t.next : t.result) + '</button>';
    after.hidden = false;
    after.querySelector('.qz-next').addEventListener('click', function () { i++; if (i < qs.length) show(); else end(); });
  }
  // 結果：5問をもう一度。問題・正解・自分の答えと、正解の監督へのリンク
  function end() {
    var rows = qs.map(function (q, n) {
      var href = q.type === 'year' ? null : hrefOf(q.who || q.a);
      var f = q.type === 'line' ? film(q.s) : q.type === 'award' ? awardFilm(q.w) : '';
      var extra = f ? '<span class="qz-r-film">' + esc(f) + '</span>' : '';
      return '<li class="' + (q.right ? 'r-ok' : 'r-ng') + '"><span class="qz-r-mark" aria-label="' + (q.right ? t.right : t.wrong) + '">' + (q.right ? '○' : '×') + '</span>' +
        '<div><p class="qz-r-q">' + (n + 1) + '. ' + qText(q) + '</p>' +
        '<p class="qz-r-a">' + t.answerIs + (href ? '<a href="' + esc(href) + '">' + esc(lab(q, q.a)) + '</a>' : esc(lab(q, q.a))) + extra +
        (q.right ? '' : '<span class="qz-r-you">' + t.yourAnswer + esc(lab(q, q.chosen)) + '</span>') + '</p></div></li>';
    }).join('');
    box.innerHTML = '<p class="qz-q">' + esc(t.score.replace('{n}', score).replace('{all}', qs.length)) + '</p>' +
      '<ol class="qz-review">' + rows + '</ol>' +
      '<p class="qz-end">' + t.endLead + '</p><button type="button" class="qz-next" data-act="again">' + t.again + '</button>' +
      '<button type="button" class="qz-ghost" data-act="level">' + t.lvChange + '</button>';
    box.querySelector('[data-act="again"]').addEventListener('click', function () { start(); window.scrollTo(0, box.offsetTop - 80); });
    box.querySelector('[data-act="level"]').addEventListener('click', function () { showLevels(); window.scrollTo(0, box.offsetTop - 80); });
  }
  var asked = (location.search.match(/[?&]level=(easy|normal|hard)/) || [])[1];
  if (asked) start(asked); else showLevels();
  });
})();
