// 棚：チップや棚の名前のリンク（#<id>）で飛んだとき、その切り口と棚を開く。
(function () {
  'use strict';
  function openHash() {
    var el = location.hash && document.getElementById(decodeURIComponent(location.hash.slice(1)));
    if (!el) return;
    // 自分と、包んでいる切り口（details）を全部開く
    for (var n = el; n; n = n.parentElement) if (n.tagName === 'DETAILS') { n.open = true; n.hidden = false; }
    el.scrollIntoView();
  }
  window.addEventListener('hashchange', openHash);
  // 同じチップをもう一度押したときも開く
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href^="#"]');
    if (a && a.getAttribute('href') === location.hash) setTimeout(openHash, 0);
  });
  openHash();
})();

// 今夜の一本：2つの問い（切り口 → 棚）に答えると、作品が1本出る（直前と同じものは避ける）
(function () {
  'use strict';
  var box = document.querySelector('.tonight');
  if (!box) return;
  var pool = JSON.parse(box.getAttribute('data-pool')), T = JSON.parse(box.getAttribute('data-t'));
  var head = document.querySelector('.tonight-head'), qBox = box.querySelector('.tonight-q'), out = box.querySelector('.tonight-out'), ctl = box.querySelector('.tonight-ctl');
  var cut = null, shelf = null, last = null, ready = false; // ready：最初の表示では動かさない
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; }
  function btn(label, cls, fn) { var b = el('button', cls, label); b.type = 'button'; b.addEventListener('click', fn); return b; }
  // 次の問いや結果に替わると、ページの高さが変わって下へ流される。問いの上端が画面から外れていたら戻す
  function toTop() {
    // 見出し（.shelves-top）は上に貼りつくので、その下端より下に出す（隠れないように）
    var hd = document.querySelector('.shelves-top'), stuck = hd && getComputedStyle(hd).position === 'sticky' ? hd.offsetHeight : 0;
    var r = box.getBoundingClientRect();
    if (r.top >= stuck && r.top <= stuck + window.innerHeight * 0.4) return;
    var calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: window.pageYOffset + r.top - stuck - 24, behavior: calm ? 'auto' : 'smooth' });
  }
  function ask(step, text, options) {
    head.textContent = ''; qBox.textContent = ''; out.textContent = ''; ctl.hidden = true;
    var dots = el('p', 'tonight-step'); [1, 2].forEach(function (n) { dots.appendChild(el('i', n === step ? 'on' : '')); });
    head.appendChild(dots);
    head.appendChild(el('p', 'tonight-ask', text));
    var row = el('div', 'tq-index');
    options.forEach(function (o, i) {
      var b = btn('', 'tq-item', o.fn);
      b.appendChild(el('span', 'tq-no', (i < 9 ? '0' : '') + (i + 1)));
      b.appendChild(el('span', 'tq-name', o.label));
      b.appendChild(el('span', 'tq-ar'));
      if (o.sub) b.appendChild(el('span', 'tq-sub', o.sub));
      row.appendChild(b);
    });
    qBox.appendChild(row);
    if (ready) toTop();
  }
  // 下の棚は隠しておく。「棚をぜんぶ見る」を押したときだけ現れる（#付きで開いたときは隠さない）
  var cutEls = [].slice.call(document.querySelectorAll('details.cut'));
  if (!location.hash) cutEls.forEach(function (d) { d.hidden = true; });
  function q1() {
    cut = shelf = null;
    ask(1, T.q1, pool.map(function (c) { return { label: c.by, sub: c.lead, fn: function () { cut = c; q2(); } }; }));
  }
  function q2() {
    ask(2, cut.q, cut.shelves.map(function (s) { return { label: s.name, sub: s.about, fn: function () { shelf = s; draw(); } }; }));
  }
  function draw() {
    var all = shelf.picks, r;
    do { r = all[Math.floor(Math.random() * all.length)]; } while (all.length > 1 && r === last);
    last = r;
    head.textContent = ''; qBox.textContent = ''; out.textContent = '';
    if (shelf.about) out.appendChild(el('p', 'tonight-about', shelf.about));
    out.appendChild(el('p', 'tonight-film', r.t));
    out.appendChild(el('p', 'tonight-year', r.y));
    var who;
    if (r.href) { who = el('a', null, r.d); who.href = r.href; } else who = el('span', null, r.d);
    var line = el('p', 'tonight-dir'); line.appendChild(who); out.appendChild(line);
    if (r.why) out.appendChild(el('p', 'tonight-why', r.why));
    out.appendChild(el('p', 'tonight-from', T.from.replace('{n}', shelf.name)));
    ctl.textContent = '';
    ctl.appendChild(btn('↻ ' + T.again, 'tonight-again', draw));
    ctl.appendChild(btn('← ' + T.restart, 'tonight-link tonight-restart', q1));
    ctl.hidden = false;
    toTop();
  }
  var all = box.querySelector('.tonight-all');
  all.querySelector('button').addEventListener('click', function () { cutEls.forEach(function (d) { d.hidden = false; }); all.hidden = true; cutEls[0].scrollIntoView(); });
  q1();
  ready = true;
})();

// 背景の絵は、見出し（.shelves-top）の下、選択肢や結果（.tq-index・.tonight-out）に重なるところだけ透けさせる。
// 見出しの高さは問いと結果で変わるので、その境目の位置を CSS の変数に渡す
(function () {
  'use strict';
  var top = document.querySelector('.shelves-top');
  if (!top) return;
  function fade() { top.style.setProperty('--shelf-fade', (top.offsetHeight + 20) + 'px'); } // 絵は見出しの上端より20px上から始まる
  fade();
  window.addEventListener('resize', fade);
  if (window.ResizeObserver) new ResizeObserver(fade).observe(top);
})();
