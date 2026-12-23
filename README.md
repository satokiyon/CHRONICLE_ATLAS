# 架空世界歴程 — 五千年の世界史観測 (CHRONICLE ATLAS)

大河のほとりに芽生えた文明が、興隆と戦争、科学と魔法、世界的脅威との共闘や天変地異を経て五千年の歴史を紡ぐ、架空世界地図シミュレーション＆年代記観測 Web アプリです。  
チルな時代別 BGM と音声朗読（TTS）により、ラジオ感覚で世界の歴史を見守ることもできます。

- **概要紹介ページ（GitHub Pages）**: https://satokiyon.github.io/CHRONICLE_ATLAS/
- **ブラウザで今すぐプレイ**: https://satokiyon.github.io/CHRONICLE_ATLAS/play/

---

## スクリーンショット

### タイトル画面
![タイトル画面](docs/images/title.png)

### メイン観測画面
![メイン観測画面](docs/images/gameplay.png)

---

## 主な特徴

- **自動生成される五千年の世界史シミュレーション**
  - シードごとに地形・山脈・大河・大陸が自動生成され、黎明期の集落から帝国・連邦・共和国などの国家が興亡を繰り返します。
  - 外交（通商・同盟・停戦・裏切り）、戦争・世界大戦、宗教・芸術の伝播、生物進化、英雄の生涯と伝記、天変地異、世界危機との共闘まで幅広い歴史ドラマが展開します。
- **膨大なイベントバリエーションと重複回避**
  - 外交・戦争・国家興亡・文化自然の **20サブ種別 × 各30パターン（計600パターン）** をシャッフルバッグで管理し、一巡するまで同じ展開が重複しない設計になっています。
  - 裏切りイベント（30パターン）、遺跡発掘イベント（105パターン・過去に封印した厄災の整合性復活に対応）、シンプルで呼びやすい国名と重厚な複合国名のバランス生成に対応しています。
- **神の奇跡（介入）と詳細な歴史アーカイブ**
  - 観測するだけでなく、国家や英雄に対して「神の奇跡」で介入できます。
  - 栄枯盛衰グラフ、英雄録、歴史年表、過去の世界アーカイブ、表示フィルタ、ナイトモード、文字サイズ切替（100%〜260%）を備えています。
- **音声朗読（TTS）＆字幕同期**
  - デフォルトで **chibi-tts（内蔵 AI 音声・既定話者 `shizuka` / 6 話者対応）** を搭載し、API キーや外部サーバー不要でブラウザ内 WebAssembly 上で高品質な日本語朗読が行えます（非対応環境や `index.html` 直開き時はブラウザ標準 TTS へ自動フォールバック）。
  - さらに、ローカル PC で動作する **AivisSpeech Engine**（および VOICEVOX 互換 API）、Google Cloud TTS、Gemini TTS にも対応しています。
  - 文単位の先読み合成パイプラインにより低遅延で朗読し、イベント単位で音声と字幕が同期します。
  - **784語** の難読語・歴史用語・架空名称向け共通誤読防止辞書を内蔵し、chibi-tts・ブラウザ標準・クラウド TTS へ自動適用されるほか、AivisSpeech 接続時にも自動同期されます。

---

## 起動方法（クイックスタート）

### オンラインで遊ぶ（インストール不要・もっとも手軽）

GitHub Pages 上でそのままブラウザプレイできます（BGM・ブラウザ標準 TTS・自動保存対応）。

- 概要ページ: https://satokiyon.github.io/CHRONICLE_ATLAS/
- ブラウザで直接起動: https://satokiyon.github.io/CHRONICLE_ATLAS/play/

### ローカル PC で遊ぶ

本リポジトリにはビルド済みの `dist/bundle.js` が含まれているため、**外部パッケージのインストール不要** ですぐに遊べます。  
まずリポジトリを取得してください（`git clone https://github.com/satokiyon/CHRONICLE_ATLAS.git` または GitHub の **Code → Download ZIP** でダウンロードして展開）。

### 方法1：もっとも簡単（Node.js 不要）— `index.html` をブラウザで直接開く

