// 全ページで分けあうデータの読みこみ（assets/data/ のファイル。作り方は sites/data/build.mjs）。
//   KDATA.core()      → 監督・線・仲間の土台（全ページで同じオブジェクトを使いまわす）
//   KDATA.tags() → 監督ごとのタグとラベル（比べるページ用）
//   KDATA.detail(ids) → その監督たちの最高賞・作品・線の説明と出典を読み、core の監督と線に書きこむ
//   KDATA.prefetch(id) → core とその監督のファイルを、先に並べて読み始める（結果は待たない）
//   KDATA.films(decs) → 年代（1950, 1960 …）ごとの作品。'all' で全部
// 読んだファイルは覚えておき、2回目からは読まない。
(function () {
  'use strict';
  var me = document.currentScript && document.currentScript.src;
  var BASE = me ? me.replace(/kdata\.js(\?.*)?$/, 'data/') : '/assets/data/';
  var cache = {};
  function get(path) {
    if (!cache[path]) cache[path] = fetch(BASE + path).then(function (r) { if (!r.ok) throw new Error(path); return r.json(); });
    return cache[path];
  }
  var KINDS = [null, 'mentor', 'work', 'homage', 'crew'];
  var core = null;
  function loadCore() {
    if (core) return core;
    core = get('core.json').then(function (j) {
      var C = { directors: [], influences: [], movements: j.m || [], byId: {}, filmYears: j.fy || {}, yearCount: j.yc || {}, edgeOf: {} };
      j.d.forEach(function (x) {
        var c = x[3] && j.c[x[3]], r = x[4] && j.r[x[4]];
        var d = {
          id: x[0], name: { ja: x[1], en: x[2] },
          country: c ? { code: x[3], ja: c[0], en: c[1] } : null,
          region: r ? { code: x[4], ja: r[0], en: r[1] } : null,
          born: x[5], died: x[6], hasPage: x[7] === 1, status: x[8], wikidata: x[9],
          nAwards: x[10], nFilms: x[11], line: x[12] || null, lineEn: x[13] || null, // ひとこと（日本語・英語）
          awards: [], films: null, shelf: [], // detail() で埋まる
        };
        C.directors.push(d); C.byId[d.id] = d;
      });
      j.e.forEach(function (x) {
        var e = { from: x[0], to: x[1], kind: KINDS[x[2]] || null, mutual: x[3] === 1, via: null, what: null, source: null, line: null };
        C.influences.push(e); C.edgeOf[e.from + '>' + e.to] = e;
      });
      return C;
    });
    return core;
  }
  function chunkOf(id) { return /^[a-z]/.test(id) ? id[0] : '_'; }
  var merged = {};
  function detail(ids) {
    if (!Array.isArray(ids)) ids = [ids];
    var ks = {};
    ids.forEach(function (id) { if (id) ks[chunkOf(id)] = true; });
    return loadCore().then(function (C) {
      return Promise.all(Object.keys(ks).map(function (k) {
        return get('d/' + k + '.json').then(function (j) {
          if (merged[k]) return;
          merged[k] = true;
          Object.keys(j.a || {}).forEach(function (id) { if (C.byId[id]) C.byId[id].awards = j.a[id]; });
          Object.keys(j.f || {}).forEach(function (id) { if (C.byId[id]) C.byId[id].films = j.f[id]; });
          Object.keys(j.s || {}).forEach(function (id) { if (C.byId[id]) C.byId[id].shelf = j.s[id]; });
          Object.keys(j.e || {}).forEach(function (key) {
            var e = C.edgeOf[key], v = j.e[key];
            if (e && !e.source) { e.via = v[0]; e.what = v[1]; e.source = v[2]; e.line = v[3]; e.rel = v[4]; e.vias = v[5] || []; e.carried = v[6]; e.through = v[7]; }
          });
        }).catch(function () {}); // その頭文字のファイルがない（線も賞も作品もない）ときは何もしない
      })).then(function () { return C; });
    });
  }
  // 先に読み始めておく（ページを開いた直後に、core と、その監督のファイルを並べて読む）
  function prefetch(id) {
    loadCore();
    if (id) get('d/' + chunkOf(id) + '.json').catch(function () {});
  }
  function films(decs) {
    return loadCore().then(function (C) {
      if (decs === 'all') {
        var s = {};
        Object.keys(C.yearCount).forEach(function (y) { s[Math.floor(y / 10) * 10] = true; });
        decs = Object.keys(s);
      }
      if (!Array.isArray(decs)) decs = [decs];
      return Promise.all(decs.map(function (d) { return get('films/' + d + '.json').catch(function () { return []; }); }))
        .then(function (parts) { return [].concat.apply([], parts); });
    });
  }
  function tags() { return get('tags.json'); }
  window.KDATA = { core: loadCore, prefetch: prefetch, detail: detail, films: films, tags: tags, chunkOf: chunkOf };
})();
