// データの検証。CI でも使う。問題があれば終了コード 1。
import { pathToFileURL } from 'node:url';
import { loadData, charCount, LINE_MAX, excludedMatcher } from './lib.mjs';

export function validate(data = loadData()) {
  const errors = [];
  const isExcluded = excludedMatcher(data.excluded);
  const ids = new Set();
  const ID = /^[a-z0-9]+(-[a-z0-9]+)*$/;
  const checkLine = (line, where) => {
    if (line == null) return;
    if (typeof line !== 'string' || !line.trim()) errors.push(`${where}: line は文字列か null`);
    else if (charCount(line) > LINE_MAX) errors.push(`${where}: ひとことが ${charCount(line)} 字（上限 ${LINE_MAX} 字）「${line}」`);
  };
  const genres = new Set(['action', 'horror', 'drama', 'history', 'war', 'epic', 'crime', 'thriller', 'mystery', 'comedy', 'satire', 'romance', 'fantasy', 'social', 'scifi']);
  const settings = new Set(Object.keys(data.tags?.settings || {}));
  const artisticIdentities = new Set(Object.keys(data.tags?.identities || {}));
  const checkTags = (tags, key, where) => {
    if (tags == null) return [];
    if (!Array.isArray(tags)) {
      errors.push(`${where}: ${key} は複数選択用の配列にする`);
      return [];
    }
    if (tags.length > 5) errors.push(`${where}: ${key} は最大5個（現在 ${tags.length} 個）`);
    if (new Set(tags).size !== tags.length) errors.push(`${where}: ${key} に同じタグが重複`);
    return tags;
  };

  // 作曲家と制作会社のタグ：配列で、重複なく、上限まで
  const checkMax = (tags, key, max, where) => {
    if (tags == null) return [];
    if (!Array.isArray(tags)) {
      errors.push(`${where}: ${key} は配列にする`);
      return [];
    }
    if (tags.length > max) errors.push(`${where}: ${key} は最大${max}個（現在 ${tags.length} 個）`);
    if (new Set(tags).size !== tags.length) errors.push(`${where}: ${key} に同じタグが重複`);
    return tags;
  };

  const allIds = new Set(data.directors.map((x) => x.id));
  for (const d of data.directors) {
    const where = `${d._file} / ${d.id ?? '(id なし)'}`;
    if (!d.id || !ID.test(d.id)) errors.push(`${where}: id は小文字英数字とハイフン（例: ozu-yasujiro）`);
    if (ids.has(d.id)) errors.push(`${where}: id が重複`);
    ids.add(d.id);
    if (!d.name?.ja || !d.name?.en) errors.push(`${where}: name.ja と name.en は必須`);
    const ng = isExcluded(d);
    if (ng) errors.push(`${where}: 「${d.name?.en || d.id}」は載せない監督の名簿にいる（${ng.why || '理由なし'}）。決まりは data/excluded.yaml の頭に`);
    if (d.wikidata != null && !/^Q\d+$/.test(d.wikidata)) errors.push(`${where}: wikidata は Q で始まるID か null`);
    if (!d._country) errors.push(`${where}: country「${d.country ?? ''}」が data/codes.yaml の countries にない（JP、US など2文字の国コード）`);
    if (!d._region) errors.push(`${where}: region「${d.region ?? ''}」が data/codes.yaml の regions にない（${Object.keys(data.codes?.regions || {}).join(' / ')}）`);
    if (d.partial != null && typeof d.partial !== 'boolean') errors.push(`${where}: partial は true / false`);
    if (d.status != null && d.status !== 'unverified') errors.push(`${where}: status は unverified か、書かない（照合済み）`);
    if (d.status == null && d.role !== 'critic' && !(d.films || []).length) errors.push(`${where}: 照合済みの監督には films が必要（照合前なら status: unverified）`);
    for (const genre of checkTags(d.genres, 'genres', where)) if (!genres.has(genre)) errors.push(`${where}: 未対応のgenre「${genre}」（GENRESの定義にある値を使う）`);
    for (const theme of checkTags(d.themes, 'themes', where)) if (!data.tags?.themes?.[theme]) errors.push(`${where}: 未対応のtheme「${theme}」（data/tags.yaml の themes）`);
    for (const form of checkTags(d.forms, 'forms', where)) if (!data.tags?.forms?.[form]) errors.push(`${where}: 未対応のform「${form}」（data/tags.yaml の forms）`);
    for (const setting of checkTags(d.settings, 'settings', where)) if (!settings.has(setting)) errors.push(`${where}: 未対応のsetting「${setting}」`);
    for (const identity of checkTags(d.artistic_identities, 'artistic_identities', where)) if (!artisticIdentities.has(identity)) errors.push(`${where}: 未対応のartistic_identity「${identity}」`);
    for (const c of checkMax(d.composers, 'composers', 2, where)) if (!data.tags?.composers?.[c]) errors.push(`${where}: 未対応のcomposer「${c}」（data/tags.yaml の composers）`);
    for (const st of checkMax(d.studios, 'studios', 3, where)) if (!data.studios?.[st]) errors.push(`${where}: 未対応のstudio「${st}」（data/studios.yaml）`);
    checkLine(d.line, where);
    if (d.line_en != null && (typeof d.line_en !== 'string' || !d.line_en.trim())) errors.push(`${where}: line_en は文字列か省略`);
    if (d.story != null) {
      if (!Array.isArray(d.story) || !d.story.length) errors.push(`${where}: story は {heading, body} の配列か省略`);
      for (const [i, s] of (Array.isArray(d.story) ? d.story : []).entries()) { for (const k of ['heading', 'body']) if (!s?.[k]?.ja?.trim() || !s?.[k]?.en?.trim()) errors.push(`${where} / story[${i}]: ${k}.ja と ${k}.en は必須`); if (!/^https:\/\//.test(s?.source || '')) errors.push(`${where} / story[${i}]: 出典 source（https の URL）が必須`); }
    }
    for (const [i, f] of (d.films || []).entries()) {
      const fw = `${where} / films[${i}]`;
      if (!Number.isInteger(f.year)) errors.push(`${fw}: year は整数`);
      if (!f.title?.ja) errors.push(`${fw}: title.ja は必須`);
      checkLine(f.line, `${fw} (${f.title?.ja})`);
      if (f.places != null) {
        if (!Array.isArray(f.places) || !f.places.length || f.places.length > 3) errors.push(`${fw}: places は都市 id の配列（1〜3個）`);
        for (const id of Array.isArray(f.places) ? f.places : []) if (!data.places?.cities?.[id]) errors.push(`${fw}: 未対応のplace「${id}」（data/places.yaml）`);
      }
      if (f.exec != null) {
        if (!Array.isArray(f.exec) || !f.exec.length) errors.push(`${fw}: exec は監督 id の配列`);
        for (const id of Array.isArray(f.exec) ? f.exec : []) {
          if (!allIds.has(id)) errors.push(`${fw}: exec の ${id} は data/directors/ にいない`);
          else if (id === d.id) errors.push(`${fw}: exec に自分自身は書かない`);
        }
        if (!/^https:\/\//.test(f.exec_source || '')) errors.push(`${fw}: exec には出典 exec_source（https の URL）が必須`);
      } else if (f.exec_source != null) errors.push(`${fw}: exec_source だけがある（exec が必要）`);
    }
    for (const f of d.films || []) if (f.fresh != null && !/^\d{4}-\d{2}-\d{2}$/.test(String(f.fresh))) errors.push(`${where}: fresh は YYYY-MM-DD（${f.fresh}）`);
    const representativeCount = (d.films || []).filter((f) => f.representative).length;
    if (representativeCount > 3) errors.push(`${where}: representative は最大3本（現在 ${representativeCount} 本）`);
  }

  // 都市（data/places.yaml）：名前は日英、国と地域は data/codes.yaml
  for (const [id, p] of Object.entries(data.places?.cities || {})) {
    if (!p.ja || !p.en) errors.push(`places/${id}: ja と en は必須`);
    if (!data.codes.countries?.[p.country]) errors.push(`places/${id}: 国「${p.country}」は data/codes.yaml にない`);
    if (![p.lon, p.lat].every(Number.isFinite) || Math.abs(p.lon) > 180 || Math.abs(p.lat) > 90) errors.push(`places/${id}: lon（-180〜180）と lat（-90〜90）は数字で必須`);
    if (!data.codes.regions?.[p.region]) errors.push(`places/${id}: 地域「${p.region}」は data/codes.yaml にない`);
    if (!p.tag?.ja || !p.tag?.en) errors.push(`places/${id}: tag（街を表す短い言葉）は ja と en の両方が必須`);
    else if ([...p.tag.ja].length > 20) errors.push(`places/${id}: tag.ja は20字まで（短く）`);
  }

  for (const [code, b] of Object.entries(data.places?.maps || {})) {
    if (!data.codes.countries?.[code]) errors.push(`places/maps/${code}: 国「${code}」は data/codes.yaml にない`);
    if (!Array.isArray(b) || b.length !== 4 || !b.every(Number.isFinite) || !(b[0] < b[1]) || !(b[2] > b[3])) errors.push(`places/maps/${code}: [西, 東, 北, 南] の数字4つ（西<東、北>南）`);
  }

  // 棚：ファイル名と id が同じ、名前と説明は日英、並べる監督は実在、理由は日本語25字以内
  const shelfIds = new Set();
  for (const s of data.shelves || []) {
    const where = `shelves/${s._file}`;
    if (s._file.replace(/\.ya?ml$/, '') !== s.id) errors.push(`${where}: id はファイル名と同じにする`);
    if (shelfIds.has(s.id)) errors.push(`${where}: 棚の id が重複`);
    shelfIds.add(s.id);
    if (!s.name?.ja || !s.name?.en) errors.push(`${where}: name.ja と name.en は必須`);
    if (!s.about?.ja || !s.about?.en) errors.push(`${where}: about.ja と about.en は必須`);
    if (s.cut != null && !['mood', 'question', 'debut', 'breakout', 'one', 'next', 'last', 'adapt', 'travel', 'style', 'sound'].includes(s.cut)) errors.push(`${where}: cut（切り口）は mood・question・debut・breakout・one・next・last・adapt・travel・style・sound のどれか（書かなければ mood）`);
    if (s.places != null) {
      if (!Array.isArray(s.places) || !s.places.length) errors.push(`${where}: places は舞台のページ（国コードの小文字か地域コード）の配列`);
      for (const p of Array.isArray(s.places) ? s.places : []) {
        const cities = Object.values(data.places?.cities || {});
        const isRegion = !!data.codes.regions?.[p], isCountry = !!data.codes.countries?.[String(p).toUpperCase()];
        if (!isRegion && !isCountry) errors.push(`${where}: places「${p}」は国コード（小文字）でも地域コードでもない`);
        else if (!(isRegion ? cities.some((c) => c.region === p) : cities.some((c) => c.country === String(p).toUpperCase()))) errors.push(`${where}: places「${p}」の舞台のページがない（data/places.yaml に都市がない）`);
      }
    }
    if (!Array.isArray(s.directors) || !s.directors.length) errors.push(`${where}: directors が空`);
    const seenHere = new Set();
    for (const [i, x] of (s.directors || []).entries()) {
      if (!ids.has(x.id)) errors.push(`${where} / directors[${i}]: 監督「${x.id}」が data/directors にいない`);
      if (seenHere.has(x.id)) errors.push(`${where}: 「${x.id}」が2回入っている`);
      seenHere.add(x.id);
      if (!x.why?.ja || !x.why?.en) errors.push(`${where} / ${x.id}: why.ja と why.en は必須`);
      if (!Array.isArray(x.films) || !x.films.length) errors.push(`${where} / ${x.id}: films（この棚に合う作品）を1本以上`);
      for (const f of x.films || []) if (!Number.isInteger(f.year) || !f.ja || !f.en) errors.push(`${where} / ${x.id}: films は { year, ja, en }`);
      else checkLine(x.why.ja, `${where} / ${x.id} の理由`);
    }
  }

  const pairs = new Set();
  for (const e of data.influences) {
    const where = `influences/${e._file}[${e._i}] ${e.from} → ${e.to}`;
    if (e._file.replace(/\.ya?ml$/, '') !== e.to) errors.push(`${where}: このファイルには to が ${e._file.replace(/\.ya?ml$/, '')} の線だけを書く（to が ${e.to} の線は influences/${e.to}.yaml へ）`);
    if (!ids.has(e.from)) errors.push(`${where}: from の監督が data/directors にいない`);
    if (!ids.has(e.to)) errors.push(`${where}: to の監督が data/directors にいない`);
    if (e.from === e.to) errors.push(`${where}: 自分自身への線`);
    if (pairs.has(`${e.from}>${e.to}`)) errors.push(`${where}: 同じ線が重複`);
    pairs.add(`${e.from}>${e.to}`);
    if (!e.source?.name) errors.push(`${where}: source.name は必須（出典のない線は載せない）`);
    if (e.source?.url && !/^https:\/\//.test(e.source.url)) errors.push(`${where}: source.url は https://`);
    if (!e.what?.ja || !e.what?.en) errors.push(`${where}: what.ja と what.en は必須`);
    if (e.kind != null && !['mentor', 'work', 'homage', 'crew'].includes(e.kind)) errors.push(`${where}: kind は mentor（師弟：教わった・助監督についた）／work（協働：製作・脚本・出演・機材）／homage（リメイク・引用）／crew（同じ撮影監督・脚本家などでつながる）。影響だけの線は書かない`);
    if (e.mutual != null && (e.mutual !== true || !['work', 'crew'].includes(e.kind))) errors.push(`${where}: mutual は kind: work か crew の線にだけ true で付ける（脚本・原案・共同監督、同じスタッフなど、向きのない線）`);
    if (e.kind === 'crew' && (!e.through?.ja || !e.through?.en)) errors.push(`${where}: kind: crew は through（つないでいる人。ja と en）が必須`);
    if (e.kind !== 'crew' && e.through != null) errors.push(`${where}: through は kind: crew の線だけ`);
    if (e.carried != null && (!e.carried.ja || !e.carried.en)) errors.push(`${where}: carried（何が受け継がれたか）は ja と en の両方を書く。出典は source が支える`);
    if (e.carried?.source && (!e.carried.source.name || !/^https:\/\//.test(e.carried.source.url || ''))) errors.push(`${where}: carried.source は name と https の url（線の source と別の資料に基づくときだけ）`);
    if (e.carried && (e.carried.ja.length > 200 || e.carried.en.length > 400)) errors.push(`${where}: carried は読みもの（日本語200字・英語400字まで）`);
    for (const v of e.vias) {
      if (!v?.ja || !v?.en) errors.push(`${where}: via は { ja, en }（配列なら各要素に。year と side: from|to は任意）`);
      else if ((v.year != null && !Number.isInteger(v.year)) || (v.side != null && !['from', 'to'].includes(v.side))) errors.push(`${where}: via の year は整数、side は from か to`);
    }
    if (e.vias.length > 4) errors.push(`${where}: via は4本まで（「この線をたどる」は1晩分）`);
    checkLine(e.line, where);
  }

  // 影響の線を探して見つからなかった記録：監督は実在、日付あり、すでに線がある監督は消す
  const hasLine = new Set(data.influences.map((e) => e.to));
  const seenSearched = new Set();
  // 線を読みものにした記録：to は実在、重複なし、date あり。done の線は実在して carried か via を持ち、open の線は実在して carried がない
  const seenEnriched = new Set();
  for (const [i, r] of (data.enriched || []).entries()) {
    const where = `data/influence-enriched.yaml[${i}] ${r.to}`;
    if (!ids.has(r.to)) errors.push(`${where}: 監督が data/directors にいない`);
    if (seenEnriched.has(r.to)) errors.push(`${where}: 同じ監督が重複（1人1件にまとめる）`);
    seenEnriched.add(r.to);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(r.date ?? ''))) errors.push(`${where}: date は YYYY-MM-DD`);
    const lineOf = (from) => data.influences.find((e) => e.to === r.to && e.from === from);
    for (const f of r.done || []) {
      const e = lineOf(f);
      if (!e) errors.push(`${where}: done の ${f} → ${r.to} の線がない`);
      else if (!e.carried && !e.vias.length) errors.push(`${where}: done の ${f} に carried も via もない`);
    }
    for (const o of r.open || []) {
      const e = lineOf(o?.from);
      if (!e) errors.push(`${where}: open の ${o?.from} → ${r.to} の線がない`);
      else if (e.carried) errors.push(`${where}: open の ${o.from} はすでに carried がある。open から外す`);
      if (!o?.note) errors.push(`${where}: open の ${o?.from} に note（理由）が必要`);
    }
  }

  for (const [i, s] of (data.searched || []).entries()) {
    const where = `data/influence-searched.yaml[${i}] ${s.to}`;
    if (!ids.has(s.to)) errors.push(`${where}: 監督が data/directors にいない`);
    if (seenSearched.has(s.to)) errors.push(`${where}: 同じ監督が重複`);
    seenSearched.add(s.to);
    if (hasLine.has(s.to)) errors.push(`${where}: すでに影響の線がある。記録から消す`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(s.date ?? ''))) errors.push(`${where}: date は YYYY-MM-DD`);
    if (!Array.isArray(s.tried) || !s.tried.length) errors.push(`${where}: tried（試した検索の観点）が空`);
  }

  // 仲間：id は重ならない、members は監督帳にいる監督だけ、色と出典がある
  const dirIds = new Set(data.directors.map((d) => d.id));
  const seenMov = new Set();
  for (const m of data.movements || []) {
    const where = `movements.yaml ${m.id}`;
    if (!m.id || seenMov.has(m.id)) errors.push(`${where}: id がないか重なっている`);
    seenMov.add(m.id);
    if (!m.name?.ja || !m.name?.en) errors.push(`${where}: name に ja と en がいる`);
    if (!/^#[0-9A-Fa-f]{6}$/.test(m.color || '')) errors.push(`${where}: color は #RRGGBB`);
    if (!m.source?.url) errors.push(`${where}: source.url がない`);
    if (!m.history?.ja || !m.history?.en) errors.push(`${where}: history に ja と en がいる`);
    if (!Array.isArray(m.members) || m.members.length < 2) errors.push(`${where}: members は2人以上`);
    for (const id of m.members || []) if (!dirIds.has(id)) errors.push(`${where}: ${id} は監督帳にいない`);
    for (const [key, vocab] of [['artistic_identities', 'identities'], ['settings', 'settings']]) {
      const tags = m[key];
      if (!Array.isArray(tags) || tags.length < 1 || tags.length > 4) errors.push(`${where}: ${key} は1〜4個`);
      for (const id of tags || []) if (!data.tags?.[vocab]?.[id]) errors.push(`${where}: ${key}「${id}」が data/tags.yaml にない`);
    }
    if (m.first && (!(m.members || []).includes(m.first.director) || !Number.isInteger(m.first.year) || !m.first.ja || !m.first.en)) errors.push(`${where}: first は members の監督・年・ja・en がいる`);
  }
  // 最高賞の受賞
  const fests = new Set((data.festivals || []).map((f) => f.id));
  for (const [i, a] of (data.awards || []).entries()) {
    const where = `data/awards.yaml[${i}]`;
    if (!fests.has(a.festival)) errors.push(`${where}: festival「${a.festival}」が data/festivals.yaml にない`);
    if (!Number.isInteger(a.year)) errors.push(`${where}: year は整数`);
    if (!(a.directors || []).length) errors.push(`${where}: directors は必須`);
    for (const id of a.directors || []) if (!ids.has(id)) errors.push(`${where}: 監督「${id}」がいない`);
    if (!a.film?.ja || !a.film?.en) errors.push(`${where}: film.ja と film.en は必須`);
  }
  // クイズの監督（data/quiz.yaml）：いない監督・重複・easy が少なすぎないか
  for (const key of ['easy', 'pool']) {
    const list = (key === 'easy' ? data.quiz?.easy : data.quiz?.pool) || [];
    if (new Set(list).size !== list.length && key === 'easy') errors.push('data/quiz.yaml: easy に同じ監督が重複');
    for (const id of list) if (!ids.has(id)) errors.push(`data/quiz.yaml / ${key}: 監督「${id}」がいない`);
  }
  if (data.quiz && data.quiz.easy.length < 20) errors.push(`data/quiz.yaml: easy は20人以上（現在 ${data.quiz.easy.length} 人）`);
  // 作曲家の語彙（data/tags.yaml の composers）：id の形と日英のラベル
  for (const [cid, c] of Object.entries(data.tags?.composers || {})) {
    const where = `data/tags.yaml / composers / ${cid}`;
    if (!ID.test(cid)) errors.push(`${where}: id は小文字英数字とハイフン（例: john-williams）`);
    if (!c?.ja || !c?.en) errors.push(`${where}: ja と en は必須`);
  }
  // 制作会社（data/studios.yaml）：名前は日英、設立年、国、分類、特徴、出典、代表作（サイトにいる監督の作品）
  const STUDIO_KINDS = ['major', 'indie', 'mid', 'streamer', 'animation'];
  const directorById = new Map(data.directors.map((d) => [d.id, d]));
  for (const [sid, s] of Object.entries(data.studios || {})) {
    const where = `data/studios.yaml / ${sid}`;
    if (!ID.test(sid)) errors.push(`${where}: id は小文字英数字とハイフン（例: plan-b）`);
    if (!s?.name?.ja || !s?.name?.en) errors.push(`${where}: name.ja と name.en は必須`);
    if (!Number.isInteger(s?.founded)) errors.push(`${where}: founded（設立年）は整数`);
    if (!data.codes?.countries?.[s?.country]) errors.push(`${where}: country「${s?.country ?? ''}」が data/codes.yaml の countries にない`);
    if (!STUDIO_KINDS.includes(s?.kind)) errors.push(`${where}: kind は ${STUDIO_KINDS.join(' / ')}`);
    if (!s?.character?.ja || !s?.character?.en) errors.push(`${where}: character（特徴）は ja と en の両方を書く`);
    if (s?.color != null && !/^#[0-9a-fA-F]{6}$/.test(s.color)) errors.push(`${where}: color は #rrggbb の形（薄く敷く色。純白・真っ黒は避ける）`);
    if (!s?.source?.name) errors.push(`${where}: 出典（source.name）が必要`);
    if (!/^https:\/\//.test(s?.source?.url || '')) errors.push(`${where}: source.url は https:// で始める`);
  }
  // 歴代の最高賞（data/winners/<映画祭の id>.yaml）：年・題名・監督の3つがそろっている
  for (const f of data.festivals || []) {
    for (const [i, h] of (f._history || []).entries()) {
      const where = `data/winners/${f.id}.yaml[${i}]`;
      if (!Number.isInteger(h.year)) errors.push(`${where}: year は整数`);
      if (!h.film || !h.by) errors.push(`${where}: film と by は必須`);
      if (h.special != null && (!h.special.ja || !h.special.en)) errors.push(`${where}: special（特別賞の名前）は ja と en の両方を書く`);
    }
  }
  return errors;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const errors = validate();
  if (errors.length) {
    console.error(`✗ ${errors.length} 件の問題:\n` + errors.map((e) => `  - ${e}`).join('\n'));
    process.exit(1);
  }
  const { directors, influences } = loadData();
  console.log(`✓ OK — 監督 ${directors.length} 人、影響の線 ${influences.length} 本`);
}