1. 展開（またはクローン）したフォルダ内にある **`index.html`** をダブルクリックするか、Chrome / Edge / Firefox などのブラウザウィンドウへドラッグ＆ドロップします。
2. タイトル画面が表示されたらそのままプレイできます（BGM・内蔵 AI 音声 **chibi-tts（`shizuka` ほか6話者）**・設定や過去世界の自動保存もそのまま動作します。`index.html` 直開き時の初回のみ読みモデル取得のためインターネット接続が必要です）。

> ※ ローカルの **AivisSpeech Engine** と連携して朗読させたい場合：  
> - **AivisSpeech Engine の CORS 設定を `All` にする** ことで、方法1のまま接続先 URL に `http://127.0.0.1:10101` を指定して利用できます。  
> - CORS を `All` にすると他の Web サイトからもローカルの AivisSpeech へアクセス可能になるため、セキュリティを重視する場合は下の **方法2**（同梱プロキシ経由・CORS 設定不要）での起動をおすすめします。

### 方法2：chibi-tts（内蔵AI音声）や AivisSpeech Engine 連携をローカルで使う場合（同梱サーバーで起動）

Node.js がインストールされていれば、初回のみ chibi-tts ランタイムを配置したうえで同梱ローカルサーバーを起動することで、chibi-tts（`shizuka` ほか6話者）と AivisSpeech Engine の CORS 回避プロキシが同時に利用できます。

```bash
npm run prepare:chibi
node tools/aivis-proxy-server.mjs
```

起動後、ブラウザで以下を開いてください。

- アプリ URL: `http://127.0.0.1:8787/`

環境変数でポートや AivisSpeech の転送先を変更することもできます。

```bash
# 例（PowerShell）
$env:PORT=8787; $env:AIVIS_TARGET="http://127.0.0.1:10101"; node tools/aivis-proxy-server.mjs
```

### 方法3：任意の静的 HTTP サーバーで起動

AivisSpeech Engine 側で CORS を許可している場合や、ローカル HTTP サーバー経由で配信したい場合は、任意の静的サーバーでも起動できます。

```bash
# Python の場合
python -m http.server 8787

# npx serve の場合
npx serve . -l 8787
```

---

## AivisSpeech（ローカル TTS）連携と設定

高品質な日本語音声で歴史イベントを朗読させる手順です。

1. ローカル PC で **AivisSpeech Engine** を起動します（デフォルト: `http://127.0.0.1:10101`）。
2. アプリを起動します。
   - **プロキシ経由（推奨・CORS 設定不要）**: `node tools/aivis-proxy-server.mjs` を起動し、`http://127.0.0.1:8787/` を開きます。
   - **直接接続（`index.html` 直開き等）**: AivisSpeech Engine 側の CORS 設定を **`All`** に変更して、`index.html` を直接開きます。
3. 画面右上の **「朗読TTS設定」**（または「TTS設定」）を開き、エンジンに **AivisSpeech (ローカル)** を選択します。
4. 接続先 URL を入力し、**「接続・更新」** をクリックして話者・スタイルを選択します。
   - プロキシ経由の場合: `/aivis`
   - 直接接続の場合（CORS 設定 `All`）: `http://127.0.0.1:10101`
   - ※ セキュリティを重視する場合は、CORS を `All` に広げずに済むプロキシ経由（方法2）の利用を推奨します。

### 音声パラメータの調整
AivisSpeech 選択時は、以下の8パラメータをリアルタイムに微調整できます（設定はブラウザに自動保存されます）。
- 話速 / テンポの緩急（抑揚） / 声高 / 声量 / 発話前後の無音 / 句読点ポーズ倍率 / 再生時の語尾ノイズ軽減フェード

### 難読語ユーザー辞書（784語）
- AivisSpeech 接続時、内蔵の難読語辞書（`src/aivisUserDict.ts`）が自動で同期されます（既存のユーザー登録語は上書きしません）。
- AivisSpeech Engine の設定画面（`http://127.0.0.1:10101/setting`）から手動で一括インポートしたい場合は、同梱の `tools/aivis-user-dict.json` を読み込んでください。

