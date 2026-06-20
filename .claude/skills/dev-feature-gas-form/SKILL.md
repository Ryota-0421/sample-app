---
name: dev-feature-gas-form
description: Google Apps Script (GAS) Web App でクライアント向けHTMLフォームを作成し、送信内容をスプレッドシートへ記録、Claude Code routine APIを発火する機能を実装します。clasp (GAS CLI)でスプシ新規作成＋container-bound スクリプトを1コマンドで紐付け、Driveへの添付保存も含みます。「GASフォームを作りたい」「バグ報告フォームを作りたい」「スプシ連携フォームを作りたい」「routine APIを発火したい」「Claude Code routineを叩きたい」「Google Formsの代わりにカスタムフォームを作りたい」といったGAS+routine API実装に最適です。
---

# GASフォーム + Claude routine API 発火スキル

このスキルは、Google Apps Script (GAS) で作成するHTMLフォームから、スプレッドシートへの記録とClaude Code routine APIの発火までを一気通貫で実装します。
clasp (GAS CLI)を使い、スプレッドシート新規作成＋container-bound スクリプト作成＋デプロイまでをターミナルで完結させます。

## いつ使用するか

- 「GASフォームを作りたい」「バグ報告フォームを作りたい」
- 「スプシ連携フォームを作りたい」
- 「Claude Code routine APIを叩きたい」「routine /fire を使いたい」
- 「Google Formsだと機能が足りないのでカスタムフォームにしたい」
- 「お問い合わせフォームの送信内容をスプシに蓄積したい」
- 「フォーム送信をトリガーにClaude Code のワークフローを発火したい」

## 参考実装（テンプレート同梱）

`gas/bug-report/` に実動するバグ報告フォームが既にデプロイ済み。コード・デプロイ状態の参照元として使える。

| 種別 | URL |
|---|---|
| 🌐 フォーム（Webアプリ） | https://script.google.com/macros/s/AKfycbzICStTj5nejYG484vD7wrUzsKnUCglTiGu-XT9hIRTSdgl6pCg9CxqRVpY0R1RfC2LIA/exec |
| 📋 スプレッドシート | https://docs.google.com/spreadsheets/d/1O-nuUMXdNgSdBJHqylySQy0IjAsU2J2WvJYfIHI2G3I/edit |
| 📝 GASエディタ | https://script.google.com/d/1kInfZdYe1aJnQVEdcfKll6BN8nboO_2pNfH-n7I52k3rzDvqcz0hW5Yc/edit |
| 🤖 Claude Code Routines | https://claude.ai/code/routines |

## 事前読み込みファイル

- `gas/bug-report/Code.js`（参考実装）
- `gas/bug-report/index.html`（参考実装）
- `gas/bug-report/appsscript.json`
- `gas/bug-report/README.md`
- `docs/setup/bug-report-form-setup.md`（フォーク後のセットアップ手順）

## サブエージェント体制

| フェーズ | 担当 | 役割 |
|---------|------|------|
| 設計 | planner | フォーム項目・スプシ列・routine連携設計 |
| 実装 | implementer | Code.js / index.html / appsscript.json 作成 |
| 動作確認 | Claude Code | clasp push / deploy / 動作テスト |

---

## アーキテクチャ

```
[ユーザー]
  ↓ HTMLフォーム送信 (google.script.run)
[GAS submitXxx 関数]
  ├─ Drive       : 添付ファイル保存（任意）
  ├─ Spreadsheet : 1行追記（バインド先スプシ）
  └─ Anthropic   : routine /fire 呼び出し
```

### ディレクトリ構成（テンプレート）

```
gas/<feature-name>/
├── appsscript.json       # マニフェスト（スコープ・Webapp設定）
├── Code.js               # サーバーサイド（doGet/submit/Drive/Sheets/Anthropic）
├── index.html            # フォームUI
├── .claspignore          # push対象制御
├── .clasp.json.example   # clasp設定テンプレ（.clasp.json本体は.gitignore）
└── README.md             # セットアップ手順
```

---

## Claude Code Routine API 仕様

### エンドポイント

```
POST https://api.anthropic.com/v1/claude_code/routines/{routineId}/fire
```

`{routineId}` は `trig_016ebx5ZsdBsBTBijsHH1Ph5` のような `trig_` 接頭辞のID。

### 必須ヘッダ

| ヘッダ | 値 |
|---|---|
| `Authorization` | `Bearer {ANTHROPIC_TOKEN}` |
| `anthropic-version` | `2023-06-01` |
| `anthropic-beta` | `experimental-cc-routine-2026-04-01` |
| `Content-Type` | `application/json` |

### リクエストボディ

```json
{ "text": "セッションに追加される文字列（任意）" }
```

