# Google Cloud Text-to-Speech API実装ログ

## 実装日時
2025-08-04

## 実装概要
markdown-movieアプリケーションにGoogle Cloud Text-to-Speech APIを使用した読み上げ機能を実装しました。

## 主な変更内容

### 1. 環境設定
- `nuxt.config.ts`にGCP APIキーの設定を追加
- `.env.example`ファイルを作成し、必要な環境変数のテンプレートを提供

### 2. APIエンドポイントの作成
- `/server/api/tts.post.ts`を作成
- Google Cloud Text-to-Speech APIを呼び出すサーバーサイドエンドポイントを実装
- APIキーをサーバーサイドで保護し、SPAからの安全なアクセスを実現

### 3. フロントエンド実装
- `MarkdownSlideshow.vue`を更新
- Google Cloud Text-to-Speech APIとWeb Speech APIのハイブリッド実装
- GCP APIが利用できない場合は自動的にWeb Speech APIにフォールバック
- 読み込み中のスピナー表示を追加

### 4. 機能追加
- 音声ファイルの非同期読み込みと再生制御
- 字幕とアニメーションの同期を音声再生時間ベースに変更
- より自然な読み上げ体験を実現

### 5. テスト実装
- Playwright E2Eテストを追加（`tests/e2e/tts.spec.ts`）
- 読み上げボタンの表示、有効/無効状態、字幕表示、自動進行などをテスト
- 7つのテストケースのうち6つが成功

## 使用技術
- Google Cloud Text-to-Speech API
- Nuxt 3のサーバーサイドAPI
- Playwright（E2Eテスト）

## 設定方法
1. Google CloudコンソールでText-to-Speech APIを有効化
2. APIキーを作成
3. `.env`ファイルに`NUXT_GCP_API_KEY=your_api_key_here`を設定

## 今後の改善点
- 音声の品質設定オプション
- 複数の音声タイプから選択可能にする
- 読み上げ速度の調整機能
- エラーハンドリングの強化