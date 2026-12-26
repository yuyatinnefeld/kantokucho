// 観帳：観たい映画を、このブラウザの中（localStorage）だけに保存する小さなリスト。
// どのページでも読みこむ。＋ボタンの状態を合わせ、メニューの「観帳」に数を出し、観帳のページではリストを描く。
(function () {
  var me = document.currentScript;
  var LANG = (me && me.getAttribute('data-lang')) || 'ja';
  var HOME = (me && me.getAttribute('data-home')) || '/';
  var KEY = 'kancho-v1';
  var T = {
    ja: { add: '観たいに入れる', toSeen: '観たに移す（もう一度押すと外す）', remove: '観帳から外す', seen: '観た', unseen: '観たいに戻す', del: '外す', copied: 'リンクをコピーしました。ほかの端末や、人に送れます。', copyFail: 'このリンクをコピーしてください：', imp: function (n) { return '送られてきたリストに ' + n + ' 本あります。'; }, impBtn: '観帳に取りこむ', impDone: function (n) { return n + ' 本を取りこみました。'; }, impDirs: function (n) { return '送られてきたリストに監督が ' + n + ' 人います。'; }, impDirsDone: function (n) { return '監督 ' + n + ' 人を取りこみました。'; }, dirAdd: '観帳に監督を入れる', dirOn: '観帳から監督を外す', unit: '本', week: function (n) { return n + ' 名画座'; }, weekNone: '本人の3本と、影響を受けた監督の3本がそろう組が見つかりませんでした。観帳にほかの監督や作品を入れてみてください。', weekAll: function (n) { return n + '本まとめて観帳に入れる'; }, weekDone: 'すべて観帳に入っています', weekMore: function (n) { return 'この番組のすべて（' + n + '本）'; }, weekShelf: function (s) { return '棚「' + s + '」の一本'; } },
    en: { add: 'Add to want to watch', toSeen: 'Mark as watched (tap again to remove)', remove: 'Remove from watchlist', seen: 'Watched', unseen: 'Back to want to watch', del: 'Remove', copied: 'Link copied. Open it on another device, or send it to someone.', copyFail: 'Copy this link: ', imp: function (n) { return 'This shared list has ' + n + ' films.'; }, impBtn: 'Add them to my watchlist', impDone: function (n) { return n + ' films added.'; }, impDirs: function (n) { return 'This shared list has ' + n + ' director(s).'; }, impDirsDone: function (n) { return n + ' director(s) added.'; }, dirAdd: 'Add this director to my watchlist', dirOn: 'Remove this director from my watchlist', unit: '', week: function (n) { return 'The ' + n + ' Revival House'; }, weekNone: 'No director here has three films of their own plus three from their influences. Try adding another director or film to your watchlist.', weekAll: function (n) { return 'Add all ' + n + ' to my watchlist'; }, weekDone: 'All on your watchlist', weekMore: function (n) { return 'The whole programme (' + n + ')'; }, weekShelf: function (s) { return 'From the shelf “' + s + '”'; } }
  }[LANG];

  // items：作品、dirs：直接入れた監督
  function load() {
    var v = null; try { v = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
    v = v || {}; v.items = v.items || {}; v.dirs = v.dirs || {}; return v;
  }
  function save(db) { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) {} }
  var db = load();

  // ブラウザに「勝手に消さないで」と頼む（聞き入れられる保証はない）。Firefox は確認の窓が出るので頼まない
  function keep() {
    if (/Firefox/.test(navigator.userAgent) || !(navigator.storage && navigator.storage.persist)) return;
    navigator.storage.persist().catch(function () {});
  }

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function count() { return Object.keys(db.items).length + Object.keys(db.dirs).length; }

  // メニューの「観帳」に数を出す
  function badge() {
    document.querySelectorAll('.top nav a:not(.lang)').forEach(function (a) {
      if (!/watchlist\/(index\.html)?$/.test(a.getAttribute('href') || '')) return;
      var b = a.querySelector('.kan-n');
      if (!b) { b = document.createElement('span'); b.className = 'kan-n'; a.appendChild(b); }
      var n = count(); b.textContent = n ? String(n) : ''; b.hidden = !n;
    });
  }

  // ＋ボタンの見た目を合わせる
  function sync() {
    document.querySelectorAll('button.kan').forEach(function (b) {
      // 古い書き出し（＋と✓だけ）のボタンにも、★と✓をそろえる
      if (!b.querySelector('.kan-want')) { b.innerHTML = '<span class="kan-off">＋</span><span class="kan-want">★</span><span class="kan-seen">✓</span>'; }
      var it = db.items[b.getAttribute('data-k')];
      var st = it ? (it.seen ? 'seen' : 'want') : '';
      var lab = st === 'seen' ? T.remove : st === 'want' ? T.toSeen : T.add;
      b.setAttribute('data-s', st);
      b.setAttribute('aria-pressed', it ? 'true' : 'false');
      b.title = lab; b.setAttribute('aria-label', lab);
    });
    document.querySelectorAll('button.kan-dir').forEach(function (b) {
      var on = !!db.dirs[b.getAttribute('data-d')];
      b.textContent = on ? '★' : '＋';
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      b.title = on ? T.dirOn : T.dirAdd;
      b.setAttribute('aria-label', on ? T.dirOn : T.dirAdd);
      b.hidden = false;
    });
    badge();
  }

  document.addEventListener('click', function (ev) {
    var b = ev.target.closest && ev.target.closest('button.kan');
    if (!b) return;
    ev.preventDefault();
    var k = b.getAttribute('data-k');
    // 押すたびに：観たい → 観た → 外す
    var cur = db.items[k];
    if (cur && cur.seen) delete db.items[k];
    else if (cur) { cur.seen = true; cur.st = Date.now(); }
    else db.items[k] = { k: k, y: Number(b.getAttribute('data-y')), ja: b.getAttribute('data-ja'), en: b.getAttribute('data-en'), d: b.getAttribute('data-d'), dja: b.getAttribute('data-dja'), den: b.getAttribute('data-den'), seen: false, t: Date.now() };
    save(db); keep(); sync(); render();
  });

  // 監督ページの「監督を入れる」。もう一度押すと外れる
  document.addEventListener('click', function (ev) {
    var b = ev.target.closest && ev.target.closest('button.kan-dir');
    if (!b) return;
    var d = b.getAttribute('data-d');
    if (db.dirs[d]) delete db.dirs[d];
    else { db.dirs[d] = { d: d, ja: b.getAttribute('data-dja'), en: b.getAttribute('data-den'), t: Date.now() }; keep(); }
    save(db); sync(); render();
  });

  function dirRows() {
    var ul = document.getElementById('kanDirs'); if (!ul) return;
    var list = Object.keys(db.dirs).map(function (k) { return db.dirs[k]; }).sort(function (a, b) { return b.t - a.t; });
    ul.innerHTML = list.map(function (x) {
      return '<li data-dir="' + esc(x.d) + '"><div class="kl-main"><a class="kl-t" href="' + HOME + 'd/' + esc(x.d) + '/">' + esc(LANG === 'ja' ? x.ja : x.en) + '</a></div><div class="kl-act"><button type="button" class="kl-ddel">' + T.del + '</button></div></li>';
    }).join('');
    document.getElementById('kanDirN').textContent = list.length || '';
    document.getElementById('kanDirEmpty').hidden = list.length > 0;
  }

  // ---- 観帳のページ ----
  var want = document.getElementById('kanWant');
  function title(it) { return LANG === 'ja' ? (it.ja || it.en) : (it.en || it.ja); }
  function row(it) {
    var sub = LANG === 'ja' ? (it.en && it.en !== it.ja ? it.en : '') : (it.ja && it.ja !== it.en ? it.ja : '');
    return '<li data-k="' + esc(it.k) + '"><a class="kl-y" href="' + HOME + 'year/#' + it.y + '">' + it.y + '</a>' +
      '<div class="kl-main"><span class="kl-t">' + esc(title(it)) + '</span>' + (sub ? '<span class="kl-o">' + esc(sub) + '</span>' : '') +
      '<a class="kl-d" href="' + HOME + 'd/' + esc(it.d) + '/">' + esc(LANG === 'ja' ? it.dja : it.den) + '</a></div>' +
      '<div class="kl-act"><button type="button" class="kl-seen" aria-pressed="' + (it.seen ? 'true' : 'false') + '">' + (it.seen ? T.unseen : T.seen) + '</button>' +
      '<button type="button" class="kl-del">' + T.del + '</button></div></li>';
  }
  // 観帳の源流：入れた作品の監督たちから、影響の線を4世代までさかのぼり、多くの監督がつながる人を出す
  var graph = null, gLoading = false;
  function roots() {
    var box = document.getElementById('kanRoots'), hint = document.getElementById('kanRootsHint');
    if (!box) return;
    var list = mine();
    if (list.length < 2) { box.innerHTML = ''; hint.hidden = false; var c0 = document.getElementById('kanRootsN'); if (c0) c0.textContent = ''; return; }
    if (!graph) {
      if (!gLoading && window.KDATA) { gLoading = true; KDATA.core().then(function (C) { var par = {}, names = {}; C.influences.forEach(function (e) { if (!e.mutual) (par[e.to] = par[e.to] || []).push(e.from); }); C.directors.forEach(function (d) { if (d.hasPage) names[d.id] = [d.name.ja || d.name.en, d.name.en || d.name.ja]; }); graph = { par: par, names: names }; roots(); }).catch(function () {}); }
      return;
    }
    var reach = {}, depth = {};
    list.forEach(function (id) {
      var seen = {}, q = [[id, 0]];
      while (q.length) { var c = q.shift(); (graph.par[c[0]] || []).forEach(function (p) { if (seen[p] || c[1] >= 4) return; seen[p] = c[1] + 1; q.push([p, c[1] + 1]); }); }
      Object.keys(seen).forEach(function (a) { (reach[a] = reach[a] || {})[id] = true; depth[a] = (depth[a] || 0) + seen[a]; });
    });
    var top = Object.keys(reach).map(function (a) { return { a: a, n: Object.keys(reach[a]).length }; })
      .filter(function (x) { return x.n >= 2 && graph.names[x.a]; })
      .sort(function (x, y) { return y.n - x.n || depth[x.a] - depth[y.a]; });
    // 同じ監督たちの組み合わせなら、いちばん近い一人だけを出す（その先の祖先はくり返さない）
    var sig = {}, picked = [];
    top.forEach(function (x) { var k = Object.keys(reach[x.a]).sort().join(','); if (!sig[k] && picked.length < 3) { sig[k] = true; picked.push(x); } });
    top = picked;
    hint.hidden = top.length > 0;
    var cnt = document.getElementById('kanRootsN'); if (cnt) cnt.textContent = top.length ? top.length : '';
    var tpl = box.getAttribute('data-line');
    box.innerHTML = top.map(function (x) {
      var nm = graph.names[x.a][LANG === 'ja' ? 0 : 1];
      var who = Object.keys(reach[x.a]).filter(function (id) { return id !== x.a; }).map(function (id) { return graph.names[id] ? graph.names[id][LANG === 'ja' ? 0 : 1] : id; });
      return '<li><a class="kr-name" href="' + HOME + 'roots/#' + esc(x.a) + '">' + esc(nm) + '</a><span class="kr-line">' + esc(tpl.replace('{name}', nm).replace('{n}', x.n).replace('{all}', list.length)) + '</span><span class="kr-who">' + esc(who.join(LANG === 'ja' ? '、' : ', ')) + '</span></li>';
    }).join('');
  }

  // ---- 名画座 ----
  // 観帳の監督1人を主役に、影響元の監督2人から2本ずつ、本人から3本。「今日の一本」で出し、「別の一本」で次の組へ。
  // 週の最初の組は誰が主役かが週で決まる。最後に出した組は、その週のあいだ覚えておく
  var WKEY = 'kancho-week-v1', weekBusy = false;
  function pk(o) { return (o && (o[LANG] || o.ja || o.en)) || ''; }
  function weekNo() { var d = new Date(); return Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(1970, 0, 5)) / 6048e5); } // 月曜はじまり
  function hash(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function filmKey(d, y, ja, en) { return d + '~' + y + '~' + String(en || ja || '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^\p{L}\p{N}]+/gu, ''); }
  function mine() { var o = {}; Object.keys(db.dirs).forEach(function (d) { o[d] = true; }); Object.keys(db.items).forEach(function (k) { o[db.items[k].d] = true; }); return Object.keys(o).sort(); }
  function savedWeek() { try { return JSON.parse(localStorage.getItem(WKEY)); } catch (e) { return null; } }
  function same(a, ja, en) { function bare(s) { return String(s || '').replace(/\s*[（(]\d{4}[）)]$/, '').toLowerCase(); } return !!a && ((!!ja && bare(a.ja) === bare(ja)) || (!!en && bare(a.en) === bare(en))); }

  // 作品の選び方：線に出てくる作品 → 受賞作 → 棚の作品 → 残りから
  function choose(d, edge, n, seed) {
    var now = new Date().getFullYear();
    var list = (d.films || []).map(function (f) {
      var y = f[0], ja = f[1], en = f[2], k = filmKey(d.id, y, ja, en), score = 0, why = null;
      var aw = (d.awards || []).filter(function (a) { return same(a.film, ja, en); })[0];
      var sh = (d.shelf || []).filter(function (s) { return same({ ja: s[0], en: s[1] }, ja, en); })[0];
      if (edge && same(edge.via, ja, en)) { score = 3; why = edge.what; }
      else if (aw) { score = 2; why = { ja: aw.label.ja + '（' + aw.year + '）', en: aw.label.en + ' (' + aw.year + ')' }; }
      else if (sh) { score = 1; why = { ja: sh[2].ja, en: sh[2].en, shelf: true }; }
      return { k: k, d: d.id, y: y, ja: ja, en: en, dja: d.name.ja || d.name.en, den: d.name.en || d.name.ja, why: why, score: score, r: hash(seed + k) };
    }).filter(function (f) { return f.y <= now && !(db.items[f.k] && db.items[f.k].seen); });
    list.sort(function (a, b) { return b.score - a.score || a.r - b.r; });
    return list.slice(0, n).sort(function (a, b) { return a.y - b.y; });
  }

  // 主役の順番：観帳の監督（週で先頭が変わる）→ その監督たちが影響を受けた監督。観帳に1人だけでも、次の組は別の監督になる
  // prev：直前の組。この週にまだ主役になっていない監督を選び、ひと回りしたら最初から（影響元と作品は選びなおす）
  function makeWeek(w, prev) {
    return KDATA.core().then(function (C) {
      var ids = mine().filter(function (id) { return C.byId[id]; });
      function sources(id) { return C.influences.filter(function (e) { return e.to === id && !e.mutual && C.byId[e.from]; }); }
      if (!ids.length) return null;
      var linked = ids.filter(function (id) { return sources(id).length; });
      var first = linked.length ? linked[w % linked.length] : ids[w % ids.length];
      var list = [first].concat(ids.filter(function (id) { return id !== first; })), base = {};
      list.forEach(function (id) { base[id] = id; });
      list.slice().forEach(function (id) {
        sources(id).sort(function (a, b) { return hash(w + a.from) - hash(w + b.from); }).forEach(function (e) {
          if (!base[e.from]) { base[e.from] = id; list.push(e.from); }
        });
      });

      list = list.filter(function (id) { return sources(id).length; });

      // 本人の3本と、影響元の3本以上がそろう監督だけを出す。そろわない監督は飛ばして次へ
      var skip = {};
      function attempt() {
        var cand = list.filter(function (id) { return !skip[id]; });
        if (!cand.length) return null;
        var done = (prev && prev.done) || [], round = (prev && prev.round) || 0;
        var main = cand.filter(function (id) { return done.indexOf(id) < 0; })[0];
        if (!main) { round++; done = []; main = cand.filter(function (id) { return !prev || id !== prev.main; })[0] || cand[0]; }
        var seed = w + '-' + round;
        var edges = sources(main).sort(function (a, b) { return hash(seed + a.from) - hash(seed + b.from); });
        // 仲間：主役と同じ映画運動にいる監督（影響元と重なる人は除く）。週ごとに順番が変わる
        var mates = [], from = {};
        edges.forEach(function (e) { from[e.from] = true; });
        C.movements.forEach(function (m) {
          if (m.members.indexOf(main) < 0) return;
          m.members.forEach(function (id) { if (id !== main && !from[id] && C.byId[id]) mates.push({ id: id, m: m }); });
        });
        mates.sort(function (a, b) { return hash(seed + a.id) - hash(seed + b.id); });
        mates = mates.slice(0, 5); // 作品がない人もいるので、少し多めに読む
        return KDATA.detail([main].concat(edges.map(function (e) { return e.from; }), mates.map(function (x) { return x.id; }))).then(function () {
          // 影響元は2人まで、2本ずつ。それで3本に足りなければ、いちばん本数のある一人から3本
          var films = [], used = 0;
          edges.forEach(function (e) {
            if (used >= 2) return;
            var got = choose(C.byId[e.from], e, 2, seed);
            if (got.length) { used++; films = films.concat(got); }
          });
          if (films.length < 3) {
            films = edges.map(function (e) { return choose(C.byId[e.from], e, 3, seed); }).filter(function (g) { return g.length >= 3; })[0] || [];
          }
          var own = choose(C.byId[main], null, 3, seed);
          if (own.length < 3 || films.length < 3) { skip[main] = true; return attempt(); }
          // 仲間の一本（いれば）
          for (var i = 0; i < mates.length; i++) {
            var got = choose(C.byId[mates[i].id], null, 1, seed)[0];
            if (!got) continue;
            got.why = { ja: '仲間「' + mates[i].m.name.ja + '」の一人', en: 'Same movement: ' + mates[i].m.name.en };
            films.push(got); break;
          }
          var d = C.byId[main];
          return { v: 3, w: w, main: main, base: base[main], done: done.concat(main), round: round, name: { ja: d.name.ja || d.name.en, en: d.name.en || d.name.ja }, films: films.concat(own) };
        });
      }
      return attempt();
    });
  }

  function drawWeek(wk) {
    var box = document.getElementById('kanWeek');
    var btn = document.getElementById('kanPick');
    if (wk) btn.textContent = btn.getAttribute('data-again');
    if (!wk) { box.hidden = true; box.innerHTML = ''; box._html = ''; return; }
    var left = wk.films.filter(function (f) { return !db.items[f.k]; }).length;
    var groups = [];
    wk.films.forEach(function (f) { var g = groups[groups.length - 1]; if (!g || g.d !== f.d) groups.push(g = { d: f.d, name: LANG === 'ja' ? f.dja : f.den, films: [] }); g.films.push(f); });
    function why(f) { return f.why ? (f.why.shelf ? T.weekShelf(pk(f.why)) : pk(f.why)) : ''; }
    function add(f) { return '<button type="button" class="kan" data-k="' + esc(f.k) + '" data-y="' + f.y + '" data-ja="' + esc(f.ja || '') + '" data-en="' + esc(f.en || '') + '" data-d="' + esc(f.d) + '" data-dja="' + esc(f.dja) + '" data-den="' + esc(f.den) + '"></button>'; }
    var html = '<h2 class="kw-h">' + esc(T.week(pk(wk.name))) + '</h2>' +
      '<div class="kw-more"><p class="kw-more-h">' + esc(T.weekMore(wk.films.length)) + '</p>' +
      groups.map(function (g) {
        return '<h3 class="kw-d"><a href="' + HOME + 'd/' + esc(g.d) + '/">' + esc(g.name) + '</a></h3><ul>' + g.films.map(function (f) {
          return '<li><a class="kl-y" href="' + HOME + 'year/#' + f.y + '">' + f.y + '</a><div class="kl-main"><span class="kl-t">' + esc(title(f)) + '</span>' + (why(f) ? '<span class="kl-o">' + esc(why(f)) + '</span>' : '') + '</div>' + add(f) + '</li>';
        }).join('') + '</ul>';
      }).join('') +
      '<button type="button" class="kan-btn kw-all" id="kanWeekAll"' + (left ? '' : ' disabled') + '>' + esc(left ? T.weekAll(wk.films.length) : T.weekDone) + '</button></div>';
    box.hidden = false;
    if (box._html !== html) { box._html = html; box.innerHTML = html; sync(); }
  }

  // 画面に出している組（出すまでは null）
  var shown = null;
  function week() {
    var sec = document.getElementById('kanPickSec');
    if (!sec) return;
    var ids = mine();
    document.getElementById('kanPick').disabled = !ids.length; // 観帳が空のあいだは押せない
    if (shown && ids.indexOf(shown.base) < 0) { shown = null; var b = document.getElementById('kanPick'); b.textContent = b.getAttribute('data-first'); }
    drawWeek(shown);
  }
  // 今日の一本：この週に出していた組があれば、それを出す。もう一本：次の組を作る
  function draw() {
    if (weekBusy || !window.KDATA) return;
    var w = weekNo(), saved = savedWeek(), ids = mine();
    var valid = saved && saved.v === 3 && saved.w === w && ids.indexOf(saved.base) >= 0;
    if (!shown && valid) { shown = saved; drawWeek(shown); return; }
    var cur = shown && shown.w === w ? shown : null;
    weekBusy = true;
    makeWeek(w, cur).then(function (wk) {
      weekBusy = false;
      shown = wk;
      if (wk) { try { localStorage.setItem(WKEY, JSON.stringify(wk)); } catch (e) {} drawWeek(shown); return; }
      var box = document.getElementById('kanWeek');
      box.hidden = false; box._html = T.weekNone; box.textContent = T.weekNone;
    }).catch(function () { weekBusy = false; });
  }
  var pb = document.getElementById('kanPick');
  if (pb) { pb.setAttribute('data-first', pb.textContent); pb.addEventListener('click', draw); }

  function addWeek() {
    var wk = shown; if (!wk) return;
    wk.films.forEach(function (f, i) {
      if (!db.items[f.k]) db.items[f.k] = { k: f.k, y: f.y, ja: f.ja, en: f.en, d: f.d, dja: f.dja, den: f.den, seen: false, t: Date.now() - i };
    });
    save(db); keep(); sync(); render();
  }

  function render() {
    week(); // 名画座はトップと観帳の両方にある
    if (!want) return;
    roots(); dirRows();
    var all = Object.keys(db.items).map(function (k) { return db.items[k]; });
    var w = all.filter(function (x) { return !x.seen; }).sort(function (a, b) { return b.t - a.t; });
    var s = all.filter(function (x) { return x.seen; }).sort(function (a, b) { return (b.st || b.t) - (a.st || a.t); });
    want.innerHTML = w.map(row).join('');
    document.getElementById('kanSeen').innerHTML = s.map(row).join('');
    document.getElementById('kanWantN').textContent = w.length ? w.length + T.unit : '';
    document.getElementById('kanSeenN').textContent = s.length ? s.length + T.unit : '';
    document.getElementById('kanWantEmpty').hidden = all.length > 0;
  }

  document.addEventListener('click', function (ev) {
    if (ev.target.closest && ev.target.closest('#kanWeekAll')) addWeek();
  });
  if (want) {
    document.addEventListener('click', function (ev) {
      var del = ev.target.closest && ev.target.closest('.kl-ddel');
      if (del) { delete db.dirs[del.closest('li').getAttribute('data-dir')]; save(db); sync(); render(); return; }
      var li = ev.target.closest && ev.target.closest('.kan-list li');
      if (!li) return;
      var k = li.getAttribute('data-k'), it = db.items[k];
      if (!it) return;
      if (ev.target.closest('.kl-seen')) { it.seen = !it.seen; it.st = Date.now(); save(db); render(); badge(); }
      else if (ev.target.closest('.kl-del')) { delete db.items[k]; save(db); render(); badge(); }
    });

    // リンクで書き出す：リストを短い形にして、URL の # のあとに入れる
    function enc(arr) { var s = JSON.stringify(arr); return btoa(unescape(encodeURIComponent(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
    function dec(c) { c = c.replace(/-/g, '+').replace(/_/g, '/'); return JSON.parse(decodeURIComponent(escape(atob(c)))); }
    document.getElementById('kanExport').addEventListener('click', function () {
      var arr = Object.keys(db.items).map(function (k) { var x = db.items[k]; return [x.d, x.y, x.ja, x.en, x.dja, x.den, x.seen ? 1 : 0]; });
      // 直接入れた監督は、先頭を '*' にして足す
      Object.keys(db.dirs).forEach(function (d) { arr.push(['*', d, db.dirs[d].ja, db.dirs[d].en]); });
      var url = location.href.split('#')[0] + '#l=' + enc(arr);
      var msg = document.getElementById('kanExportMsg');
      function fail() { msg.textContent = T.copyFail + url; }
      if (navigator.clipboard) navigator.clipboard.writeText(url).then(function () { msg.textContent = T.copied; }, fail); else fail();
    });

    // 送られてきたリンク（#l=...）を開いたとき：取りこむかどうか聞く
    var m = location.hash.match(/^#l=([A-Za-z0-9_-]+)$/);
    if (m) {
      try {
        var list = dec(m[1]), box = document.getElementById('kanImport');
        var nd = list.filter(function (r) { return r[0] === '*'; }).length;
        box.innerHTML = esc([list.length - nd ? T.imp(list.length - nd) : '', nd ? T.impDirs(nd) : ''].join(' ').trim()) + ' <button type="button" class="kan-btn" id="kanImportBtn">' + T.impBtn + '</button>';
        box.hidden = false;
        document.getElementById('kanImportBtn').addEventListener('click', function () {
          var n = 0, m = 0;
          list.forEach(function (r) {
            if (r[0] === '*') { if (!db.dirs[r[1]]) { db.dirs[r[1]] = { d: r[1], ja: r[2], en: r[3], t: Date.now() }; m++; } return; }
            var k = r[0] + '~' + r[1] + '~' + String(r[3] || r[2] || '').toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^\p{L}\p{N}]+/gu, '');
            if (!db.items[k]) { db.items[k] = { k: k, d: r[0], y: r[1], ja: r[2], en: r[3], dja: r[4], den: r[5], seen: !!r[6], t: Date.now() }; n++; }
          });
          save(db); keep(); render(); badge();
          box.textContent = [n || !m ? T.impDone(n) : '', m ? T.impDirsDone(m) : ''].join(' ').trim();
          history.replaceState(null, '', location.pathname);
        });
      } catch (e) {}
    }
  }

  // 観たい・観たの開け閉めを覚えておく
  ['kanDirBox', 'kanWantBox', 'kanSeenBox'].forEach(function (id) {
    var el = document.getElementById(id); if (!el) return;
    try { var v = localStorage.getItem('kancho-fold-' + id); if (v != null) el.open = v === '1'; } catch (e) {}
    el.addEventListener('toggle', function () { try { localStorage.setItem('kancho-fold-' + id, el.open ? '1' : '0'); } catch (e) {} });
  });

  sync(); render();
  window.addEventListener('storage', function () { db = load(); sync(); render(); });
})();
