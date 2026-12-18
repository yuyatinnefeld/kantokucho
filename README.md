# Kantokucho

同じYAMLデータから、静的サイト **監督帳**（Kantokuchō）を作るリポジトリです。

> 好きな監督にも、好きな監督がいた。系譜を知ると、作風が見えてくる。

サイトは**英語（`/en/`）と日本語（`/ja/`）を同じ扱い**で書き出します。いちばん上の `/` は言語を選ぶ入口で、一度選ぶと次からはその言語に自動で移ります。どのページにも同じナビと、もう一方の言語への切り替えが出ます。標準は明るい表示で、ナビのボタンで暗い表示に変えられます（色は `sites/ichigyo/style.css` の変数。画面の地に純白・真っ黒は使いません）。

| ナビ（日本語 / 英語） | パス | 中身 |
|---|---|---|
| **監督帳**（サイト名） | `/<lang>/`、`/<lang>/d/<id>/` | 監督の一覧（名前・国・映画で探せる）と、監督ごとの作品・受賞・影響の線。同い年の監督の見出しから、生まれた年の同年ページへ移れる |
| 系譜 / Tree | `/<lang>/lineage/` | 監督どうしの影響関係を、出典つきでたどる図 |
| 仲間 / Waves | `/<lang>/m/`、`/<lang>/m/<id>/` | 映画運動ごとに、そこにいた監督と仲間どうしの線 |
| 棚 / Shelf | `/<lang>/shelves/` | いろんな切り口で映画を知る棚（肌ざわり・旅する・問い・一本・今） |
| 映画祭 / Fests | `/<lang>/awards/` | 映画祭と最高賞の歴代の受賞作 |
| 観帳 / List | `/<lang>/kancho/` | 観たい映画・観た映画の自分のリスト（ブラウザに保存。消えることがある） |
| くらべる / Compare | `/<lang>/three/` | 好きな監督を5人まで選ぶと、共通の源流が見える |
| さがす / Search | `/<lang>/search/` | ジャンル・形式・テーマ・表現上の個性・世界観・地域のタグを掛け合わせて監督を探す |
| 同年 / Year | `/<lang>/year/` | 1年を一枚で。違う地域の作品をつないだ一文と、地域ごとの作品、生まれた監督。定番の作品は `data/classics.yaml` で足せる |
| クイズ / Quiz | `/<lang>/quiz/` | 線・作品・ひとことから、監督を当てる |
| このサイトについて / About | `/<lang>/about/` | サイトの考え、監督の選び方、プライバシー |
| JSON API | `/api/v1/` | `directors.json` と `influences.json`（両言語共通） |

上のメニューは監督帳だけが見え、系譜・仲間・棚・映画祭・同年・観帳は「＋」で開きます。くらべる・クイズはページ下の一覧から開きます。`<lang>` は `en` か `ja` です。URLは両方とも固定なので、人に送ったリンクは切れません。

いまのデータ（2026-12-15）：監督793人、影響の線915本、仲間32組、棚45段、映画祭21件。数は `make build` の最後の行でも確かめられます。

## 構成

```
kantokucho/
├── data/                       ← 唯一の真実（ここだけ編集する）
│   ├── directors/<id>.yaml     ← 監督と作品
│   ├── influences/<id>.yaml    ← 影響の線。影響を受けた監督ごとに1ファイル。出典が必須
│   ├── codes.yaml              ← 国コードと地域コードの表
│   ├── movements.yaml          ← 仲間（映画運動）
│   ├── quotes.yaml             ← 名台詞（トップの「台詞で当てる」）
│   ├── shelves/<id>.yaml       ← 棚
│   ├── festivals.yaml          ← 映画祭（紹介・最高賞の名前・出典）
│   ├── awards.yaml             ← このサイトの監督の最高賞（作品の印になる）
│   ├── excluded.yaml           ← サイトに載せない人
│   └── winners/<映画祭>.yaml   ← 歴代の最高賞。サイトにいない監督も含む
├── sites/
│   ├── i18n.mjs                ← 英語と日本語の文言（画面に出る言葉はすべてここ）
│   ├── layout.mjs              ← 全ページ共通の外枠（ナビ・言語の切り替え・フッター）と / の入口
│   ├── common.mjs              ← ページの書き出し、アセットのコピー、JSONの埋め込み、地域のボタン
│   ├── data/                   ← ページが読むJSONの書き出し
│   ├── ichigyo/                ← トップ・監督・観帳のページ（サイト全体の色と文字もここの style.css）
│   ├── lineage/  three/  year/ ← 図のページ（build.mjs + app.js + style.css）
│   ├── search/                 ← さがすページ（タグの掛け合わせ）
│   └── movements/  shelves/  awards/  quiz/
├── scripts/
│   ├── lib.mjs                 ← データの読み込みと共通ヘルパー
│   ├── validate.mjs            ← データ検証（CIでも実行）
│   ├── build.mjs               ← dist/ に書き出す
│   ├── import-wikidata.mjs     ← 照合前の監督を Wikidata で確かめる
│   ├── missing.mjs             ← サイトにいない受賞監督を出す
│   └── serve.mjs               ← ローカル配信
└── .github/workflows/deploy.yml ← GitHub Pages へのデプロイ
```

