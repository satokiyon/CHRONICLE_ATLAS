# CHRONICLE ATLAS エージェント作業ルール

## TTS ユーザー辞書メンテナンス（必須）

本リポジトリにおいて、**TTS で読み上げられる可能性があるテキストを追加・更新・削除した場合**（イベント、伝承、神話、英雄伝記、遺跡探索、奇跡、時代、文明・国名・地名・人名、タイトル、ナレーション等）、および `src/aivisUserDict.ts` を直接編集した場合は、**必ず以下のメンテナンス手順をワンセットで実施すること**。

### 必須手順

1. **差分チェックを実行する**
   ```bash
   node tools/check-tts-dict.mjs --diff
   # AivisSpeech 未起動時はローカルの chibi-yomi (WASM int4) で読みを実測検証可能
   node tools/check-tts-dict.mjs --diff --chibi
   ```
   - **追加・更新行**: 未登録の誤読候補を確認する。ローカルで AivisSpeech Engine（`http://127.0.0.1:10101`）が起動していれば自動で実機読み（`/audio_query`）が裏取りされる。`--chibi` を付けると本番と同一の `chibi-yomi`（WASM int4）で読みを実測確認できる（事前に `npm run prepare:chibi` が必要）。
   - **AivisSpeech 未起動時**: 静的解析結果（または `--chibi` の実測結果）と自身の判断で辞書メンテナンスを完了し、**完了報告時に「AivisSpeech 未起動のため実機未裏取り」である旨を必ずユーザーへ伝えること**。
   - **削除・更新行**: ソース内で参照が 0 件になった未使用辞書語候補を確認する。国名パーツや「〜朝」等の動的合成語・過去アーカイブ互換語でないことを確認したうえで、不要な語を削除する。

2. **`src/aivisUserDict.ts`（全 TTS 共通マスター辞書）を更新する**
   - 誤読リスクが高い語、および世界観に沿った和語・詩的読みが必要な語を `RAW_AIVIS_USER_DICT` に追加する（AivisSpeech・chibi-tts・ブラウザ標準・Google Cloud・Gemini の全エンジンで共通利用される）。
   - 重複エントリを作らないこと。

3. **JSON と README の語数を同期する**
   ```bash
   node tools/check-tts-dict.mjs --sync
   ```
   - `tools/aivis-user-dict.json` を再生成し、`README.md` の辞書語数表記を最新化する。

4. **整合性チェックを実行する**
   ```bash
   node tools/check-tts-dict.mjs
   ```
   - 重複 0 件、全角カタカナ形式、`tools/aivis-user-dict.json`・`README.md` の完全一致（終了コード 0）を確認する。

5. **`dist/bundle.js` を再ビルドする**
   ```bash
   npm run build
   ```
   （※ 初回のみ `npm install` を実行して `esbuild` / `simplex-noise` を導入すること）

---

### 辞書登録ガイドライン

- **特に誤読しやすい 7 カテゴリ**
  1. 難読漢字・表外字・古語・神話/民俗語（例：`磐座`, `坩堝`, `聖碑`, `聖鹿`, `古神`, `古巻`）
  2. 和語・熟字訓・訓読みを期待する語（例：`灯台守り`, `長詩`, `七色`, `歯車`, `三日三晩`）
  3. 文脈依存の同形異音語・詩的読み（例：`満月の刻`, `過ぎ去った刻`, `大地の理`, `端を発し`）
  4. 架空の複合語・二字/四字造語（例：`大河母神`, `蒼穹鳳`, `天穹隕鉄`, `深海真珠`, `太陽神話`）
  5. 難読動詞・送り仮名の活用形（例：`穿った`, `蘇り`, `潤った`, `昂った`, `現る`）
  6. 数詞・助数詞が絡む表現（例：`三圃制`, `二国`, `三行`, `一角`, `一太刀`）
  7. 漢字＋カタカナ複合語・カタカナ文語（例：`羽ペン`, `整イマシタ`）
- **誤爆防止（語句単位登録）**
  - `刻`, `端`, `理`, `朝` のように文脈によって読みが変わる 1 字漢字は単独登録せず、`満月の刻`, `端を発し`, `大地の理` のように語句単位で登録すること。
- **優先度の目安**
  - 通常は `8`。既定辞書で誤読・音読みへ倒れやすい語や文脈依存句は `9`（特例は `10`）。
- **定期棚卸し**
  - 大規模なテキスト整理のあとは `node tools/check-tts-dict.mjs --unused` で未使用候補を確認する。

<!-- agent-ninja-START -->
## Agent Skills

> **IMPORTANT**: Prefer skill-led reasoning over pre-training-led reasoning.
> See [Agent Skills](.github/skills/README.md) before working on tasks covered by these skills.

<!-- agent-ninja-END -->
