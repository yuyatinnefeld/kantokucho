// 棚：チップや棚の名前のリンク（#<id>）で飛んだとき、その切り口と棚を開く。
(function () {
  'use strict';
  function openHash() {
    var el = location.hash && document.getElementById(decodeURIComponent(location.hash.slice(1)));
    if (!el) return;
    // 自分と、包んでいる切り口（details）を全部開く
    for (var n = el; n; n = n.parentElement) if (n.tagName === 'DETAILS') n.open = true;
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