ページを1つ足すときは、`sites/<name>/build.mjs` で `buildXxx(data, out)` を書き、`scripts/build.mjs` から呼び、`sites/layout.mjs` の `NAV` と `sites/i18n.mjs` の `nav` に項目を足します。

## ローカルで動かす

Node.js 20以上が必要です（`node -v` で確認）。

```bash
make run
```

- 入口 → http://localhost:4173/
- English → http://localhost:4173/en/
- 日本語 → http://localhost:4173/ja/

`make run` は、必要ならパッケージを入れてからビルドし、裏で配信を始めます（ログは `.kantokucho.log`）。ポートを変えるなら `make run PORT=8080`。

```bash
make status        # 配信が動いているか見る
make stop          # 配信を止める
make restart       # 止めて、ビルドし直して、また始める
make validate      # データの検証だけ
make build         # dist/ に書き出すだけ
make missing       # サイトにいない受賞監督を、受賞の多い順に出す（data/winners/ の一覧と比べる。映画祭でしぼるなら ARGS=sundance）
```

配信がもう動いているときの `make run` は、ビルドだけし直します。ブラウザを再読み込みすれば反映されます。

### プレビュー用の出力（Artifact）
Artifact のプレビューは、1つの版が511ファイルまでです。全部（約1800ファイル）は載らないので、`make preview` で監督ページを絞った出力を `dist-preview/` に作ります。

- 影響の線が多い順に、上位170人の監督ページだけを書き出します（日英とも）。ほかのページ（系譜・さがす・棚・年・映画祭・制作会社など）は全部入ります。ファイルは506個です。
- 人数を変えるときは `make preview ARGS=150`。511を超えないか、最後に出る `files:` の数を見ます。
- 載らない監督は、リンクが系譜のページに向くか、名前だけの表示になります（棚）。切れたリンクは出しません。
- 本番（`make build` の `dist/`）は、ふつうに全部を書き出します。

リンクはすべて相対パスなので、`dist/en/lineage/index.html` などをブラウザで直接開いても動きます。

## GitHub Pages で公開する

1. GitHubに新しいリポジトリ（例: `kantokucho`）を作り、このフォルダをpushします。
   ```bash
   git init && git add . && git commit -m "first commit"
   git branch -M main
   git remote add origin git@github.com:<ユーザー名>/kantokucho.git
   git push -u origin main
   ```
2. リポジトリの **Settings → Pages → Build and deployment → Source** を **GitHub Actions** にします。
3. `main` にpushするたびに、検証、ビルド、デプロイが自動で走ります。
   - `https://<ユーザー名>.github.io/kantokucho/` が言語の入口、`/en/` と `/ja/` がそれぞれのトップです。
   - 検索エンジンに英語版と日本語版の対応を伝えたい場合は、ビルドに公開URLを `SITE_URL` で渡すと、各ページに `hreflang` が付きます。ワークフローはこれを自動で渡します。手元で確かめるなら `SITE_URL=https://kantokucho.com/ make build`。

ワークフローが走るのは `main` へのpushと手動実行だけで、プルリクエストでは何も走りません。

### 独自ドメイン（kantokucho.com）と検索エンジン
リンクは相対パスなので、コードの変更は要りません。順番は次のとおりです。