`text` にはフォーム入力内容を整形した文字列を渡す。routine側のセッションへ「追加ターン」として注入される。

### curl 相当

```bash
curl -X POST https://api.anthropic.com/v1/claude_code/routines/trig_xxx/fire \
  -H "Authorization: Bearer $TOKEN" \
  -H "anthropic-version: 2023-06-01" \
  -H "anthropic-beta: experimental-cc-routine-2026-04-01" \
  -H "Content-Type: application/json" \
  -d '{"text":"【通知】フォーム送信がありました"}'
```

### GASでの呼び出し実装

```javascript
function fireClaudeRoutine_(textBody) {
  var props = PropertiesService.getScriptProperties()
  var token = props.getProperty('ANTHROPIC_TOKEN')
  var routineId = props.getProperty('ROUTINE_ID')
  if (!token || !routineId) return { ok: false, summary: 'skip: props未設定' }

  var res = UrlFetchApp.fetch(
    'https://api.anthropic.com/v1/claude_code/routines/' + routineId + '/fire',
    {
      method: 'post',
      contentType: 'application/json',
      headers: {
        Authorization: 'Bearer ' + token,
        'anthropic-version': '2023-06-01',
        'anthropic-beta': 'experimental-cc-routine-2026-04-01',
      },
      payload: JSON.stringify({ text: textBody }),
      muteHttpExceptions: true,
    },
  )
  var code = res.getResponseCode()
  var ok = code >= 200 && code < 300
  return { ok: ok, code: code, body: res.getContentText() }
}
```

---

## 実装手順

### Phase 1: 設計（planner）

ユーザーに以下を確認：

1. **フォーム項目**: 何を入力させるか（必須・任意・添付の有無）
2. **スプシ列構成**: どの項目を記録するか、追加列（ステータス・担当者など）
3. **routine ID**: `trig_xxx...` の値
4. **routineに渡すtextの形式**: どんな文面にするか
5. **添付ファイル**: 画像のみ / 任意の形式 / サイズ上限
6. **公開範囲**: ANYONE_ANONYMOUS / ANYONE / DOMAIN / USER_DEPLOYING

### Phase 2: ディレクトリ準備

`gas/<feature-name>/` ディレクトリを作成。ファイル名は以下の5点：

- `appsscript.json` — マニフェスト
- `Code.js` — サーバーサイド
- `index.html` — フォームUI
- `.claspignore`
- `.clasp.json.example`

加えて、プロジェクトルートの `.gitignore` に以下を追加（初回のみ）：

```
# clasp (GAS)
gas/**/.clasp.json
.clasprc.json
```

### Phase 3: appsscript.json

最低限以下のスコープ＋Webapp設定：

```json
{
  "timeZone": "Asia/Tokyo",
  "dependencies": {},
  "exceptionLogging": "STACKDRIVER",
  "runtimeVersion": "V8",
  "webapp": {
    "executeAs": "USER_DEPLOYING",
    "access": "ANYONE_ANONYMOUS"
  },
  "oauthScopes": [
    "https://www.googleapis.com/auth/script.container.ui",
    "https://www.googleapis.com/auth/spreadsheets",
    "https://www.googleapis.com/auth/drive",
    "https://www.googleapis.com/auth/script.external_request",
    "https://www.googleapis.com/auth/script.scriptapp"
  ]
}
```

### Phase 4: Code.js の定型実装

以下のパターンを踏襲：

1. **`doGet()`** — `HtmlService.createHtmlOutputFromFile('index')` を返す
2. **`submitXxx(payload)`** — フロントから `google.script.run` で呼ばれる
3. **`getSpreadsheet_()`** — `SpreadsheetApp.getActiveSpreadsheet()` を優先、fallbackで `SPREADSHEET_ID` プロパティ
4. **`ensureSheet_()`** — シートが無ければ作成、1行目が空ならヘッダ行を自動挿入
5. **`setup()`** — 初回に手動実行する用。スプシ情報をログ出力
6. **`saveAttachmentToDrive_()`** — Base64をデコードして Drive に保存
7. **`fireClaudeRoutine_()`** — UrlFetchApp で routine /fire を叩く
8. **`updateRoutineResultCell_()`** — 発火結果をスプシに書き戻し

scriptPropertiesで管理する設定：

| キー | 必須 | 用途 |
|---|---|---|
| `ANTHROPIC_TOKEN` | ◯ | Claude API Bearer トークン |
| `ROUTINE_ID` | ◯ | `trig_xxx...` |
| `SPREADSHEET_ID` | — | container-boundなら不要 |
| `SHEET_NAME` | — | 省略時は `bug-reports` など機能名 |
| `DRIVE_FOLDER_ID` | — | 添付保存先フォルダID |

### Phase 5: index.html の定型実装

