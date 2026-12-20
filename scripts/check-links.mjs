// 出典リンク（data/ の https:// の URL）が開けるかを調べる。月次更新（monthly-update）で使う。
// 使い方: npm run links [-- --only=<部分一致>] [-- --slow]
// 証明書の誤り（「接続はプライベートではありません」になるもの）・期限切れ・名前が引けない・404 を「直す」として報告する。
// 403・429・タイムアウトは、サイトが機械を断っているだけのことが多いので「手で確認」に分ける。
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';

const DATA = new URL('../data/', import.meta.url).pathname;
const args = process.argv.slice(2);
const only = (args.find((a) => a.startsWith('--only=')) || '').slice(7);
const CONC = args.includes('--slow') ? 3 : 12;

function walk(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(dir, e.name)) : e.name.endsWith('.yaml') ? [join(dir, e.name)] : []));
}

const where = new Map(); // url → [file:line]
for (const f of walk(DATA)) {
  readFileSync(f, 'utf8').split('\n').forEach((line, i) => {
    for (const m of line.matchAll(/https?:\/\/[^\s"'<>\]}]+/g)) {
      let u = m[0].replace(/[,.;]+$/, '');
      // 末尾の ) は、URL の中の ( と対になっていないときだけ外す（Wikipedia の「Close-Up_(1990_film)」を切らない）
      while (u.endsWith(')') && (u.match(/\)/g) || []).length > (u.match(/\(/g) || []).length) u = u.slice(0, -1);
      if (only && !u.includes(only)) continue;
      if (!where.has(u)) where.set(u, []);
      where.get(u).push(`${relative(DATA, f)}:${i + 1}`);
    }
  });
}

const CERT = /CERT|TLS|SSL|ALTNAME|SELF_SIGNED|UNABLE_TO_VERIFY|EPROTO/i;
async function check(url) {
  if (url.startsWith('http://')) return { kind: 'fix', why: 'http:// のまま（https にできるか確かめる）' };
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 20000);
  try {
    const res = await fetch(url, { redirect: 'follow', signal: ctl.signal, headers: { 'user-agent': 'Mozilla/5.0 (kantokucho link check)' } });
    if (res.status === 404 || res.status === 410) return { kind: 'fix', why: `${res.status}（ページがない）` };
    if (res.status >= 400) return { kind: 'manual', why: `${res.status}（機械を断っている可能性）` };
    return { kind: 'ok' };
  } catch (e) {
    const code = e.cause?.code || e.cause?.message || e.name;
    if (e.name === 'AbortError') return { kind: 'manual', why: 'タイムアウト' };
    if (CERT.test(String(code))) return { kind: 'fix', why: `証明書の誤り（${code}）。ブラウザで「接続はプライベートではありません」になる` };
    if (/ENOTFOUND|EAI_AGAIN/.test(String(code))) return { kind: 'fix', why: `ドメインが引けない（${code}）` };
    return { kind: 'manual', why: String(code) };
  } finally {
    clearTimeout(timer);
  }
}

const urls = [...where.keys()];
const result = new Map();
let next = 0;
await Promise.all(Array.from({ length: CONC }, async () => {
  while (next < urls.length) {
    const u = urls[next++];
    result.set(u, await check(u));
  }
}));

const group = (k) => urls.filter((u) => result.get(u).kind === k);
for (const [k, title] of [['fix', '直す'], ['manual', '手で確認']]) {
  const list = group(k);
  if (!list.length) continue;
  console.log(`\n## ${title}（${list.length}）`);
  for (const u of list) console.log(`- ${u}\n    ${result.get(u).why}\n    ${where.get(u).slice(0, 3).join(', ')}`);
}
console.log(`\n調べた URL ${urls.length} 本：OK ${group('ok').length} / 直す ${group('fix').length} / 手で確認 ${group('manual').length}`);
process.exitCode = group('fix').length ? 1 : 0;