---

## 基本操作

| 操作 | 内容 |
| --- | --- |
| ドラッグ / `W` `A` `S` `D` | 地図のパン移動 |
| マウスホイール | 地図の拡大・縮小 |
| 国家・都市・人物をクリック | 詳細パネル表示・追跡フォーカス |
| 左上の再生速度ボタン | 一時停止〜10倍速の切替（設定は自動保存） |
| 右上パネル | 神の奇跡・英雄録・栄枯盛衰グラフ・歴史年表・TTS/BGM 設定 |

---

## 開発者向け情報

### ディレクトリ構成

```text
CHRONICLE_ATLAS/
├── index.html                  # アプリ本体 HTML・CSS
├── dist/
│   └── bundle.js               # esbuild でバンドル済みの実行用 JS
├── src/
│   ├── main.ts                 # エントリポイント
│   ├── simulation.ts           # 五千年シミュレーション中核エンジン
│   ├── renderer.ts             # Canvas 世界地図レンダラー
│   ├── ui.ts                   # HUD・モーダル・年表・設定 UI
│   ├── audio.ts                # BGM・TTS 再生パイプライン・字幕同期
│   ├── ttsProviders.ts         # ブラウザ TTS / VOICEVOX / AivisSpeech 連携
│   ├── aivisUserDict.ts        # AivisSpeech 用 784語ユーザー辞書定義
│   ├── jaPronunciation.ts      # 日本語読み正規化・記号除去
│   ├── diplomacyEvents.ts      # 外交系イベント（120パターン）
│   ├── warEvents.ts            # 戦争系イベント（90パターン）
│   ├── nationLifecycleEvents.ts# 国家興亡・都市建設イベント（240パターン）
│   ├── cultureNatureEvents.ts  # 文化・宗教・生物進化・悲喜劇（150パターン）
│   ├── betrayalEvents.ts       # 裏切りイベント（30パターン）
│   ├── expeditionData.ts       # 遺跡発掘・封印厄災イベント（105パターン）
│   ├── eventVarietyUtils.ts    # シャッフルバッグ・テンプレート展開ユーティリティ
│   └── ...                     # 地形生成・世界危機・英雄伝・世界時代など
├── tools/
│   ├── aivis-proxy-server.mjs  # ローカル配信 ＆ AivisSpeech CORS 回避プロキシ
│   └── aivis-user-dict.json    # AivisSpeech 手動インポート用辞書 JSON
├── assets/                     # フォント・各種アセット
├── docs/images/                # README 用スクリーンショット
└── LICENSES.txt                # サードパーティライセンス一覧
```

### ビルド手順

`src/` 配下の TypeScript を編集したあとは、`npm run build`（`esbuild`）で `dist/bundle.js` を再生成します。

```bash
# 初回のみ依存パッケージを導入
npm install

# dist/bundle.js を再ビルド
npm run build
```

### ユーザー辞書のチェックと JSON 再生成

`src/` 配下の朗読テキストや `src/aivisUserDict.ts` を編集した場合は、同梱のメンテナンスツールで差分チェック・整合性検証・JSON 再生成（および本 README の語数同期）を行えます（詳細は `AGENTS.md` を参照）。

```bash
# 変更差分の追加行から誤読候補、削除行から未使用語を検出（AivisSpeech起動時は実機裏取り）
node tools/check-tts-dict.mjs --diff

# tools/aivis-user-dict.json と README.md の語数表記を同期再生成
node tools/check-tts-dict.mjs --sync

# 重複・読み形式・JSON/README 同期の整合性チェック
node tools/check-tts-dict.mjs

# ソース内で直接参照0件の辞書語を棚卸し
node tools/check-tts-dict.mjs --unused
```

---

## ライセンス

- 本プロジェクトのソースコードは [MIT License](LICENSE) のもとで公開されています。
- 同梱ライブラリおよびアセットのライセンスについては [LICENSES.txt](LICENSES.txt) を参照してください。
