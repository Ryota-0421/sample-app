# Bun Security Scanner

本プロジェクトは `bun install` / `bun add` 時に **Socket Security Scanner** を起動し、
インストール対象パッケージのマルウェア・脆弱性・サプライチェーン攻撃を検出する。

## 構成

| 項目 | 値 |
|---|---|
| Scanner パッケージ | `@socketsecurity/bun-security-scanner` |
| 設定ファイル | `bunfig.toml` の `[install.security]` セクション |
| モード | free mode (デフォルト) |
| 認証 | 環境変数 `SOCKET_API_KEY` (任意) |

`bunfig.toml`:

```toml
[install.security]
scanner = "@socketsecurity/bun-security-scanner"
```

## 動作

`bun install` / `bun add` の依存解決後・実体配置前に scanner が起動し、全パッケージ
（推移依存含む）を Socket の脅威 DB と突き合わせる。

- **fatal** (例: 既知のマルウェア): **インストールを即停止**し非ゼロコードで終了
- **warn** (例: 既知CVE、プロテストウェア):
  - 対話ターミナル: プロンプトで続行可否を確認
  - 非対話 (CI など): **即終了**して install を失敗させる
- 検出なし: 通常どおり install が完了

検出時の出力例:

```
⚠ Socket Security Scanner free mode. Set SOCKET_API_KEY to use your Socket org settings.
[@socketsecurity/bun-security-scanner] Scanning 1424 packages took 11847ms
```

## Free mode と API key

デフォルトは free mode で **API key 不要**。Socket の公開脅威 DB を参照する。

組織で Socket の有料機能（独自ポリシー、許可リスト、license compliance 等）を使う場合のみ、
以下を設定する:

```bash
# ローカル
export SOCKET_API_KEY=<token>

# Vercel
# Project Settings → Environment Variables に Sensitive で追加
SOCKET_API_KEY=<token>
```

現状は free mode のまま運用する想定。

## `deps-update` skill との関係

| ツール | タイミング | 何を検知するか |
|---|---|---|
| **Socket scanner** (本機能) | `bun install` / `bun add` 実行時 | **これから入る** 依存のマルウェア・CVE |
| **`bun audit`** (`deps-update` skill 内) | 月次 / セキュリティアラート対応時 | **既に入っている** 依存の CVE |

両者は相補的。scanner で水際を抑え、audit で既存の在庫を点検する。

## CI 挙動

### GitHub Actions (`.github/workflows/ci.yml`)

scanner は **CI では実行しない**。理由は chicken-and-egg 問題:

- scanner (`@socketsecurity/bun-security-scanner`) は devDependency として配布される
- CI で node_modules キャッシュが miss した場合、scanner module が存在しない状態で
  `bun ci` が実行され、scanner 起動に失敗して install が即 exit 1 になる
- Bun 1.3.0 時点で scanner の bootstrap を Bun 側で解決する公式機構は提供されていない

このため `.github/workflows/ci.yml` では `bun ci` 直前に `bunfig.toml` の
`[install.security]` セクションを `sed` で一時 strip している。

### この設計のリスクモデル

- **第一線**: 開発者ローカル (`bun add` / `bun install`) で scanner が水際ブロック
  → 悪性パッケージは `bun.lock` にコミットされる前に弾かれる
- **第二線**: CI の `bun audit --prod --audit-level=high` (advisory) で既存依存のCVE検知
- 攻撃ベクトル「攻撃者が `bun.lock` を直接編集した PR」は **コードレビュー**で防ぐ前提

CI でも scanner を動かしたい場合は2段階 install (scanner strip → install → bunfig 復元 →
`bun install` で再スキャン) に切り替える必要がある。本プロジェクトのリスクモデルでは
不要と判断。

### Vercel

Vercel ビルドでも同様に CI と同じ chicken-and-egg 問題が起きる可能性がある。
本番影響が出た場合は `vercel.json` の buildCommand で同様の scanner strip を行う。

## トラブルシューティング

### scanner が走っていないように見える

`bunfig.toml` の `[install.security]` セクションを確認。`bun install --verbose` で詳細ログが出る。

### 誤検知でインストールが止まる

1. 該当パッケージ・バージョンを精査（本当に問題ないか）
2. 問題なければ Socket UI で対象パッケージを許可リスト追加（要 API key）
3. 緊急回避（**非推奨・一時的のみ**）: bunfig.toml の `[install.security]` セクションをコメントアウトして install → 復元

### scan が遅い

scanner は推移依存全件を見るため初回は数秒〜十数秒かかる（1400 パッケージで ~12s 程度）。
キャッシュ後は短縮される。許容できない場合は CI でのみ有効化する運用も検討する
（`bunfig.toml` 分割 or 環境変数による条件分岐）。

### API key を流出させてしまった

1. Socket UI で対象トークンを revoke
2. 新規 token を発行
3. Vercel / ローカルの `SOCKET_API_KEY` を差し替え

## やってはいけないこと

- **scanner の無効化を恒久化** — 設定削除や永続コメントアウトは禁止。緊急時の一時回避のみ
- **`SOCKET_API_KEY` をコミット** — `.env.example` には書かず Vercel / EAS secret 経由で
- **warn を握り潰す自動 yes 化** — CI で `yes | bun install` 相当のことをしない

## 参考

- 公式: <https://bun.com/docs/pm/security-scanner-api>
- Socket: <https://socket.dev/>
- 設定ファイル: `bunfig.toml`
