// 監督帳：監督のページ（トップと /<lang>/d/<id>/）を、英語と日本語の両方で書き出す
import { buildData } from '../data/build.mjs';
import { mkdirSync, copyFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { layout, SITE } from '../layout.mjs';
import { writePage, regionChips } from '../common.mjs';
import { T, LANGS, pick } from '../i18n.mjs';
import { esc, years, hasPage, index, dirLine, lineLang } from '../../scripts/lib.mjs';
import { quoteSection } from '../quotes/section.mjs';
import { fameScores } from '../year/fame.mjs';
import { GENRES, position } from '../artistic.mjs';
import { buildRecs } from '../recommend.mjs';
import { directorPage } from './director.mjs';
import { ARTISTIC_IDENTITIES, ARTISTIC_IDENTITY_DESCRIPTIONS, FORMS, PHOTOS, THEMES, artisticIdentityLabel, formLabel, genreLabel, line, settingLabel, setTagData, themeLabel } from './labels.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const IMAGES = join(HERE, '..', 'images');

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

// 長いリストは折りたたむ（作品は FOLD_FILMS 本より多いとき、線は FOLD_EDGES 本より多いとき）
const FOLD_FILMS = 0, FOLD_EDGES = 0; // 作品と線の一覧は、いつも折りたたむ

const foldOpen = (on, title) => (on ? `<details class="fold" open><summary><h2 class="rule">${title}</h2></summary>` : '');

// side は見出しの右に置くもの（なくてよい）
const foldSection = (title, n, inner, open = false, side = '') => (n > FOLD_EDGES
  ? `<details class="fold"${open ? ' open' : ''}><summary><h2 class="rule">${title}<span class="count">${n}</span>${side}</h2></summary>${inner}</details>`
  : `<section><h2 class="rule">${title}${side}</h2>${inner}</section>`);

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
  return layout({ lang, title: `${t.kanTitle}｜${SITE}`, root: '../../', path: 'watchlist/', body, current: 'kancho', description: t.kanLead });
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

// トップの入口：Roots・Map・Shelf を大きなカードで、ほかのページは小さなチップで
const GATE_ART = {
  lineage: '<svg viewBox="0 0 360 150" aria-hidden="true" focusable="false"><g fill="none" stroke="currentColor" stroke-width="1.6" opacity=".55"><path d="M40 75C100 75 100 30 160 30"/><path d="M40 75C100 75 100 120 160 120"/><path d="M160 30C220 30 220 55 280 55"/><path d="M160 120C220 120 220 95 280 95"/></g><g fill="var(--card)" stroke="var(--accent)" stroke-width="2"><circle cx="40" cy="75" r="9"/><circle cx="160" cy="30" r="9"/><circle cx="160" cy="120" r="9"/><circle cx="280" cy="55" r="9"/><circle cx="280" cy="95" r="9"/></g></svg>',
  places: '<svg viewBox="0 0 360 150" aria-hidden="true" focusable="false"><path d="M20 40C60 20 120 20 160 40C200 24 260 28 300 44C330 56 340 80 320 100C290 124 240 122 200 108C160 124 100 120 70 100C40 84 14 66 20 40Z" fill="none" stroke="currentColor" stroke-width="1" opacity=".4"/><g fill="var(--terra)" opacity=".85"><circle cx="60" cy="60" r="6"/><circle cx="78" cy="52" r="4"/><circle cx="112" cy="48" r="4"/><circle cx="150" cy="56" r="6"/><circle cx="170" cy="70" r="4"/><circle cx="220" cy="58" r="4"/><circle cx="262" cy="62" r="6"/><circle cx="290" cy="76" r="4"/><circle cx="96" cy="92" r="4"/><circle cx="130" cy="104" r="6"/><circle cx="250" cy="96" r="4"/></g></svg>',
  shelves: '<svg viewBox="0 0 320 100" aria-hidden="true" focusable="false"><rect x="22" y="36" width="14" height="54" rx="2" fill="var(--ink)" opacity=".85"/><rect x="41" y="22" width="20" height="68" rx="2" fill="var(--ink)" opacity=".45"/><rect x="66" y="44" width="12" height="46" rx="2" fill="var(--ink)" opacity=".85"/><rect x="83" y="28" width="18" height="62" rx="2" fill="var(--ink)" opacity=".45"/><g transform="translate(106,-16) rotate(-8 120 90)"><rect x="106" y="16" width="14" height="74" rx="2" fill="var(--mustard)" opacity=".9"/></g><rect x="125" y="38" width="22" height="52" rx="2" fill="var(--ink)" opacity=".45"/><rect x="152" y="24" width="12" height="66" rx="2" fill="var(--ink)" opacity=".85"/><rect x="169" y="42" width="18" height="48" rx="2" fill="var(--ink)" opacity=".45"/><path d="M10 90H200" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
};
function homeGates(t, lang, quoteHtml = '') {
  const href = { lineage: 'roots/', places: 'map/', shelves: 'shelves/' };
  const cards = t.homeGates.map((g) => `<a class="gate-card gate-${g.key}" href="${href[g.key]}"><span class="gate-label">${esc(t.nav[g.key])}</span><strong class="gate-title">${esc(g.title)}</strong><span class="gate-text">${esc(g.text)}</span><span class="gate-art-svg">${GATE_ART[g.key]}</span><span class="gate-cta">${esc(g.cta)} →</span></a>`).join('');
  const more = [['movements', 'm/'], ['year', 'year/'], ['awards', 'awards/'], ['three', 'faves/'], ['quiz', 'quiz/']].map(([k, h]) => `<a class="cchip" href="${h}">${esc(t.nav[k])}</a>`).join('');
  return `<section class="home-gates" aria-label="${esc(t.homeMoreLabel)}"><div class="gate-cards home-rest">${cards}${quoteHtml}</div><p class="gate-more"><span class="lab">${esc(t.homeMoreLabel)}</span>${more}</p></section>`;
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
    <input id="find" type="search" placeholder="${t.homeFindPlaceholder}" autocomplete="off" role="combobox" aria-expanded="false" aria-controls="suggest">
    <ul class="suggest" id="suggest" role="listbox" hidden></ul>
  </div>
  <div class="home-filters" id="homeFilters" hidden>
  </div>
  <p class="found" id="found" hidden></p>
  <ul class="slist home-results" id="results"></ul>
  <button type="button" class="home-more" id="rmore" hidden></button>
  <ul id="list" hidden>${directors.map((d) => {
    const tags = {
      genre: d.genres || [],
      identity: d.artistic_identities || []
    };
    const find = [d.name.ja, d.name.en, d._country?.ja, d._country?.en, ...(d.genres || []).flatMap((g) => [genreLabel(g, 'ja'), genreLabel(g, 'en')])].filter(Boolean).join(' '); // ジャンルも日英どちらでも探せる
    return `<li hidden data-region="${esc(d.region)}" data-find="${esc(find)}" data-genre="${esc(tags.genre.join(' '))}" data-identity="${esc(tags.identity.join(' '))}"><a href="d/${d.id}/">${esc(pick(d.name, lang))}</a><span class="sub">${[years(d), esc(d._country[lang])].filter(Boolean).join(' · ')}</span>${dirLine(d, lang) ? `<span class="dline" lang="${lineLang(d, lang)}">${esc(dirLine(d, lang))}</span>` : ''}</li>`;
  }).join('')}</ul>
  ${homeGates(t, lang, quote.html)}
  <section class="home-journey" aria-label="${esc(t.homeJourneyLabel)}">
    <svg class="home-journey-route" viewBox="0 0 900 130" aria-hidden="true" focusable="false">
      <path d="M22 52 C95 52 132 28 210 31 C250 33 255 72 300 72 C345 72 347 32 307 30 C275 28 274 52 320 51 C400 50 450 38 500 42 C530 44 546 30 560 18 C580 2 620 2 642 18 C672 40 672 82 642 104 C620 122 580 122 558 100 C536 78 542 48 566 38 C584 31 604 37 608 51 C612 64 600 72 590 64 C580 56 587 45 598 48 C614 52 623 62 638 58 C654 54 662 39 682 38 C712 20 750 24 790 24 C810 24 822 23 836 22"></path>
      <circle cx="22" cy="52" r="5"></circle>
      <circle cx="836" cy="22" r="5"></circle>
    </svg>
    <ol class="home-journey-steps">${t.homeJourney.map((step) => `<li><strong>${esc(step.title)}</strong><span>${esc(step.text)}</span></li>`).join('')}</ol>
  </section>
</section>
`;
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
    var words = norm(input.value).split(/[\\s　,、，]+/).filter(Boolean), n = 0;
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
    films(words);
    // スマホでは、文字を打ち始めたとき一度だけ、検索欄が画面の上に来るまで少し下へ送る（結果をすぐ見せる）
    if (words.length && !hadWords && SMALL.matches) requestAnimationFrame(function () { var r = findBox.getBoundingClientRect(); if (r.top > 24) window.scrollTo({ top: window.pageYOffset + r.top - 12, behavior: 'smooth' }); });
    hadWords = words.length > 0;
  }
  // 監督と映画は1つのリストにまとめて出す。映画のデータは最初に文字を打ったときに読みこむ（assets/data/films/ の年代ごとのファイル）
  var fdata = null, loading = false, results = document.getElementById('results'), rmore = document.getElementById('rmore');
  var LANG = ${JSON.stringify(lang)}, MAX = 60, shown = MAX, anyNow = false, touched = false;
  var suggest = document.getElementById('suggest'), dropClosed = false, active = -1, sugItems = [];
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
    // 文字を打っているあいだは、候補を検索欄の下に出す（監督・国・作品。多いときは中でスクロール）。長い結果のリストは出さない
    var drop = words.length > 0;
    sugItems = items.slice(0, 30); active = -1;
    if (drop) {
      suggest.innerHTML = sugItems.map(function (it, i) {
        return '<li role="option"><a href="' + it.href + '" data-i="' + i + '"><span class="nm">' + esc(it.name) + '</span><span class="meta">' + esc(it.meta) + '</span></a></li>';
      }).join('') + '<li class="sg-foot"><span>' + items.length + esc(${JSON.stringify(t.homeResultsUnit)}) + '</span><span class="sg-hint">' + esc(${JSON.stringify(t.homeSuggestHint)}) + '</span></li>';
    }
    suggest.hidden = !drop || dropClosed; input.setAttribute('aria-expanded', suggest.hidden ? 'false' : 'true');
    results.hidden = true; found.hidden = true;
    rmore.hidden = true;
    rmore.textContent = (${t.homeMore.toString()})(items.length - shown);
  }
  rmore.addEventListener('click', function () { shown += MAX; films(curWords()); });
  function curWords() { return norm(input.value).split(/[\\s　,、，]+/).filter(Boolean); }
  // 絞り込みは、検索の欄に触れたら出す。文字を打っているあいだは、結果がすぐ見えるよう隠す（タグを選んでいるときは残す）
  function syncFilters() {}
  function showFilters() { touched = true; syncFilters(curWords(), Object.keys(selected).some(function (key) { return selected[key].size > 0; })); }
  var tagQuery = new URLSearchParams(location.search).get('q');
  if (tagQuery) input.value = tagQuery;
  input.addEventListener('focus', showFilters);
  input.addEventListener('input', function () { dropClosed = false; run(); });
  // 候補：↑↓で選び、Enterで開く。選んでいなければ Enter で「すべて見る」。Esc で閉じる
  function sugLinks() { return [].slice.call(suggest.querySelectorAll('a, #sgAll')); }
  function setActive(n) { var l = sugLinks(); l.forEach(function (e) { e.classList.remove('is-active'); }); active = l.length ? (n + l.length) % l.length : -1; if (l[active]) l[active].classList.add('is-active'); }
  input.addEventListener('keydown', function (e) {
    if (suggest.hidden) { if (e.key === 'ArrowDown' && curWords().length && dropClosed) { dropClosed = false; run(); } return; }
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive(active + 1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive(active < 0 ? -1 : active - 1); }
    else if (e.key === 'Escape') { dropClosed = true; suggest.hidden = true; input.setAttribute('aria-expanded', 'false'); }
    else if (e.key === 'Enter') { e.preventDefault(); var l = sugLinks(); if (active >= 0 && l[active]) l[active].click(); else if (sugItems.length) { var f = suggest.querySelector('a'); if (f) f.click(); } }
  });
  document.addEventListener('click', function (e) { if (!suggest.hidden && !findBox.contains(e.target)) { dropClosed = true; suggest.hidden = true; input.setAttribute('aria-expanded', 'false'); } });
  input.addEventListener('focus', function () { if (dropClosed && curWords().length) { dropClosed = false; run(); } });
  if (input.value || document.activeElement === input) showFilters();
  if (input.value) run();

})();
</script>`;
  return layout({ lang, title: `${SITE} — Kantokuchō`, root, path: '', body, current: 'directors', description: t.homeLead.replace('<br>', ''), head: `<link rel="stylesheet" href="${root}assets/search/style.css">`, tail: tail + quote.tail });
}

export function buildDirectors(data, out) {
  setTagData({ composers: data.tags?.composers || {}, studios: data.studios || {} });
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
    const heir = (idx.outgoing.get(d.id) || [])
      .map((edge) => ({ id: edge.to }))
      .filter((candidate) => pageIds.has(candidate.id))
      .sort((a, b) => hash(d.id + a.id) - hash(d.id + b.id))[0];
    add(heir, { kind: 'heir' });

    const currentMovements = movesOf.get(d.id) || [];
    const movementMatches = withPages.map((o) => ({
      id: o.id,
      movements: currentMovements.filter((movement) => movement.members.includes(o.id)),
    })).filter((o) => o.id !== d.id && o.movements.length)
      .sort((a, b) => b.movements.length - a.movements.length || hash(d.id + a.id) - hash(d.id + b.id));
    for (const movement of movementMatches.filter((candidate) => !selected.has(candidate.id)).slice(0, 2)) add(movement, { kind: 'move', movements: movement.movements });

    nextOf.set(d.id, recommendations.slice(0, 4));
  }
  // 共通のスタイル（全ページが読む）は assets/ のいちばん上に置く
  mkdirSync(join(out, 'assets'), { recursive: true });
  copyFileSync(join(HERE, 'style.css'), join(out, 'assets', 'directors.css'));
  // サイトのアイコン（ブラウザのタブ用の SVG と、スマホのホーム画面用の PNG）
  copyFileSync(join(HERE, 'icon.svg'), join(out, 'assets', 'icon.svg'));
  copyFileSync(join(HERE, 'apple-touch-icon.png'), join(out, 'assets', 'apple-touch-icon.png'));
  copyFileSync(join(HERE, 'og.png'), join(out, 'assets', 'og.png'));
  // 画像は sites/images/ にまとめて置く（assets/images/ に出す）
  mkdirSync(join(out, 'assets', 'images'), { recursive: true });
  for (const f of Array.from({ length: 11 }, (_, i) => `pic-${i + 1}.svg`)) copyFileSync(join(IMAGES, f), join(out, 'assets', 'images', f));
  copyFileSync(join(HERE, 'kancho.js'), join(out, 'assets', 'kancho.js')); // 観帳（全ページが読む） // 共有したときの画像（全ページ共通）
  // 全ページで分けあうデータ（assets/data/。検索・観帳・系譜・同じ年などが読む）
  buildData(data, out);
  for (const lang of LANGS) {
    const sorted = [...withPages].sort((a, b) => pick(a.name, lang).localeCompare(pick(b.name, lang), lang));
    writePage(out, [lang], homePage(lang, sorted, quoteSection(data, lang)));
    writePage(out, [lang, 'watchlist'], kanchoPage(lang));
    writePage(out, [lang, 'identity'], artisticIdentityPage(lang, withPages));
    writePage(out, [lang, 'genres'], genrePage(lang, withPages));
    writePage(out, [lang, 'settings'], settingPage(lang, withPages));
    writePage(out, [lang, 'forms'], formPage(lang, withPages));
    writePage(out, [lang, 'themes'], themePage(lang, withPages));
    for (const d of withPages) writePage(out, [lang, 'd', d.id], directorPage(lang, d, idx, movesOf.get(d.id) || [], nextOf.get(d.id) || [], shelvesOf.get(d.id) || [], recs.get(d.id) || []));
  }
  return withPages.length;
}
