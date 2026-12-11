// 観帳：観たい映画を、このブラウザの中（localStorage）だけに保存する小さなリスト。
// どのページでも読みこむ。＋ボタンの状態を合わせ、メニューの「観帳」に数を出し、観帳のページではリストを描く。
(function () {
  var me = document.currentScript;
  var LANG = (me && me.getAttribute('data-lang')) || 'ja';
  var HOME = (me && me.getAttribute('data-home')) || '/';
  var KEY = 'kancho-v1';
  var T = {
    ja: { add: '観たいに入れる', toSeen: '観たに移す（もう一度押すと外す）', remove: '観帳から外す', seen: '観た', unseen: '観たいに戻す', del: '外す', copied: 'リンクをコピーしました。ほかの端末や、人に送れます。', copyFail: 'このリンクをコピーしてください：', imp: function (n) { return '送られてきたリストに ' + n + ' 本あります。'; }, impBtn: '観帳に取りこむ', impDone: function (n) { return n + ' 本を取りこみました。'; }, unit: '本' },
    en: { add: 'Add to want to watch', toSeen: 'Mark as watched (tap again to remove)', remove: 'Remove from watchlist', seen: 'Watched', unseen: 'Back to want to watch', del: 'Remove', copied: 'Link copied. Open it on another device, or send it to someone.', copyFail: 'Copy this link: ', imp: function (n) { return 'This shared list has ' + n + ' films.'; }, impBtn: 'Add them to my watchlist', impDone: function (n) { return n + ' films added.'; }, unit: '' }
  }[LANG];

  function load() { try { return JSON.parse(localStorage.getItem(KEY)) || { items: {} }; } catch (e) { return { items: {} }; } }
  function save(db) { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) {} }
  var db = load();

  // ブラウザに「勝手に消さないで」と頼む（聞き入れられる保証はない）。Firefox は確認の窓が出るので頼まない
  function keep() {
    if (/Firefox/.test(navigator.userAgent) || !(navigator.storage && navigator.storage.persist)) return;
    navigator.storage.persist().catch(function () {});
  }

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function count() { return Object.keys(db.items).length; }

  // メニューの「観帳」に数を出す
  function badge() {
    document.querySelectorAll('.top nav a:not(.lang)').forEach(function (a) {
      if (!/kancho\/(index\.html)?$/.test(a.getAttribute('href') || '')) return;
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
    b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop');
  });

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
    var ds = {}; Object.keys(db.items).forEach(function (k) { ds[db.items[k].d] = true; });
    var list = Object.keys(ds);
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
      return '<li><a class="kr-name" href="' + HOME + 'lineage/#' + esc(x.a) + '">' + esc(nm) + '</a><span class="kr-line">' + esc(tpl.replace('{name}', nm).replace('{n}', x.n).replace('{all}', list.length)) + '</span><span class="kr-who">' + esc(who.join(LANG === 'ja' ? '、' : ', ')) + '</span></li>';
    }).join('');
  }

  function render() {
    if (!want) return;
    roots();
    var all = Object.keys(db.items).map(function (k) { return db.items[k]; });
    var w = all.filter(function (x) { return !x.seen; }).sort(function (a, b) { return b.t - a.t; });
    var s = all.filter(function (x) { return x.seen; }).sort(function (a, b) { return (b.st || b.t) - (a.st || a.t); });
    want.innerHTML = w.map(row).join('');
    document.getElementById('kanSeen').innerHTML = s.map(row).join('');
    document.getElementById('kanWantN').textContent = w.length ? w.length + T.unit : '';
    document.getElementById('kanSeenN').textContent = s.length ? s.length + T.unit : '';
    document.getElementById('kanWantEmpty').hidden = all.length > 0;
    var ps = document.getElementById('kanPickSec');
    if (ps) { ps.hidden = w.length === 0; if (!w.length) { document.getElementById('kanPickOut').innerHTML = ''; lastPick = null; } }
  }

  // 今日の一本：「観たい」の中から、かわりに一作えらぶ（前と同じものは続けて出さない）
  var lastPick = null;
  function pick() {
    var w = Object.keys(db.items).map(function (k) { return db.items[k]; }).filter(function (x) { return !x.seen; });
    if (!w.length) return;
    var pool = w.length > 1 ? w.filter(function (x) { return x.k !== lastPick; }) : w;
    var it = pool[Math.floor(Math.random() * pool.length)];
    lastPick = it.k;
    var out = document.getElementById('kanPickOut'), btn = document.getElementById('kanPick');
    var sub = LANG === 'ja' ? (it.en && it.en !== it.ja ? it.en : '') : (it.ja && it.ja !== it.en ? it.ja : '');
    out.innerHTML = '<p class="kp-lead">' + esc(out.getAttribute('data-lead')) + '</p>' +
      '<p class="kp-t">' + esc(title(it)) + '</p>' + (sub ? '<p class="kp-o">' + esc(sub) + '</p>' : '') +
      '<p class="kp-d"><a href="' + HOME + 'd/' + esc(it.d) + '/">' + esc(LANG === 'ja' ? it.dja : it.den) + '</a>・<a href="' + HOME + 'year/#' + it.y + '">' + it.y + '</a></p>';
    if (w.length > 1) btn.textContent = btn.getAttribute('data-again');
  }
  var pb = document.getElementById('kanPick');
  if (pb) pb.addEventListener('click', pick);
  if (want) {
    document.addEventListener('click', function (ev) {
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
        box.innerHTML = esc(T.imp(list.length)) + ' <button type="button" class="kan-btn" id="kanImportBtn">' + T.impBtn + '</button>';
        box.hidden = false;
        document.getElementById('kanImportBtn').addEventListener('click', function () {
          var n = 0;
          list.forEach(function (r) {
            var k = r[0] + '~' + r[1] + '~' + String(r[3] || r[2] || '').toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^\p{L}\p{N}]+/gu, '');
            if (!db.items[k]) { db.items[k] = { k: k, d: r[0], y: r[1], ja: r[2], en: r[3], dja: r[4], den: r[5], seen: !!r[6], t: Date.now() }; n++; }
          });
          save(db); keep(); render(); badge();
          box.textContent = T.impDone(n);
          history.replaceState(null, '', location.pathname);
        });
      } catch (e) {}
    }
  }

  // 観たい・観たの開け閉めを覚えておく
  ['kanWantBox', 'kanSeenBox'].forEach(function (id) {
    var el = document.getElementById(id); if (!el) return;
    try { var v = localStorage.getItem('kancho-fold-' + id); if (v != null) el.open = v === '1'; } catch (e) {}
    el.addEventListener('toggle', function () { try { localStorage.setItem('kancho-fold-' + id, el.open ? '1' : '0'); } catch (e) {} });
  });

  sync(); render();
  window.addEventListener('storage', function () { db = load(); sync(); render(); });
})();
