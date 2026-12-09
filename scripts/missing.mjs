// サイトにいない受賞監督を、受賞の多い順に出す。
//   npm run -s missing            すべての映画祭
//   npm run -s missing -- sundance rotterdam   映画祭をしぼる
import { loadData, normKey } from './lib.mjs';
// 載せない監督の名簿（data/excluded.yaml）にいる人は、候補に出さない

const only = process.argv.slice(2);
const d = loadData();
const known = new Set([...d.directors.map((x) => normKey(x.name.en)), ...d.excluded.map((p) => normKey(p.en))]);
const miss = new Map();
for (const f of d.festivals) {
  if (!f._history || (only.length && !only.includes(f.id))) continue;
  for (const r of f._history) {
    for (const name of r.by.split(/\s*;\s*/)) {
      if (known.has(normKey(name))) continue;
      const m = miss.get(name) ?? { n: 0, wins: [] };
      m.n++;
      m.wins.push(`${f.id} ${r.year}『${r.film}』`);
      miss.set(name, m);
    }
  }
}
const rows = [...miss].sort((a, b) => b[1].n - a[1].n || a[0].localeCompare(b[0]));
for (const [name, m] of rows) console.log(`${m.n}  ${name}  — ${m.wins.join(', ')}`);
console.error(`\nサイトにいない受賞監督：${rows.length} 人`);
