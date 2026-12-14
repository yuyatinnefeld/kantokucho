// 監督帳：監督のページ（トップと /<lang>/d/<id>/）を、英語と日本語の両方で書き出す
import { buildData } from '../data/build.mjs';
import { mkdirSync, copyFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { layout, SITE } from '../layout.mjs';
import { writePage, regionChips, kanBtn } from '../common.mjs';
import { T, LANGS, pick } from '../i18n.mjs';
import { esc, years, byDecade, hasPage, isUnverified, index, LINE_MAX, awardLabel } from '../../scripts/lib.mjs';
import { movementGroup } from '../movements/cards.mjs';
import { quoteSection } from '../quotes/section.mjs';
import { fameScores } from '../year/fame.mjs';
import { GENRES, position, positionText } from '../artistic.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));

const genreLabel = (genre, lang) => GENRES[genre]?.[lang] || genre;
const GENRE_DESCRIPTIONS = {
  action: {
    definition: { ja: '対決、追跡、危機など、身体的な行動が物語を前へ進めるジャンル。', en: 'A genre driven by physical action such as confrontations, pursuits, and immediate danger.' },
    focus: { ja: '動きの組み立て、危機の切り替わり、主人公がどう切り抜けるか。', en: 'Choreographed movement, shifting danger, and how characters find a way through.' },
    analogy: { ja: '障害物を次々と越えながら、目的地を目指す。', en: 'A journey toward a goal, with one obstacle after another.' },
  },
  horror: {
    definition: { ja: '恐怖や不安を呼び起こす存在・状況に、人物が向き合うジャンル。', en: 'A genre in which characters confront something frightening, uncanny, or threatening.' },
    focus: { ja: '見えないものの気配、緊張の高まり、恐怖が姿を現す瞬間。', en: 'A sense of unseen presence, mounting tension, and the moment fear takes shape.' },
    analogy: { ja: '暗い廊下を進むたび、見えない何かが近づいてくる。', en: 'With every step down a dark hallway, something unseen seems to draw nearer.' },
  },
  drama: {
    definition: { ja: '人物の葛藤や関係の変化を中心に、感情や選択を描く幅広いジャンル。', en: 'A broad genre centered on human conflict, changing relationships, feelings, and choices.' },
    focus: { ja: '人物が何を望み、何に迷い、その選択で関係がどう変わるか。', en: 'What people want, what troubles them, and how their choices change relationships.' },
    analogy: { ja: '同じ部屋にいる人たちの、言えない一言が少しずつ積もっていく。', en: 'Unspoken words slowly accumulate among people sharing the same room.' },
  },
  history: {
    definition: { ja: '過去の時代や歴史上の出来事を舞台に、その時代を生きる人々を描くジャンル。', en: 'A genre set in the past, portraying people within a historical period or event.' },
    focus: { ja: '時代の制度や価値観と、一人ひとりの生活や選択との結びつき。', en: 'How the era’s institutions and values shape individual lives and choices.' },
    analogy: { ja: '大きな年表の一行を、そこで暮らした人の日記から読み直す。', en: 'Reread a line in a history book through the diary of someone who lived it.' },
  },
  war: {
    definition: { ja: '戦争や武力衝突と、その中で生きる兵士や市民を描くジャンル。', en: 'A genre about war and armed conflict, and the soldiers and civilians caught within them.' },
    focus: { ja: '生存、喪失、仲間との連帯、暴力が人や社会に残すもの。', en: 'Survival, loss, solidarity, and the marks violence leaves on people and society.' },
    analogy: { ja: '前線だけでなく、戦争が届いた家や町まで見渡す。', en: 'Look beyond the front line to the homes and towns reached by war.' },
  },
  epic: {
    definition: { ja: '大きな時間や場所を舞台に、多数の人物や社会の変化を描く壮大なジャンル。', en: 'A large-scale genre spanning broad periods or places, many characters, or sweeping social change.' },
    focus: { ja: '個人の人生を、世代や国家、歴史の大きな流れと重ねて描くこと。', en: 'Setting individual lives against the larger currents of generations, nations, or history.' },
    analogy: { ja: '一人の旅を追いながら、川が大陸を横切るような時間の広がりを感じる。', en: 'Follow one person’s journey while feeling time widen like a river crossing a continent.' },
  },
  crime: {
    definition: { ja: '犯罪、その捜査、犯人や被害者、犯罪を取り巻く社会を描くジャンル。', en: 'A genre about crime, its investigation, the people involved, and the world around it.' },
    focus: { ja: '動機、正義、権力、信頼の揺らぎを、犯罪を通して探ること。', en: 'Using crime to probe motive, justice, power, and fragile trust.' },
    analogy: { ja: '一つの事件の痕跡をたどり、背後にある人間関係や社会に行き着く。', en: 'Follow the traces of one crime until they lead to the relationships and society behind it.' },
  },
  thriller: {
    definition: { ja: '危険や謎が迫る状況で、緊張と先の読めなさを持続させるジャンル。', en: 'A genre that sustains suspense and uncertainty as danger or a mystery closes in.' },
    focus: { ja: '情報をいつ見せるか、危機をどう重ねるか、人物が間に合うか。', en: 'When information is revealed, how danger escalates, and whether characters will be in time.' },
    analogy: { ja: '残り時間の見える時計を前に、次の一手を待つ。', en: 'Wait for the next move while a visible clock counts down.' },
  },
  mystery: {
    definition: { ja: '事件や秘密などの「何が起きたのか」を問い、手がかりから真相へ進むジャンル。', en: 'A genre built around a question—what happened, or what is being hidden—and clues toward an answer.' },
    focus: { ja: '手がかりの配置、視点の制限、観客が推理を組み立てる過程。', en: 'The placement of clues, limited points of view, and the audience’s process of inference.' },
    analogy: { ja: '散らばったピースを集め、最後に一枚の絵をつくる。', en: 'Collect scattered pieces and assemble them into a picture.' },
  },
  comedy: {
    definition: { ja: 'ユーモアや笑いを通して、人物や状況、社会を描くジャンル。', en: 'A genre that uses humor and laughter to portray people, situations, or society.' },
    focus: { ja: '間、誤解、意外な反応、人物の欠点が生むおかしさ。', en: 'Timing, misunderstandings, surprising reactions, and the comedy of human flaws.' },
    analogy: { ja: '小さな勘違いが、雪だるまのように大きくなっていく。', en: 'A small misunderstanding rolls downhill and grows like a snowball.' },
  },
  satire: {
    definition: { ja: '皮肉や誇張、笑いを使って、権力や制度、人間の偽善を批評するジャンル。', en: 'A genre that uses irony, exaggeration, or humor to criticize power, institutions, and hypocrisy.' },
    focus: { ja: '笑いの奥にある矛盾を見せ、当たり前とされる仕組みを問い直すこと。', en: 'Expose contradictions beneath the humor and question systems treated as normal.' },
    analogy: { ja: '少し歪んだ鏡に社会を映し、普段は見過ごす癖を目立たせる。', en: 'Hold up a slightly warped mirror to make society’s overlooked habits stand out.' },
  },
  romance: {
    definition: { ja: '恋愛や愛情関係の始まり、変化、成就やすれ違いを中心に描くジャンル。', en: 'A genre centered on the beginnings, changes, fulfillment, or misalignment of love and romance.' },
    focus: { ja: '二人の距離、気持ちの変化、関係を選び取ること。', en: 'The distance between people, changing feelings, and the choices that shape a relationship.' },
    analogy: { ja: '別々に歩いていた二つの道が、近づいたり離れたりしながら交差する。', en: 'Two separate paths draw together, drift apart, and cross again.' },
  },
  fantasy: {
    definition: { ja: '魔法や神話、超自然的な存在など、現実とは異なる世界の法則を描くジャンル。', en: 'A genre shaped by magic, myth, supernatural beings, or other-worldly rules.' },
    focus: { ja: '想像上の世界のルールと、そこに置かれた人物の選択や変化。', en: 'The rules of an imagined world and the choices or changes of those who inhabit it.' },
    analogy: { ja: '見慣れた扉の向こうに、別の法則で動く世界が広がっている。', en: 'Beyond a familiar door lies a world governed by different rules.' },
  },
  social: {
    definition: { ja: '仕事、階級、格差、制度、共同体など、社会の条件が人物の生活に与える影響を描くジャンル。', en: 'A genre focused on how work, class, inequality, institutions, or community shape people’s lives.' },
    focus: { ja: '個人の問題を、社会の仕組みや集団の中でどう生まれたかと結びつけること。', en: 'Connect individual struggles to the social structures and groups in which they arise.' },
    analogy: { ja: '一人の暮らしを追いながら、その人を囲む社会の地図も描く。', en: 'Follow one person’s life while also drawing the social map around them.' },
  },
  scifi: {
    definition: { ja: '科学や技術、未来や別の世界の仮定を使って、人間や社会の可能性を描くジャンル。', en: 'A genre that uses science, technology, future settings, or alternate possibilities to explore people and society.' },
    focus: { ja: '新しい発明や世界のルールが、人間関係や社会をどう変えるか。', en: 'How an invention or a changed rule reshapes relationships and society.' },
    analogy: { ja: '「もし世界のルールが一つだけ変わったら？」を最後まで考えてみる。', en: 'Follow one question to its end: “What if one rule of the world changed?”' },
  },
};

const THEMES = {
  love: { ja: '愛', en: 'Love' },
  morality: { ja: '倫理', en: 'Morality' },
  communication: { ja: '会話', en: 'Communication' },
  guilt: { ja: '罪責', en: 'Guilt' },
  revenge: { ja: '復讐', en: 'Revenge' },
  voyeurism: { ja: '覗き見', en: 'Voyeurism' },
  obsession: { ja: '執着', en: 'Obsession' },
  paranoia: { ja: '被害妄想', en: 'Paranoia' },
  identity: { ja: 'アイデンティティ', en: 'Identity' },
  relationship: { ja: '関係', en: 'Relationship' },
  control: { ja: '支配', en: 'Control' },
  'human-nature': { ja: '人間の業', en: 'Human nature' },
  power: { ja: '権力', en: 'Power' },
  honor: { ja: '名誉', en: 'Honor' },
  fate: { ja: '運命', en: 'Fate' },
  death: { ja: '死', en: 'Death' },
  'social-conflict': { ja: '社会的対立', en: 'Social conflict' },
  class: { ja: '階級', en: 'Class' },
  inequality: { ja: '格差', en: 'Inequality' },
  family: { ja: '家族', en: 'Family' },
  marriage: { ja: '結婚', en: 'Marriage' },
  corruption: { ja: '腐敗', en: 'Corruption' },
  surveillance: { ja: '監視', en: 'Surveillance' },
  memory: { ja: '記憶', en: 'Memory' },
  loneliness: { ja: '孤独', en: 'Loneliness' },
  time: { ja: '時間', en: 'Time' },
  desire: { ja: '欲望', en: 'Desire' },
  'missed-connection': { ja: 'すれ違い', en: 'Missed connection' },
  dream: { ja: '夢', en: 'Dream' },
  youth: { ja: '青春', en: 'Youth' },
  religion: { ja: '宗教', en: 'Religion' },
  tradition: { ja: '伝統', en: 'Tradition' },
  'everyday-life': { ja: '日常', en: 'Everyday life' },
  'generational-change': { ja: '世代交代', en: 'Generational change' }
};
const themeLabel = (theme, lang) => THEMES[theme]?.[lang] || theme;

const SETTINGS = {
  urban: { ja: '都市', en: 'Urban' },
  rural: { ja: '農村', en: 'Rural' },
  coastal: { ja: '沿岸', en: 'Coastal' },
  historical: { ja: '歴史的', en: 'Historical' },
  dystopian: { ja: 'ディストピア', en: 'Dystopian' },
  'post-apocalyptic': { ja: '終末後', en: 'Post-apocalyptic' },
  'war-torn': { ja: '戦禍', en: 'War-torn' }
};
const settingLabel = (setting, lang) => SETTINGS[setting]?.[lang] || setting;

const ARTISTIC_IDENTITIES = {
  humanism: { ja: '人間主義', en: 'Humanism' },
  existentialism: { ja: '実存主義', en: 'Existentialism' },
  realism: { ja: '現実主義', en: 'Realism' },
  surrealism: { ja: '超現実主義', en: 'Surrealism' },
  minimalism: { ja: 'ミニマリズム', en: 'Minimalism' },
  expressionism: { ja: '表現主義', en: 'Expressionism' },
  absurdism: { ja: '不条理主義', en: 'Absurdism' },
  poetic: { ja: '詩的映画表現', en: 'Poetic Cinema' },
  'social-critical': { ja: '社会批評', en: 'Social Criticism' },
  formalism: { ja: '映画形式', en: 'Formalism' }
};
const artisticIdentityLabel = (identity, lang) => ARTISTIC_IDENTITIES[identity]?.[lang] || identity;
const ARTISTIC_IDENTITY_DESCRIPTIONS = {
  humanism: {
    background: {
      ja: '一つの映画運動ではなく、ルネサンス以来の人間中心の思想や人道主義的な芸術観に広い源流があります。映画では戦後の人道主義的な潮流やネオレアリズモとも響き合います。',
      en: 'This is not one film movement. Its wider roots include human-centered thought since the Renaissance and humanist art; in cinema it resonates with postwar humanist currents and neorealism.',
    },
    focus: {
      ja: '人物を社会の型だけで説明せず、一人ひとりの尊厳、弱さ、関係、選択を見つめます。',
      en: 'Rather than reducing people to social types, it attends to individual dignity, vulnerability, relationships, and choices.',
    },
    analogy: {
      ja: '大きな社会問題を語るときも、統計ではなく、そこで暮らす一人の顔や選択から始める。',
      en: 'Even when addressing a large social crisis, begin with one person’s face and choices, not a statistic.',
    },
  },
  existentialism: {
    background: {
      ja: '19〜20世紀のヨーロッパ思想で展開し、戦後には自由や責任、不安をめぐる問いが芸術にも強く表れました。',
      en: 'Developed across 19th- and 20th-century European thought, with questions of freedom, responsibility, and anxiety becoming especially resonant in postwar art.',
    },
    focus: {
      ja: '決まった正解のない世界で、人が何を選び、その選択をどう引き受けるかを問います。',
      en: 'Asks what people choose in a world without ready-made answers, and how they take responsibility for those choices.',
    },
    analogy: {
      ja: '地図も正解も渡されない主人公が、一歩ごとに自分の進む道を選ぶ。',
      en: 'A character is given no map or answer key and must choose a path with every step.',
    },
  },
  realism: {
    background: {
      ja: '19世紀の写実主義や映画の記録性に源流があり、ネオレアリズモや社会派映画など、各地で異なる形に育ちました。',
      en: 'Its roots include 19th-century realism and cinema’s documentary impulse; neorealism and social cinema developed distinct forms of it in different places.',
    },
    focus: {
      ja: '日常の細部、具体的な場所や社会状況、生活の手触りを観察し、理想化しすぎずに描きます。',
      en: 'Observes everyday detail, specific places, and social conditions, portraying lived experience without over-idealizing it.',
    },
    analogy: {
      ja: '整えた舞台を見せるより、生活音の残る部屋で、いつもの一日を見つめる。',
      en: 'Instead of a polished stage, watch an ordinary day in a room that still carries the sounds of life.',
    },
  },
  surrealism: {
    background: {
      ja: '1920年代の前衛芸術、とくにフランスのシュルレアリスム運動から広がり、夢や無意識を新しい表現の源として捉えました。',
      en: 'Grew from the 1920s avant-garde, especially the French Surrealist movement, which treated dreams and the unconscious as sources of artistic discovery.',
    },
    focus: {
      ja: '夢の論理や意外な連想を使い、現実の見え方や隠れた欲望を揺さぶります。奇妙さそのものより、イメージ同士の結びつきが大切です。',
      en: 'Uses dream logic and unexpected associations to unsettle ordinary reality and reveal hidden desires; the links between images matter more than strangeness for its own sake.',
    },
    analogy: {
      ja: '夢の中で扉を開けたら海に出るように、場面の飛躍が感情の連想でつながる。',
      en: 'Like opening a door in a dream and finding the sea, abrupt shifts connect through feeling rather than ordinary logic.',
    },
  },
  minimalism: {
    background: {
      ja: '20世紀の美術・音楽などに広がった「要素を削り、核心を残す」試みと結びつきます。映画では一つの流派に限らず、さまざまな時代や地域に見られます。',
      en: 'Related to 20th-century arts that reduced a work to essential elements. In cinema it is not one school, but an approach found across periods and cultures.',
    },
    focus: {
      ja: '説明や演出を抑え、沈黙、反復、長い時間、余白、簡素な構図に意味を担わせます。',
      en: 'Limits explanation and display, allowing silence, repetition, duration, negative space, and spare composition to carry meaning.',
    },
    analogy: {
      ja: '台詞を減らした沈黙の数秒に、観客が言えなかった気持ちを置く。',
      en: 'Leave a few seconds of silence where the audience can place what the characters cannot say.',
    },
  },
  expressionism: {
    background: {
      ja: '20世紀初頭のドイツ語圏の美術や演劇に広がり、1920年代のドイツ映画で強い影響を残しました。',
      en: 'Spread through early 20th-century German-language art and theatre, leaving a strong mark on German cinema of the 1920s.',
    },
    focus: {
      ja: '写実的な再現より、色彩、構図、光、演技などを変形して、人物の内面や心理を画面の形にします。',
      en: 'Rather than reproduce appearances, it reshapes color, composition, light, or performance to give inner states a visible form.',
    },
    analogy: {
      ja: '恐怖を「怖い」と言わせず、影を伸ばし、部屋を傾けて心の形を見せる。',
      en: 'Instead of saying “I am afraid,” stretch the shadows and tilt the room until it takes the shape of fear.',
    },
  },
  absurdism: {
    background: {
      ja: '人生の意味をめぐる近代思想や、第二次世界大戦後の「不条理演劇」などと結びつきます。映画に一つの統一された流派があるわけではありません。',
      en: 'Connects with modern questions about meaning and postwar “Theatre of the Absurd.” It does not describe one unified film school.',
    },
    focus: {
      ja: '不条理な状況、繰り返される行動、かみ合わない会話を通して、世界の不確かさや人間の滑稽さを描きます。',
      en: 'Uses absurd situations, repeated actions, and failed communication to explore uncertainty and the comedy of human behavior.',
    },
    analogy: {
      ja: 'ルールを誰も説明しないゲームを、登場人物だけが真剣に続けている。',
      en: 'The characters keep playing a game whose rules no one can explain.',
    },
  },
  poetic: {
    background: {
      ja: '1930年代フランスの「詩的レアリスム」も一つの源流ですが、詩的な映画表現は特定の国や流派に限らず、各地で育ってきました。',
      en: '1930s French Poetic Realism is one historical strand, but poetic cinema has developed across many countries and traditions.',
    },
    focus: {
      ja: '筋の説明だけに頼らず、映像、音、時間のリズムや反復するイメージから、感覚的な意味を生みます。',
      en: 'Creates sensory meaning through image, sound, rhythm, and recurring motifs rather than relying on plot explanation alone.',
    },
    analogy: {
      ja: '何度も映る風や水が、台詞に代わって記憶や感情をつないでいく。',
      en: 'A recurring image of wind or water links memories and feelings in place of dialogue.',
    },
  },
  'social-critical': {
    background: {
      ja: '社会的リアリズム、ドキュメンタリー、政治映画など、各地の異なる実践から育ってきた視点で、単一の主義や運動を指すものではありません。',
      en: 'Grew through varied practices such as social realism, documentary, and political cinema; it is a perspective rather than one doctrine or movement.',
    },
    focus: {
      ja: '個人の経験の背後にある権力、制度、階級、格差などを問い、社会の仕組みを見えるようにします。',
      en: 'Looks behind individual experience to question power, institutions, class, and inequality, making social structures visible.',
    },
    analogy: {
      ja: '個人の失敗に見える出来事の背後に、仕事や制度、階級の壁まで映し込む。',
      en: 'A personal failure is framed to reveal the barriers of work, institutions, and class behind it.',
    },
  },
  formalism: {
    background: {
      ja: '初期の映画理論や前衛映画、とくにソ連のモンタージュをめぐる議論などで、映画の形式そのものへの関心が深まりました。',
      en: 'Early film theory and avant-garde practice—including debates around Soviet montage—helped focus attention on cinema’s form itself.',
    },
    focus: {
      ja: '編集、構図、カメラ、時間、語り方を前景化し、「何を描くか」だけでなく「どう見せるか」が意味をつくることを示します。',
      en: 'Foregrounds editing, composition, camera, duration, and narration to show that how a film presents something shapes its meaning.',
    },
    analogy: {
      ja: '同じ二つの映像も、つなぐ順番を変えるだけで、別の意味を語りだす。',
      en: 'The same two images can say something different simply by changing the order in which they are joined.',
    },
  },
};

// 監督のひとことは未記入なら「—」。作品のひとことは任意なので、ないときは何も出さない。
// ひとことは日本語で書くので、英語版でも lang="ja" を付けて出す。
const line = (text, cls = 'line') =>
  text ? `<p class="${cls}" lang="ja">${esc(text)}</p>` : `<p class="${cls} empty">—</p>`;


// 長いリストは折りたたむ（作品は FOLD_FILMS 本より多いとき、線は FOLD_EDGES 本より多いとき）
const FOLD_FILMS = 0, FOLD_EDGES = 0; // 作品と線の一覧は、いつも折りたたむ
const foldOpen = (on, title) => (on ? `<details class="fold" open><summary><h2 class="rule">${title}</h2></summary>` : '');
// side は見出しの右に置くもの（なくてよい）
const foldSection = (title, n, inner, open = false, side = '') => (n > FOLD_EDGES
  ? `<details class="fold"${open ? ' open' : ''}><summary><h2 class="rule">${title}<span class="count">${n}</span>${side}</h2></summary>${inner}</details>`
  : `<section><h2 class="rule">${title}${side}</h2>${inner}</section>`);

// DEEPER EXPLORATION のカードのアイコン（線だけ。色は style.css の --accent）
const CARD_ICONS = {
  work: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M7 5v14M17 5v14M3 9.5h4M3 14.5h4M17 9.5h4M17 14.5h4"/>',
  lineage: '<circle cx="6" cy="5" r="2"/><circle cx="6" cy="19" r="2"/><circle cx="18" cy="12" r="2"/><path d="M6 7v10M6 12h10"/>',
  era: '<path d="M3 15c3-6 6-6 9 0s6 6 9 0"/><path d="M3 9c3-6 6-6 9 0s6 6 9 0" opacity=".45"/>',
  world: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>',
};
const cardIcon = (name) => `<svg class="cinema-card-icon" viewBox="0 0 24 24" aria-hidden="true">${CARD_ICONS[name]}</svg>`;

// 芸術的系譜の立ち位置の文は、まずこの5人のページだけに出して確かめる（全員に広げるときはここを外す）
const ARTISTIC_TEST = new Set(['bong-joon-ho', 'abbas-kiarostami', 'andrei-tarkovsky', 'francis-ford-coppola', 'martin-scorsese']);

function directorPage(lang, d, idx, moves = [], next = [], shelves = [], peers = []) {
  const t = T[lang];
  const root = '../../../';
  const home = `${root}${lang}/`;
  const films = d.films;
  const written = films.filter((f) => f.line).length;
  const link = (id) => (hasPage(idx.byId.get(id)) ? `${home}d/${id}/` : `${home}lineage/#${id}`);
  const label = {
    identities: (ids) => ids.map((id) => artisticIdentityLabel(id, lang)).join(t.artistic.sep),
    movement: (m) => pick(m.name, lang),
  };
  const artisticOn = ARTISTIC_TEST.has(d.id);
  const edgeRow = (e, otherId, arrow) => {
    const o = idx.byId.get(otherId);
    const via = pick(e.via, lang) ? t.via(esc(pick(e.via, lang))) : '';
    const src = e.source.url
      ? `<a href="${esc(e.source.url)}" rel="noopener">${esc(e.source.name)}</a>`
      : esc(e.source.name);
    return `<article class="edge">
  <a class="who" href="${link(otherId)}">${e.mutual ? '↔ ' : arrow === 'in' ? '← ' : ''}${esc(pick(o.name, lang))}${!e.mutual && arrow === 'out' ? ' →' : ''}</a>
  <div><p class="what">${e.kind ? `<span class="kind kind-${e.kind}">${e.mutual ? t.kind.mutual : t.kind[e.kind]}</span>` : ''}${esc(pick(e.what, lang))}</p>${e.line ? `<p class="edge-line" lang="ja">${esc(e.line)}</p>` : ''}<p class="src">${via}${t.source}: ${src}</p></div>
</article>`;
  };
  const nameLink = (o) => `<a href="${link(o.id)}">${esc(pick(o.name, lang))}</a>`;
  // 同い年の監督：本人を含めて、年齢の軸の上に作品を点で置く。最初の1本が早い順
  const peersChart = () => {
    const age = (o, f) => f.year - o.born;
    const rows = [d, ...peers].map((o) => ({ o, ages: (o.films || []).map((f) => age(o, f)) }))
      .sort((a, b) => !!a.o.partial - !!b.o.partial || Math.min(...a.ages, 999) - Math.min(...b.ages, 999)); // 一部の作品しかない監督は、最初の1本が分からないので後ろ
    const all = rows.flatMap((r) => r.ages);
    if (!all.length) return `<p class="what">${peers.map(nameLink).join(t.listSep)}</p>`;
    const lo = Math.floor(Math.min(...all) / 10) * 10, hi = Math.ceil((Math.max(...all) + 1) / 10) * 10;
    const x = (a) => `${(((a - lo) / (hi - lo)) * 100).toFixed(2)}%`;
    const ticks = [];
    for (let a = lo; a <= hi; a += 10) ticks.push(a);
    return `<p class="src">${t.peersLead}</p>
<div class="peers">
<div class="prow axis" aria-hidden="true"><span></span><span class="ptrack">${ticks.map((a) => `<span class="ptick" style="left:${x(a)}">${t.peersAge(a)}</span>`).join('')}</span></div>
${rows.map(({ o, ages }) => {
    const first = ages.length ? Math.min(...ages) : null;
    return `<a class="prow${o.id === d.id ? ' me' : ''}" href="${link(o.id)}"><span class="pwho"><span class="nm">${esc(pick(o.name, lang))}</span><span class="pmeta">${esc(o._country[lang])}${first != null && !o.partial ? ` ・ ${t.peersFirst(first)}` : ''}${o.partial ? ` ・ ${t.partialNote}` : ''}</span>${o.line ? `<span class="pline" lang="ja">${esc(o.line)}</span>` : ''}</span><span class="ptrack">${ticks.map((a) => `<i class="pgrid" style="left:${x(a)}"></i>`).join('')}${ages.length ? `<i class="pspan" style="left:${x(first)};width:calc(${x(Math.max(...ages))} - ${x(first)})"></i>` : ''}${(o.films || []).map((f) => `<i class="pdot${f._awards ? ' gold' : ''}" style="left:${x(age(o, f))}" title="${esc(`${t.peersAge(age(o, f))} ${(lang === 'ja' ? f.title.ja || f.title.en : f.title.en || f.title.ja)}`)}"></i>`).join('')}</span></a>`;
  }).join('\n')}
</div>`;
  };
  const movesHtml = moves.map((m) => movementGroup(m, { idx, lang, link, home, selfId: d.id })).join('');
  // 系譜の図：本人を真ん中に、左へ影響を受けた監督、右へ影響を与えた監督を2世代ずつ（共作の線は除く）
  const mapHtml = lineageMap(d.id, idx, lang, (id) => `${home}lineage/?graph=1#${id}`);
  // 共作（向きのない線）は「影響を受けた／与えた」に入れず、「共作した監督」にまとめる
  const ins = (idx.incoming.get(d.id) || []).filter((e) => !e.mutual);
  const outs = (idx.outgoing.get(d.id) || []).filter((e) => !e.mutual);
  const mates = [...(idx.incoming.get(d.id) || []), ...(idx.outgoing.get(d.id) || [])].filter((e) => e.mutual);
  const otherName = lang === 'ja' ? d.name.en.toUpperCase() : d.name.ja ? d.name.en.toUpperCase() : d.name.ja;
  const themes = (d.themes || []).map((theme) => {
    const label = themeLabel(theme, lang);
    return lang === 'en' ? label.charAt(0).toLowerCase() + label.slice(1) : label;
  });
  const themeList = lang === 'ja' ? themes.join('、')
    : themes.length > 2 ? `${themes.slice(0, -1).join(', ')}, and ${themes[themes.length - 1]}`
      : themes.join(' and ');
  const themeSentence = themeList ? `<p class="director-theme-sentence" lang="${lang}">${esc(t.themeSentence(themeList))}</p>` : '';
  const genres = (d.genres || []).map((genre) => `<a class="genre-tag" href="${home}genres/#${genre}">${esc(genreLabel(genre, lang))}</a>`).join('');
  const settings = (d.settings || []).map((setting) => `<span class="setting-tag">${esc(settingLabel(setting, lang))}</span>`).join('');
  const artisticIdentities = (d.artistic_identities || []).map((identity) => {
    const focus = ARTISTIC_IDENTITY_DESCRIPTIONS[identity].focus[lang];
    return `<div class="profile-identity-item">
      <a class="artistic-identity-tag" href="${home}identity/#${identity}">${esc(artisticIdentityLabel(identity, lang))}</a>
      <p class="profile-identity-focus">${esc(focus)}</p>
    </div>`;
  }).join('');
  const representative = films.filter((f) => f.representative).slice(0, 3);

  const age = Number.isInteger(d.born) ? (d.died || new Date().getFullYear()) - d.born : null;
  const profileMetaHtml = `<div class="profile-detail profile-metadata">
    <span class="profile-label">${esc(lang === 'ja' ? '生没' : 'Born')}</span>
    <div class="profile-meta-primary">
      <span class="profile-meta-value">${esc(d._country[lang])}</span>
      <span class="profile-meta-separator" aria-hidden="true">·</span>
      <span class="profile-meta-value">${esc(years(d))}</span>
      ${age == null ? '' : `<span class="profile-meta-separator" aria-hidden="true">·</span><span class="profile-meta-age">${lang === 'ja' ? `約${age}歳` : `About ${age} years old`}${d.died ? '†' : ''}</span>`}
    </div>
  </div>`;
  const awardsHtml = d._awards?.length ? `<div class="profile-awards-block${genres ? ' after-genres' : ''}"><span class="profile-label">${esc(t.topPrizes)}</span><ul class="profile-awards">${d._awards.map((a) => `<li><a class="award" href="${home}awards/#${a.festival}">${esc(awardLabel(a, lang))}</a><span>${a.year}</span><span>${esc(lang === 'ja' ? a.film.ja : a.film.en)}</span></li>`).join('')}</ul></div>` : '';
  const profileGenresHtml = (genres || awardsHtml) ? `<div class="profile-detail profile-genre-detail">
    ${genres ? `<div><span class="profile-label">${esc(lang === 'ja' ? 'ジャンル' : 'Genre')}</span><div class="profile-tags profile-genres">${genres}</div></div>` : ''}
    ${awardsHtml}
  </div>` : '';
  const metaHtml = (written || isUnverified(d)) ? `<p class="meta">${written ? `<span>${t.linesCount(written)}</span>` : ''}${isUnverified(d) ? `<span class="unverified" title="${esc(t.unverifiedNote)}">${t.unverified}</span>` : ''}</p>` : '';
  const representativeHtml = representative.length ? `<div class="profile-essential"><span class="profile-label">${esc(lang === 'ja' ? '代表作' : 'Essential films')}</span><div class="profile-representative-list">${representative.map((f) => `<a href="#f${films.indexOf(f)}">${esc(lang === 'ja' ? f.title.ja || f.title.en : f.title.en || f.title.ja)}</a>`).join('')}</div></div>` : '';
  const achievementsHtml = representativeHtml ? `<div class="work-highlights">${representativeHtml}</div>` : '';
  // その年の世界：最初の長編の年（なければ生まれた年）に、どの運動が進んでいたか・これから始まるか、どんな作品が撮られたか
  const eraYear = (!d.partial && films.map((f) => f.year).filter(Number.isInteger).sort((a, b) => a - b)[0]) || d.born;
  const eraFromFilm = eraYear && eraYear !== d.born;
  const eraHtml = (() => {
    if (!Number.isInteger(eraYear)) return '';
    const spans = idx.movements.filter((m) => Array.isArray(m.span) && Number.isInteger(m.span[0]));
    const active = spans.filter((m) => m.span[0] <= eraYear && (m.span[1] == null || eraYear <= m.span[1])).sort((a, b) => b.span[0] - a.span[0]).slice(0, 5);
    const upcoming = spans.filter((m) => m.span[0] > eraYear && m.span[0] - eraYear <= 15).sort((a, b) => a.span[0] - b.span[0]).slice(0, 3);
    const mv = (m, text) => `<li><a href="${home}m/${m.id}/">${esc(pick(m.name, lang))}</a><span>${esc(text)}</span></li>`;
    const moveRows = [
      ...active.map((m) => mv(m, t.eraActive(m.span[0], m.span[1]))),
      ...upcoming.map((m) => mv(m, t.eraUpcoming(m.span[0] - eraYear, m.span[0]))),
    ].join('');
    const filmRows = (idx.yearFilms.get(eraYear) || []).sort((a, b) => b.score - a.score).slice(0, 4).map((f) => {
      const o = idx.byId.get(f.id);
      return `<li><a href="${link(f.id)}">${esc(lang === 'ja' ? (f.title.ja || f.title.en) : (f.title.en || f.title.ja))}</a><span>${esc(pick(o.name, lang))}</span></li>`;
    }).join('');
    const peersBox = peers.length ? `<details class="era-peers"><summary>${esc(t.peersTitle(d.born))}</summary>${peersChart()}</details>` : '';
    if (!moveRows && !filmRows && !peersBox) return '';
    return `<details class="cinema-card">
      <summary>${cardIcon('world')}<span class="cinema-card-text"><strong>${esc(t.eraYearTitle(eraYear))}</strong><span>${esc(eraFromFilm ? t.eraYearLeadFilm : t.eraYearLeadBorn)}</span></span></summary>
      <div class="cinema-card-body era-body">
        ${moveRows ? `<h4 class="era-h">${esc(t.eraMoves)}</h4><ul class="era-list">${moveRows}</ul>` : ''}
        ${filmRows ? `<h4 class="era-h">${esc(t.eraFilms)}</h4><ul class="era-list">${filmRows}</ul>` : ''}
        <p class="era-more"><a href="${home}year/#${eraYear}">${esc(t.peersYear(eraYear))}</a></p>
        ${peersBox}
      </div>
    </details>`;
  })();
  const posText = artisticOn ? positionText(position(d, idx.movements), t.artistic, label) : '';
  const posHtml = posText ? `<p class="artistic-note">${esc(posText)}</p>` : '';
  const tagsHtml = (settings || artisticIdentities) ? `<div class="deep-profile-block">
    ${artisticIdentities ? `<div class="profile-tag-group"><span class="profile-label">${esc(lang === 'ja' ? '表現上の個性' : 'Artistic identity')}</span><div class="profile-identity-list profile-themes">${artisticIdentities}</div></div>` : ''}
    ${posHtml}
    ${settings ? `<div class="profile-tag-group"><span class="profile-label">${esc(lang === 'ja' ? '世界観' : 'Setting')}</span><div class="profile-tags profile-themes">${settings}</div></div>` : ''}
  </div>` : '';
  const shelvesHtml = shelves.length ? `<div class="deep-profile-block"><span class="profile-label">${esc(t.onShelves)}</span><div class="profile-shelves">${shelves.map(({ sh, films: fs }) => `<a href="${home}shelves/#${sh.id}"><span>${esc(sh.name[lang])}</span>${fs[0] ? `<small>${esc(lang === 'ja' ? `『${fs[0].ja}』` : fs[0].en)}</small>` : ''}</a>`).join('')}</div></div>` : '';
  const styleExplorationHtml = (tagsHtml || shelvesHtml) ? `<details class="cinema-card cinema-card-style">
    <summary><span class="cinema-card-text"><strong>${esc(t.styleTitle)}</strong><span>${esc(t.styleLead)}</span></span></summary>
    <div class="cinema-card-body">${tagsHtml}${shelvesHtml}</div>
  </details>` : '';

  const filmographyHtml = byDecade(films).map((g) => `
<section class="filmography-era">
  <h4 class="filmography-label">${g.label}</h4>
  ${g.items.map((f) => {
    const [mainT, subT, subLang] = lang === 'ja' ? [f.title.ja || f.title.en, f.title.en, 'en'] : [f.title.en || f.title.ja, f.title.ja, 'ja'];
    const sub = subT && subT !== mainT ? `<span class="orig" lang="${subLang}">${esc(subT)}</span>` : '';
    return `<article class="film" id="f${films.indexOf(f)}">
    <a class="year" href="../../year/#${f.year}" title="${t.sameYear}">${f.year}</a>
    <div><p class="title${f.line ? '' : ' solo'}">${esc(mainT)}${sub}${f.co_directors ? `<span class="co">${t.coDirected} ${f.co_directors.map(esc).join(t.listSep)}</span>` : ''}${(f._awards || []).map((a) => `<a class="award" href="${home}awards/#${a.festival}">${esc(awardLabel(a, lang))}</a>`).join('')}${kanBtn(d, f.year, f.title.ja, f.title.en)}</p>${f.line ? line(f.line) : ''}</div>
  </article>`;
  }).join('\n  ')}
</section>`).join('');

  const nextHtml = next.length ? `<ul class="next-recommendations">${next.map((c) => {
    const o = idx.byId.get(c.id);
    const why = c.why.kind === 'identity'
      ? t.nextIdentity(c.why.identities.map((identity) => esc(artisticIdentityLabel(identity, lang))).join(lang === 'ja' ? '・' : ', '))
      : c.why.kind === 'style'
        ? [...c.why.shelves.map((shelf) => t.nextShelf(esc(shelf.name[lang]))), ...(c.why.genres.length ? [t.nextGenres(c.why.genres.map((genre) => esc(genreLabel(genre, lang))).join(lang === 'ja' ? '・' : ', '))] : [])].join(lang === 'ja' ? ' / ' : ' · ')
        : c.why.kind === 'move'
          ? t.nextMove(c.why.movements.map((movement) => esc(movement.name[lang])).join(lang === 'ja' ? '・' : ', '))
          : '';
    const category = c.why.kind === 'influence' ? t.nextInfluenceCategory
      : c.why.kind === 'identity' ? t.nextIdentityCategory
        : c.why.kind === 'style' ? t.nextStyleCategory
          : t.nextMoveCategory;
    return `<li><a href="${home}d/${o.id}/"><span class="next-category">${esc(category)}</span><strong>${esc(pick(o.name, lang))}</strong>${why ? `<span class="why-detail">${esc(why)}</span>` : ''}${o.line ? `<span class="nl" lang="ja">${esc(o.line)}</span>` : ''}</a></li>`;
  }).join('')}</ul>` : '';

  const body = `
<section class="hero">
  <p class="en"${lang === 'en' ? ' lang="ja"' : ''}>${esc(otherName)}</p>
  <div class="kan-dir-row"><h1>${esc(pick(d.name, lang))}</h1><button type="button" class="kan-dir" data-d="${esc(d.id)}" data-dja="${esc(d.name.ja || d.name.en)}" data-den="${esc(d.name.en || d.name.ja)}" aria-pressed="false" hidden>＋</button></div>
  ${themeSentence}
  ${line(d.line, 'director-line')}
  <div class="profile-facts">${profileMetaHtml}${profileGenresHtml}</div>
</section>
<section class="deeper-exploration">
  <h2 class="deeper-title">${esc(t.deeperTitle)}</h2>
  <div class="cinema-cards">
    <details class="cinema-card cinema-card-work">
      <summary>${cardIcon('work')}<span class="cinema-card-text"><strong>${esc(t.careerTitle)}</strong><span>${esc(t.workLead)} · ${esc(t.worksCount(films.length))}</span>${d.partial ? `<span class="partial">${esc(t.partialNote)}</span>` : ''}</span></summary>
      <div class="cinema-card-body cinema-work-body">
        ${metaHtml}
        ${achievementsHtml}
        ${filmographyHtml}
      </div>
    </details>
    ${styleExplorationHtml}
    <details class="cinema-card">
      <summary>${cardIcon('lineage')}<span class="cinema-card-text"><strong>${esc(t.lineageTitle)}</strong><span>${esc(t.lineageCardLead)}</span></span></summary>
      <div class="cinema-card-body">
        ${mapHtml ? `<div class="cinema-map">${mapHtml}</div>` : ''}
        ${mapHtml ? `<a class="lineage-open" href="${home}lineage/?graph=1#${d.id}">${esc(t.lineageOpen)}</a>` : ''}
        ${!mapHtml ? `<p class="no-lineage">${t.noLineage}</p>` : ''}
      </div>
    </details>
    ${movesHtml ? `<details class="cinema-card">
      <summary>${cardIcon('era')}<span class="cinema-card-text"><strong>${esc(t.eraTitle)}</strong><span>${esc(t.eraLead)}</span></span></summary>
      <div class="cinema-card-body">
        ${movesHtml}
      </div>
    </details>` : ''}
    ${eraHtml}
  </div>
  <h3 class="deep-step">${esc(t.nextWhere)}</h3>
  <p class="next-lead">${esc(lang === 'ja' ? `『${pick(d.name, lang)}』から、次に進む道を選びます。` : `Choose where to go next from ${pick(d.name, lang)}.`)}</p>
  ${nextHtml}
</section>
`;
  return layout({
    lang, title: `${pick(d.name, lang)}｜${SITE}`, root, path: `d/${d.id}/`, body, current: 'directors',
    description: d.line || undefined,
    tail: `<script>
// URL の #f番号 で作品へ来たときは、折りたたみを開いてから、その作品まで進む
(function () {
  function go() { var el = location.hash && document.getElementById(location.hash.slice(1)); if (!el) return; var p = el.closest('details'); if (p && !p.open) { p.open = true; el.scrollIntoView(); } }
  go(); window.addEventListener('hashchange', go);
  // 系譜の図が横にはみ出すときは、真ん中の監督が見える位置に寄せる
  var map = document.querySelector('.lmap'), me = map && map.querySelector('.me rect');
  if (me) map.scrollLeft += me.getBoundingClientRect().left + me.getBoundingClientRect().width / 2 - map.getBoundingClientRect().left - map.clientWidth / 2;
  var cinemaMap = document.querySelector('.cinema-map');
  var lineageOpen = document.querySelector('.lineage-open');
  if (cinemaMap && lineageOpen) cinemaMap.addEventListener('click', function (ev) {
    if (ev.target.closest && ev.target.closest('a')) return;
    window.location.href = lineageOpen.getAttribute('href');
  });
})();
</script>`,
  });
}

// 監督ページの小さい系譜図（ビルド時に SVG にする）。列は -2, -1, 0（本人）, +1, +2
const MAP_MAX = 3; // 1列に並べる人数。4人目からは「ほかN人」
function lineageMap(id, idx, lang, link) {
  const t = T[lang];
  const born = (x) => idx.byId.get(x).born || 9999;
  const side = (map, key) => {
    const seen = new Set([id]);
    const take = (from) => {
      const groups = from.map((p) => {
        const next = (map.get(p) || []).filter((e) => !e.mutual).map((e) => e[key]).sort((a, b) => born(a) - born(b));
        return next.filter((c) => !seen.has(c) && seen.add(c)).map((c) => ({ id: c, parent: p }));
      });
      // 1人の監督の線だけで埋まらないように、親ごとに順番に1人ずつ選ぶ。並びは親の順（線が交わらないように）
      const picked = new Set();
      for (let i = 0; picked.size < MAP_MAX && groups.some((g) => g[i]); i++) {
        for (const g of groups) if (g[i] && picked.size < MAP_MAX) picked.add(g[i]);
      }
      const all = groups.flat();
      return { shown: all.filter((n) => picked.has(n)), more: all.length - picked.size };
    };
    const g1 = take([id]);
    return [g1, take(g1.shown.map((n) => n.id))];
  };
  const left = side(idx.incoming, 'from'), right = side(idx.outgoing, 'to');
  const cols = [[-2, left[1]], [-1, left[0]], [0, { shown: [{ id }], more: 0 }], [1, right[0]], [2, right[1]]]
    .filter(([, c]) => c.shown.length);
  if (cols.length < 2) return '';
  const W = 162, H = 32, GX = 36, GY = 10, TOP = 28;
  const rows = Math.max(...cols.map(([, c]) => c.shown.length + (c.more ? 1 : 0)));
  const height = TOP + rows * (H + GY);
  const first = cols[0][0], width = (cols[cols.length - 1][0] - first) * (W + GX) + W;
  const pos = new Map(); // 「列:id」→ 左上の座標
  for (const [g, c] of cols) {
    const x = (g - first) * (W + GX), y0 = TOP + ((rows - c.shown.length - (c.more ? 1 : 0)) * (H + GY)) / 2;
    c.shown.forEach((n, i) => pos.set(`${g}:${n.id}`, { x, y: y0 + i * (H + GY) }));
    c.x = x; c.moreY = y0 + c.shown.length * (H + GY) + H / 2;
  }
  let lines = '', nodes = '';
  for (const [g, c] of cols) {
    const color = `style="--g:var(--gen-${Math.abs(g)})"`;
    for (const n of c.shown) {
      const p = pos.get(`${g}:${n.id}`), o = idx.byId.get(n.id);
      if (g !== 0) {
        const q = pos.get(`${g - Math.sign(g)}:${n.parent}`);
        const [a, b] = g < 0 ? [p, q] : [q, p]; // 左（影響を与えた側）から右へ
        const x1 = a.x + W, y1 = a.y + H / 2, x2 = b.x, y2 = b.y + H / 2, m = (x1 + x2) / 2;
        lines += `<path ${color} d="M${x1} ${y1}C${m} ${y1} ${m} ${y2} ${x2} ${y2}"/>`;
      }
      const name = pick(o.name, lang);
      const size = Math.min(13, Math.floor(((W - 16) / ([...name].length * (/[^\x00-\u024f]/.test(name) ? 1 : 0.56))) * 10) / 10);
      nodes += `<a href="${link(n.id)}" class="${g === 0 ? 'me' : ''}" ${color}><rect x="${p.x}" y="${p.y}" width="${W}" height="${H}" rx="16"/><text x="${p.x + W / 2}" y="${p.y + H / 2}" font-size="${size}">${esc(name)}</text></a>`;
    }
    // 「ほかN人」は、このページの監督の系譜ページへ（全員をたどれる）
    if (c.more) nodes += `<a href="${link(id)}"><text class="more" x="${c.x + W / 2}" y="${c.moreY}">${t.mapMore(c.more)}</text></a>`;
  }
  const heads = [[-1, t.mapIn], [1, t.mapOut]].map(([g, label]) => {
    const c = cols.find((x) => x[0] === g);
    return c ? `<text class="head" x="${c[1].x + W / 2}" y="10">${label}</text>` : '';
  }).join('');
  return `<div class="lmap"><svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="group" aria-label="${t.mapTitle}">${heads}<g class="links">${lines}</g>${nodes}</svg></div>`;
}

// 名画座の枠（観帳に置く。中身は assets/kancho.js が描く）
const meigaza = (t) => `<section class="kan-pick" id="kanPickSec">
<div class="ticket">
  <div class="tk-main"><h2 class="kp-h">${t.kanPick}</h2><button type="button" id="kanPick" class="kan-btn kan-pick-btn" data-again="${esc(t.kanPickAgain)}">${t.kanPickBtn}</button><p class="kp-lead">${t.kanPickShort}</p><p class="kp-empty">${t.kanPickEmpty}</p><details class="kp-how"><summary>${t.kanPickHow}</summary><p>${t.kanPickAbout}</p></details></div>
  <div class="tk-stub"><span class="tk-admit">${t.kanAdmit}</span></div>
</div>
<div class="kan-week" id="kanWeek" aria-live="polite" hidden></div></section>`;

function kanchoPage(lang) {
  const t = T[lang];
  const body = `
<section class="hero kan-hero">
  <h1>${t.kanTitle}</h1>
  <p class="kan-lead">${t.kanLead}</p>
</section>
<p class="kan-import" id="kanImport" hidden></p>
${meigaza(t)}
<details class="fold kan-roots-sec"><summary><h2 class="rule">${t.kanRoots}<span class="count" id="kanRootsN"></span></h2></summary><ul class="kan-roots" id="kanRoots" data-line="${esc(t.kanRootsLine('{name}', '{n}', '{all}'))}"></ul><p class="kan-empty" id="kanRootsHint">${t.kanRootsHint}</p></details>
<details class="fold kan-fold" id="kanDirBox" open><summary><h2 class="rule">${t.kanDirs}<span class="count" id="kanDirN"></span></h2></summary><ul class="kan-list kan-dirs" id="kanDirs"></ul><p class="kan-empty" id="kanDirEmpty" hidden>${t.kanDirEmpty}</p></details>
<details class="fold kan-fold" id="kanWantBox" open><summary><h2 class="rule">${t.kanWant}<span class="count" id="kanWantN"></span></h2></summary><ul class="kan-list" id="kanWant"></ul><p class="kan-empty" id="kanWantEmpty" hidden>${t.kanEmpty}</p></details>
<details class="fold kan-fold" id="kanSeenBox"><summary><h2 class="rule">${t.kanSeen}<span class="count" id="kanSeenN"></span></h2></summary><ul class="kan-list" id="kanSeen"></ul></details>
<section class="kan-tools"><p class="kan-note">${t.kanNote}</p><button type="button" id="kanExport" class="kan-btn">${t.kanExport}</button><span id="kanExportMsg" class="kan-msg" aria-live="polite"></span></section>`;
  return layout({ lang, title: `${t.kanTitle}｜${SITE}`, root: '../../', path: 'kancho/', body, current: 'kancho', description: t.kanLead });
}

function tagGuidePage(lang, { path, title, lead, note, indexLabel, items }) {
  const t = T[lang];
  const sortedItems = [...items].sort((a, b) => a.label.localeCompare(b.label, lang));
  const index = `<nav class="tag-guide-index" aria-label="${esc(indexLabel)}">${sortedItems.map((item) => `<a href="#${item.id}">${esc(item.label)}</a>`).join('')}</nav>`;
  const entries = sortedItems.map((item) => {
    const tagged = [...item.directors].sort((a, b) => pick(a.name, lang).localeCompare(pick(b.name, lang), lang));
    const people = tagged.length
      ? `<details class="tag-guide-directors-disclosure">
  <summary><span class="tag-guide-toggle-show">${esc(t.identityShowDirectors)}</span><span class="tag-guide-toggle-hide">${esc(t.identityHideDirectors)}</span></summary>
  <ul class="tag-guide-directors">${tagged.map((d) => `<li><a href="../d/${d.id}/">${esc(pick(d.name, lang))}</a></li>`).join('')}</ul>
</details>`
      : `<p class="tag-guide-empty">${esc(t.identityNoDirectors)}</p>`;
    return `<section class="tag-guide-entry" id="${item.id}">
  <div class="tag-guide-entry-heading"><h2>${esc(item.label)}</h2><span>${esc(t.identityDirectorCount(tagged.length))}</span></div>
  <div class="tag-guide-explanation">
    ${item.fields.map((field) => `<p${field.analogy ? ' class="tag-guide-analogy"' : ''}>${field.label ? `<strong>${esc(field.label)}</strong>` : ''}${esc(field.text)}</p>`).join('')}
  </div>
  ${people}
</section>`;
  }).join('\n');
  const body = `
<section class="page-intro tag-guide-intro">
  <h1>${esc(title)}</h1>
  <p>${esc(lead)}</p>
  <p class="tag-guide-note">${esc(note)}</p>
  ${index}
</section>
<div class="tag-guide-list">${entries}</div>`;
  return layout({
    lang,
    title: `${title}｜${SITE}`,
    root: '../../',
    path,
    body,
    current: 'directors',
    description: lead,
  });
}

function artisticIdentityPage(lang, directors) {
  const t = T[lang];
  const items = Object.keys(ARTISTIC_IDENTITIES).map((id) => {
    const description = ARTISTIC_IDENTITY_DESCRIPTIONS[id];
    return {
      id,
      label: artisticIdentityLabel(id, lang),
      directors: directors.filter((d) => (d.artistic_identities || []).includes(id)),
      fields: [
        { label: t.identityBackground, text: description.background[lang] },
        { label: t.identityFocus, text: description.focus[lang] },
        { label: t.identityAnalogy, text: description.analogy[lang], analogy: true },
      ],
    };
  });
  return tagGuidePage(lang, {
    path: 'identity/',
    title: t.identityPageTitle,
    lead: t.identityPageLead,
    note: t.identityPageNote,
    indexLabel: t.identityIndexLabel,
    items,
  });
}

function genrePage(lang, directors) {
  const t = T[lang];
  const items = Object.keys(GENRES).map((id) => {
    const description = GENRE_DESCRIPTIONS[id];
    return {
      id,
      label: genreLabel(id, lang),
      directors: directors.filter((d) => (d.genres || []).includes(id)),
      fields: [
        { text: description.definition[lang] },
        { label: t.genreFocus, text: description.focus[lang] },
      ],
    };
  });
  return tagGuidePage(lang, {
    path: 'genres/',
    title: t.genrePageTitle,
    lead: t.genrePageLead,
    note: t.genrePageNote,
    indexLabel: t.genreIndexLabel,
    items,
  });
}

function homePage(lang, directors, quote) {
  const t = T[lang];
  const root = '../';
  const facets = [
    { id: 'genre', field: 'genres', title: lang === 'ja' ? 'ジャンル' : 'Genre', label: genreLabel },
    { id: 'identity', field: 'artistic_identities', title: lang === 'ja' ? '表現上の個性' : 'Artistic identity', label: artisticIdentityLabel }
  ];
  const facetGroup = (facet) => {
    const values = [...new Set(directors.flatMap((d) => d[facet.field] || []))]
      .sort((a, b) => facet.label(a, lang).localeCompare(facet.label(b, lang), lang));
    const chips = values.map((value) => `<button type="button" class="cchip tag-filter" data-facet="${facet.id}" data-value="${esc(value)}" aria-pressed="false">${esc(facet.label(value, lang))}</button>`).join('');
    return `<section class="facet-group" aria-labelledby="facet-${facet.id}-title"><h2 class="facet-title" id="facet-${facet.id}-title">${facet.title}</h2><div class="cchips facet-chips" role="group" aria-labelledby="facet-${facet.id}-title">${chips}</div></section>`;
  };
  const [genreFacet, ...advancedFacets] = facets;
  // 監督は名前順の1リスト。検索欄に触れるとGenre・地域・詳細タグの絞り込みを表示する
  const body = `
<section class="home-first">
  <img class="home-seal" src="${root}assets/icon.svg" alt="" width="56" height="56">
  <h1>${t.tagline}</h1>
  <p class="home-lead">${t.homeLead}</p>
  <div class="find">
    <label for="find" class="sr">${t.homeFindLabel}</label>
    <input id="find" type="search" placeholder="${t.homeFindPlaceholder}" autocomplete="off">
  </div>
  <div class="home-filters" id="homeFilters" hidden>
    ${facetGroup(genreFacet)}
    <details class="advanced-facets">
      <summary>${lang === 'ja' ? 'その他のタグで絞り込む' : 'More tag filters'} <span id="extraTagCount" class="filter-count" hidden></span></summary>
      <section class="facet-group" aria-labelledby="facet-region-title">
        <h2 class="facet-title" id="facet-region-title">${t.byRegion}</h2>
        <div class="cchips facet-chips" id="regions" role="group" aria-labelledby="facet-region-title">${regionChips(directors, (d) => d._region, lang, t.allDirectors, false)}</div>
      </section>
      ${advancedFacets.map(facetGroup).join('')}
    </details>
  </div>
  <p class="found" id="found" hidden></p>
  <ul class="names" id="list">${directors.map((d) => {
    const tags = {
      genre: d.genres || [],
      identity: d.artistic_identities || []
    };
    const find = [d.name.ja, d.name.en, d._country?.ja, d._country?.en].filter(Boolean).join(' ');
    return `<li hidden data-region="${esc(d.region)}" data-find="${esc(find)}" data-genre="${esc(tags.genre.join(' '))}" data-identity="${esc(tags.identity.join(' '))}"><a href="d/${d.id}/">${esc(pick(d.name, lang))}</a><span class="sub">${[years(d), esc(d._country[lang])].filter(Boolean).join(' · ')}</span>${d.line ? `<span class="dline" lang="ja">${esc(d.line)}</span>` : ''}</li>`;
  }).join('')}</ul>
  <p class="found" id="ffound" hidden></p>
  <ul class="names films-found" id="flist"></ul>
  <section class="home-journey" aria-label="${esc(t.homeJourneyLabel)}">
    <svg class="home-journey-route" viewBox="0 0 900 130" aria-hidden="true" focusable="false">
      <path d="M22 52 C95 52 132 28 210 31 C250 33 255 72 300 72 C345 72 347 32 307 30 C275 28 274 52 320 51 C400 50 450 38 500 42 C530 44 546 30 560 18 C580 2 620 2 642 18 C672 40 672 82 642 104 C620 122 580 122 558 100 C536 78 542 48 566 38 C584 31 604 37 608 51 C612 64 600 72 590 64 C580 56 587 45 598 48 C614 52 623 62 638 58 C654 54 662 39 682 38 C712 20 750 24 790 24 C810 24 822 23 836 22"></path>
      <circle cx="22" cy="52" r="5"></circle>
      <circle cx="836" cy="22" r="5"></circle>
    </svg>
    <ol class="home-journey-steps">${t.homeJourney.map((step) => `<li><strong>${esc(step.title)}</strong><span>${esc(step.text)}</span></li>`).join('')}</ol>
  </section>
</section>
<div class="home-rest">
${quote.html}
</div>`;
  // 監督名・国名で検索し、地域とタグの絞り込みを組み合わせる
  const tail = `<script>
(function () {
  var input = document.getElementById('find'), found = document.getElementById('found');
  var filtersBox = document.getElementById('homeFilters'), extraTagCount = document.getElementById('extraTagCount');
  var rows = [].slice.call(document.querySelectorAll('#list li'));
  function norm(s) { return s.normalize('NFKD').replace(/[\\u0300-\\u036f]/g, '').toLowerCase().replace(/澤/g, '沢').replace(/[邊邉]/g, '辺').replace(/[﨑嵜]/g, '崎').replace(/髙/g, '高'); } // 旧字体も同じ字として探す
  rows.forEach(function (r) {
    r._k = norm(r.getAttribute('data-find'));
    r._region = r.getAttribute('data-region');
    r._tags = {
      genre: new Set(r.getAttribute('data-genre').split(' ').filter(Boolean)),
      identity: new Set(r.getAttribute('data-identity').split(' ').filter(Boolean))
    };
  });
  var cc = null, regionChips = [].slice.call(document.querySelectorAll('#regions .cchip'));
  regionChips.forEach(function (b) {
    b.addEventListener('click', function () {
      cc = cc === b.getAttribute('data-c') ? null : b.getAttribute('data-c');
      regionChips.forEach(function (x) { x.setAttribute('aria-pressed', x.getAttribute('data-c') === cc ? 'true' : 'false'); });
      run();
    });
  });
  var selected = { genre: new Set(), identity: new Set() };
  [].slice.call(document.querySelectorAll('.tag-filter')).forEach(function (b) {
    b.addEventListener('click', function () {
      var group = selected[b.getAttribute('data-facet')], value = b.getAttribute('data-value');
      if (group.has(value)) group.delete(value); else group.add(value);
      b.setAttribute('aria-pressed', group.has(value) ? 'true' : 'false');
      run();
    });
  });
  function matchesFacet(values, active, requireAll) {
    return !active.size || (requireAll
      ? Array.from(active).every(function (value) { return values.has(value); })
      : Array.from(active).some(function (value) { return values.has(value); }));
  }
  function run() {
    var words = norm(input.value).split(/[\\s　]+/).filter(Boolean), n = 0;
    var hasTags = Object.keys(selected).some(function (key) { return selected[key].size > 0; });
    var any = !!(cc || words.length || hasTags);
    rows.forEach(function (r) {
      var hit = any
        && (!cc || cc === '*' || r._region === cc)
        && words.every(function (w) { return r._k.indexOf(w) >= 0; })
        && matchesFacet(r._tags.genre, selected.genre, true)
        && matchesFacet(r._tags.identity, selected.identity);
      r.hidden = !hit; if (hit) n++;
    });
    found.textContent = any ? n + ${JSON.stringify(t.peopleUnit)} : ''; found.hidden = !any;
    var advancedSelected = (cc ? 1 : 0) + selected.identity.size;
    extraTagCount.textContent = advancedSelected ? ${JSON.stringify(lang === 'ja' ? '選択中 ' : 'selected ')} + advancedSelected : '';
    extraTagCount.hidden = !advancedSelected;
    lastN = n; films(words);
  }
  // 映画は名前で探す。データは最初に文字を打ったときに読みこむ（assets/data/films/ の年代ごとのファイル）
  var fdata = null, loading = false, flist = document.getElementById('flist'), ffound = document.getElementById('ffound');
  var LANG = ${JSON.stringify(lang)}, MAX = 60, lastN = 0;
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function films(words) {
    if (!words.length) { flist.innerHTML = ''; ffound.hidden = true; return; }
    if (!fdata) {
      if (!loading) { loading = true; Promise.all([KDATA.core(), KDATA.films('all')]).then(function (r) { var C = r[0], d = {}; C.directors.forEach(function (x) { if (x.hasPage) d[x.id] = [x.name.ja || x.name.en, x.name.en || x.name.ja, x.region ? x.region.code : '']; }); var ord = {}; C.directors.forEach(function (x, i) { ord[x.id] = i; }); fdata = { d: d, f: r[1].filter(function (x) { return x[4] !== null && d[x[3]]; }).sort(function (a, b) { return ord[a[3]] - ord[b[3]] || a[4] - b[4]; }) }; fdata.f.forEach(function (x) { x._k = norm((x[0] || '') + ' ' + (x[1] || '')); }); run(); }).catch(function () {}); }
      return;
    }
    var hits = fdata.f.filter(function (x) { var d = fdata.d[x[3]]; return (!cc || cc === '*' || d[2] === cc) && words.every(function (w) { return x._k.indexOf(w) >= 0; }); });
    ffound.textContent = hits.length ? ${JSON.stringify(t.filmsHead)} + ' ' + hits.length + ${JSON.stringify(t.filmsUnit)} : ''; ffound.hidden = !hits.length;
    if (hits.length && !lastN) found.hidden = true; // 監督が0人で映画が見つかったときは「0人」を出さない
    flist.innerHTML = hits.slice(0, MAX).map(function (x) {
      var dn = fdata.d[x[3]], title = LANG === 'ja' ? (x[0] || x[1]) : (x[1] || x[0]);
      return '<li><a href="d/' + x[3] + '/#f' + x[4] + '">' + esc(title) + '</a><span class="sub">' + x[2] + ' · ' + esc(LANG === 'ja' ? dn[0] : dn[1]) + '</span></li>';
    }).join('') + (hits.length > MAX ? '<li class="more">' + ${JSON.stringify(t.filmsMore)} + '</li>' : '');
  }
  // 絞り込みは、検索の欄に触れたら出す（出したあとは隠さない）
  function showFilters() { filtersBox.hidden = false; }
  var tagQuery = new URLSearchParams(location.search).get('q');
  if (tagQuery) input.value = tagQuery;
  input.addEventListener('focus', showFilters);
  input.addEventListener('input', run);
  if (input.value || document.activeElement === input) showFilters();
  if (input.value) run();

})();
</script>`;
  return layout({ lang, title: `${SITE} — Kantokuchō`, root, path: '', body, current: 'directors', description: t.homeLead.replace('<br>', ''), tail: tail + quote.tail });
}

export function buildIchigyo(data, out) {
  const idx = index(data);
  idx.movements = data.movements || [];
  // その年に撮られた、よく知られた作品（同じ年ページと同じ点数）
  const fame = fameScores(data);
  idx.yearFilms = new Map();
  for (const d of data.directors) for (const f of d.films || []) {
    const score = fame[`${d.id}|${f.title?.ja || f.title?.en}`];
    if (!score || !Number.isInteger(f.year)) continue;
    if (!idx.yearFilms.has(f.year)) idx.yearFilms.set(f.year, []);
    idx.yearFilms.get(f.year).push({ score, title: f.title, id: d.id });
  }
  const withPages = data.directors.filter(hasPage);
  // 監督ごとに、入っている運動（仲間）
  const movesOf = new Map();
  for (const m of data.movements || []) for (const id of m.members) {
    if (!movesOf.has(id)) movesOf.set(id, []);
    movesOf.get(id).push(m);
  }
  // 監督ごとに、入っている棚（棚の名前と、その棚での作品）
  const shelvesOf = new Map();
  for (const sh of data.shelves || []) for (const row of sh.directors || []) {
    if (!shelvesOf.has(row.id)) shelvesOf.set(row.id, []);
    shelvesOf.get(row.id).push({ sh, films: row.films || [] });
  }
  // 次に会う監督は、影響先・作家性・棚/ジャンル・同じ運動の順に1人ずつ選ぶ
  const pageIds = new Set(withPages.map((x) => x.id));
  const hash = (str) => { let h = 2166136261; for (const ch of str) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
  const nextOf = new Map();
  for (const d of withPages) {
    const selected = new Set();
    const recommendations = [];
    const add = (candidate, why) => {
      if (!candidate || candidate.id === d.id || selected.has(candidate.id) || !pageIds.has(candidate.id)) return false;
      selected.add(candidate.id);
      recommendations.push({ id: candidate.id, why });
      return true;
    };

    const influence = (idx.incoming.get(d.id) || [])
      .map((edge) => ({ id: edge.from }))
      .filter((candidate) => pageIds.has(candidate.id))
      .sort((a, b) => hash(d.id + a.id) - hash(d.id + b.id))[0];
    add(influence, { kind: 'influence' });

    const identityMatches = withPages.map((o) => ({
      id: o.id,
      identities: (d.artistic_identities || []).filter((identity) => (o.artistic_identities || []).includes(identity)),
    })).filter((o) => o.id !== d.id && o.identities.length)
      .sort((a, b) => b.identities.length - a.identities.length || hash(d.id + a.id) - hash(d.id + b.id));
    const similar = identityMatches.find((candidate) => !selected.has(candidate.id));
    if (similar) add(similar, { kind: 'identity', identities: similar.identities });

    const shelfIds = new Set((shelvesOf.get(d.id) || []).map(({ sh }) => sh.id));
    const styleMatches = withPages.map((o) => ({
      id: o.id,
      shelves: (shelvesOf.get(o.id) || []).filter(({ sh }) => shelfIds.has(sh.id)).map(({ sh }) => sh),
      genres: (d.genres || []).filter((genre) => (o.genres || []).includes(genre)),
    })).filter((o) => o.id !== d.id && (o.shelves.length || o.genres.length))
      .sort((a, b) => (b.shelves.length * 2 + b.genres.length) - (a.shelves.length * 2 + a.genres.length) || hash(d.id + a.id) - hash(d.id + b.id));
    const style = styleMatches.find((candidate) => !selected.has(candidate.id));
    if (style) add(style, { kind: 'style', shelves: style.shelves, genres: style.genres });

    const currentMovements = movesOf.get(d.id) || [];
    const movementMatches = withPages.map((o) => ({
      id: o.id,
      movements: currentMovements.filter((movement) => movement.members.includes(o.id)),
    })).filter((o) => o.id !== d.id && o.movements.length)
      .sort((a, b) => b.movements.length - a.movements.length || hash(d.id + a.id) - hash(d.id + b.id));
    const movement = movementMatches.find((candidate) => !selected.has(candidate.id));
    if (movement) add(movement, { kind: 'move', movements: movement.movements });

    nextOf.set(d.id, recommendations);
  }
  // 共通のスタイル（全ページが読む）は assets/ のいちばん上に置く
  mkdirSync(join(out, 'assets'), { recursive: true });
  copyFileSync(join(HERE, 'style.css'), join(out, 'assets', 'ichigyo.css'));
  // サイトのアイコン（ブラウザのタブ用の SVG と、スマホのホーム画面用の PNG）
  copyFileSync(join(HERE, 'icon.svg'), join(out, 'assets', 'icon.svg'));
  copyFileSync(join(HERE, 'apple-touch-icon.png'), join(out, 'assets', 'apple-touch-icon.png'));
  copyFileSync(join(HERE, 'og.png'), join(out, 'assets', 'og.png'));
  copyFileSync(join(HERE, 'kancho.js'), join(out, 'assets', 'kancho.js')); // 観帳（全ページが読む） // 共有したときの画像（全ページ共通）
  // 全ページで分けあうデータ（assets/data/。検索・観帳・系譜・同じ年などが読む）
  buildData(data, out);
  for (const lang of LANGS) {
    const sorted = [...withPages].sort((a, b) => pick(a.name, lang).localeCompare(pick(b.name, lang), lang));
    writePage(out, [lang], homePage(lang, sorted, quoteSection(data, lang)));
    writePage(out, [lang, 'kancho'], kanchoPage(lang));
    writePage(out, [lang, 'identity'], artisticIdentityPage(lang, withPages));
    writePage(out, [lang, 'genres'], genrePage(lang, withPages));
    for (const d of withPages) writePage(out, [lang, 'd', d.id], directorPage(lang, d, idx, movesOf.get(d.id) || [], nextOf.get(d.id) || [], shelvesOf.get(d.id) || [], d.born ? sorted.filter((o) => o.born === d.born && o.id !== d.id) : []));
  }
  return withPages.length;
}
