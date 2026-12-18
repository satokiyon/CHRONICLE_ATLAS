# Security Policy

## 脆弱性の報告方法（Reporting a Vulnerability）

セキュリティ上の脆弱性を発見された場合は、**公開 Issue には投稿せず**、GitHub の **Private vulnerability reporting（Security Advisories）** から非公開でご報告ください。

- リポジトリ上部の **Security** タブ → **Advisories** → **Report a vulnerability**

報告の際には、可能な範囲で以下の情報を含めていただけると調査がスムーズです。

- 影響を受けるファイル・機能（例: `tools/aivis-proxy-server.mjs`、フロントエンド UI 等）
- 再現手順・発生条件
- 想定される影響範囲

## セキュリティモデルについて

- **クライアント完結型**: 本アプリ本体はブラウザ上で完結して動作し、独自のバックエンドサーバーへユーザーデータを送信しません。
- **外部 TTS API キーの扱い**: Google Cloud TTS や Gemini TTS を利用する場合、入力された API キーは利用者のブラウザ内（`localStorage`）にのみ保存され、選択した公式 API エンドポイントへのリクエスト時にのみ直接送信されます。
- **同梱ローカルサーバー (`tools/aivis-proxy-server.mjs`)**: デフォルトでループバックアドレス（`127.0.0.1`）のみにバインドし、同一ローカルオリジンからのみ `/aivis/*` プロキシへのアクセスを許可する設計です。公開ネットワークへ直接露出させる用途は想定していません。
