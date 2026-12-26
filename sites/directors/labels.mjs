// 監督ページ・各ページで共通のタグの名前・説明（ジャンル・世界観・設定・形式・表現上の個性など）と、制作会社・作曲家の名前
import { esc } from '../../scripts/lib.mjs';
import { GENRES } from '../artistic.mjs';

export const genreLabel = (genre, lang) => GENRES[genre]?.[lang] || genre;

export const THEMES = {
  love: { ja: "愛", en: "Love" },
  marriage: { ja: "結婚", en: "Marriage" },
  relationship: { ja: "人間関係", en: "Relationships" },
  family: { ja: "家族", en: "Family" },
  communication: { ja: "コミュニケーション", en: "Communication" },
  desire: { ja: "欲望", en: "Desire" },
  obsession: { ja: "執着", en: "Obsession" },
  voyeurism: { ja: "覗き見", en: "Voyeurism" },
  identity: { ja: "アイデンティティ", en: "Identity" },
  memory: { ja: "記憶", en: "Memory" },
  time: { ja: "時間", en: "Time" },
  dream: { ja: "夢", en: "Dream" },
  loneliness: { ja: "孤独", en: "Loneliness" },
  death: { ja: "死", en: "Death" },
  fate: { ja: "運命", en: "Fate" },
  guilt: { ja: "罪責", en: "Guilt" },
  morality: { ja: "倫理", en: "Morality" },
  revenge: { ja: "復讐", en: "Revenge" },
  honor: { ja: "名誉", en: "Honor" },
  'human-nature': { ja: "人間の業", en: "Human nature" },
  power: { ja: "権力", en: "Power" },
  control: { ja: "支配", en: "Control" },
  surveillance: { ja: "監視", en: "Surveillance" },
  corruption: { ja: "腐敗", en: "Corruption" },
  'social-conflict': { ja: "社会的対立", en: "Social conflict" },
  class: { ja: "階級", en: "Class" },
  inequality: { ja: "格差", en: "Inequality" },
  labor: { ja: "労働", en: "Labor" },
  migration: { ja: "移民・亡命", en: "Migration and exile" },
  colonialism: { ja: "植民地", en: "Colonialism" },
  gender: { ja: "女性・ジェンダー", en: "Women and gender" },
  body: { ja: "身体", en: "The body" },
  cinema: { ja: "映画そのもの", en: "Cinema itself" },
  childhood: { ja: "子ども", en: "Childhood" },
  youth: { ja: "青春", en: "Youth" },
  'generational-change': { ja: "世代交代", en: "Generational change" },
  tradition: { ja: "伝統", en: "Tradition" },
  religion: { ja: "宗教", en: "Religion" },
  'everyday-life': { ja: "日常", en: "Everyday life" },
  paranoia: { ja: "被害妄想", en: "Paranoia" },
  nature: { ja: "自然", en: "Nature" },
};

export const themeLabel = (theme, lang) => THEMES[theme]?.[lang] || theme;

export const SETTINGS = {
  urban: { ja: '都市', en: 'Urban' },
  rural: { ja: '農村', en: 'Rural' },
  coastal: { ja: '沿岸', en: 'Coastal' },
  interior: { ja: '室内・家庭', en: 'Interiors' },
  road: { ja: '道・旅', en: 'Roads and journeys' },
  wilderness: { ja: '荒野・砂漠', en: 'Wilderness' },
  historical: { ja: '歴史的', en: 'Historical' },
  dystopian: { ja: 'ディストピア', en: 'Dystopian' },
  'post-apocalyptic': { ja: '終末後', en: 'Post-apocalyptic' },
  'war-torn': { ja: '戦禍', en: 'War-torn' }
};

export const settingLabel = (setting, lang) => SETTINGS[setting]?.[lang] || setting;

// 形式：作り方の分類（ジャンルは物語の型）
export const FORMS = {
  documentary: { ja: '記録映画', en: 'Documentary' },
  animation: { ja: 'アニメーション', en: 'Animation' },
  experimental: { ja: '実験映画', en: 'Experimental' },
  silent: { ja: 'サイレント', en: 'Silent' },
};

export const formLabel = (form, lang) => FORMS[form]?.[lang] || form;

// 作曲家（data/tags.yaml の composers）と制作会社（data/studios.yaml）。buildDirectors の頭で data から入れる
export let TAGDATA = { composers: {}, studios: {} };
export function setTagData(v) { TAGDATA = v; } // import した側では代入できないので、ここで差し替える

export const ARTISTIC_IDENTITIES = {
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

export const artisticIdentityLabel = (identity, lang) => ARTISTIC_IDENTITIES[identity]?.[lang] || identity;

export const ARTISTIC_IDENTITY_DESCRIPTIONS = {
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
// ひとことは日本語（英語版には line_en）。英訳がないときは lang="ja" を付けて日本語のまま出す。
export const line = (text, cls = 'line', lang = 'ja') =>
  text ? `<p class="${cls}" lang="${lang}">${esc(text)}</p>` : `<p class="${cls} empty">—</p>`;

// 監督ページの写真：7枚から、監督のIDで決める（ビルドのたびに変わらない、ばらばらの割り当て）
export const PHOTOS = [{ n: 1, file: "pic-1.svg", w: 1221, h: 1424 }, { n: 2, file: "pic-2.svg", w: 1334, h: 1613 }, { n: 3, file: "pic-3.svg", w: 1085, h: 1432 }, { n: 4, file: "pic-4.svg", w: 1064, h: 898 }, { n: 5, file: "pic-5.svg", w: 1254, h: 1100 }, { n: 6, file: "pic-6.svg", w: 1409, h: 1089 }, { n: 7, file: "pic-7.svg", w: 1043, h: 1449 }];
