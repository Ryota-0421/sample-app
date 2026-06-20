# バグ報告フォーム セットアップ

クライアント向けバグ報告フォーム（GAS → スプシ → Claude Code routine）のセットアップ手順。所要時間 約10分。

```
[クライアント] → [GASフォーム] → [スプシ追記] + [routine発火] → [Claude Codeが対応]
```

## 必要なもの

- Claude Code アカウント → https://claude.ai/code
- Anthropic APIキー → https://console.anthropic.com/settings/keys
- Googleアカウント（スプシ・Drive作成権限）

## ① Routine + API Trigger を作る

1. https://claude.ai/code/routines を開いて **Create routine**
2. プロンプトに「バグ報告を受けたら何をするか」を書く（例：Issue起票 / Slack通知 / 原因調査）
3. **Triggers** タブ → **Add trigger** → 種類 **API** → `trig_XXXXXXXX...` を控える

発火テスト（任意）:

```bash
curl -X POST https://api.anthropic.com/v1/claude_code/routines/trig_XXXXX/fire \
  -H "Authorization: Bearer $ANTHROPIC_API_KEY" \
  -H "anthropic-version: 2023-06-01" \
  -H "anthropic-beta: experimental-cc-routine-2026-04-01" \
  -H "Content-Type: application/json" \
  -d '{"text":"テスト"}'
```

## ② skillでフォームを自動生成

Claude Codeで以下を実行:

```
/dev-feature-gas-form
```

これだけで以下が自動で終わる:

- `gas/bug-report/` のファイル作成
- clasp（GAS CLI）インストール
- **スプレッドシート新規作成 + スクリプト紐付け**（`clasp create --type sheets`）
- コード push + Webアプリデプロイ
- WebアプリURL / スプシURL を返す

> このテンプレにはサンプルとして `gas/bug-report/` が既に含まれる。流用する場合は ③ から。

## ③ スクリプトプロパティを設定（手動）

```bash
cd gas/bug-report && clasp open-script
```

開いたGASエディタで **⚙ プロジェクトの設定 → スクリプト プロパティ** に必須2つを登録:

| キー | 値 |
|---|---|
| `ANTHROPIC_TOKEN` | APIキー（`sk-ant-...`）※Bearer接頭辞なし |
| `ROUTINE_ID` | `trig_XXXXX...`（①で控えた値） |

任意: `SHEET_NAME` / `DRIVE_FOLDER_ID`

## ④ 初回OAuth承認

`clasp list-deployments` でWebアプリURL（`/macros/s/.../exec`）を確認 → ブラウザでアクセス → 「詳細 → 安全ではないページに移動 → 許可」。

一度承認すれば、クライアントはGoogleログイン不要で使える。

## ⑤ 動作確認 → URL共有

フォーム送信後、以下を確認:

- スプシに1行追記された（`clasp open-container`）
- 「Routine発火結果」列が `OK (200)` になっている
- https://claude.ai/code/routines の履歴に1件増えている

問題なければWebアプリURLをクライアントへ共有して完了。

---

## 再デプロイ（URLを維持）

```bash
clasp push --force
clasp update-deployment --deploymentId <既存ID> --description "v2"
```

`clasp create-deployment` は**URLが変わる**ので注意。

## トラブルシュート

| 症状 | 対処 |
|---|---|
| `Apps Script API not enabled` | https://script.google.com/home/usersettings でON |
| `google.script.run is not defined` | `/dev` ではなく `/exec` のURLを使う |
| `NG (401)` | `ANTHROPIC_TOKEN` を見直し（`sk-ant-...` のみ） |
| `NG (404)` | `ROUTINE_ID` が `trig_` 形式か確認 |
| 添付リンクが開けない | `DRIVE_FOLDER_ID` にマイドライブのフォルダIDを指定 |

## 参考

### テンプレート同梱の現行デプロイ

| 種別 | URL |
|---|---|
| 🌐 フォーム（Webアプリ） | https://script.google.com/macros/s/AKfycbzICStTj5nejYG484vD7wrUzsKnUCglTiGu-XT9hIRTSdgl6pCg9CxqRVpY0R1RfC2LIA/exec |
| 📋 スプレッドシート | https://docs.google.com/spreadsheets/d/1O-nuUMXdNgSdBJHqylySQy0IjAsU2J2WvJYfIHI2G3I/edit |
| 📝 GASエディタ | https://script.google.com/d/1kInfZdYe1aJnQVEdcfKll6BN8nboO_2pNfH-n7I52k3rzDvqcz0hW5Yc/edit |

### 外部リンク

- Claude Code Routines: https://claude.ai/code/routines
- Anthropic Console（APIキー）: https://console.anthropic.com/settings/keys
- Apps Script 管理画面: https://script.google.com/home
- clasp: https://github.com/google/clasp
- skill: `.claude/skills/dev-feature-gas-form/SKILL.md`
- 実装: `gas/bug-report/`
