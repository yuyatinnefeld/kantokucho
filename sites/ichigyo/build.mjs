// 監督帳：監督のページ（トップと /<lang>/d/<id>/）を、英語と日本語の両方で書き出す
import { buildData } from '../data/build.mjs';
import { mkdirSync, copyFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { layout, SITE } from '../layout.mjs';
import { writePage, regionChips, kanBtn } from '../common.mjs';
import { T, LANGS, pick } from '../i18n.mjs';
import { esc, years, byDecade, hasPage, isUnverified, index, LINE_MAX, awardLabel, dirLine, lineLang } from '../../scripts/lib.mjs';
import { movementGroup } from '../movements/cards.mjs';
import { quoteSection } from '../quotes/section.mjs';
import { fameScores } from '../year/fame.mjs';
import { GENRES, position, positionText } from '../artistic.mjs';
import { buildRecs } from '../recommend.mjs';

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
const themeLabel = (theme, lang) => THEMES[theme]?.[lang] || theme;

// テーマの定義。definition は何を指すか、focus はどう描かれるのを見るか
const THEME_DESCRIPTIONS = {
  love: {
    definition: { ja: "恋愛や情愛が、物語を動かす中心にある。", en: "Romantic or tender attachment drives the story." },
    focus: { ja: "結ばれることよりも、愛が人をどう変えるか。", en: "What love does to people, rather than whether they unite." },
  },
  marriage: {
    definition: { ja: "夫婦・結婚という関係そのものが、主題になっている。", en: "The couple or the institution of marriage is itself the subject." },
    focus: { ja: "続けること、壊れること、制度としての結婚の重さ。", en: "Continuing, breaking, and the weight of marriage as an institution." },
  },
  relationship: {
    definition: { ja: "恋愛でも家族でもない、友人・師弟・同僚などのつながりが軸。", en: "Bonds that are neither romantic nor familial: friends, mentors, colleagues." },
    focus: { ja: "距離のとり方、近づきすぎる危うさ、関係が変わる瞬間。", en: "How distance is kept, the danger of getting too close, the moment a bond shifts." },
  },
  family: {
    definition: { ja: "親子・きょうだいなど、家族の結びつきと断絶が軸。", en: "Ties and breaks within a family — parents, children, siblings — form the core." },
    focus: { ja: "食卓・家の中・世代の間で、何が受け継がれ、何が失われるか。", en: "What is passed on and what is lost around the table, in the house, between generations." },
  },
  communication: {
    definition: { ja: "言葉や気持ちが伝わらない、すれ違いが主題。", en: "Words and feelings fail to reach; missed connection is the subject." },
    focus: { ja: "会話のぎこちなさ、沈黙、伝わらなかった一言。", en: "Awkward talk, silence, the one thing left unsaid." },
  },
  desire: {
    definition: { ja: "性や所有、成功への欲が、登場人物を動かす。", en: "Sexual, possessive or ambitious wanting moves the characters." },
    focus: { ja: "欲がどこまで人を連れていくか、満たされたあとに残るもの。", en: "How far desire carries people, and what is left once it is satisfied." },
  },
  obsession: {
    definition: { ja: "ひとつの対象や考えから離れられない状態が主題。", en: "A fixation on one object or idea, impossible to let go." },
    focus: { ja: "執着が日常を侵食し、壊していく過程。", en: "How fixation eats away at ordinary life." },
  },
  voyeurism: {
    definition: { ja: "見ること、見られることが、物語の仕組みになっている。", en: "Looking and being looked at are built into how the story works." },
    focus: { ja: "カメラと観客が、覗き見る側に置かれる居心地の悪さ。", en: "The discomfort of putting camera and audience in the position of the watcher." },
  },
  identity: {
    definition: { ja: "性・民族・出自・役割など、「自分は何者か」の揺らぎが軸。", en: "Doubt about who one is — through gender, ethnicity, origin or role — is the axis." },
    focus: { ja: "名前や役割を失ったとき、人に何が残るか。", en: "What remains when a name or a role is lost." },
  },
  memory: {
    definition: { ja: "過去の記憶と、それがいまに残す影が軸。", en: "Past memory and the shadow it casts on the present." },
    focus: { ja: "記憶のあいまいさ、思い出す行為そのものの形。", en: "The uncertainty of memory and the shape of remembering itself." },
  },
  time: {
    definition: { ja: "時間の流れや、その見せ方そのものが主題。", en: "The passing of time, and how it is shown, is the subject." },
    focus: { ja: "長回し、反復、年月がつくる変化。", en: "Long takes, repetition, the change that years make." },
  },
  dream: {
    definition: { ja: "夢・幻想・無意識が、現実と並んで描かれる。", en: "Dreams, fantasy and the unconscious sit beside reality." },
    focus: { ja: "夢と現実の境目がほどける瞬間。", en: "The moment the border between dream and reality comes undone." },
  },
  loneliness: {
    definition: { ja: "ひとりであること、人から切り離されることが軸。", en: "Being alone, cut off from others, is central." },
    focus: { ja: "都市や家のなかで、孤独がどう形をとるか。", en: "The shapes loneliness takes in cities and homes." },
  },
  death: {
    definition: { ja: "死や喪失、それに向き合う時間が軸。", en: "Death, loss and the time spent facing them." },
    focus: { ja: "看取ること、残された人の沈黙、死が日常に混ざる感じ。", en: "Attending the dying, the silence of those left, death mixed into ordinary days." },
  },
  fate: {
    definition: { ja: "人の力を超えた巡り合わせが、人生を決めていく。", en: "Circumstance beyond human control shapes lives." },
    focus: { ja: "偶然と必然、抗うか受け入れるか。", en: "Chance and necessity; resisting or accepting." },
  },
  guilt: {
    definition: { ja: "自分の罪や過ちと向き合う、あるいは逃れようとする。", en: "Facing, or trying to escape, one’s own wrongdoing." },
    focus: { ja: "罪悪感が、人の振る舞いをどう歪めるか。", en: "How guilt bends behaviour." },
  },
  morality: {
    definition: { ja: "善悪の選択や、正しさとは何かが問われる。", en: "Choices of right and wrong; what justice requires." },
    focus: { ja: "白黒がつかない場面での、一人の決断。", en: "A single decision in a situation that will not resolve into black and white." },
  },
  revenge: {
    definition: { ja: "受けた傷への報復が、物語を動かす。", en: "Retaliation for a wrong drives the story." },
    focus: { ja: "復讐が何を満たし、何を壊すか。", en: "What revenge satisfies and what it destroys." },
  },
  honor: {
    definition: { ja: "面目・誇り・義理が、行動の理由になる。", en: "Face, pride and obligation govern what people do." },
    focus: { ja: "名誉のために、何を差し出すか。", en: "What people give up for honour." },
  },
  'human-nature': {
    definition: { ja: "人間の弱さ・残酷さ・矛盾そのものを見つめる。", en: "Looks directly at human weakness, cruelty and contradiction." },
    focus: { ja: "善人にも悪人にも通じる、逃れられない性。", en: "The unavoidable part of human beings that runs through saints and villains alike." },
  },
  power: {
    definition: { ja: "国家・組織・権威が、個人を動かし、押しつぶす。", en: "The state, organizations and authority move and crush individuals." },
    focus: { ja: "権力の持ち方、使い方、それに従う側の視線。", en: "How power is held and used, and how those beneath it look back." },
  },
  control: {
    definition: { ja: "個人間や制度による、管理と支配が主題。", en: "Management and domination between people or through systems." },
    focus: { ja: "見えない力で人を従わせる仕組み。", en: "Mechanisms that make people comply through unseen force." },
  },
  surveillance: {
    definition: { ja: "見張られること、記録されることが日常にある。", en: "Being watched and recorded is part of daily life." },
    focus: { ja: "監視する側とされる側の立場の入れ替わり。", en: "The swapping of positions between watcher and watched." },
  },
  corruption: {
    definition: { ja: "政治・警察・企業など、組織の腐りが描かれる。", en: "The rot inside politics, police and companies." },
    focus: { ja: "不正が日常になったとき、人はどう振る舞うか。", en: "How people behave once wrongdoing has become routine." },
  },
  'social-conflict': {
    definition: { ja: "民族・政治・世代・宗教などをめぐる、社会の亀裂が軸。", en: "Divisions in society over ethnicity, politics, generations or faith." },
    focus: { ja: "対立の中に置かれた個人の居場所。", en: "The place of an individual caught inside a conflict." },
  },
  class: {
    definition: { ja: "身分・貧富の上下が、人間関係や運命を決める。", en: "Rank and wealth decide relationships and fates." },
    focus: { ja: "階段・屋敷・食卓などに現れる、階級の見えない線。", en: "The invisible line of class seen in stairs, mansions, tables." },
  },
  inequality: {
    definition: { ja: "貧困や差別など、不平等そのものが主題。", en: "Poverty, discrimination and unfairness are themselves the subject." },
    focus: { ja: "持つ者と持たざる者の、同じ場所の見え方の違い。", en: "How the same place looks different to those who have and those who do not." },
  },
  labor: {
    definition: { ja: "働くこと、職場、失業が、暮らしの中心にある。", en: "Work, the workplace and unemployment are at the centre of life." },
    focus: { ja: "手の動き、時間の使い方、仕事が人から奪うもの。", en: "The movement of hands, the use of time, what work takes from people." },
  },
  migration: {
    definition: { ja: "国や土地を離れる・追われることが軸。", en: "Leaving or being driven from a country or home." },
    focus: { ja: "どこにも属さない感覚、言葉と習慣のずれ。", en: "The feeling of belonging nowhere, the gap in language and custom." },
  },
  colonialism: {
    definition: { ja: "植民地支配と、その後に残るもの。", en: "Colonial rule and what it leaves behind." },
    focus: { ja: "支配する側とされる側の視線、独立のあとの傷。", en: "The gaze of ruler and ruled, the wounds that remain after independence." },
  },
  gender: {
    definition: { ja: "女性の経験や、性別による役割・抑圧が主題。", en: "Women’s experience, and the roles and oppression tied to gender." },
    focus: { ja: "女性の視線から見た世界、役割を問い直す動き。", en: "The world seen through women’s eyes, and the questioning of roles." },
  },
  body: {
    definition: { ja: "身体の変化・痛み・欲が、物語の中心にある。", en: "Change, pain and appetite of the body are central." },
    focus: { ja: "皮膚・傷・動き。言葉の代わりに身体が語る場面。", en: "Skin, wounds, movement; scenes where the body speaks in place of words." },
  },
  cinema: {
    definition: { ja: "映画づくりや映画館など、映画について語る映画。", en: "Films about filmmaking, cinemas and cinema itself." },
    focus: { ja: "撮る側と撮られる側、虚構が現実に混ざる瞬間。", en: "Those who film and those filmed, the moment fiction mixes into reality." },
  },
  childhood: {
    definition: { ja: "子どもの目や、子ども時代が軸になっている。", en: "Children’s eyes and childhood are central." },
    focus: { ja: "大人の世界を、小さな背丈から見る。", en: "Seeing the adult world from a small height." },
  },
  youth: {
    definition: { ja: "若者の揺れ・反抗・出発が描かれる。", en: "The unsteadiness, rebellion and departures of young people." },
    focus: { ja: "何者でもない時間の、まぶしさと痛み。", en: "The glare and the pain of a time when one is not yet anyone." },
  },
  'generational-change': {
    definition: { ja: "世代の移り変わりと、価値観のずれが軸。", en: "The turning of generations and the gap in values." },
    focus: { ja: "継ぐこと、継げないこと、古いものが去ること。", en: "Inheriting, failing to inherit, the old passing away." },
  },
  tradition: {
    definition: { ja: "しきたり・風習・古い価値観との関わりが軸。", en: "Customs, rites and old values and how people relate to them." },
    focus: { ja: "守る人と、離れる人。", en: "Those who keep it and those who leave." },
  },
  religion: {
    definition: { ja: "信仰や宗教的な問いが、物語の底にある。", en: "Faith and religious questions lie underneath the story." },
    focus: { ja: "神の沈黙、信じること疑うこと。", en: "The silence of God, believing and doubting." },
  },
  'everyday-life': {
    definition: { ja: "何も起こらない暮らしの細部そのものを見つめる。", en: "Looks at the detail of ordinary life, in which little happens." },
    focus: { ja: "食事、掃除、移動。出来事ではなく時間。", en: "Meals, cleaning, commuting: time rather than events." },
  },
  paranoia: {
    definition: { ja: "疑いや不安が、現実の見え方を歪めていく。", en: "Suspicion and dread distort how reality looks." },
    focus: { ja: "見張られている感覚が、真実になっていく過程。", en: "How the sense of being watched becomes true." },
  },
  nature: {
    definition: { ja: "自然環境や動植物と、人間の関わりが軸。", en: "The relation between humans and the natural world, animals and plants." },
    focus: { ja: "人の小ささ、風景の力、自然が人に返すもの。", en: "The smallness of people, the force of landscape, what nature gives back." },
  },
};

const SETTINGS = {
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
const settingLabel = (setting, lang) => SETTINGS[setting]?.[lang] || setting;

// 形式：作り方の分類（ジャンルは物語の型）
const FORMS = {
  documentary: { ja: '記録映画', en: 'Documentary' },
  animation: { ja: 'アニメーション', en: 'Animation' },
  experimental: { ja: '実験映画', en: 'Experimental' },
  silent: { ja: 'サイレント', en: 'Silent' },
};
const formLabel = (form, lang) => FORMS[form]?.[lang] || form;
// 作曲家（data/tags.yaml の composers）と制作会社（data/studios.yaml）。buildIchigyo の頭で data から入れる
let TAGDATA = { composers: {}, studios: {} };
const composerLabel = (id, lang) => TAGDATA.composers[id]?.[lang] || id;
const studioLabel = (id, lang) => TAGDATA.studios[id]?.name?.[lang] || id;
const FORM_DESCRIPTIONS = {
  documentary: {
    definition: { ja: '現実の人や出来事を記録し、そこから語る映画。', en: 'Films that record real people and events and speak through them.' },
    focus: { ja: '撮る人と撮られる人の距離、編集や構成が真実をどう形づくるか。', en: 'The distance between filmmaker and subject, and how editing and structure shape what is true.' },
  },
  animation: {
    definition: { ja: '絵や人形、CG を一コマずつ動かしてつくる映画。', en: 'Films made by moving drawings, puppets or computer images frame by frame.' },
    focus: { ja: '実写では撮れない動きと世界、線や色がつくる感情。', en: 'Movement and worlds live action cannot capture, and the feeling carried by line and colour.' },
  },
  experimental: {
    definition: { ja: '物語や映画の約束ごとから離れ、映像そのものを探る映画。', en: 'Films that depart from story and convention to explore the image itself.' },
    focus: { ja: '見慣れた時間・空間のつなぎ方がどう壊され、組み替えられるか。', en: 'How familiar ways of joining time and space are broken and rebuilt.' },
  },
  silent: {
    definition: { ja: '音声が入る前の時代に、おもに撮られた映画。', en: 'Films made mainly before recorded sound.' },
    focus: { ja: '台詞なしで伝える表情・身ぶり・編集の力。映画の文法が生まれた時代。', en: 'The power of faces, gesture and editing without dialogue, in the era when film grammar was formed.' },
  },
};

// 世界観（舞台）の説明。definition は何を指すか、focus は映画でどこを見るか
// 場所（place）と、時代・状況（state）の2つの軸。ページはこの順にならぶ
const SETTING_AXES = [['place', ['urban', 'rural', 'coastal', 'interior', 'road', 'wilderness']], ['state', ['historical', 'war-torn', 'dystopian', 'post-apocalyptic']]];
const SETTING_DESCRIPTIONS = {
  urban: {
    definition: { ja: '街・集合住宅・路地・夜の繁華街など、人が密に暮らす場所が舞台。', en: 'Set in places where people live close together: streets, apartment blocks, alleys, the city at night.' },
    focus: { ja: '人との距離、孤独と匿名性、窓やネオンなど街の光。', en: 'Distance between people, loneliness and anonymity, the light of windows and neon.' },
  },
  rural: {
    definition: { ja: '田畑・山あい・小さな集落など、自然と暮らしが近い場所が舞台。', en: 'Set where life sits close to nature: fields, hills, small villages.' },
    focus: { ja: '土地の時間の流れ、共同体のしきたり、風景そのものの力。', en: 'The pace of the land, the customs of a community, the force of the landscape itself.' },
  },
  coastal: {
    definition: { ja: '海辺の町・港・島など、陸と海の境目が舞台。', en: 'Set at the edge of land and sea: seaside towns, harbours, islands.' },
    focus: { ja: '出発と帰還、境界を越える感覚、水平線がつくる広がり。', en: 'Departures and returns, the feeling of crossing a border, the openness of the horizon.' },
  },
  interior: {
    definition: { ja: '部屋・食卓・家の中など、閉じた空間が舞台。', en: 'Set in closed spaces: rooms, dining tables, the inside of a home.' },
    focus: { ja: '壁や窓がつくる距離、家族や夫婦の小さな動き、画面の外にある世界。', en: 'The distance made by walls and windows, small movements within a family or couple, the world kept off screen.' },
  },
  road: {
    definition: { ja: '車・列車・徒歩の旅など、移動そのものが舞台。', en: 'Set in movement itself: journeys by car, train or on foot.' },
    focus: { ja: '出会いとすれ違い、窓の外を流れる風景、目的地よりも途中。', en: 'Encounters and missed chances, scenery passing the window, the way rather than the destination.' },
  },
  wilderness: {
    definition: { ja: '荒野・砂漠・原生林など、人の手の届かない広い自然が舞台。', en: 'Set in vast nature beyond human reach: wilderness, deserts, forests.' },
    focus: { ja: '人の小ささ、自然との対峙、広い画面がつくる緊張。', en: 'The smallness of people, the confrontation with nature, tension in a wide frame.' },
  },
  historical: {
    definition: { ja: '過去の時代そのものが舞台。時代劇・伝記・歴史劇など。', en: 'Set in a past era itself: period dramas, biographies, historical epics.' },
    focus: { ja: '過去を通して現在をどう照らすか、当時の暮らしと価値観の再現。', en: 'How the past lights up the present, and how an era’s life and values are recreated.' },
  },
  dystopian: {
    definition: { ja: '管理や監視が行き過ぎた社会、歪んだ近未来が舞台。', en: 'Set in societies of excessive control and surveillance, or in a distorted near future.' },
    focus: { ja: '個人と体制の関係、人間らしさが何で測られるか。', en: 'The relation between individual and system, and how humanity is measured.' },
  },
  'post-apocalyptic': {
    definition: { ja: '文明が壊れたあとの世界が舞台。', en: 'Set in a world after civilization has collapsed.' },
    focus: { ja: '残された者が何を守り、何を手放すか。', en: 'What the survivors protect, and what they give up.' },
  },
  'war-torn': {
    definition: { ja: '戦争や紛争の傷あとが、舞台の中心にある場所。戦時下・戦後の廃墟など。', en: 'Set where the scars of war or conflict are central: wartime, ruins, the aftermath.' },
    focus: { ja: '日常に残る暴力の影、生き延びた人の記憶と沈黙。「歴史的」とは、戦争の傷が主題かどうかで分けた。', en: 'The shadow of violence in daily life, and the memory and silence of survivors. Separated from “historical” by whether the scars of war are the subject.' },
  },
};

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
// ひとことは日本語（英語版には line_en）。英訳がないときは lang="ja" を付けて日本語のまま出す。
const line = (text, cls = 'line', lang = 'ja') =>
  text ? `<p class="${cls}" lang="${lang}">${esc(text)}</p>` : `<p class="${cls} empty">—</p>`;


// 長いリストは折りたたむ（作品は FOLD_FILMS 本より多いとき、線は FOLD_EDGES 本より多いとき）
const FOLD_FILMS = 0, FOLD_EDGES = 0; // 作品と線の一覧は、いつも折りたたむ
const foldOpen = (on, title) => (on ? `<details class="fold" open><summary><h2 class="rule">${title}</h2></summary>` : '');
// side は見出しの右に置くもの（なくてよい）
const foldSection = (title, n, inner, open = false, side = '') => (n > FOLD_EDGES
  ? `<details class="fold"${open ? ' open' : ''}><summary><h2 class="rule">${title}<span class="count">${n}</span>${side}</h2></summary>${inner}</details>`
  : `<section><h2 class="rule">${title}${side}</h2>${inner}</section>`);

// DEEPER EXPLORATION のカードのアイコン（線だけ。色は style.css の --accent）
const CARD_ICONS = {
  // 作品：重なる2つの円（リールの抽象）
  work: '<path class="f" d="M9.8 4.2C13.4 3.6 15.6 7.2 14.7 10.6C14 14 10.8 16.2 7.6 15.3C4.4 14.4 3 11 4.2 7.8C5.2 5.6 7.4 4.6 10.4 4.9"/><path class="f" d="M15.6 9.6C18.8 9.8 20.4 12.6 19.7 15.4C19 18.2 16.2 19.6 13.6 18.9C10.8 18.2 9.8 15.6 10.4 13.2C11 11 12.6 9.6 14.6 9.2"/>',
  // 作家性：ゆるやかな葉のような形と、ひとすじの流れ
  style: '<path class="f" d="M12 3.5c4.3.9 7 4.2 6.6 8.6S14.7 20 10.6 19.3 4.2 15.5 5.2 11.2 8.4 4 12 3.5z"/><path d="M8.6 12.6c1.7-1.8 3.6-1.8 5.4-.2"/>',
  // 作曲家・制作会社：2つの音符
  crew: '<path d="M9.5 17.5V6.2l8.5-2v11.3"/><path class="f" d="M7.2 20c-1.6 0-2.6-.9-2.6-2s1-2 2.6-2 2.3.8 2.3 2-.9 2-2.3 2z"/><path class="f" d="M15.7 17.6c-1.6 0-2.6-.9-2.6-2s1-2 2.6-2 2.3.8 2.3 2-.9 2-2.3 2z"/>',
  // 同じ仲間：重なり合う3つの円
  era: '<path class="f" d="M9.6 4.4C12.6 4 14.2 7.2 13.6 9.8C13 12.6 10.6 14.6 8 14C5.2 13.4 3.8 10.6 4.4 8.2C5 5.8 7 4.4 10.2 4.8"/><path class="f" d="M15.8 4.2C18.8 4.6 20 7.6 19.4 10C18.8 12.6 16.4 14.6 13.8 14.2C11.2 13.8 10 11.2 10.6 8.6C11.2 6 13 4.4 15.6 4.7"/><path class="f" d="M12.6 10.2C15.4 10.4 16.8 13 16.4 15.6C16 18.2 13.8 20 11.4 19.5C8.8 19 7.2 16.8 7.8 14.4C8.4 12 10 10.4 12.8 10.7"/>',
  // その年の世界：中心から広がる波紋
  world: '<path class="f" d="M12.1 9.7C13.4 9.6 14.4 10.7 14.3 12C14.2 13.3 13.1 14.3 11.9 14.3C10.7 14.2 9.7 13.1 9.8 11.9C9.9 10.7 10.9 9.7 12.1 9.7"/><path class="f" opacity=".65" d="M12.3 5.8C15.6 5.7 18.3 8.5 18.1 11.9C17.9 15.3 15.3 18.1 11.8 18C8.5 17.9 5.8 15.2 5.9 11.8C6 8.5 8.9 5.9 12.3 5.8"/><path class="f" opacity=".35" d="M12.4 2.5C17.4 2.3 21.7 6.7 21.5 11.8C21.3 17 17 21.7 11.7 21.5C6.7 21.3 2.4 17 2.5 11.9C2.6 6.9 7.2 2.7 12.4 2.5"/>',
};
const cardIcon = (name) => `<svg class="cinema-card-icon" viewBox="0 0 24 24" aria-hidden="true">${CARD_ICONS[name]}</svg>`;

// ---- 監督ページ ----
// directorPage が ctx（言語・監督・リンクの作り方など）を作り、カードごとの関数に渡して組み立てる。

// 作品名は、その言語の題名を先に、なければもう一方
const filmTitle = (f, lang) => (lang === 'ja' ? f.title.ja || f.title.en : f.title.en || f.title.ja);
// タグの並べ方（日本語は「・」、英語は「, 」）
const tagJoin = (lang) => (lang === 'ja' ? '・' : ', ');

// 「意外な接点」の印：離れた2点を、点線の弧でつなぐ
const SURPRISE_ICON = '<svg class="next-icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="5" cy="17" r="2.2"/><circle cx="19" cy="7" r="2.2"/><path d="M7 15.5C10 13 9 9 12 8.5S16.5 8 17 8.7" stroke-dasharray="2.5 3"/><path d="M12 3v3M10.5 4.5h3" /></svg>';

// 同い年の監督：本人を含めて、年齢の軸の上に作品を点で置く。最初の1本が早い順
function peersChart(c) {
  const { lang, t, d, peers, link } = c;
  const age = (o, f) => f.year - o.born;
  const rows = [d, ...peers].map((o) => ({ o, ages: (o.films || []).map((f) => age(o, f)) }))
    .sort((a, b) => !!a.o.partial - !!b.o.partial || Math.min(...a.ages, 999) - Math.min(...b.ages, 999)); // 一部の作品しかない監督は、最初の1本が分からないので後ろ
  const all = rows.flatMap((r) => r.ages);
  if (!all.length) return `<p class="what">${peers.map((o) => `<a href="${link(o.id)}">${esc(pick(o.name, lang))}</a>`).join(t.listSep)}</p>`;
  const lo = Math.floor(Math.min(...all) / 10) * 10, hi = Math.ceil((Math.max(...all) + 1) / 10) * 10;
  const x = (a) => `${(((a - lo) / (hi - lo)) * 100).toFixed(2)}%`;
  const ticks = [];
  for (let a = lo; a <= hi; a += 10) ticks.push(a);
  const row = ({ o, ages }) => {
    const first = ages.length ? Math.min(...ages) : null;
    const meta = `${esc(o._country[lang])}${first != null && !o.partial ? ` ・ ${t.peersFirst(first)}` : ''}${o.partial ? ` ・ ${t.partialNote}` : ''}`;
    const oline = dirLine(o, lang) ? `<span class="pline" lang="${lineLang(o, lang)}">${esc(dirLine(o, lang))}</span>` : '';
    const grid = ticks.map((a) => `<i class="pgrid" style="left:${x(a)}"></i>`).join('');
    const span = ages.length ? `<i class="pspan" style="left:${x(first)};width:calc(${x(Math.max(...ages))} - ${x(first)})"></i>` : '';
    const dots = (o.films || []).map((f) => `<i class="pdot${f._awards ? ' gold' : ''}" style="left:${x(age(o, f))}" title="${esc(`${t.peersAge(age(o, f))} ${filmTitle(f, lang)}`)}"></i>`).join('');
    return `<a class="prow${o.id === d.id ? ' me' : ''}" href="${link(o.id)}"><span class="pwho"><span class="nm">${esc(pick(o.name, lang))}</span><span class="pmeta">${meta}</span>${oline}</span><span class="ptrack">${grid}${span}${dots}</span></a>`;
  };
  return `<p class="src">${t.peersLead}</p>
<div class="peers">
<div class="prow axis" aria-hidden="true"><span></span><span class="ptrack">${ticks.map((a) => `<span class="ptick" style="left:${x(a)}">${t.peersAge(a)}</span>`).join('')}</span></div>
${rows.map(row).join('\n')}
</div>`;
}

// ヒーローの一文：テーマを並べる
function themeSentence({ lang, t, d, home }) {
  const themes = (d.themes || []).map((theme) => {
    const label = themeLabel(theme, lang);
    const text = lang === 'en' ? label.charAt(0).toLowerCase() + label.slice(1) : label;
    return esc(text);
  });
  const list = lang === 'ja' ? themes.join('、')
    : themes.length > 2 ? `${themes.slice(0, -1).join(', ')}, and ${themes[themes.length - 1]}`
      : themes.join(' and ');
  return list ? `<p class="director-theme-sentence" lang="${lang}">${t.themeSentence(list)}</p>` : '';
}

// PROFILE：生没・ジャンル・最高賞を、ラベルと値の同じ形の行にそろえる
function profileFacts({ lang, t, d, home, films }) {
  const representative = films.filter((f) => f.representative).slice(0, 3);
  const genres = (d.genres || []).map((genre) => `<a class="genre-tag" href="${home}genres/#${genre}">${esc(genreLabel(genre, lang))}</a>`).join('');
  const forms = (d.forms || []).map((form) => `<a class="genre-tag" href="${home}forms/#${form}">${esc(formLabel(form, lang))}</a>`).join('');
  const age = Number.isInteger(d.born) ? (d.died || new Date().getFullYear()) - d.born : null;
  const meta = `<div class="profile-detail profile-metadata">
    <span class="profile-label">${esc(t.lblBorn)}</span>
    <div class="profile-meta-primary">
      <span class="profile-meta-value">${esc(d._country[lang])}</span>
      <span class="profile-meta-separator" aria-hidden="true">·</span>
      <span class="profile-meta-value">${esc(years(d))}</span>
      ${age == null ? '' : `<span class="profile-meta-separator" aria-hidden="true">·</span><span class="profile-meta-age">${t.ageAbout(age)}${d.died ? '†' : ''}</span>`}
    </div>
  </div>`;
  const awardRow = (a) => `<li><a class="award" href="${home}awards/#${a.festival}">${esc(awardLabel(a, lang))}</a><span>${a.year}</span><span>${esc(lang === 'ja' ? a.film.ja : a.film.en)}</span></li>`;
  const awards = d._awards?.length ? `<div class="profile-awards-block"><span class="profile-label">${esc(t.topPrizes)}</span><ul class="profile-awards">${d._awards.map(awardRow).join('')}</ul></div>` : '';
  const essentials = representative.length ? `<div class="profile-essential"><span class="profile-label">${esc(t.lblEssential)}</span><div class="profile-representative-list">${representative.map((f) => `<a href="#f${films.indexOf(f)}">${esc(filmTitle(f, lang))}</a>`).join('')}</div></div>` : '';
  // 見えるのは、生没・ジャンル・形式・代表作・最高賞（作曲家・制作会社は「さらに深くたどる」の中のカード）
  const formRow = forms ? `<div><span class="profile-label">${esc(t.lblForm)}</span><div class="profile-tags profile-genres">${forms}</div></div>` : '';
  const genreBlock = (genres || formRow || essentials || awards) ? `<div class="profile-detail profile-genre-detail">
    ${genres ? `<div><span class="profile-label">${esc(t.lblGenre)}</span><div class="profile-tags profile-genres">${genres}</div></div>` : ''}
    ${formRow}
    ${essentials}
    ${awards}
  </div>` : '';
  const story = (d.story || []).map((s) => `<section><h3>${esc(pick(s.heading, lang))}</h3><p>${esc(pick(s.body, lang))} <a class="story-src" href="${esc(s.source)}" rel="noopener">${esc(t.lblSource)}</a></p></section>`).join('');
  return `<div class="profile-facts">${meta}${genreBlock}</div>${story ? `<div class="dir-story">${story}</div>` : ''}`;
}

// 作曲家・制作会社：「さらに深くたどる」の中のカード（なければ出さない）
function crewCard({ lang, t, d, home }) {
  const composers = (d.composers || []).map((id) => `<a class="genre-tag" href="${home}search/#m=${id}">${esc(composerLabel(id, lang))}</a>`).join('');
  // studios は、いちばん多く組んだ会社を先頭に書く。2社以上のときは、先頭に「主」を添える
  const studios = (d.studios || []).map((id, k) => `<a class="genre-tag" href="${home}studios/#${id}">${esc(studioLabel(id, lang))}${k === 0 && d.studios.length > 1 ? `<span class="tag-main">${esc(t.studioMain)}</span>` : ''}</a>`).join('');
  if (!composers && !studios) return '';
  const row = (label, v) => v ? `<div class="profile-tag-group"><span class="profile-label">${esc(label)}</span><div class="profile-tags profile-genres">${v}</div></div>` : '';
  return `<details class="cinema-card cinema-card-crew">
      <summary>${cardIcon('crew')}<span class="cinema-card-text"><strong>${esc(t.crewTitle)}</strong><span>${esc(t.crewLead)}</span></span></summary>
      <div class="cinema-card-body crew-body">
        ${row(t.lblComposer, composers)}${row(t.lblStudio, studios)}
      </div>
    </details>`;
}

// 作品：代表作と年代ごとの作品リスト
function workCard({ lang, t, d, home, films, idx, link }) {
  const nameOf = (id) => pick(idx.byId.get(id).name, lang);
  const written = films.filter((f) => f.line).length;
  const meta = (written || isUnverified(d)) ? `<p class="meta">${written ? `<span>${t.linesCount(written)}</span>` : ''}${isUnverified(d) ? `<span class="unverified" title="${esc(t.unverifiedNote)}">${t.unverified}</span>` : ''}</p>` : '';
  const filmRow = (f) => {
    const [mainT, subT, subLang] = lang === 'ja' ? [f.title.ja || f.title.en, f.title.en, 'en'] : [f.title.en || f.title.ja, f.title.ja, 'ja'];
    const sub = subT && subT !== mainT ? `<span class="orig" lang="${subLang}">${esc(subT)}</span>` : '';
    return `<article class="film" id="f${films.indexOf(f)}">
    <a class="year" href="../../year/#${f.year}" title="${t.sameYear}">${f.year}</a>
    <div><p class="title${f.line ? '' : ' solo'}">${esc(mainT)}${sub}${f.co_directors ? `<span class="co">${t.coDirected} ${f.co_directors.map(esc).join(t.listSep)}</span>` : ''}${f.exec ? `<span class="co">${t.execBy}${f.exec.map((id) => `<a href="${link(id)}">${esc(nameOf(id))}</a>`).join(t.listSep)}</span>` : ''}${(f._awards || []).map((a) => `<a class="award" href="${home}awards/#${a.festival}">${esc(awardLabel(a, lang))}</a>`).join('')}${kanBtn(d, f.year, f.title.ja, f.title.en)}</p>${f.line ? line(f.line) : ''}</div>
  </article>`;
  };
  const filmography = byDecade(films).map((g) => `
<section class="filmography-era">
  <h4 class="filmography-label">${g.label}</h4>
  ${g.items.map(filmRow).join('\n  ')}
</section>`).join('');
  const execs = (d._execs || []).map(({ director, film }) => {
    const [mainT] = lang === 'ja' ? [film.title.ja || film.title.en] : [film.title.en || film.title.ja];
    return `<article class="film"><a class="year" href="../../year/#${film.year}" title="${t.sameYear}">${film.year}</a><div><p class="title solo">${esc(mainT)}<span class="co">${t.execDirector}<a href="${link(director.id)}">${esc(pick(director.name, lang))}</a></span></p></div></article>`;
  }).join('');
  const execSection = execs ? `
<section class="filmography-era">
  <h4 class="filmography-label">${esc(t.execTitle)}</h4>
  ${execs}
</section>` : '';
  return `<details class="cinema-card cinema-card-work">
      <summary>${cardIcon('work')}<span class="cinema-card-text"><strong>${esc(t.careerTitle)}</strong><span>${esc(t.workLead)} · ${esc(t.worksCount(films.length))}</span>${d.partial ? `<span class="partial">${esc(t.partialNote)}</span>` : ''}</span></summary>
      <div class="cinema-card-body cinema-work-body">
        ${meta}
        <details class="work-scope"><summary><span>${esc(t.workScopeShort)}</span><i class="work-scope-q" role="img" aria-label="${esc(t.workScopeAbout)}">?</i></summary><p>${esc(t.workScope)}</p></details>
        ${filmography}${execSection}
      </div>
    </details>`;
}

// 作風と棚：立ち位置（見出し）・運動の核との比べ方・世界観・棚。表現上の個性の説明は、チップを押したときだけ出す
function styleCard({ lang, t, d, idx, home, shelves }) {
  const mine = d.artistic_identities || [];
  const label = {
    identities: (ids) => ids.map((id) => artisticIdentityLabel(id, lang)).join(t.artistic.sep),
    movement: (m) => pick(m.name, lang),
  };
  const pos = position(d, idx.movements);
  const core = pos?.movement?.artistic_identities || [];
  // 表現上の個性のチップ。押すと説明が開く（JS が使えないときは主義のページへ移る）
  const idChip = (identity, cls) => `<a class="id-chip ${cls}" href="${home}identity/#${identity}" aria-expanded="false" data-name="${esc(artisticIdentityLabel(identity, lang))}" data-go="${esc(t.idLink(artisticIdentityLabel(identity, lang)))}" data-desc="${esc(ARTISTIC_IDENTITY_DESCRIPTIONS[identity].focus[lang])}">${esc(artisticIdentityLabel(identity, lang))}</a>`;
  const fixedChip = (identity) => `<a class="id-chip fixed" href="${home}identity/#${identity}">${esc(artisticIdentityLabel(identity, lang))}</a>`;
  let head = '', identities = '';
  if (pos) {
    head = `<div class="style-head"><span class="style-pos">${esc(t.artistic.posName[pos.pattern])}</span><p class="style-sentence">${esc(positionText(pos, t.artistic, label))}</p></div>`;
  }
  if (pos?.movement) {
    // 運動の核と並べる：受け継いだタグは塗り、本人独自のタグは枠だけ
    identities = `<div class="profile-tag-group"><span class="profile-label">${esc(t.lblMovementCore)}（<a class="id-move" href="${home}m/${pos.movement.id}/">${esc(pick(pos.movement.name, lang))}</a>）</span><div class="id-chips">${core.map(fixedChip).join('')}</div></div>
    <div class="profile-tag-group"><span class="profile-label">${esc(t.lblIdentity)}</span><div class="id-chips">${mine.map((identity) => idChip(identity, core.includes(identity) ? 'inherited' : 'own')).join('')}</div></div>`;
  } else if (mine.length) {
    identities = `<div class="profile-tag-group"><span class="profile-label">${esc(t.lblIdentity)}</span><div class="id-chips">${mine.map((identity) => idChip(identity, 'own')).join('')}</div></div>`;
  }
  const idPanel = mine.length ? `<div class="id-desc" hidden><strong class="id-desc-t"></strong><p class="id-desc-p"></p><a href="${home}identity/"></a></div>` : '';
  const themes = (d.themes || []).map((theme) => `<a class="setting-tag" href="${home}themes/#${theme}">${esc(themeLabel(theme, lang))}</a>`).join('');
  const themeRow = themes ? `<div class="profile-tag-group"><span class="profile-label">${esc(t.lblTheme)}</span><div class="profile-tags profile-themes">${themes}</div></div>` : '';
  const settings = (d.settings || []).map((setting) => `<a class="setting-tag" href="${home}settings/#${setting}">${esc(settingLabel(setting, lang))}</a>`).join('');
  const settingRow = settings ? `<div class="profile-tag-group"><span class="profile-label">${esc(t.lblSetting)}</span><div class="profile-tags profile-themes">${settings}</div></div>` : '';
  const shelfRow = shelves.length ? `<div class="profile-tag-group"><span class="profile-label">${esc(t.onShelves)}</span><div class="style-shelves">${shelves.map(({ sh }) => `<a href="${home}shelves/#${sh.id}">${esc(sh.name[lang])}</a>`).join('')}</div></div>` : '';
  const q = [['g', d.genres], ['f', d.forms], ['t', d.themes], ['i', d.artistic_identities], ['s', d.settings]].filter(([, v]) => (v || []).length).map(([k, v]) => `${k}=${encodeURIComponent(v.join(','))}`).join('&');
  const searchRow = q && (themes || settings || mine.length) ? `<p class="profile-search"><a href="${home}search/#${q}">${esc(t.searchSame)}</a></p>` : '';
  const body = [head, identities, idPanel, themeRow, settingRow, shelfRow, searchRow].filter(Boolean).join('\n    ');
  return body ? `<details class="cinema-card cinema-card-style">
    <summary>${cardIcon('style')}<span class="cinema-card-text"><strong>${esc(t.styleTitle)}</strong><span>${esc(t.styleLead)}</span></span></summary>
    <div class="cinema-card-body style-body">
    ${body}
    </div>
  </details>` : '';
}

// 系譜：本人を真ん中に、左へ影響を受けた監督、右へ影響を与えた監督を2世代ずつ（共作の線は除く）。一覧は系譜ページに集める
function lineagePanel({ t, d, idx, lang, home, link }) {
  const cards = lineageCards({ t, d, idx, lang, home, link });
  return `<section class="dir-panel" id="lineage" hidden>
    ${cards || `<p class="no-lineage">${t.noLineage}</p>`}
    ${idx.incoming.has(d.id) || idx.outgoing.has(d.id) ? `<a class="lg-go" href="${home}roots/?graph=1#${d.id}"><strong>${t.lgGo}</strong><span>${t.lgGoLead}</span></a>` : ''}
  </section>`;
}

// 影響を受けた線ごとのカード：受け継いだもの（carried）、たどる作品（via）、出典。carried がない線は一言（what）と「調査中」
function lineageCards({ t, d, idx, lang, home, link }) {
  const born = (e) => idx.byId.get(e.from).born || 9999;
  const list = (idx.incoming.get(d.id) || []).filter((e) => !e.mutual && idx.byId.get(e.from))
    .sort((a, b) => (b.carried ? 1 : 0) - (a.carried ? 1 : 0) || b.vias.length - a.vias.length || born(a) - born(b));
  if (!list.length) return '';
  const film = (v) => `<span class="lg-film ${v.side === 'to' ? 'to' : ''}">${esc(pick(v, lang))}${v.year ? ` <small>${v.year}</small>` : ''}</span>`;
  const src = (x) => (x.url ? `<a href="${esc(x.url)}" rel="noopener" target="_blank">${esc(x.name)}</a>` : esc(x.name));
  const card = (e) => {
    const o = idx.byId.get(e.from);
    const kind = e.kind ? `<span class="chip kind-${e.kind}">${esc(t.kind[e.kind])}</span>` : `<span class="chip">${t.lgInfluence}</span>`;
    const country = o._country ? `<span class="chip">${esc(pick(o._country, lang))}</span>` : '';
    const body = e.carried
      ? `<p class="lg-carried">${esc(pick(e.carried, lang))}</p>`
      : `<p class="lg-plain">${esc(pick(e.what, lang))}</p>`;
    const trail = e.vias.length ? `<p class="lg-trail">${e.vias.map(film).join('<span class="arr">→</span>')}</p>` : '';
    const sources = `<p class="lg-src">${t.source}：${e.carried?.source ? `${src(e.carried.source)}（${t.lgLineSrc}：${src(e.source)}）` : src(e.source)}</p>`;
    return `<article class="lg-card"><header><a class="lg-who" href="${link(e.from)}">${esc(pick(o.name, lang))}</a>${kind}${country}</header>${body}${trail}${sources}</article>`;
  };
  return `<section class="lg-cards" aria-labelledby="lgTitle"><h3 id="lgTitle">${t.lgTitle}</h3><p class="lg-lead">${t.lgLead}</p><div class="lg-bar"><span class="lg-count" aria-live="polite">1 / ${list.length}</span><span class="lg-nav"><button type="button" class="lg-prev" aria-label="${t.lgPrev}">←</button><button type="button" class="lg-next" aria-label="${t.lgNext}">→</button></span></div><div class="lg-track" tabindex="0" role="group" aria-label="${t.lgTitle}">${list.map(card).join('')}</div></section>`;
}

// 同じ仲間（同じ運動の監督）
function movementCard({ t, d, idx, lang, home, link, moves }) {
  const groups = moves.map((m) => movementGroup(m, { idx, lang, link, home, selfId: d.id })).join('');
  return groups ? `<details class="cinema-card">
      <summary>${cardIcon('era')}<span class="cinema-card-text"><strong>${esc(t.eraTitle)}</strong><span>${esc(t.eraLead)}</span></span></summary>
      <div class="cinema-card-body">
        ${groups}
      </div>
    </details>` : '';
}

// その年の世界：最初の長編の年（なければ生まれた年）に、どの運動が進んでいたか・これから始まるか、どんな作品が撮られたか
function eraCard(c) {
  const { lang, t, d, idx, home, link, films, peers } = c;
  const year = (!d.partial && films.map((f) => f.year).filter(Number.isInteger).sort((a, b) => a - b)[0]) || d.born;
  if (!Number.isInteger(year)) return '';
  const spans = idx.movements.filter((m) => Array.isArray(m.span) && Number.isInteger(m.span[0]));
  const active = spans.filter((m) => m.span[0] <= year && (m.span[1] == null || year <= m.span[1])).sort((a, b) => b.span[0] - a.span[0]).slice(0, 5);
  const upcoming = spans.filter((m) => m.span[0] > year && m.span[0] - year <= 15).sort((a, b) => a.span[0] - b.span[0]).slice(0, 3);
  const mv = (m, text) => `<li><a href="${home}m/${m.id}/">${esc(pick(m.name, lang))}</a><span>${esc(text)}</span></li>`;
  const moveRows = [
    ...active.map((m) => mv(m, t.eraActive(m.span[0], m.span[1]))),
    ...upcoming.map((m) => mv(m, t.eraUpcoming(m.span[0] - year, m.span[0]))),
  ].join('');
  const filmRows = (idx.yearFilms.get(year) || []).sort((a, b) => b.score - a.score).slice(0, 4).map((f) => {
    const o = idx.byId.get(f.id);
    return `<li><a href="${link(f.id)}">${esc(filmTitle(f, lang))}</a><span>${esc(pick(o.name, lang))}</span></li>`;
  }).join('');
  const peersBox = peers.length ? `<details class="era-peers"><summary>${esc(t.peersTitle(d.born))}</summary>${peersChart(c)}</details>` : '';
  if (!moveRows && !filmRows && !peersBox) return '';
  return `<details class="cinema-card">
      <summary>${cardIcon('world')}<span class="cinema-card-text"><strong>${esc(t.eraYearTitle(year))}</strong><span>${esc(year !== d.born ? t.eraYearLeadFilm : t.eraYearLeadBorn)}</span></span></summary>
      <div class="cinema-card-body era-body">
        ${moveRows ? `<h4 class="era-h">${esc(t.eraMoves)}</h4><ul class="era-list">${moveRows}</ul>` : ''}
        ${filmRows ? `<h4 class="era-h">${esc(t.eraFilms)}</h4><ul class="era-list">${filmRows}</ul>` : ''}
        <p class="era-more"><a href="${home}year/#${year}">${esc(t.peersYear(year))}</a></p>
        ${peersBox}
      </div>
    </details>`;
}

// 次の監督へ
function nextSection({ lang, t, idx, home, next }) {
  const join = tagJoin(lang);
  const reason = (why) => {
    if (why.kind === 'surprise') return t.nextSurprise(why.identities.map((identity) => esc(artisticIdentityLabel(identity, lang))).join(join), why.themes.map((theme) => esc(themeLabel(theme, lang))).join(join));
    if (why.kind === 'style') {
      return [...why.shelves.map((shelf) => t.nextShelf(esc(shelf.name[lang]))), ...(why.genres.length ? [t.nextGenres(why.genres.map((genre) => esc(genreLabel(genre, lang))).join(join))] : [])].join(lang === 'ja' ? ' / ' : ' · ');
    }
    if (why.kind === 'move') return t.nextMove(why.movements.map((movement) => esc(movement.name[lang])).join(join));
    return '';
  };
  const category = (why) => (why.kind === 'influence' ? t.nextInfluenceCategory
    : why.kind === 'surprise' ? t.nextSurpriseCategory
      : why.kind === 'style' ? t.nextStyleCategory
        : t.nextMoveCategory);
  const item = (cand) => {
    const o = idx.byId.get(cand.id);
    const why = reason(cand.why);
    return `<li${cand.why.kind === 'surprise' ? ' class="next-surprise"' : ''}><a href="${home}d/${o.id}/"><span class="next-category">${cand.why.kind === 'surprise' ? SURPRISE_ICON : ''}${esc(category(cand.why))}</span><strong>${esc(pick(o.name, lang))}</strong>${why ? `<span class="why-detail">${esc(why)}</span>` : ''}${dirLine(o, lang) ? `<span class="nl" lang="${lineLang(o, lang)}">${esc(dirLine(o, lang))}</span>` : ''}</a></li>`;
  };
  return next.length ? `<ul class="next-recommendations">${next.map(item).join('')}</ul>` : '';
}

// 作品の番号つきリンク（#f3）で来たときは折りたたみを開いて作品まで進み、系譜の図は真ん中の監督へ寄せる
const DIRECTOR_PAGE_SCRIPT = `<script>
// URL の #f番号 で作品へ来たときは、折りたたみを開いてから、その作品まで進む
(function () {
  function go() { var el = location.hash && document.getElementById(location.hash.slice(1)); if (!el) return; var p = el.closest('details'); if (p && !p.open) { p.open = true; el.scrollIntoView(); } }
  go(); window.addEventListener('hashchange', go);
  // 表現上の個性のチップ：押すと説明が開く。もう一度押すと閉じる
  document.querySelectorAll('.style-body').forEach(function (body) {
    var panel = body.querySelector('.id-desc');
    if (!panel) return;
    body.addEventListener('click', function (ev) {
      var chip = ev.target.closest && ev.target.closest('a.id-chip');
      if (!chip || !chip.hasAttribute('data-desc')) return;
      ev.preventDefault();
      var wasOpen = chip.getAttribute('aria-expanded') === 'true';
      body.querySelectorAll('a.id-chip').forEach(function (x) { x.setAttribute('aria-expanded', 'false'); });
      if (wasOpen) { panel.hidden = true; return; }
      chip.setAttribute('aria-expanded', 'true');
      panel.querySelector('.id-desc-t').textContent = chip.getAttribute('data-name');
      panel.querySelector('.id-desc-p').textContent = chip.getAttribute('data-desc');
      var go = panel.querySelector('a');
      go.href = chip.getAttribute('href');
      go.textContent = chip.getAttribute('data-go');
      panel.hidden = false;
    });
  });
  // 並べて比べる：監督を一人選ぶと、この監督と、タグを行ごとに並べる
  var box = document.getElementById('dirCompare');
  if (box && window.KDATA) {
    var T = JSON.parse(box.getAttribute('data-t')), me = box.getAttribute('data-id'), L = box.getAttribute('data-lang');
    var li = L === 'ja' ? 0 : 1;
    var el = function (tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
    var input = el('input', 'cmp-find'); input.type = 'search'; input.placeholder = T.find; input.autocomplete = 'off'; input.setAttribute('aria-label', T.find);
    var list = el('ul', 'cmp-list'), out = el('div', 'cmp-out');
    var wrap = el('span', 'cmp-find-wrap'); wrap.appendChild(input); box.appendChild(wrap); box.appendChild(list); box.appendChild(out);
    var C = null, J = null;
    var norm = function (x) { return x.normalize('NFKD').replace(/[\\u0300-\\u036f]/g, '').toLowerCase(); };
    var nm = function (id) { var d = C.byId[id]; return d.name[L] || d.name.ja || d.name.en; };
    var load = function () { return C ? Promise.resolve() : Promise.all([KDATA.core(), KDATA.tags()]).then(function (r) { C = r[0]; J = r[1]; }); };
    var loadFilms = function (ids) { return KDATA.detail(ids); };
    var show = function (other) {
      list.textContent = ''; out.textContent = '';
      var ids = [me, other], K = [['g', 0], ['f', 1], ['t', 2], ['i', 3], ['s', 4]];
      var tg = function (id, k) { return (J.d[id] && J.d[id][k]) || []; };
      var lab = function (c, id) { var v = J.labels[c] && J.labels[c][id]; return v ? v[li] : id; };
      var tbl = el('table', 'cmp-table'), head = el('tr'); head.appendChild(el('th'));
      ids.forEach(function (id) { var th = el('th', 'who'); if (C.byId[id].hasPage && id !== me) { var a = el('a', null, nm(id)); a.href = '../' + id + '/'; th.appendChild(a); } else th.textContent = nm(id); head.appendChild(th); });
      tbl.appendChild(head);
      var row = function (label, fn) { var tr = el('tr'); tr.appendChild(el('th', 'rowh', label)); ids.forEach(function (id) { var td = el('td'); fn(td, id); tr.appendChild(td); }); tbl.appendChild(tr); };
      row(T.rows[0], function (td, id) { var d = C.byId[id]; td.textContent = [d.country ? (d.country[L] || d.country.ja) : '', d.born ? d.born + '–' + (d.died || '') : ''].filter(Boolean).join(' · '); });
      K.forEach(function (k, i) {
        if (!ids.some(function (id) { return tg(id, k[1]).length; })) return;
        row(T.rows[i + 1], function (td, id) { tg(id, k[1]).forEach(function (x) { var both = tg(ids[0], k[1]).indexOf(x) >= 0 && tg(ids[1], k[1]).indexOf(x) >= 0; td.appendChild(el('span', 'cmp-tag' + (both ? ' all' : ''), lab(k[0], x))); }); });
      });
      var wrap = el('div', 'cmp-wrap'); wrap.appendChild(tbl);
      var clear = el('button', 'cmp-clear', T.clear); clear.type = 'button'; clear.addEventListener('click', function () { out.textContent = ''; input.value = ''; input.hidden = false; });
      out.appendChild(wrap); out.appendChild(clear); input.hidden = true;
    };
    // 比べると面白い監督の候補：押すと、その監督と並べる。表を出しているあいだは、候補をかくす
    var recBox = box.querySelector('.cmp-rec');
    if (recBox) {
      recBox.querySelectorAll('button[data-id]').forEach(function (b) {
        b.addEventListener('click', function () { var id = b.getAttribute('data-id'); load().then(function () { return loadFilms([me, id]); }).then(function () { show(id); recBox.hidden = true; }); });
      });
      var clr = out; new MutationObserver(function () { if (!out.firstChild) recBox.hidden = false; }).observe(clr, { childList: true });
    }
    input.addEventListener('input', function () {
      var q = norm(input.value).trim(); list.textContent = '';
      if (!q) return;
      load().then(function () {
        var hits = C.directors.filter(function (d) { return d.id !== me && norm([d.name.ja, d.name.en].join(' ')).indexOf(q) >= 0; }).slice(0, 8);
        if (!hits.length) { list.appendChild(el('li', 'cmp-none', T.none)); return; }
        hits.forEach(function (d) { var li2 = el('li'), b = el('button', null, nm(d.id)); b.type = 'button'; b.addEventListener('click', function () { loadFilms([me, d.id]).then(function () { show(d.id); }); }); li2.appendChild(b); list.appendChild(li2); });
      });
    });
  }
  // 系譜のカード：横にスワイプ（または矢印）で次の線へ。何枚目かを出す
  (function () {
    var box = document.querySelector('.lg-cards'), track = box && box.querySelector('.lg-track');
    if (!track) return;
    var cards = track.children, count = box.querySelector('.lg-count'), prev = box.querySelector('.lg-prev'), next = box.querySelector('.lg-next');
    function cur() { var x = track.scrollLeft, best = 0; for (var i = 0; i < cards.length; i++) if (Math.abs(cards[i].offsetLeft - track.offsetLeft - x) < Math.abs(cards[best].offsetLeft - track.offsetLeft - x)) best = i; return best; }
    function sync() { var i = cur(); count.textContent = (i + 1) + ' / ' + cards.length; prev.disabled = i === 0; next.disabled = i === cards.length - 1; }
    function go(d) { var i = Math.max(0, Math.min(cards.length - 1, cur() + d)); track.scrollTo({ left: cards[i].offsetLeft - track.offsetLeft, behavior: 'smooth' }); }
    prev.addEventListener('click', function () { go(-1); }); next.addEventListener('click', function () { go(1); });
    track.addEventListener('scroll', function () { window.requestAnimationFrame(sync); }, { passive: true });
    track.addEventListener('keydown', function (ev) { if (ev.key === 'ArrowRight') { ev.preventDefault(); go(1); } else if (ev.key === 'ArrowLeft') { ev.preventDefault(); go(-1); } });
    sync();
  })();
  // 道しるべ：押した1つの中身だけを出す（別のを押すと切り替わる。もう一度押すと閉じる）
  var stepBtns = Array.prototype.slice.call(document.querySelectorAll('.dir-step'));
  function showPanel(id) {
    stepBtns.forEach(function (b) {
      var on = b.getAttribute('data-panel') === id;
      b.setAttribute('aria-expanded', on ? 'true' : 'false');
      var p = document.getElementById(b.getAttribute('data-panel'));
      if (p) p.hidden = !on;
    });
  }
  stepBtns.forEach(function (b) {
    b.addEventListener('click', function () {
      var id = b.getAttribute('data-panel');
      var closing = b.getAttribute('aria-expanded') === 'true';
      showPanel(closing ? '' : id);
      // 開いた中身へスクロールする（スマホは道しるべが縦に並ぶので、中身は画面の下のほうに出る）
      var p = !closing && document.getElementById(id);
      if (p) {
        var far = window.matchMedia('(max-width: 640px)').matches || p.getBoundingClientRect().top > window.innerHeight * 0.6;
        if (far) p.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
      }
    });
  });
  // 最初は、すべて閉じておく。#lineage のようなハッシュ付きのリンクで来たときだけ、その項目を開く
  if (stepBtns.some(function (b) { return '#' + b.getAttribute('data-panel') === location.hash; })) showPanel(location.hash.slice(1));
})();
</script>`;

function directorPage(lang, d, idx, moves = [], next = [], shelves = [], peers = [], rec = []) {
  const home = `../../../${lang}/`;
  const c = {
    lang, d, idx, moves, next, shelves, peers, home,
    t: T[lang],
    films: d.films,
    link: (id) => (hasPage(idx.byId.get(id)) ? `${home}d/${id}/` : `${home}roots/#${id}`),
  };
  const { t } = c;
  const otherName = lang === 'ja' ? d.name.en.toUpperCase() : d.name.ja ? d.name.en.toUpperCase() : d.name.ja;
  const body = `
<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><filter id="hand-wobble" x="-12%" y="-12%" width="124%" height="124%"><feTurbulence type="fractalNoise" baseFrequency="0.06" numOctaves="2" seed="4" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="1.8" xChannelSelector="R" yChannelSelector="G"/></filter></svg>
<section class="hero has-photo">
  <p class="en"${lang === 'en' ? ' lang="ja"' : ''}>${esc(otherName)}</p>
  <div class="kan-dir-row"><h1>${esc(pick(d.name, lang))}</h1><button type="button" class="kan-dir" data-d="${esc(d.id)}" data-dja="${esc(d.name.ja || d.name.en)}" data-den="${esc(d.name.en || d.name.ja)}" aria-pressed="false" hidden>＋</button></div>
  ${line(dirLine(d, lang), 'director-line', lineLang(d, lang))}
  ${themeSentence(c)}
  <figure class="director-photo"><img src="../../../assets/director-photo.svg" alt="" width="1512" height="2010" loading="lazy" decoding="async"></figure>
</section>
<h2 class="dir-journey"><span>${esc(t.dirJourney)}</span></h2>
<ol class="dir-steps" aria-label="${esc(t.dirSteps.join(' → '))}">
  ${['know', 'lineage', 'deeper', 'compare', 'next'].map((id, i) => `<li><button type="button" class="dir-step" data-panel="${id}" aria-expanded="false" aria-controls="${id}"><span class="dir-step-n">${i + 1}</span><span class="dir-step-t">${esc(t.dirSteps[i])}</span></button></li>`).join('')}
</ol>
<div class="dir-panels">
  <section class="dir-panel" id="know" hidden>
    ${profileFacts(c)}
  </section>
  <section class="dir-panel" id="deeper" hidden>
    <div class="cinema-cards">
      ${workCard(c)}
      ${styleCard(c)}
      ${crewCard(c)}
      ${movementCard(c)}
      ${eraCard(c)}
    </div>
  </section>
  ${lineagePanel(c)}
  <section class="dir-panel" id="compare" hidden>
  <section class="dir-compare" id="dirCompare" data-id="${esc(d.id)}" data-lang="${lang}" data-t="${esc(JSON.stringify({ heading: t.cmpTitle, lead: t.cmpLead(pick(d.name, lang)), find: t.cmpFind, none: t.cmpNone, clear: t.cmpClear, lede: t.threeJs.compareLead, rows: [t.threeJs.rowBorn, t.threeJs.rowGenre, t.threeJs.rowForm, t.threeJs.rowTheme, t.threeJs.rowIdentity, t.threeJs.rowSetting, t.threeJs.rowWorks] }))}">
      <p class="next-lead">${esc(t.cmpLead(pick(d.name, lang)))}</p>
      ${rec.length ? `<div class="cmp-rec"><h3 class="cmp-rec-h">${esc(t.recTitle)}</h3><ul class="cmp-rec-list">${rec.map((r) => `<li><span class="cmp-rec-k">${esc(t.rec.kinds[r.kind])}</span><span class="cmp-rec-n">${esc(pick(r.name, lang))}</span><p class="cmp-rec-why">${esc(r.why[lang])}</p><div class="cmp-rec-btns"><button type="button" class="cmp-rec-go" data-id="${esc(r.id)}">${esc(t.recCompare)}</button><a class="cmp-rec-go" href="../${esc(r.id)}/">${esc(t.recPage)}</a></div></li>`).join('')}</ul></div>` : ''}
    </section>
  </section>
  <section class="dir-panel" id="next" hidden>
    <p class="next-lead">${esc(t.nextLead(pick(d.name, lang)))}</p>
    ${nextSection(c)}
  </section>
</div>
`;
  return layout({
    lang, title: `${pick(d.name, lang)}｜${SITE}`, root: '../../../', path: `d/${d.id}/`, body, current: 'directors',
    description: dirLine(d, lang) || undefined,
    tail: DIRECTOR_PAGE_SCRIPT,
  });
}

// 名画座の枠（観帳に置く。中身は assets/kancho.js が描く）
const meigaza = (t) => `<section class="kan-pick" id="kanPickSec">
<div class="ticket">
  <div class="tk-main"><h2 class="kp-h">${t.kanPick}</h2><button type="button" id="kanPick" class="kan-btn kan-pick-btn" data-again="${esc(t.kanPickAgain)}">${t.kanPickBtn}</button><p class="kp-empty">${t.kanPickEmpty}</p><details class="kp-how"><summary>${t.kanPickHow}</summary><p>${t.kanPickAbout}</p></details></div>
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

function tagGuidePage(lang, { path, title, lead, note, indexLabel, items, grouped = false }) {
  const t = T[lang];
  // grouped のときは、渡された順（グループごと）のまま。見出しを、グループの最初の項目の前に出す
  const sortedItems = grouped ? [...items] : [...items].sort((a, b) => a.label.localeCompare(b.label, lang));
  const groupHead = (item, k) => (grouped && item.group && item.group !== sortedItems[k - 1]?.group ? `<h2 class="tag-guide-group">${esc(item.group)}</h2>` : '');
  const index = `<nav class="tag-guide-index" aria-label="${esc(indexLabel)}">${sortedItems.map((item) => `<a href="#${item.id}">${esc(item.label)}</a>`).join('')}</nav>`;
  const entries = sortedItems.map((item, k) => {
    const tagged = [...item.directors].sort((a, b) => pick(a.name, lang).localeCompare(pick(b.name, lang), lang));
    const people = tagged.length
      ? `<details class="tag-guide-directors-disclosure">
  <summary><span class="tag-guide-toggle-show">${esc(t.identityShowDirectors)}</span><span class="tag-guide-toggle-hide">${esc(t.identityHideDirectors)}</span></summary>
  <ul class="tag-guide-directors">${tagged.map((d) => `<li><a href="../d/${d.id}/">${esc(pick(d.name, lang))}</a></li>`).join('')}</ul>
</details>`
      : `<p class="tag-guide-empty">${esc(t.identityNoDirectors)}</p>`;
    return `${groupHead(item, k)}<section class="tag-guide-entry" id="${item.id}">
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

function settingPage(lang, directors) {
  const t = T[lang];
  const groupName = { place: t.settingGroupPlace, state: t.settingGroupState };
  const items = SETTING_AXES.flatMap(([axis, ids]) => ids.map((id) => ({
    id,
    group: groupName[axis],
    label: settingLabel(id, lang),
    directors: directors.filter((d) => (d.settings || []).includes(id)),
    fields: [
      { text: SETTING_DESCRIPTIONS[id].definition[lang] },
      { label: t.settingFocus, text: SETTING_DESCRIPTIONS[id].focus[lang] },
    ],
  })));
  return tagGuidePage(lang, {
    path: 'settings/', title: t.settingPageTitle, lead: t.settingPageLead, note: t.settingPageNote, indexLabel: t.settingIndexLabel, items, grouped: true,
  });
}

function formPage(lang, directors) {
  const t = T[lang];
  const items = Object.keys(FORMS).map((id) => ({
    id,
    label: formLabel(id, lang),
    directors: directors.filter((d) => (d.forms || []).includes(id)),
    fields: [
      { text: FORM_DESCRIPTIONS[id].definition[lang] },
      { label: t.formFocus, text: FORM_DESCRIPTIONS[id].focus[lang] },
    ],
  }));
  return tagGuidePage(lang, {
    path: 'forms/', title: t.formPageTitle, lead: t.formPageLead, note: t.formPageNote, indexLabel: t.formIndexLabel, items,
  });
}

function themePage(lang, directors) {
  const t = T[lang];
  const items = Object.keys(THEMES).map((id) => ({
    id,
    label: themeLabel(id, lang),
    directors: directors.filter((d) => (d.themes || []).includes(id)),
    fields: [
      { text: THEME_DESCRIPTIONS[id].definition[lang] },
      { label: t.themeFocus, text: THEME_DESCRIPTIONS[id].focus[lang] },
    ],
  }));
  return tagGuidePage(lang, {
    path: 'themes/', title: t.themePageTitle, lead: t.themePageLead, note: t.themePageNote, indexLabel: t.themeIndexLabel, items,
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
    return `<section class="facet-group" aria-labelledby="facet-${facet.id}-title"><h2 class="facet-title sr" id="facet-${facet.id}-title">${facet.title}</h2><div class="cchips facet-chips" role="group" aria-labelledby="facet-${facet.id}-title">${chips}</div></section>`;
  };
  const [genreFacet] = facets;
  // 監督は名前順の1リスト。検索欄に触れるとGenre・地域・詳細タグの絞り込みを表示する
  const body = `
<section class="home-first">
  <div class="home-art" role="presentation" aria-hidden="true"></div>
  <h1>${t.tagline}</h1>
  <p class="home-lead">${t.homeLead}</p>
  <div class="find">
    <label for="find" class="sr">${t.homeFindLabel}</label>
    <input id="find" type="search" placeholder="${t.homeFindPlaceholder}" autocomplete="off">
  </div>
  <div class="home-filters" id="homeFilters" hidden>
    ${facetGroup(genreFacet)}
  </div>
  <p class="found" id="found" hidden></p>
  <ul class="slist home-results" id="results"></ul>
  <button type="button" class="home-more" id="rmore" hidden></button>
  <ul id="list" hidden>${directors.map((d) => {
    const tags = {
      genre: d.genres || [],
      identity: d.artistic_identities || []
    };
    const find = [d.name.ja, d.name.en, d._country?.ja, d._country?.en].filter(Boolean).join(' ');
    return `<li hidden data-region="${esc(d.region)}" data-find="${esc(find)}" data-genre="${esc(tags.genre.join(' '))}" data-identity="${esc(tags.identity.join(' '))}"><a href="d/${d.id}/">${esc(pick(d.name, lang))}</a><span class="sub">${[years(d), esc(d._country[lang])].filter(Boolean).join(' · ')}</span>${dirLine(d, lang) ? `<span class="dline" lang="${lineLang(d, lang)}">${esc(dirLine(d, lang))}</span>` : ''}</li>`;
  }).join('')}</ul>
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
  var filtersBox = document.getElementById('homeFilters');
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
      run(); scrollToResults();
    });
  });
  var selected = { genre: new Set(), identity: new Set() };
  [].slice.call(document.querySelectorAll('.tag-filter')).forEach(function (b) {
    b.addEventListener('click', function () {
      var group = selected[b.getAttribute('data-facet')], value = b.getAttribute('data-value');
      if (group.has(value)) group.delete(value); else group.add(value);
      b.setAttribute('aria-pressed', group.has(value) ? 'true' : 'false');
      run(); scrollToResults();
    });
  });
  // タグ・地域を押して監督のリストが出たら、リストの先頭（「N人」の行）までスクロールする。PC もスマホも、いつも動かす
  function scrollToResults() {
    if (!anyNow) return;
    var target = !found.hidden ? found : results;
    // 探しているあいだは上の紹介が隠れて高さが変わるので、並び直しが済んでから位置を測る
    requestAnimationFrame(function () {
      var y = target.getBoundingClientRect().top + window.pageYOffset - 12;
      window.scrollTo({ top: Math.max(0, y), behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    });
  }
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
    anyNow = any; shown = MAX; syncFilters(words, hasTags);
    document.body.classList.toggle('home-searching', any); // 探しているあいだは、旅の道すじと台詞を隠す
    films(words);
    // スマホでは、文字を打ち始めたとき一度だけ、検索欄が画面の上に来るまで少し下へ送る（結果をすぐ見せる）
    if (words.length && !hadWords && SMALL.matches) requestAnimationFrame(function () { var r = findBox.getBoundingClientRect(); if (r.top > 24) window.scrollTo({ top: window.pageYOffset + r.top - 12, behavior: 'smooth' }); });
    hadWords = words.length > 0;
  }
  // 監督と映画は1つのリストにまとめて出す。映画のデータは最初に文字を打ったときに読みこむ（assets/data/films/ の年代ごとのファイル）
  var fdata = null, loading = false, results = document.getElementById('results'), rmore = document.getElementById('rmore');
  var LANG = ${JSON.stringify(lang)}, MAX = 60, shown = MAX, anyNow = false, touched = false;
  var SMALL = window.matchMedia('(max-width: 800px)'), hadWords = false, findBox = document.querySelector('.home-first .find');
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function films(words) {
    if (words.length && !fdata && !loading) {
      loading = true; Promise.all([KDATA.core(), KDATA.films('all')]).then(function (r) { var C = r[0], d = {}; C.directors.forEach(function (x) { if (x.hasPage) d[x.id] = [x.name.ja || x.name.en, x.name.en || x.name.ja, x.region ? x.region.code : '']; }); var ord = {}; C.directors.forEach(function (x, i) { ord[x.id] = i; }); fdata = { d: d, f: r[1].filter(function (x) { return x[4] !== null && d[x[3]]; }).sort(function (a, b) { return ord[a[3]] - ord[b[3]] || a[4] - b[4]; }) }; fdata.f.forEach(function (x) { x._k = norm((x[0] || '') + ' ' + (x[1] || '')); }); run(); }).catch(function () {});
    }
    render(words);
  }
  function render(words) {
    var items = [];
    rows.forEach(function (r) {
      if (r.hidden) return;
      var a = r.querySelector('a'), s = r.querySelector('.sub');
      items.push({ k: 0, name: a.textContent, href: a.getAttribute('href'), meta: s ? s.textContent : '' });
    });
    if (words.length && fdata) fdata.f.forEach(function (x) {
      var d = fdata.d[x[3]];
      if ((cc && cc !== '*' && d[2] !== cc) || !words.every(function (w) { return x._k.indexOf(w) >= 0; })) return;
      items.push({ k: 1, name: LANG === 'ja' ? (x[0] || x[1]) : (x[1] || x[0]), href: 'd/' + x[3] + '/#f' + x[4], meta: x[2] + ' · ' + (LANG === 'ja' ? d[0] : d[1]) });
    });
    // 名前が入力の最初の語で始まるものを先に。同じなら監督を映画より先に
    var w0 = words[0] || '';
    items.forEach(function (it) { it.s = w0 && norm(it.name).indexOf(w0) === 0 ? 0 : 1; });
    items.sort(function (a, b) { return a.s - b.s || a.k - b.k; });
    found.textContent = anyNow ? items.length + ${JSON.stringify(t.homeResultsUnit)} : ''; found.hidden = !anyNow;
    results.innerHTML = items.slice(0, shown).map(function (it) {
      return '<li><a href="' + it.href + '"><span class="nm">' + esc(it.name) + '</span><span class="meta">' + esc(it.meta) + '</span></a></li>';
    }).join('');
    rmore.hidden = items.length <= shown;
    rmore.textContent = (${t.homeMore.toString()})(items.length - shown);
  }
  rmore.addEventListener('click', function () { shown += MAX; films(curWords()); });
  function curWords() { return norm(input.value).split(/[\\s　]+/).filter(Boolean); }
  // 絞り込みは、検索の欄に触れたら出す。文字を打っているあいだは、結果がすぐ見えるよう隠す（タグを選んでいるときは残す）
  function syncFilters(words, hasTags) { filtersBox.hidden = !touched || (words.length > 0 && !hasTags); }
  function showFilters() { touched = true; syncFilters(curWords(), Object.keys(selected).some(function (key) { return selected[key].size > 0; })); }
  var tagQuery = new URLSearchParams(location.search).get('q');
  if (tagQuery) input.value = tagQuery;
  input.addEventListener('focus', showFilters);
  input.addEventListener('input', run);
  if (input.value || document.activeElement === input) showFilters();
  if (input.value) run();

})();
</script>`;
  return layout({ lang, title: `${SITE} — Kantokuchō`, root, path: '', body, current: 'directors', description: t.homeLead.replace('<br>', ''), head: `<link rel="stylesheet" href="${root}assets/search/style.css">`, tail: tail + quote.tail });
}

export function buildIchigyo(data, out) {
  TAGDATA = { composers: data.tags?.composers || {}, studios: data.studios || {} };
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
  // 並べて比べる：比べると面白い監督の候補（sites/recommend.mjs）
  const recs = buildRecs(data);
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

    // 意外な接点：表現上の個性が共通なのに、直接の影響の線も同じ運動もない監督。国と時代が離れているほど優先
    const linked = new Set([...(idx.incoming.get(d.id) || []).map((e) => e.from), ...(idx.outgoing.get(d.id) || []).map((e) => e.to)]);
    const sameMove = new Set((movesOf.get(d.id) || []).flatMap((m) => m.members));
    // 表現上の個性とテーマの両方が共通するときだけ。「権力」「家族」「アイデンティティ」は、ほぼ全員に付いているので、共通に数えない
    const BROAD = new Set(['power', 'family', 'identity']);
    const surprises = withPages.map((o) => {
      const identities = (d.artistic_identities || []).filter((identity) => (o.artistic_identities || []).includes(identity));
      const themes = (d.themes || []).filter((theme) => !BROAD.has(theme) && (o.themes || []).includes(theme));
      const apart = d.country !== o.country;
      const gap = Number.isInteger(d.born) && Number.isInteger(o.born) ? Math.abs(d.born - o.born) : 0;
      return { id: o.id, identities, themes, apart, far: gap >= 20, score: identities.length * 10 + themes.length * 8 + (apart ? 6 : 0) + (gap >= 25 ? 4 : gap >= 12 ? 2 : 0) + (hash(d.id + o.id) % 9) };
    }).filter((o) => o.id !== d.id && o.identities.length && o.themes.length && !linked.has(o.id) && !sameMove.has(o.id))
      .sort((a, b) => b.score - a.score);
    const takeSurprise = () => {
      const c = surprises.find((x) => !selected.has(x.id));
      return c && add(c, { kind: 'surprise', identities: c.identities, themes: c.themes, apart: c.apart, far: c.far });
    };
    takeSurprise();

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

    // 4件に満たなければ、意外な接点をもう1人。それでも2件に満たなければ、作風のつながり（棚・ジャンル）を足す
    if (recommendations.length < 4) takeSurprise();
    for (const c of styleMatches) {
      if (recommendations.length >= 2) break;
      if (!selected.has(c.id)) add(c, { kind: 'style', shelves: c.shelves, genres: c.genres });
    }

    nextOf.set(d.id, recommendations.slice(0, 4));
  }
  // 共通のスタイル（全ページが読む）は assets/ のいちばん上に置く
  mkdirSync(join(out, 'assets'), { recursive: true });
  copyFileSync(join(HERE, 'style.css'), join(out, 'assets', 'ichigyo.css'));
  // サイトのアイコン（ブラウザのタブ用の SVG と、スマホのホーム画面用の PNG）
  copyFileSync(join(HERE, 'icon.svg'), join(out, 'assets', 'icon.svg'));
  copyFileSync(join(HERE, 'apple-touch-icon.png'), join(out, 'assets', 'apple-touch-icon.png'));
  copyFileSync(join(HERE, 'og.png'), join(out, 'assets', 'og.png'));
  copyFileSync(join(HERE, 'home-art.svg'), join(out, 'assets', 'home-art.svg')); // トップの絵
  copyFileSync(join(HERE, 'director-photo.svg'), join(out, 'assets', 'director-photo.svg')); // 監督ページの写真（仮の1枚）
  copyFileSync(join(HERE, 'kancho.js'), join(out, 'assets', 'kancho.js')); // 観帳（全ページが読む） // 共有したときの画像（全ページ共通）
  // 全ページで分けあうデータ（assets/data/。検索・観帳・系譜・同じ年などが読む）
  buildData(data, out);
  for (const lang of LANGS) {
    const sorted = [...withPages].sort((a, b) => pick(a.name, lang).localeCompare(pick(b.name, lang), lang));
    writePage(out, [lang], homePage(lang, sorted, quoteSection(data, lang)));
    writePage(out, [lang, 'kancho'], kanchoPage(lang));
    writePage(out, [lang, 'identity'], artisticIdentityPage(lang, withPages));
    writePage(out, [lang, 'genres'], genrePage(lang, withPages));
    writePage(out, [lang, 'settings'], settingPage(lang, withPages));
    writePage(out, [lang, 'forms'], formPage(lang, withPages));
    writePage(out, [lang, 'themes'], themePage(lang, withPages));
    for (const d of withPages) writePage(out, [lang, 'd', d.id], directorPage(lang, d, idx, movesOf.get(d.id) || [], nextOf.get(d.id) || [], shelvesOf.get(d.id) || [], d.born ? sorted.filter((o) => o.born === d.born && o.id !== d.id) : [], recs.get(d.id) || []));
  }
  return withPages.length;
}