1. ドメインの DNS に、GitHub Pages を指す記録を足します。ルート（`kantokucho.com`）は A レコードで `185.199.108.153` / `.109.153` / `.110.153` / `.111.153` の4つ、`www` は CNAME で `<ユーザー名>.github.io`。
2. リポジトリの **Settings → Pages → Custom domain** に `kantokucho.com` を入れて保存し、DNS が通ったら **Enforce HTTPS** を入れます。
3. 次のデプロイから、ワークフローが渡す `SITE_URL` は独自ドメインの `https://kantokucho.com/` になります（`configure-pages` がドメインを読む）。**ドメインの設定を先に済ませてから**デプロイしてください。先にやると、canonical などが `github.io` を指します。
4. 公開URLがあるビルドでは、次を出します：各ページの `canonical`・`hreflang`（日英と `x-default`）・OG タグ、`sitemap.xml`（日英の対応つきで全ページ）、`robots.txt` の `Sitemap:` の1行。ドメインの直下なので、`robots.txt` も読まれます。
5. 公開後、Google Search Console と Bing Webmaster Tools に登録して、`https://kantokucho.com/sitemap.xml` を送信します（インデックスの状況もここで見られます）。`www` と無印のどちらを正にするかは、GitHub Pages が片方からもう片方へ転送します。

