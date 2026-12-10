// 台詞で当てる（トップの枠）。台詞は data/quotes.yaml。原語を見せて、ヒント（訳 → 公開年）、答えの順に開く。
import { T, pick } from '../i18n.mjs';
import { embedJson } from '../common.mjs';

export function quoteSection(data, lang) {
  const t = T[lang].quoteUi;
  const ids = new Set(data.directors.map((d) => d.id));
  const items = (data.quotes || []).map((q) => ({
    q: q.quote, l: q.lang,
    tr: q.lang === lang ? '' : q[lang] || '',
    y: q.year, film: pick(q.film, lang), d: pick(q.director, lang),
    href: ids.has(q.director.id) ? `d/${q.director.id}/` : '',
    end: !!q.ending,
  }));
  if (!items.length) return { html: '', tail: '' };
  const html = `<section class="meet quote" id="quote" aria-labelledby="quoteLabel" hidden>
  <h2 class="meet-label" id="quoteLabel">${t.label}</h2>
  <p class="meet-line" id="quoteLine" aria-live="polite"></p>
  <div class="quote-hint" id="quoteHint" aria-live="polite"></div>
  <div class="meet-answer" id="quoteAnswer" aria-live="polite" hidden><b id="quoteName"></b><span id="quoteFilm"></span></div>
  <div class="meet-act"><button type="button" class="meet-btn main" id="quoteReveal">${t.reveal}</button><a class="meet-btn main" id="quoteGo" hidden>${t.go}</a><button type="button" class="meet-btn" id="quoteMore">${t.hint}</button><button type="button" class="meet-btn" id="quoteNext">${t.next}</button></div>
</section>`;
  const tail = `<script>
(function () {
  var items = ${embedJson(items)}, ending = ${embedJson(t.ending)};
  var el = function (id) { return document.getElementById(id); };
  // 開くたびに順番を混ぜる
  for (var n = items.length - 1; n > 0; n--) { var j = Math.floor(Math.random() * (n + 1)), x = items[n]; items[n] = items[j]; items[j] = x; }
  var i = 0, step = 0, answered = false;
  function hints() { var q = items[i]; return [q.tr, String(q.y)].filter(Boolean); }
  function show() {
    var q = items[i], list = hints().slice(0, step);
    el('quoteHint').textContent = '';
    list.concat(answered && q.end ? [ending] : []).forEach(function (s) {
      var p = document.createElement('p'); p.textContent = s; el('quoteHint').appendChild(p);
    });
    el('quoteAnswer').hidden = !answered;
    el('quoteReveal').hidden = answered;
    el('quoteGo').hidden = !answered || !q.href;
    el('quoteMore').hidden = answered || step >= hints().length;
  }
  function deal() {
    var q = items[i];
    step = 0; answered = false;
    el('quoteLine').textContent = q.q; el('quoteLine').lang = q.l;
    el('quoteName').textContent = q.d;
    el('quoteFilm').textContent = q.film + ' · ' + q.y;
    if (q.href) el('quoteGo').href = q.href;
    show();
  }
  el('quoteMore').addEventListener('click', function () { step++; show(); });
  el('quoteReveal').addEventListener('click', function () { answered = true; show(); });
  el('quoteNext').addEventListener('click', function () { i = (i + 1) % items.length; deal(); });
  el('quote').hidden = false;
  deal();
})();
</script>`;
  return { html, tail };
}
