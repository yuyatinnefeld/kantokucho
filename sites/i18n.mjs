// 文言の辞書。サイトは英語（/en/）と日本語（/ja/）を同じ扱いで書き出す。
// 文言を変えたいときはここだけ直す。新しい言語を足すときも、ここに1セット足す。

export const LANGS = ['en', 'ja'];

export const T = {
  en: {
    htmlLang: 'en',
    other: 'ja', otherLabel: 'JP',
    navLabel: 'Main', navMore: 'Menu', homeLineage: { t: 'Start from a favourite', desc: 'Pick a director you love, and see who they learned from and who learned from them.', go: 'Follow the lineage', from: 'teacher', me: 'favourite', to: 'heir' },
    themeLabel: 'Dark mode',
    nav: { directors: '監督帳', lineage: 'Tree', three: 'Compare', movements: 'Waves', shelves: 'Shelf', year: 'Year', awards: 'Fests', kancho: 'List', quiz: 'Quiz', about: 'About' }, // 携帯でも一行に収まる短さに。監督一覧はサイト名で出す
    aboutPage: {
      h1: 'The directors you love had directors they loved.',
      lead: [
        'It is fine to simply let a film carry you away.',
        'But once you know who made it, there is one more way to enjoy it: what they keep returning to, how they frame a shot, what they took from whom. Seeing that also leads you to your next film.',
        'Start anywhere: with the director of the film you saw last night, or one you only know by name. Follow a single line from there, and you will come across films from countries and times you never knew.',
        'Who was influenced by whom? That story was scattered across interviews and conversations. Kantokuchō gathers it into one notebook.',
      ],
      sections: [
        { h: 'Who is in the notebook', p: ['Directors whose own voice shows in their work. Fame and budget don’t matter.', 'This is not a ranking of great directors. It is a notebook for finding your next film.'] },
        { h: 'About the lines', p: ['Every line of influence between two directors comes with its source.', 'Lines and directors are connected and added little by little.'] },
      ],
      start: 'It begins with one director you love →',
      privacy: { h: 'Privacy', p: ['To learn which pages are read, this site uses GoatCounter for analytics. We use this to improve pages and to get clues about bugs.', 'It uses no cookies. The analytics stores nothing on your device and does not follow you to other sites, so there is no consent pop-up to click through.', 'It receives things like the page you viewed, the site you came from, your browser and operating system, screen size and country. This is access data generated automatically when a page is opened, and it does not identify you personally. Your IP address is processed briefly to count visits and is not stored. See the <a href="https://www.goatcounter.com/privacy" rel="noopener">GoatCounter privacy policy</a>.', 'Your watchlist and display settings are saved in your browser and are not sent to the analytics.', 'This site uses Google Fonts to display text, so opening a page also sends information such as your IP address to Google.'] },
    },
    subtitle: 'Kantokuchō — a notebook of directors',
    tagline: 'From director to director.',
    homeLead: 'The directors you love had directors they loved. Follow the lineage, and the style comes into view.',
    peersTitle: (y) => `Born in the same year (${y})`, peersYear: (y) => `What else happened in ${y}?`, peersLead: 'Who made films at what age. Dots are films (same-year films overlap); gold marks a top prize. Ages are release year minus birth year.', peersFirst: (n) => `First at ${n}`, peersAge: (n) => `${n}`, sameMoveTitle: 'Same movement', sameMovePage: 'About this movement →', mapTitle: 'Lineage map', mapNote: (n) => `${n} is in the middle. To the left are the directors who shaped them, to the right the ones they shaped, up to two steps each way. Tap a name to follow it further on the Tree page.`, mapIn: '← Influenced by', mapOut: 'Influenced →', mapMore: (n) => `+${n} more`, worksLabel: 'Films', worksCount: (n) => `${n}`,
    nextTitle: 'Who to meet next', nextMove: (n) => `Same movement: ${n}`, nextVia: (n) => `Through ${n}`, nextGen: 'Same country, same generation', nextShelf: (n) => `Same shelf: ${n}`, nextEra: 'Same region, same years', onShelves: 'On the shelves', noLineage: 'No lines of influence found for this director yet. We are still looking.',
    quoteUi: { label: 'Name the director from a line', reveal: 'The answer', hint: 'Hint', next: 'Next line', go: 'Director page →', ending: 'This is the last line of the film.' },
    doorsLabel: 'Start from',
    doors: [
      { href: 'm/', mark: '時', title: 'A movement', desc: 'Meet directors who moved cinema forward together, era by era.' },
      { href: 'year/', mark: '年', title: 'A year', desc: 'Pick a year and see what was being filmed around the world.' },
      { href: 'shelves/', mark: '棚', title: 'A theme', desc: 'Travel, a mood, a question, a sound. Pick a shelf that catches your eye.' },
    ],
    quizTitle: 'Quiz', quizH1: 'Who’s the director?', quizLead: 'Five questions on influences, films, awards, birth years and movements, different every time.',
    quizJs: { qUp: 'Who influenced {x}?', qDown: 'Who was influenced by {x}?', qFilm: 'Who directed {f}?', qLine: 'From the shelf “{s}”. Who made it?', qOscar: 'Who directed the Best Picture winner at the {y} Oscars?', qFest: 'Who won the top prize at the {f} in {y}?', qBorn: 'Which director was born in {y}?', qMove: 'Which director belongs to {m}?', seeMove: 'See the waves →', qYear: 'What year is {d}’s {f} from?', qOdd: 'Which of these does not belong to {m}?', qDecadeCountry: 'Which director from {c} was born in the {d}s?', qDecadeFest: 'Which director born in the {d}s {w}?', qCountryFest: 'Which director from {c} {w}?', wonOscar: 'made a Best Picture Oscar winner', wonFest: 'won the top prize at the {f}', seeDirector: 'Director page →', seeShelf: 'Shelf “{s}” →', right: 'Right.', wrong: 'Not quite.', seeLineage: 'See the lineage →', next: 'Next', result: 'See result', score: '{n} of {all} right.', endLead: 'If a name caught your eye, follow it in the lineage.', again: 'Five more', answerIs: 'Answer: ', yourAnswer: 'You chose: ' },
    mapLabel: 'All pages',
    kanTitle: 'Watchlist', kanPick: 'Revival house', kanPickAbout: 'Add a few films or directors that catch your eye to your watchlist. We will open a revival house just for you, with films by those directors and by the directors who influenced them. Watch them side by side and you may see what was handed down. You can add the whole programme to your watchlist at once. Press again for another director.', kanAdmit: 'Admit one', kanPickShort: 'This week’s programme, put together from your list.', kanPickHow: 'How it works', kanPickEmpty: 'Add a film or a director to your watchlist, and the doors will open.', kanPickBtn: 'Today’s pick', kanPickAgain: 'A different pick', kanLead: 'The films you save here lead you to the next one. Tap ＋ next to any film on a shelf or a director page: once for want to watch (green ★), again for watched (red ✓), once more to remove. From the directors you save, or the directors of your films, you can open a revival house that follows what was handed down. Your list is saved only in this browser.', kanWant: 'Want to watch', kanSeen: 'Watched', kanDirs: 'Favourite directors', kanDirEmpty: 'Add one with the button under the name on a director page.', kanEmpty: 'Nothing here yet. Tap ＋ next to a film on a shelf or a director page to add it.', kanExport: 'Copy a link to this list', kanNote: 'Your list could be lost. It lives only in this browser, which may delete it: Safari can do so after about 7 days of use without a visit here, and clearing site data removes it too. To keep it, copy the link below and save it somewhere, such as your notes or an email to yourself. Copy a new one after you change the list.', kanRoots: 'Where your list comes from', kanRootsHint: 'Add films by two or more directors, and the roots they share will show up here.', kanRootsLine: (name, n, all) => `${n} of the ${all} directors on your list trace back to ${name}`,
    description: 'Film directors, their films, and who learned from whom.',
    foot: (api, mail) => `Facts: Wikidata (CC0) · Lines, notes and one-liners: CC BY-NC 4.0 (commercial use by permission) · <a href="${api}">JSON</a> · Contact: <a href="mailto:${mail}">${mail}</a>`,

    // 監督ページ
    features: (partial, n, a, b) => `${partial ? 'Selected features' : 'Features'}: ${n} (${a}–${b})`,
    partialNote: 'Not a complete list',
    unverified: 'Unverified', unverifiedNote: 'Name, country and dates not yet checked against Wikidata. No filmography yet.',
    linesCount: (n) => `One-liners: ${n}`,
    sameYear: 'Other films from this year',
    coDirected: 'with',
    influencedBy: 'Influenced by',
    influenced: 'Influenced',
    madeWith: 'Made films with',
    kind: { mentor: 'Mentor', work: 'Worked on →', mutual: 'Co-made ↔' },
    source: 'Source',
    via: (t) => `<i>${t}</i> · `,

    // トップ
    directorsHeading: 'Directors',
    verifiedHeading: 'With filmography', bornDecade: (d) => (d == null ? 'Birth year unknown' : `Born in the ${d}s`),
    bornSpan: (y) => (y == null ? 'Birth year unknown' : `Born ${y}–${y + 29}`),
    findLabel: 'Search by director or country', byCountry: 'By country', byRegion: 'By region', homeFindLabel: 'Search by director, country or film', homeFindPlaceholder: 'Name, country or film', filmsHead: 'Films', filmsUnit: '', filmsMore: 'Showing the first 60. Type more to narrow it down.', allDirectors: 'All', homeHint: 'Tap All or a region to see directors.', peopleUnit: ' directors', findPlaceholder: 'Director or country — e.g. Japan, Ozu',
    aboutHeading: 'About',
    about: (max) => `One-liners in Japanese, ${max} characters max — only for films worth a line. No ratings. No images. Occasional spoilers.`,

    // 系譜
    lineageTitle: 'Lineage',
    lineageH1: 'Your favorite director’s favorite director.',
    lineageCompare: { desc: 'Pick two or more, and you may find the one director they all lead back to.', go: 'Compare your favourites', fav: 'favourite', root: 'shared root' },
    lineageWhy: 'What has been handed down, from one filmmaker to the next. Directors have family trees too, bound not by blood but by the films they watched and learned from. Follow one back and the roots fork in several directions; follow it forward and new branches grow. Sometimes you meet the same face again on another branch.',
    lineageLead: 'Left: who shaped them. Right: who they shaped. Tap a movement to light up its members. Tap a name to move that director to the center and keep tracing, or tap + to open more of a branch, up to four generations on each side. Below the map, each direct link says what was passed on, with its source.',
    searchLabel: 'Search by director or country',
    searchPlaceholder: 'Director or country',
    lineageDescription: 'A map of influence between film directors. Every line has a source.',
    js: {
      path: 'Path:', influencedBy: 'INFLUENCED BY', influenced: 'INFLUENCED', madeWith: 'MADE FILMS WITH',
      source: 'Source: ', toPage: 'Director page →', filmsUnit: 'films', titleSuffix: 'Lineage — Kantokuchō',
      moreN: '+ {n} more', fewer: '− Show fewer', groupsMore: '+{n} more', groupsLess: 'Fewer',
      kind: { mentor: 'Mentor', work: 'Worked on →', mutual: 'Co-made ↔' }, legend: 'Lines: grey solid = influence · red dashed = mentor · green dotted = worked on their film (→) or co-made (↔) · coloured dot = belongs to a movement', topPrizes: 'Top prizes', groups: 'Movements:', groupsAll: 'None', expand: 'Open', collapse: 'Close', legendItems: { influence: 'Influence', mentor: 'Mentor (taught, assistant director)', work: 'Worked on their film → (acted, wrote, produced) / Co-made ↔ (co-wrote, co-directed)', move: 'In a movement (colour per movement)' },
      graphLabel: 'Influence graph',
      sample: 'One line, for example', sampleOpen: 'See it in the tree →', sampleNext: 'Another line', tryLabel: 'Tap “Directors” or a region to list directors.', tryAll: 'Directors', 
    },

    // 同じ年
    yearQuiz: { q: 'Who’s the director?', go: 'Open the five-question quiz' }, yearTitle: 'Year',
    yearH1: 'The same year, elsewhere.',
    yearDescription: 'Films from the same year, side by side.',
    yearNote: 'Films come from director filmographies and from the shelves, so some years are still thin. They fill in as more directors are checked against Wikidata.',
    yearJs: { pick: 'Choose a year', title: '{year} — Same year — Kantokuchō', bar: '{year}: {n} films', line1: 'The year {d1} made “{f1}”.', line2: 'The year {d1} made “{f1}”, {d2} made “{f2}”.', line3: 'The year {d1} made “{f1}”, {d2} made “{f2}” and {d3} made “{f3}”.', noFilms: 'No films from this year on the site yet.', count: 'Films: {n} · Directors born: {m}', region: 'Region', all: 'All regions', age: 'age {n}', more: '{n} more ›', less: 'Show less', bornHead: 'Born this year', bornMore: 'and {n} more', sep: ', ' },

    // 好きな5人
    threeTitle: 'Compare lineages',
    threeH1: 'What do your favourites have in common?',
    threeLead: 'Pick up to five. We follow the directors your favourites looked up to, four generations back, into one family tree. Roots they share are circled in red.',
    threeDescription: 'Pick up to five favorite directors and see where they came from.',
    threeJs: {
      pickLabel: 'Directors', peopleUnit: ' directors', clear: 'Clear', hint0: 'Pick a director you love.', hint1: 'Pick one more to find the roots they share.', hintMore: 'Up to five. Tap a name above to remove it.', hintFull: 'Five picked. Tap a name to remove it.', tryLabel: 'Or start from', allLabel: 'Choose from everyone', remove: 'Remove',
      rootAll: 'All {n} of your picks lead back to {name}.', rootSome: '{k} of your {n} picks ({names}) lead back to {name}.', rootGen: 'Up to {g} generations back.', rootGen1: 'One generation back.', rootNone: 'Your picks don’t share a root yet.',
      sharedHeading: 'Shared roots', noShared: 'No shared roots found yet.', sharedBy: 'behind {names}', all: 'All of them',
      graphLabel: 'Merged lineage of your picks',
      title: '{names} — Picks — Kantokuchō', legend: 'Red outline: shared by two or more of your picks. Only the lines that lead to them are shown.',
    },


    // 仲間（映画運動）
    awardsTitle: 'Festivals & awards',
    awardsH1: 'Where films meet the world.',
    awardsJump: 'Jump to a group', awardsFrom: (y) => `since ${y}`, awardsLead: 'The festivals, and their top prizes, that marked turning points for these directors. Open "Every winner" to see every winning film and director, year by year.',
    awardsDescription: 'Major film festivals and awards, from Cannes to FESPACO.',
    awardsGroups: { big3: 'The big three', discover: 'Where new directors are found', regions: 'Gateways for each region', oscars: 'The Hollywood award', extra: 'Side trips' }, awardsExtraLead: 'Smaller, sharper festivals. Not linked to the prize badges.', awardsAlumni: 'Started here', awardsSourceLabel: 'Source: ', awardsMovement: 'Related movement',
    topPrizes: 'Top prizes', awardsWinners: 'Winners among our directors', awardsNone: 'No winners among the directors here yet.', awardsAllWinners: 'Every winner', awardsAllNote: 'Bold rows are winners already on this site; dotted underlines link to director pages; gold marks a special prize. Source: Wikipedia', awardsWinnersSrc: 'Winners list',
    awardsSince: 'Since', awardsPrize: 'Top prize', awardsWhen: 'When', awardsSite: 'Official site',
    movesTitle: 'Movements',
    movesH1: 'Directors who moved together.',
    movesLead: 'Film movements and groups, with the directors here who belonged to them. Tap a band or a name to open the movement. Membership is our pick, with one overview source per movement.',
    movesDescription: 'Film movements and the directors who belonged to them.',
    movesTimeline: 'Timeline', movesAll: 'All', movesByRegion: 'Filter by region', movesTimelineNote: 'Years are approximate. A fading bar means the movement is still going.',
    movesMembers: (n) => `${n} directors`,
    movesFirst: 'Start with', movesFirstFilm: (film, who, y) => `<i>${film}</i> (${who}, ${y})`,
    movesWho: 'Directors',
    movesInside: 'Lines within the movement',
    movesNone: 'No lines between members yet.',
    movesBack: '← All movements',
    movesSource: 'Source',
    movesOnLineage: 'See them on the lineage map →',
    movesOf: 'Movement',

    // 棚
    shelvesTitle: 'Shelves',
    shelvesH1: 'Film shelves, sorted many ways.',
    shelvesLead: 'Like a journey, by feel, by question. The same film looks different depending on the shelf it sits on.',
    shelvesDescription: 'Films and directors from many angles: by feel, by question, and who is still shooting.',
    shelvesCutsLabel: 'Angles',
    shelvesCuts: {
      mood: { name: 'By feel', lead: 'Find films by mood and texture.' },
      question: { name: 'Questions', lead: 'Thinking through questions without answers, by way of film.' },
      travel: { name: 'Travel', lead: 'Roads and cities on screen, watched like a journey.' },
      style: { name: 'How it\'s shot', lead: 'Finding films by the camera and the cut.' },
      sound: { name: 'Sound', lead: 'Films to enjoy with your ears.' },
      film: { name: 'One film', lead: 'First features, the film that made the name, last films, directors who left about one, and what to watch next.' },
      now: { name: 'Now', lead: 'People making films now: this year’s new films, recent winners, and young directors.' },
    },

    listSep: ', ',
  },

  ja: {
    htmlLang: 'ja',
    other: 'en', otherLabel: 'EN',
    navLabel: 'メイン', navMore: 'メニュー', homeLineage: { t: '好きな監督から。', desc: '一人選ぶと、その監督が影響を受けた監督と、影響を与えた監督が見えてきます。', go: '系譜をたどる', from: '受けた', me: '推し', to: '与えた' },
    themeLabel: 'ダークモード',
    nav: { directors: '監督帳', lineage: '系譜', three: 'くらべる', movements: '仲間', shelves: '棚', year: '同年', awards: '映画祭', kancho: '観帳', quiz: 'クイズ', about: 'このサイトについて' }, // 監督一覧はサイト名で出す
    aboutPage: {
      h1: '好きな監督にも、好きな監督がいた。',
      lead: [
        '映画の世界に、ただ身を任せるのもいい。',
        'でも、撮った人を知ると、楽しみ方がもうひとつ増えます。繰り返し描くもの、画の癖、誰から何を受け継いだのか。それが見えると、次に観たい一本も見つかります。',
        '入口は、どこでもかまいません。昨日観た映画の監督でも、名前だけ知っている監督でも。そこから線を一本たどると、知らない国の、知らない時代の映画に出会います。',
        '誰が誰から影響を受けたのか。インタビューや対談のあちこちに散らばっていたその話を、一冊の帳面に集めたのが、監督帳です。',
      ],
      sections: [
        { h: '載せる監督', p: ['監督帳に載せるのは、その人の色が作品に出ている監督です。有名かどうか、規模が大きいかどうかは問いません。', 'これは名監督のランキングではありません。次の一本に出会うための帳面です。'] },
        { h: '線について', p: ['監督どうしの影響の線には、ひとつずつ出典を付けています。', '線と監督は、少しずつつなげて、足していきます。'] },
      ],
      start: '好きな監督を一人、探すところから →',
      privacy: { h: 'プライバシー', p: ['どのページが読まれているかを知るために、アクセス解析の GoatCounter を使っています。この情報は、ページを改善したり、不具合に気づく手がかりにしたりします。', 'Cookie は使いません。解析のためにあなたの端末に何かを保存することがなく、ほかのサイトをまたいで追いかけることもありません。そのため、同意を求めるポップアップも出ません。', '送られるのは、見たページ、どこから来たか、ブラウザや OS の種類、画面の大きさ、国などです。いずれもページを開いたときに自動で生まれるアクセスデータで、あなた個人を特定するものではありません。IP アドレスは訪問を数えるために一時的に処理されますが、保存されません。詳しくは <a href="https://www.goatcounter.com/privacy" rel="noopener">GoatCounter のプライバシーポリシー</a>をご覧ください。', '観帳のリストや表示の設定は、お使いのブラウザの中に保存され、解析には送りません。', '文字の表示に Google Fonts を使っているため、ページを開くと Google にも IP アドレスなどが送られます。'] },
    },
    subtitle: 'Kantokuchō — a notebook of directors',
    tagline: '監督から、監督へ。',
    homeLead: '好きな監督にも、好きな監督がいた。<br>系譜を知ると、作風が見えてくる。',
    peersTitle: (y) => `同い年の監督（${y}年生まれ）`, peersYear: (y) => `${y}年には、ほかに何があった？`, peersLead: '何歳で撮ったかを並べました。点は作品で（同じ年の作品は重なります）、金色は最高賞です。年齢は公開年 − 生年です。', peersFirst: (n) => `最初の1本 ${n}歳`, peersAge: (n) => `${n}歳`, sameMoveTitle: '同じ仲間', sameMovePage: 'この運動のページへ →', mapTitle: '系譜の図', mapNote: (n) => `真ん中が${n}。左は影響を受けた監督、右は影響を与えた監督で、それぞれ2世代先までです。名前を押すと、系譜のページでその先をたどれます。`, mapIn: '← 影響を受けた', mapOut: '影響を与えた →', mapMore: (n) => `ほか${n}人`, worksLabel: '作品', worksCount: (n) => `${n}本`,
    nextTitle: '次に会う監督', nextMove: (n) => `同じ仲間：${n}`, nextVia: (n) => `${n}を通じて`, nextGen: '同じ国・同じ世代', nextShelf: (n) => `同じ棚：${n}`, nextEra: '同じ地域・同じ時代', onShelves: 'この監督がいる棚', noLineage: 'この監督の系譜は、まだ見つかっていません。いま探しています。',
    quoteUi: { label: '台詞で当てる', reveal: '答えをひらく', hint: 'ヒント', next: '次の台詞', go: '監督のページへ →', ending: 'これは映画の最後の台詞です。' },
    doorsLabel: 'はじまりは',
    doors: [
      { href: 'm/', mark: '時', title: '時代', desc: 'ヌーヴェルヴァーグ、台湾ニューシネマ…。同じ時代に映画を動かした仲間たちに会います。' },
      { href: 'year/', mark: '年', title: '年', desc: '生まれた年や好きな年に、世界で撮られていた映画を見ます。' },
      { href: 'shelves/', mark: '棚', title: '切り口', desc: '旅、気分、問い、音。気になる棚から、映画に出会います。' },
    ],
    quizTitle: 'クイズ', quizH1: 'この監督は、誰？', quizLead: '系譜、作品、受賞、生まれ年、映画運動から、毎回ちがう5問。',
    quizJs: { qUp: '{x}が影響を受けた監督は？', qDown: '{x}から影響を受けた監督は？', qFilm: '{f}を撮った監督は？', qLine: '棚「{s}」の一本。撮った監督は？', qOscar: '{y}年の授賞式で、アカデミー作品賞をとった映画の監督は？', qFest: '{y}年の{f}で最高賞をとった監督は？', qBorn: '{y}年生まれの監督は？', qMove: '「{m}」の監督は？', seeMove: '仲間のページへ →', qYear: '{d}の{f}は、何年の映画？', qOdd: 'この中で「{m}」ではない監督は？', qDecadeCountry: '{d}年代生まれの、{c}の監督は？', qDecadeFest: '{d}年代生まれで、{w}監督は？', qCountryFest: '{c}の監督で、{w}のは？', wonOscar: 'アカデミー作品賞をとった', wonFest: '{f}で最高賞をとった', seeDirector: '監督のページへ →', seeShelf: '棚「{s}」へ →', right: '正解。', wrong: 'ざんねん。', seeLineage: '系譜で見る →', next: '次へ', result: '結果を見る', score: '5問中{n}問、正解。', endLead: '気になった監督がいたら、系譜でたどってみてください。', again: 'もう5問', answerIs: '正解：', yourAnswer: 'あなたの答え：' },
    mapLabel: 'このサイトのページ',
    kanTitle: '観帳', kanPick: '名画座', kanPickAbout: '気になる映画や監督を、いくつか観帳に入れてください。その監督と、その監督が影響を受けた監督の作品で、あなただけの名画座を開きます。並べて観ると、何が引き継がれたのかが見えてくるかもしれません。出てきた作品は、まとめて観帳に入れることもできます。「別の一本」で、ほかの監督に移ります。', kanAdmit: '一名様', kanPickShort: 'あなたの観帳から組む、今週の表。', kanPickHow: 'しくみ', kanPickEmpty: '監督か映画を観帳に入れると、扉がひらきます。', kanPickBtn: '今日の一本', kanPickAgain: '別の一本', kanLead: 'ここに入れた映画が、次の一本への入口になります。作品の横の「＋」を1回押すと「観たい」（★緑）、もう1回で「観た」（✓朱）、もう1回で外れます。入れた監督や、作品の監督からは、受け継がれた映画をたどる「名画座」が開けます。リストは、このブラウザの中だけに保存されます。', kanWant: '観たい', kanSeen: '観た', kanDirs: '好きな監督', kanDirEmpty: '監督のページで、名前の下のボタンから入れられます。', kanEmpty: 'まだ何も入っていません。棚や監督のページで、作品の横の「＋」を押してみてください。', kanExport: 'このリストのリンクをコピー', kanNote: 'リストは消えることがあります。保存先はこのブラウザの中だけです。Safariでは、使っていても約7日分このサイトを開かないと消されることがあり、サイトのデータを削除しても消えます。残しておきたいときは、下のボタンでリンクをコピーして、メモや自分あてのメールなどに保存してください。リストを変えたら、コピーし直してください。', kanRoots: 'あなたの観帳の源流', kanRootsHint: '2人以上の監督の作品を入れると、その監督たちに共通するルーツが、ここに見えてきます。', kanRootsLine: (name, n, all) => `観帳の監督${all}人のうち${n}人が、${name}につながっています`,
    description: '映画監督と作品、そして誰が誰から学んだか。',
    foot: (api, mail) => `作品データ：Wikidata（CC0）　線・説明・ひとこと：CC BY-NC 4.0（商用は要相談）　<a href="${api}">JSON</a>　連絡先：<a href="mailto:${mail}">${mail}</a>`,

    features: (partial, n, a, b) => `${partial ? '主な長編' : '長編'} ${n}本（${a}–${b}）`,
    partialNote: '全作品ではありません',
    unverified: '照合前', unverifiedNote: '名前・国・生没年はまだ Wikidata で確かめていません。作品リストもまだありません。',
    linesCount: (n) => `ひとこと ${n}本`,
    sameYear: '同じ年のほかの映画',
    coDirected: '共同監督：',
    influencedBy: '影響を受けた監督',
    influenced: '影響を与えた監督',
    madeWith: '共作した監督',
    kind: { mentor: '師弟', work: '参加 →', mutual: '共作 ↔' },
    source: '出典',
    via: (t) => `『${t}』　`,

    directorsHeading: '監督',
    verifiedHeading: '作品リストあり', bornDecade: (d) => (d == null ? '生年不明' : `${d}年代生まれ`),
    bornSpan: (y) => (y == null ? '生年不明' : `${y}〜${y + 29}年生まれ`),
    findLabel: '監督・国で探す', byCountry: '国で選ぶ', byRegion: '地域で選ぶ', homeFindLabel: '監督・国・映画で探す', homeFindPlaceholder: '名前・国・作品で探す', filmsHead: '映画', filmsUnit: '本', filmsMore: '最初の60本だけ出しています。もう少し文字を足すと絞れます。', allDirectors: '監督', homeHint: '「監督」か地域を押すと、監督が並びます。', peopleUnit: '人', findPlaceholder: '監督・国（例：日本、小津）',
    aboutHeading: 'このサイトについて',
    about: (max) => `ひとことは${max}字まで。書きたい作品にだけ書く。点数無し。画像無し。ネタバレを含むこと、たまに有り。`,

    lineageTitle: '系譜',
    lineageH1: '好きな監督の、好きな監督。',
    lineageCompare: { desc: '2人以上選ぶと、みんながたどり着く一人の監督が見えてくるかもしれません。', go: '推しをくらべる', fav: '推し', root: '源流' },
    lineageWhy: '監督から監督へ、引き継がれてきたもの。監督にも、家系図があります。結んでいるのは血ではなく、観て学んだ映画です。さかのぼれば根はいくつにも分かれ、下れば新しい枝が伸びていきます。ときには、別の枝で同じ顔にまた出会います。',
    lineageLead: '左に影響を受けた監督、右に影響を与えた監督。運動の名前を押すと、仲間が色で浮かび上がります。監督の名前を押すと、その監督が真ん中に移り、さらに先をたどれます。「＋」を押すと枝が開き、左右それぞれ4世代先まで広がります。図の下には、直接の線ごとに、何が引き継がれたかを出典つきで並べています。',
    searchLabel: '監督・国で探す',
    searchPlaceholder: '監督・国',
    lineageDescription: '映画監督どうしの影響関係を、出典つきでたどる。',
    js: {
      path: '道筋：', influencedBy: '影響を受けた', influenced: '影響を与えた', madeWith: '共作した',
      source: '出典：', toPage: '監督ページへ →', filmsUnit: '作品', titleSuffix: '系譜｜監督帳',
      moreN: 'ほか{n}人 ＋', fewer: 'たたむ －', groupsMore: 'ほか{n} ＋', groupsLess: 'たたむ',
      kind: { mentor: '師弟', work: '参加 →', mutual: '共作 ↔' }, legend: '線：灰色の実線＝影響　赤の破線＝師弟（教わった・助監督）　緑の点線＝参加（→ 相手の映画に出演・脚本・製作で加わった）と共作（↔ 一緒に書いた・撮った）　色の点＝同じ運動の仲間がいる', topPrizes: '最高賞', groups: '仲間：', groupsAll: 'なし', expand: '開く', collapse: '閉じる', legendItems: { influence: '影響', mentor: '師弟（教わった・助監督）', work: '参加 →（相手の映画に出演・脚本・製作）／共作 ↔（共同脚本・共同監督）', move: '運動の仲間（色は運動ごと）' },
      graphLabel: '影響の系譜図',
      sample: 'たとえば、こんな線', sampleOpen: '図で見る →', sampleNext: '別の線', tryLabel: '「監督」か地域を押すと、監督が並びます。', tryAll: '監督', 
    },

    // 同じ年
    yearQuiz: { q: 'この監督は、誰？', go: '5問のクイズをひらく' }, yearTitle: '同年',
    yearH1: '同じ年、ほかの場所で。',
    yearDescription: '同じ年に撮られた映画を、並べて見る。',
    yearNote: '監督の作品リストと、棚に入っている作品から集めているので、まだ作品の少ない年があります。Wikidata での照合が進むと埋まっていきます。',
    yearJs: { pick: '年を選ぶ', title: '{year}年｜同じ年｜監督帳', bar: '{year}年 {n}本', line1: '{d1}が『{f1}』を撮っていた年。', line2: '{d1}が『{f1}』を撮っていた年、{d2}は『{f2}』を撮っていた。', line3: '{d1}が『{f1}』を撮っていた年、{d2}は『{f2}』を、{d3}は『{f3}』を撮っていた。', noFilms: 'この年の作品は、まだこのサイトにありません。', count: '{n}本 ・ 生まれた監督 {m}人', region: '地域', all: 'すべての地域', age: '{n}歳', more: 'ほか {n}本 ›', less: '閉じる', bornHead: 'この年に生まれた', bornMore: 'ほか{n}人', sep: '、' },

    // 好きな5人
    threeTitle: '系譜をくらべる',
    threeH1: '好きな監督たちの、共通のルーツ。',
    threeLead: '最大5人まで選べます。推しが推していた監督を4世代たどって、一枚の系譜にします。推し同士に共通するルーツは赤丸です。',
    threeDescription: '推しの監督を5人まで選ぶと、推しの推しをたどった系譜が1枚になる。',
    threeJs: {
      pickLabel: '監督', peopleUnit: '人', clear: '選び直す', hint0: '好きな監督を1人選んでください。', hint1: 'もう1人選ぶと、共通の源流が分かります。', hintMore: '5人まで選べます。名前を押すと外せます。', hintFull: '5人選びました。名前を押すと外せます。', tryLabel: 'ここから始める', allLabel: '全員から選ぶ', remove: '外す',
      rootAll: 'あなたの{n}人は、みんな{name}につながる。', rootSome: '{n}人のうち{k}人（{names}）は、{name}につながる。', rootGen: 'いちばん遠い推しから{g}世代さかのぼったところ。', rootGen1: 'どの推しからも、ひとつ前の世代。', rootNone: 'あなたの推しには、まだ共通の源流がありません。',
      sharedHeading: '共通の源流', noShared: '共通の源流はまだ見つかりません。', sharedBy: '{names}の源流', all: '全員',
      graphLabel: '選んだ監督の系譜',
      title: '{names}｜推し｜監督帳', legend: '赤丸：推し同士に共通するルーツ。図には、そこへつながる線だけを出しています。',
    },


    // 仲間（映画運動）
    awardsTitle: '映画祭',
    awardsH1: '映画が、<br>世界と出会う場所。',
    awardsJump: '区分へ移る', awardsFrom: (y) => `${y}年から`, awardsLead: '監督たちの転機となった映画祭と、その最高賞。「歴代の最高賞」を開くと、受賞した映画と監督が年ごとに並びます。',
    awardsDescription: 'カンヌからFESPACOまで、主な映画祭と映画賞。',
    awardsGroups: { big3: '三大映画祭', discover: '新しい作り手に出会う', regions: '地域の入口', oscars: 'ハリウッドの賞', extra: '番外編' }, awardsExtraLead: '小さくてとがった映画祭。作品の印とはつなげていません。', awardsAlumni: 'ここから出た監督', awardsSourceLabel: '出典：', awardsMovement: '関係する仲間',
    topPrizes: '最高賞', awardsAllWinners: '歴代の最高賞', awardsAllNote: '太字はこのサイトに登録した受賞。点線の下線は監督ページへのリンク。金茶の印は特別賞。出典：Wikipedia', awardsWinners: 'このサイトの監督の受賞', awardsNone: 'このサイトの監督の受賞は、まだありません。', awardsWinnersSrc: '受賞一覧の出典',
    awardsSince: '開始', awardsPrize: '最高賞', awardsWhen: '時期', awardsSite: '公式サイト',
    movesTitle: '仲間',
    movesH1: '同じ時代を、一緒に動いた監督たち。',
    movesLead: '映画の運動やグループと、そこにいた監督。帯や名前を押すと、その運動のページが開きます。誰を入れるかはこのサイトで決めていて、運動ごとに概要の出典を1つ付けています。',
    movesDescription: '映画運動と、そこにいた監督たち。',
    movesTimeline: '時代の帯', movesAll: 'すべて', movesByRegion: '地域で絞りこむ', movesTimelineNote: '年はおおよそです。右へ薄れていく帯は、今も続いている運動です。',
    movesMembers: (n) => `${n}人`,
    movesFirst: 'まずはこの一本', movesFirstFilm: (film, who, y) => `『${film}』（${who}、${y}）`,
    movesWho: '監督',
    movesInside: '仲間どうしの線',
    movesNone: '仲間どうしの線はまだありません。',
    movesBack: '← 仲間の一覧',
    movesSource: '出典',
    movesOnLineage: '系譜の図で見る →',
    movesOf: '仲間',

    // 棚
    shelvesTitle: '棚',
    shelvesH1: 'いろんな切り口で並べた、映画の棚。',
    shelvesLead: '旅するように、肌ざわりで、問いで。同じ映画も、どの棚に置くかで違って見えます。',
    shelvesDescription: '肌ざわり、問い、いま撮っている人。いろんな切り口で映画と監督を知る棚。',
    shelvesCutsLabel: '切り口',
    shelvesCuts: {
      mood: { name: '肌ざわり', lead: '映画を気分や手ざわりで探す。' },
      question: { name: '問い', lead: '映画を通して、答えのない問いを考える。' },
      travel: { name: '旅する', lead: '画面の中の道や街を、旅するように観る。' },
      style: { name: '撮り方', lead: 'カメラや編集の工夫で、映画を探す。' },
      sound: { name: '音', lead: '耳で、映画を楽しむ。' },
      film: { name: '一本', lead: '最初の長編、出世作、最後の一本、幻の一本、次の一本。' },
      now: { name: '今', lead: 'いま映画を撮っている人たち。今年の新作、最近の受賞、若い監督の作品。' },
    },

    listSep: '、',
  },
};

// 言語ごとの表示名（なければ日本語、日本語もなければ英語）
export const pick = (obj, lang) => (obj ? obj[lang] ?? obj.ja ?? obj.en ?? '' : '');