## アクセス解析とプライバシー
- 解析は [GoatCounter](https://kantokucho.goatcounter.com/)（非商用の無料プラン。このサイトに広告は載せない）。タグは `sites/layout.mjs` の `ANALYTICS` で、全ページに入る。
- 数えているのはページの閲覧だけ。ボタン操作は数えていない。URL の `#` より後ろ（観帳の共有リンクの中身など）は送られない。
- `localhost` は数えない。広告ブロッカーが `count.js` を止めると数えられない（確かめるときは DevTools の Network で、`count.js` と `count?...` の2つが通るかを見る）。
- 訪問者向けの説明は About ページの「プライバシー」（`sites/i18n.mjs` の `aboutPage.privacy`）。**送る情報や外部サービスを変えたら、ここも直す。**

## 観帳の保存
- 観帳は訪問者のブラウザの `localStorage` だけに保存する。コード側に期限はないが、Safari は約7日分このサイトを開かないと消すことがある。
- 作品を入れたときに `navigator.storage.persist()` で消さないように頼む（Firefox は確認の窓が出るので頼まない）。聞き入れられる保証はないので、観帳のページで、リンクをコピーして保存するよう案内している。

## 名画座（観帳）
観帳には作品のほかに、監督ページのボタンから監督も入れられます（`kancho-v1` の `dirs`）。名画座では、入れた監督と、入れた作品の監督の両方が主役の候補です。共有リンクにも監督が入ります。

観帳の監督1人を主役に、その監督が影響を受けた監督2人の作品を2本ずつ、本人の作品を3本出します（`sites/ichigyo/kancho.js`）。本人の3本と影響元の3本以上がそろわない監督は飛ばします（影響元が1人なら、その人から3本）。主役が映画運動（仲間）にいれば、仲間の作品を1本足します。「一本ひく」で出し、「もう一本」で別の監督の組に移ります。順番は、観帳の監督 → その監督たちが影響を受けた監督です（ひと回りすると作品を選びなおします）。作品は、線の `via` の作品 → 受賞作 → 棚の作品 → 残り、の順で選び、「観た」の作品は外します。最初の主役は週で決まり、最後に出した組はその週のあいだブラウザに覚えておきます（`kancho-week-v1`）。

## データの書き方

### ひとこと（`line`）
- **25字まで。** 超えると `make validate` が失敗します。
- **作品のひとことは任意です。** 書かない作品は `null` のままで構いません。ページには題名だけが出ます。
- **監督のひとことは1人1行。** 未記入の間はページに「—」と出ます。
- **Agentに書かせないこと。** このサイトの価値は、ここが人間の言葉であることです。

### 監督を追加する
`data/directors/<id>.yaml` を作ります。`id` は小文字英数字とハイフンにしてください（例: `ozu-yasujiro`）。

```yaml
id: ozu-yasujiro
wikidata: null          # Wikidata の QID（例: Q…）。APIで引いて入れる。推測しない
name: { ja: 小津安二郎, en: Yasujirō Ozu }
country: JP            # 国コード（data/codes.yaml の countries）
region: east-asia      # 地域コード（data/codes.yaml の regions）
born: 1903
died: 1963
line: null
films:
  - { year: 1953, title: { ja: 東京物語, en: Tokyo Story }, line: null }
```

### 作曲家と制作会社（監督のタグ）
監督のタグは2つ増やします。どちらも、作品ではなく監督に付けます。**ページとして実装する前の設計**です。実装したら、この節を「さがす」「検証で見ていること」にも反映します。

**作曲家（`composers`）**
- 語彙は `data/tags.yaml` の `composers:` に書きます。ラベルは日英だけ（`john-williams: { ja: ジョン・ウィリアムズ, en: John Williams }`）。**作曲家のページは作りません。**
- 監督の `composers: [john-williams]` に付けます。**1人の監督に最大2人。**
- 付ける基準：その監督と**2本以上**組んだ、または**代表作の音楽**を担当した。有名な組み合わせだけを入れます（例：スピルバーグ×ジョン・ウィリアムズ、宮崎駿×久石譲、ノーラン×ハンス・ジマー）。
- 監督ページにタグを出し、さがすページで絞り込めます。

**制作会社・スタジオ（`studios`）**
- 総合ページ `/<lang>/studios/` を1つだけ作ります。個別ページは作りません。レイアウトは `/<lang>/forms/` と同じです。
- 語彙とデータは `data/studios.yaml` に書きます。1社ぶんの項目：

```yaml
studios:
  a24:
    name: { ja: A24, en: A24 }
    founded: 2012                # 設立年
    country: US                  # data/codes.yaml の countries
    kind: indie                  # major / indie / mid / streamer / animation
    color: "#8a8f98"             # 総合ページのカードに薄く敷く色（#rrggbb、任意。純白・真っ黒は避ける）
    character: { ja: 作家性の強い低〜中予算作品を、監督の個性ごと売る, en: ... }   # 会社の概要（日英とも。設立の経緯・立ち位置・作風・主な動き。3〜5文）
    source: { name: ..., url: https://... }   # 設立年・特徴の出典。必須
```
- 監督の `studios: [a24, plan-b]` に付けます。**1人の監督に最大3社。**
- `studios` は、**いちばん多く組んだ会社を先頭に**書きます。2社以上あるとき、監督ページは先頭の会社に「主」と添えます。作品ごとの記録はしません（私の判断で並べます）。
- 付ける基準：その監督がキャリアで**2本以上**組んだ、または**代表作を作った主要スタジオ**。3社の枠が足りないときは、**代表作を作った会社を先に**付けます。
- **5大メジャーも入れます**（ワーナー、ユニバーサル、パラマウント、ディズニー、コロンビア）。`kind: major`。有名監督の多くはメジャーで撮っているので、ないと不自然です。20世紀フォックス・MGM などは、必要になってから足します。
- 合併や改名が多い会社は、現在の名前で1社にまとめます。いつからその名前かは `character` に書きます。
- 総合ページは「大手（`major`）」と「インディー・中堅など」を別の見出しに分けます。
- 配信系（Netflix Studios、Apple Original Films、Amazon MGM Studios）は `kind: streamer`。`kind` は「大枠の分類」です。

**検証で見ること**（`scripts/validate.mjs` に実装済み）
- 監督の `composers` は `tags.yaml` の `composers:` にある id、最大2個。
- 監督の `studios` は `studios.yaml` にある id、最大3個。
- スタジオの `name` が日英、`founded` が整数、`country` が国コード、`kind` が決まった値、`source`（`name` と `https://` の `url`）がある。

**さがすページ：** URL の `#` の記号は `g`（ジャンル）・`f`（形式）・`t`（テーマ）・`i`（個性）・`s`（世界観）・`r`（地域）・`c`（国）。作曲家を `m`、制作会社を `p` として足しました（`c` は国で使用済み）。

### 台詞（`data/quotes.yaml`）
トップの「台詞で当てる」に出ます。`quote` は原語のまま、`ja` / `en` は自分で訳します（字幕の訳は写さない）。書き方はファイルの先頭のコメントを見てください。

### 国と地域
- `country` は2文字の国コード（ISO 3166-1。日本は `JP`、アメリカは `US`）で書きます。表示名は `data/codes.yaml` から引きます。
- `country` は監督を整理するための分類で、国籍や出生地を必ず示すものではありません。
- `region` は地域コードです：`east-asia`（東アジア）、`south-southeast-asia`（南・東南アジア）、`middle-east`（中東）、`europe`（ヨーロッパ）、`africa`（アフリカ）、`north-america`（北米）、`latin-america`（中南米）、`oceania`（オセアニア）。
- 表にない国の監督を足すときは、`data/codes.yaml` の `countries` に1行足します。足し忘れると検証で止まります。
- この国と地域は監督プロフィールの分類用で、作品の製作国ではありません（合作も監督の国で数えます）。

### 作品に載せるもの
- **監督した長編だけ**です。脚本・原案・製作・制作総指揮・総合監督だけで関わった作品、短編、オムニバスの一編、TV は載せません（脚本・原案・製作での参加は、影響の線の「参加 →」で扱う）。方針は「全作品ではなく、全監督と有名作」。
- 作品一覧がまだ全部そろっていない監督には `partial: true` を付けます。ページに「主な長編」「全作品ではありません」と出ます。全作になったら外します。
- 監督ページの「作品でたどる」の中に、この方針を「?」で開く説明として出します（`sites/i18n.mjs` の `workScopeShort` / `workScope`）。
- 作品を足すときは、Wikidata の映画（P57＝監督）とサイトの作品を、年±1と題名（邦題・英題）で比べます。短編・オムニバス・ドキュメンタリーは除き、題名と年は出典を確かめてから書きます。

### 制作総指揮（作品の `exec`）
作品の行に、制作総指揮した監督の id を書きます（`exec: [steven-spielberg]`）。**出典 `exec_source`（https の URL）が必須**で、`validate` が検査します。監督ページでは、その作品の行に「制作総指揮：○○」と出て、した側の監督のページには「制作総指揮した作品」の一覧が出ます（`lib.mjs` が逆引きで作る）。今のデータは0件で、足さない方針です。影響の線ではないので、影響・師弟と言える関係だけを `data/influences/` に書きます。


### 影響の線を追加する
**影響を受けた監督（`to`）の id のファイル** `data/influences/<id>.yaml` に足します。ファイルがなければ作ります。たとえば「小津 → 濱口」の線は `data/influences/hamaguchi-ryusuke.yaml` に書きます。

- **`source` のない線は検証で落ちます。**
- ファイル名と `to` が合っていないと検証で落ちます。
- 出典がまだ弱い（Wikipedia の要約など）線には `note` を書いておくと、あとで探しやすくなります。サイトには出ません。本人の言葉でも批評家の指摘でもない線（舞台の選び方が似ている、別の人の話を当てはめた、など）は足さないでください。

```yaml
- from: ozu-yasujiro          # 影響を与えた監督
  to: hamaguchi-ryusuke       # 影響を受けた監督
  via: { ja: 東京物語, en: Tokyo Story }   # 任意
  what: { ja: 控えめで人間的なドラマ, en: "Understated, human drama" }
  source: { name: BFI, url: "https://..." }
  line: null                  # 任意。25字まで
```

YAMLの `{ }` の中で値にカンマを含めるときは、`"..."` で囲んでください。

### 仲間（同じ映画運動）を追加する
`data/movements.yaml` に書きます。線にはせず、系譜の図で枠に色の点を付け、運動の名前を押すとその仲間だけが色で浮かび上がります。運動ごとのページ（`/<lang>/m/<id>/`）もでき、監督ページには入っている運動のラベルが付きます。

- 各運動は5人以上を目安にする（スリー・アミーゴスのように、もともと人数が決まっているものは除く）。
- `era`（時期）と `about`（ひとこと）は任意。運動ページでは、`era` の最初の年の2年前より後の作品を代表作として出します。
- `history`（生まれた背景と当時の新しさをまとめた説明）は日英両方が必要です。運動の個別ページでひとことの後に表示します。

- `members` は監督帳にいる監督の id だけ。2人以上。
- 出典（`source.url`）と色（`color`、`#RRGGBB`）が必要です。ほかの運動と似た色にしないこと。

```yaml
- id: nouvelle-vague
  name: { ja: ヌーヴェルヴァーグ, en: French New Wave }
  era: { ja: "1958–1960年代半ば", en: "1958–mid 1960s" }
  about: { ja: "批評家たちがカメラを持って街に出た、パリの若い映画", en: "Critics took cameras into the Paris streets" }
  history: { ja: "戦後フランスの若い批評家たちが、撮影所映画への反発から自ら映画を撮り始めた。ロケや即興、ジャンプカットで、監督個人の視点を前面に出した。", en: "Young postwar French critics began making films in response to studio conventions. Location shooting, improvisation, and jump cuts foregrounded the director’s personal vision." }
  color: "#2E6FB7"
  members: [francois-truffaut, jean-luc-godard]
  source: { name: Wikipedia, url: "https://en.wikipedia.org/wiki/French_New_Wave" }
```

## 検証で見ていること
- 監督の `id` の形式と重複、`name.ja` と `name.en` があるか
- `country` と `region` が `data/codes.yaml` にあるコードか
- 影響の線の `from` と `to` が実在する監督か、同じ線の重複、自分自身への線、`kind`（mentor＝師弟 / work＝参加 →）の値。`mutual: true` を付けた work は共作 ↔ で、くらべるの源流探しには使わない。分け方：**参加 →**＝相手の映画に一人で加わった（出演・助監督・編集・製作や制作総指揮・脚本や原案を一人で書いた）。**共作 ↔**＝一緒に書いた・一緒に撮った・一緒に会社を興した。一緒に仕事をしていない線（「初めて見た映画」など）には `kind` を付けない
- 出典（`source.name`）があるか、`url` が `https://` か
- ひとことが25字以内か
- 仲間（`data/movements.yaml`）の id の重複、members が実在する監督か、色と出典があるか
- 最高賞（`data/awards.yaml`）の映画祭・年・監督・題名（日英）
- 歴代の最高賞（`data/winners/*.yaml`）の年・題名・監督

## ライセンスと利用条件
- **コード**：**Apache License 2.0**（[LICENSE](LICENSE)）。データは下の条件が別にかかる
- **データ**（影響の線と説明、ひとこと、受賞の整理、紹介文）：**CC BY-NC 4.0**。出典「監督帳」を表示すれば、個人・研究・非営利は自由。**商用は要相談**（サービスへの組み込み、販売、AIの学習データなど）。問い合わせ先：yuyatinnefeld@gmail.com
- 監督と作品の事実（Wikidata由来）：CC0。事実そのものは誰でも使える
- 条件は `/api/v1/*.json` の `license` 欄と、各ページのフッターにも書いてある
- ページのフッターの連絡先は `sites/layout.mjs` の `CONTACT`（環境変数 `CONTACT_EMAIL` があればそちら）
- `robots.txt` で主なAIの**学習用**クローラー（GPTBot、ClaudeBot、CCBot、Google-Extended など）にだけ断りを入れている。検索や利用者の質問のために読みに来るもの（ChatGPT-User、OAI-SearchBot、PerplexityBot、Claude-User）と、普通の検索エンジンは通す。Google-Extended を断っても Google 検索の掲載や順位には影響しない。強制力はない。また **robots.txt はドメインの一番上（`https://<ユーザー名>.github.io/robots.txt`）に置かないと読まれない**ので、`/kantokucho/` に置いても効かない。独自ドメインにするか、ユーザーサイト側にも同じものを置く
- GitHub Pages では商用サービスを動かせない（利用規約）。有料APIを作るなら Cloud Run や Cloudflare Workers など別の場所に、APIキーと回数制限を付けて置く
- コード：未定

## ページが読むデータ
ページに全監督のデータを埋めこまず、`assets/data/` に分けて書き出します（作り方は `sites/data/build.mjs`、読み方は `sites/data/kdata.js`）。
- `core.json`：監督の名前・国・生没年と線の向きだけ。全ページで共有し、ブラウザがキャッシュする
- `d/<頭文字>.json`：その頭文字の監督の最高賞・作品・線の説明と出典。系譜で監督を選んだときに読む
- `films/<年代>.json`：10年ごとの作品。同じ年ページは、全部の年代を読む
- 監督が2,000人を超えて `core.json` が重くなったら、`core.json` も地域ごとに分けることを考える

## 言語
- 画面の文言は `sites/i18n.mjs` にまとまっています。言い回しを変えるときはここだけ直します。
- 監督名・作品名・国・地域・影響の中身は、データの `ja` と `en` から言語ごとに出します。英語がない項目（小津の初期作品の英題など）は日本語で出ます。
- **ひとことは日本語のまま両方の版に出ます。** 英語版では、作者の署名のような扱いです。
- 監督ページの作品名は、英語版・日本語版とも同じ表記です（英題を大きく、邦題を小さく。英題がない作品は邦題だけ）。

## 照合前の監督（status: unverified）
名前・国・生没年だけを先に登録し、まだ Wikidata で確かめていない監督には `status: unverified` を付けます。
- 監督ページは作りますが、作品の表は出さず、「照合前／Unverified」の印を付けます。API（`/api/v1/directors.json`）にも `status` が入ります（`verified` / `unverified`）。
- 一覧：`make unverified`（または `grep -l "status: unverified" data/directors/*.yaml`）
- 照合：`make import`（食い違いを表示するだけ）→ 確かめて `make import ARGS="--apply"`（Q番号・生没年・長編の監督作を Wikidata の値で書き、`status` を外す）。1人だけなら `make import ARGS="<id>"`。
- 名前と国は自分の表記を残し、食い違いだけ表示します。候補が割れたときは、ファイルの `wikidata:` に Q番号を書いて再実行します（コーエン兄弟・ウォシャウスキー姉妹など）。
- 照合済みの監督に `films` がないと、検証で止まります。
- `status: unverified` がなくても、`wikidata:` の Q番号が未記入の監督はいます（残りは [TODO.md](TODO.md)）。`make import` はこの人たちを対象にしません。

## 棚（/<lang>/shelves/）
いろんな切り口で映画を知る場所です。上のチップで切り口を選びます。
- **肌ざわり**：気分や手ざわりで手作りした棚（「夜の街」「長回し」など）。`data/shelves/<id>.yaml`（`cut` を書かなければこれ）
- **問い**：ひとつの問いに映画が答える棚（「人生とは」「自分とは」）。棚のファイルに `cut: question`
- **一本**：次の2つの棚をまとめた切り口
  - **最初の一本**：長編デビュー作の棚。`data/shelves/first-film.yaml`（`cut: debut`）。デビュー作は作品リストの一番古い作品とは限らないので、手で確かめて書く
  - **出世作**：この一本で名前が知られた。`data/shelves/breakout.yaml`（`cut: breakout`）
  - **次の一本**：「この人が好きなら、次はこの一本」。`data/shelves/next-one.yaml`（`cut: next`）。監督の欄は次に観る一本の監督、理由の頭に好きな監督を書く
  - **一本だけの監督**：長編をほぼ一本だけ残した人。`data/shelves/only-one.yaml`（`cut: one`）
- **今**：データから自動で作る2つの棚
  - **撮りたて**：今年に作品のある監督（年数は `sites/shelves/build.mjs` の `NOW_YEARS`）
  - **最近の受賞**：各映画祭の、いちばん新しい年の最高賞（`data/awards.yaml` と `data/winners/`）。サイトにいない監督は名前だけ出す
  - **若手の作品**：今年40歳以下の存命の監督の、いちばん新しい作品（年齢は `YOUNG_AGE`）
- **旅する**：場所ごとの棚（アメリカの道、南米とメキシコ、テヘランとその外れ、フランスの道ばた、日本の道）。棚のファイルに `cut: travel`。前の「あてもなく」の作品はここに移した
- 1つの棚に：名前と説明（日英）、並べる監督と理由（`why`、日本語は25字まで）、**その棚のテーマに合う作品**（`films`：`{ year, ja, en }` を1本以上）。`order` で並び順。
- 同じ監督でも棚によって合う作品が違うので、作品は監督のフィルモグラフィではなく棚ごとに書きます。照合前の監督の作品は、まだ Wikidata で確かめていません。
- 気分の言葉で探す機能は外しました（`aliases` はデータに残してあります）。棚の見出しを押すと開きます（`#<id>` 付きのリンクで開いた状態にもできます）。

## くらべる（/<lang>/three/）
好きな監督を5人まで選ぶと（2人から結果が出ます）、それぞれの影響元を4世代までさかのぼり、1枚の系譜にまとめます。選んだ監督はブラウザに覚えておきます。記録もログインも要りません。
- 選べるのは、監督ページがある監督と、影響元が1人以上いる監督です。
- 同じ監督は1回だけ置きます。列は「選んだ監督から最も遠い道のり」で決めるので、どの線も左から右へ流れます。
- 2人以上の源流になっている監督は赤い枠と人数の印で示し、図の下に「共通の源流」として並べます。
- 選んだ監督は URL の `#` に入ります（例：`three/#hamaguchi-ryusuke,bong-joon-ho,zach-cregger`）。リンクを送れば同じ図が見られます。
- 人数の上限と世代の数は `sites/three/app.js` の `MAX` と `DEPTH` で変えられます。

## さがす（/<lang>/search/）
タグを掛け合わせて監督を探します。トップの検索欄の下の「タグを掛け合わせてさがす」と、監督ページの個性カードの「同じタグの監督をさがす」から入ります。
- タグはジャンル・形式・テーマ・表現上の個性・世界観・地域・国（国は人数の多い順で、10か国ずつ「もっと見る」で開く）。並びは「近い順」か「生まれた年」。
- 作曲家（`m`）と制作会社（`p`）でも絞れます（`data/tags.yaml` の `composers:`、`data/studios.yaml`）。制作会社の総合ページは `/<lang>/studios/`（個別ページはなし）、作曲家のページはありません。
- 監督ページからは、その監督のタグが URL の `#`（`#g=…&t=…` など）に入った状態で開きます。

## 監督ページの「並べて比べる」
監督ページの「さらに深くたどる」と「次に会う監督」の間にあります。検索欄で監督を1人選ぶと、このページの監督と並べて、国・生年とタグを行ごとに比べます。二人に共通のタグは塗りで示します。タグは `assets/data/tags.json` から読みます（描く処理は `sites/ichigyo/build.mjs` の `DIRECTOR_PAGE_SCRIPT`。くらべるページの表と同じ作りです）。

## 系譜の図
系譜ページの図は1つです。真ん中が選んだ監督で、**左へ影響を受けた監督、右へ影響を与えた監督**を、それぞれ**最大4世代**まで広げます。
- 本物の家系図と同じく、道ごとに枝分かれします。同じ監督が別の枝にも出てくるときは、いちばん近い世代のものを普通に、ほかを点線で薄く表示します。
- 同じ枝の中で輪になる線はたどりません。片側が80人分を超えたら、そこで止めます。
- 図の下に、真ん中の監督に直接つながる線の中身（影響の内容と出典）が、左右に分けて並びます。
- 世代の数は `sites/lineage/app.js` の `DEPTH`、片側の上限は `SIDE_MAX` で変えられます。
- 横に長くなったときは、図の枠の中だけ横にスクロールします。開いたときは真ん中の監督が見えるように寄せます。

## 系譜ページの道筋（Path）
図の上に、たどった監督が線でつながった順に出ます。矢印は影響の向きです（`A → B` は A が B に影響を与えた）。
- すでに道筋にいる監督に戻ると、そこまで巻き戻ります。行ったり来たりしても増えません。
- 線でつながっていない監督に検索などで飛ぶと、そこから始め直します。
- 1人だけのときは表示しません。
- **最大5層まで**です。6人目に進むと、いちばん古い監督が外れて先頭に「…」が付きます（`sites/lineage/app.js` の `MAX_LAYERS`）。

## 映画祭（/<lang>/awards/）
映画祭ごとに、紹介と最高賞を並べます。データは `data/festivals.yaml`（`group` で三大映画祭・新しい作り手・地域・アカデミー賞・番外編に分ける）。
- **最高賞の印**：`data/awards.yaml` に書いた受賞は、監督ページの作品の横と監督名の下に出ます（系譜ページには出しません）。作品は英題か邦題が同じものに結びつきます。その年だけ賞の名前が違うとき（カンヌのグランプリなど）は `prize` を書きます。アカデミー賞は授賞式の年で書きます。
- **歴代の最高賞**：`data/winners/<映画祭の id>.yaml` があると、その映画祭は毎年の受賞を全部並べます。`{ year, film, by }` の英語表記で書き、`data/awards.yaml` と年・英題が合う行は、邦題と監督ページへのリンクに置き換わります。題名の比較は大文字小文字と記号を無視しますが、アクセント付きの文字は飛ばすので、`Nénette` と `Nenette`、原題と英題、副題の有無は別の作品になります。両方のファイルで同じ綴りにしてください。
- **番外編**（`group: extra`）は作品の印とつなげず、紹介と「ここから出た監督」だけを出します。
