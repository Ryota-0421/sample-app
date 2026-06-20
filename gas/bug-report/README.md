# バグ報告フォーム (GAS Web App)

クライアント向けバグ報告フォームのGoogle Apps Script実装。

## 同梱済みリソース（このテンプレート）

このテンプレートを `clasp create-script --type sheets` で初期構築済み。フォーク後は ③ スクリプトプロパティ設定から進められる（[セットアップガイド](../../docs/setup/bug-report-form-setup.md)）。

| 種別 | URL |
|---|---|
| 🌐 フォーム（Webアプリ） | https://script.google.com/macros/s/AKfycbzICStTj5nejYG484vD7wrUzsKnUCglTiGu-XT9hIRTSdgl6pCg9CxqRVpY0R1RfC2LIA/exec |
| 📋 スプレッドシート | https://docs.google.com/spreadsheets/d/1O-nuUMXdNgSdBJHqylySQy0IjAsU2J2WvJYfIHI2G3I/edit |
| 📝 GASエディタ | https://script.google.com/d/1kInfZdYe1aJnQVEdcfKll6BN8nboO_2pNfH-n7I52k3rzDvqcz0hW5Yc/edit |

> フォーク先プロジェクトで新規作成する場合は `/dev-feature-gas-form` skill を実行すると、これらのURLが再発行される。

## 構成

```
gas/bug-report/
├── appsscript.json       # マニフェスト
├── Code.js               # サーバーサイド（doGet/submitBugReport/Claude routine発火）
├── index.html            # フォームUI
├── .claspignore          # clasp push対象外の指定
├── .clasp.json.example   # clasp設定テンプレート
└── README.md
```

フロー:

```
[ユーザー]
  ↓ フォーム送信（HTML）
[GAS submitBugReport]
  ├─ Drive      : 添付スクショ保存
  ├─ Spreadsheet: 1行追記
  └─ Anthropic  : routine /fire 呼び出し
```

## 初回セットアップ

### 1. clasp インストール

```bash
npm install -g @google/clasp
clasp login
```

### 2. スプシ新規作成 + GASをバインド（推奨）

`--type sheets` でスプレッドシートを新規生成し、**そのスプシに紐づいたスクリプト（container-bound）**を同時に作る:

```bash
cd gas/bug-report
clasp create --type sheets --title "バグ報告" --rootDir .
```

- 生成されたスプシはマイドライブ直下に保存される
- `.clasp.json` には scriptId が書き込まれる（`.gitignore` 済み）
- Code.js は `SpreadsheetApp.getActiveSpreadsheet()` でバインド先スプシを自動参照するため、`SPREADSHEET_ID` の設定は不要

> 既存スプシに紐づけたい場合は `cp .clasp.json.example .clasp.json` で scriptId を手書きし、`SPREADSHEET_ID` をスクリプトプロパティに設定する方式も使える。

### 3. ヘッダ行と紐付け確認

```bash
clasp push
clasp run setup
```

`clasp run` が使えない環境では `clasp open` → GASエディタで関数 `setup` を選択して「実行」。
ログにスプシの `name / id / url` が出れば紐付けOK。1行目にヘッダが作成される。

### 4. Driveフォルダ（任意）

添付スクショの保存先フォルダを用意する場合、Drive上でフォルダを作りURLから `folders/<ID>` を控える。省略時はマイドライブ直下に保存される。

### 5. スクリプトプロパティ設定

`clasp open` で開いたGASエディタの「プロジェクトの設定」→「スクリプト プロパティ」に登録:

| キー               | 必須 | 値                                                             |
| ------------------ | ---- | -------------------------------------------------------------- |
| `ANTHROPIC_TOKEN`  | ◯    | Claude API トークン（Bearer）                                  |
| `ROUTINE_ID`       | ◯    | 例: `trig_016ebx5ZsdBsBTBijsHH1Ph5`                            |
| `SPREADSHEET_ID`   |      | container-bound時は不要。別スプシに保存したい場合だけ設定      |
| `SHEET_NAME`       |      | シート名（省略時 `bug-reports`）                               |
| `DRIVE_FOLDER_ID`  |      | 添付保存先フォルダID（省略時マイドライブ直下）                 |

### 6. デプロイ

```bash
clasp push
clasp deploy --description "bug-report v1"
```

GASエディタの「デプロイ」→「新しいデプロイ」→ 種類「ウェブアプリ」:

- 次のユーザーとして実行: **自分**
- アクセスできるユーザー: **全員（匿名を含む）**

取得したWeb App URLをクライアントに共有。

## 開発サイクル

```bash
# ファイル編集
clasp push       # GASへ反映
clasp deploy     # 新しいバージョンをデプロイ
```

## curl 相当の挙動

Code.js 内で以下と等価な呼び出しを行う:

```bash
curl -X POST https://api.anthropic.com/v1/claude_code/routines/$ROUTINE_ID/fire \
  -H "Authorization: Bearer $ANTHROPIC_TOKEN" \
  -H "anthropic-version: 2023-06-01" \
  -H "anthropic-beta: experimental-cc-routine-2026-04-01" \
  -H "Content-Type: application/json" \
  -d '{"text": "【バグ報告】..."}'
```

`text` にはフォーム内容（概要・詳細・環境・添付URL等）を整形した文字列を渡す。

## トラブルシュート

- **「SPREADSHEET_ID が未設定」エラー**
  スクリプトプロパティを確認。
- **Routine発火結果が `NG (401)`**
  `ANTHROPIC_TOKEN` の値を確認。Bearerトークンそのままを入れる（`Bearer ` 接頭辞は不要）。
- **Routine発火結果が `NG (404)`**
  `ROUTINE_ID` が `trig_...` 形式になっているか確認。
- **添付ファイルが開けない**
  デプロイアカウントのDrive権限を確認。共有ドライブ直下ではリンク共有が効かない場合あり。
