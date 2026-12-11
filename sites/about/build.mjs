// このサイトについて。/<lang>/about/。文言は sites/i18n.mjs の aboutPage。
import { layout, SITE } from '../layout.mjs';
import { T, LANGS } from '../i18n.mjs';
import { writePage } from '../common.mjs';

const ROOT = '../../';

// 本文。tag は小見出しの段（About ページは h2、トップは節の見出しの下なので h3）
export function aboutText(lang, tag = 'h2') {
  const a = T[lang].aboutPage;
  const paras = (list) => list.map((p) => `<p>${p}</p>`).join('\n  ');
  return `${paras(a.lead)}
  ${a.sections.map((s) => `<${tag}>${s.h}</${tag}>\n  ${paras(s.p)}`).join('\n  ')}`;
}

export function buildAbout(out) {
  for (const lang of LANGS) {
    const t = T[lang];
    const a = t.aboutPage;
    const body = `
<article class="about">
  <h1>${a.h1}</h1>
  ${aboutText(lang)}
  <p class="about-start"><a href="${ROOT}${lang}/">${a.start}</a></p>
  <h2>${a.privacy.h}</h2>
  ${a.privacy.p.map((p) => `<p>${p}</p>`).join('\n  ')}
</article>
`;
    writePage(out, [lang, 'about'], layout({
      lang, title: `${t.nav.about}｜${SITE}`, root: ROOT, path: 'about/', body, current: 'about',
      description: a.lead[0],
    }));
  }
}