- `<base target="_top" />` 必須（GASのiframe対策）
- `FileReader.readAsDataURL()` で添付をBase64化
- `google.script.run.withSuccessHandler().withFailureHandler().submitXxx(payload)` で送信
- テンプレートリテラル（バッククォート）を使う（Biomeルール対応）
- 送信中ボタン disable / success・error メッセージ表示

### Phase 6: clasp でスプシ＋スクリプト作成

ターミナル作業。**`clasp login` は初回のみ**。

```bash
# clasp 未インストールの場合
npm install -g @google/clasp
clasp show-authorized-user  # 未ログインなら clasp login

cd gas/<feature-name>
clasp create-script --type sheets --title "<表示名>" --rootDir .
```

`--type sheets` で**スプレッドシート新規作成**＋**そのスプシにcontainer-boundされたスクリプト**が同時に生成される。`.clasp.json` に `scriptId` と `parentId`（スプシID）が書き込まれる。

> ⚠️ `clasp create-script` は `appsscript.json` をデフォルト内容で上書きするため、Phase 3 のマニフェストを**上書き後に書き直す**こと。

### Phase 7: push & deploy

```bash
clasp push --force
clasp create-deployment --description "v1"
clasp list-deployments  # デプロイIDを確認
```

WebアプリURL: `https://script.google.com/macros/s/{deploymentId}/exec`

### Phase 8: 手動作業（ユーザーに依頼）

ターミナルから不可のため、以下はGAS UIで実施してもらう：

1. **スクリプトプロパティ設定**: `clasp open-script` → プロジェクトの設定 → スクリプト プロパティ
   - `ANTHROPIC_TOKEN` / `ROUTINE_ID` を登録
2. **OAuth同意**: WebアプリURLを初回アクセスし、Google認可画面で権限承認
   - `ANYONE_ANONYMOUS` でも**デプロイ者権限**で実行されるため、承認は所有者のみ1回

---

## clasp コマンドチートシート

| やりたいこと | コマンド |
|---|---|
| ログイン状態確認 | `clasp show-authorized-user` |
| ログイン | `clasp login` |
| 新規作成（スプシ紐付け） | `clasp create-script --type sheets --title "名前" --rootDir .` |
| 新規作成（スタンドアロン） | `clasp create-script --type webapp --title "名前" --rootDir .` |
| push | `clasp push --force` |
| pull | `clasp pull` |
| エディタを開く | `clasp open-script` |
| スプシ等バインド先を開く | `clasp open-container` |
| デプロイ | `clasp create-deployment --description "v1"` |
| デプロイ一覧 | `clasp list-deployments` |
| 再デプロイ（同じURL維持） | `clasp update-deployment --deploymentId xxx --description "v2"` |
| ログ | `clasp tail-logs` |

> `clasp run-function` は API Executable 設定が別途必要で通常は使わない。初回の動作確認は GAS UI から実行するか、WebアプリURLにアクセスするのが手軽。

---

## トラブルシュート

| 症状 | 原因と対処 |
|---|---|
| `clasp create` で `appsscript.json` が書き換わる | 生成直後にPhase 3のマニフェストで上書きして `clasp push --force` |
| push時 `User has not enabled the Apps Script API` | https://script.google.com/home/usersettings でAPIを有効化 |
| `NG (401)` | `ANTHROPIC_TOKEN` が空／不正。Bearer接頭辞は不要 |
| `NG (404)` | `ROUTINE_ID` が `trig_` 形式か確認 |
| WebアプリURLで「承認が必要」 | 所有者がURLに初回アクセス→「詳細」→「安全でないページに移動」で権限承認 |
| `SpreadsheetApp.getActiveSpreadsheet()` が null | container-boundになっていない。`clasp create --type sheets` で作り直すか `SPREADSHEET_ID` プロパティで代替 |
| 添付のリンク共有が効かない | 共有ドライブ直下では `setSharing` が失敗する場合あり。マイドライブのフォルダIDを `DRIVE_FOLDER_ID` に指定 |

---

## 参考：バグ報告フォーム実装

本スキルの参考実装は `gas/bug-report/` 配下。以下の構成：

- フォーム項目：報告者名・メール・概要・詳細・ブラウザ/OS・発生URL・スクリーンショット
- スプシ列：受付日時・報告者名・メール・概要・詳細・ブラウザ/OS・発生URL・添付(HYPERLINK)・Routine発火結果
- routineに渡す `text`：`【バグ報告】{概要}\n受付: {日時}\n報告者: {名前} <メール>\n環境: ...\nURL: ...\n添付: ...\n\n--- 詳細 ---\n{詳細}`

新機能を作る場合はこの実装をコピーして `gas/<feature-name>/` に置き、フォーム項目・スプシ列・text整形ロジックだけ差し替える。
