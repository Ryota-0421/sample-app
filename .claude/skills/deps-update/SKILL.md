---
name: deps-update
description: >-
  npm/Bunの依存関係を計画的に更新します。`bun outdated`で更新候補を取得し patch/minor/majorで分割、各更新の影響範囲（破壊的変更・型変化・実行時影響）を調査した上で段階的なPRを作成します。`bun audit`で検出された critical/high 脆弱性も、直接依存は version bump / transitive は `overrides` で固定 という戦略で同じワークフローに乗せて解消します。「依存を更新したい」「ライブラリをアップデートしたい」「Next.jsのバージョンを上げたい」「Prismaを上げたい」「セキュリティパッチを当てたい」「bun audit を解消したい」「CVE 対応をしたい」「Dependabot アラートをまとめて消したい」といった依存更新・セキュリティ対応に最適です。
---

# 依存関係アップデートスキル

このスキルは、`package.json` 配下のライブラリ依存関係を **安全かつ計画的に** 更新します。  
無計画な `bun update` は破壊的変更を一度に取り込み事故の元になるため、**patch / minor / major で分割し、各カテゴリを独立したPRに切り出して** 進めます。

トリガに応じて 2 モードを使い分け、どちらも同じ PR 分割・検証ルールに従います:

| モード | トリガ | 主アクション |
|---|---|---|
| **メンテモード** | `bun outdated` の更新候補 | patch / minor / major bump を分割 PR |
| **セキュリティモード** | `bun audit` で出る critical / high | 直接依存は bump / transitive は `overrides` 固定 |

## いつ使用するか

### メンテモード (定期更新)
- 「依存ライブラリを更新したい」
- 「`bun outdated` の結果を見て」
- 「Next.js / Prisma / Mantine / Expo を上げたい」
- 「dependabot / renovate の代わりに依存更新を進めて」
- 「定期メンテで依存を整理したい」

### セキュリティモード (脆弱性対応)
- 「`bun audit` の critical / high を解消したい」
- 「セキュリティアラートに対応したい」
- 「Dependabot / GHSA アラートをまとめて消したい」
- 「CVE 対応をしたい」
- 「セキュリティパッチを当てたい」
- 「transitive 依存の脆弱性を overrides で潰したい」

## 事前読み込みファイル

実行前に以下を確認：

- `package.json`（root） — `dependencies` / `devDependencies` / **`overrides`** フィールド
- `native/package.json`（存在する場合）
- `scrape/package.json`（存在する場合）
- `bun.lock` / `bun.lockb`
- **`bunfig.toml` — 特に `frozenLockfile` と `minimumReleaseAge` の値**
- `CLAUDE.md`（バージョン制約・特記事項）
- `next.config.mjs` / `tsconfig.json`（peer 依存への影響確認）

## スコープ

- ルートの `package.json`（Web + API）
- `native/`（Expo）
- `scrape/`（独立Bunプロジェクト、存在する場合）

**注意**: `native/` は Expo SDK バージョンに peer 依存が紐づくため、Expoの公式アップグレードフロー（`npx expo install --fix`）に従う。

## 実行ステップ

### 0. タスク管理の準備

`TaskCreate` で以下のタスクを作成 (モードに合わせる):

**メンテモード**:
1. 更新候補の取得（`bun outdated`）
2. patch / minor / major への分類
3. リスク評価（依存ごと）
4. patch PR の作成（推奨：自動マージ可能）
5. minor PR の作成（要レビュー）
6. major PR の検討（個別計画）

**セキュリティモード**:
1. 脆弱性の分類（直接依存 vs transitive、severity 別）
2. PR1: `overrides` で transitive を一括解消
3. PR2..N: 直接依存の bump（深刻度の高い大物から個別 PR）
4. （必要なら）残脆弱性の defer 判定とドキュメント化

### 1. 現状把握

```bash
# 更新候補
bun outdated
# native/ がある場合
cd native && bun outdated && cd ..
# scrape/ がある場合
cd scrape && bun outdated && cd ..

# 脆弱性 (bun >= 1.2)
bun audit
bun audit --json > /tmp/bun-audit.json 2>/dev/null  # 機械処理用
```

**セキュリティモード**では `/tmp/bun-audit.json` を解析して severity 別件数 + 直接/transitive 内訳を表で報告:

| Severity | 件数 | 直接依存 | Transitive |
|---|---:|---:|---:|

直接依存と transitive の判定は `package.json` の `dependencies` / `devDependencies` に対象パッケージ名があるかで判定。

### 2. 分類

#### メンテモード — patch / minor / major

セマンティックバージョニングに従って分類:

| カテゴリ | 例 | 推奨対応 |
|---------|---|---------|
| **patch** (`x.y.Z`) | `1.2.3 → 1.2.5` | バグ修正中心。基本的に安全。**まとめて1PR** |
| **minor** (`x.Y.0`) | `1.2.3 → 1.5.0` | 後方互換ありが原則。**機能追加・非推奨警告に注意**。まとめて1PRもしくは関連グループ単位 |
| **major** (`X.0.0`) | `1.2.3 → 2.0.0` | 破壊的変更あり。**1ライブラリずつPR分割** |

**重要ライブラリは単独PR推奨**（minorでも）:
- `next`, `react`, `react-dom`
- `@prisma/client`, `prisma`
- `@trpc/*`
- `@supabase/*`
- `@mantine/*`
- `expo`, `react-native`
- `@tanstack/react-query`
- `zod`

#### セキュリティモード — 直接依存 / 単一メジャー transitive / 複数メジャー transitive / dev 専用

各脆弱性を以下に振り分ける:

##### A. 直接依存 (最優先)

直接依存している脆弱なパッケージ。`bun add <pkg>@<safe-version>` で対応。

代表例:
- `next` (Next.js 本体)
- `@trpc/*`
- `@playwright/test`
- `aws-amplify` / `@aws-sdk/*`
- `@supabase/supabase-js`
- `@sentry/nextjs`
- `resend`

##### B. Transitive 依存 — 単一メジャー内 (`overrides` で安全)

依存ツリーに 1 つの major version しか存在しないため、`overrides` で patch / minor bump しても破壊しない。

代表例 (本プロジェクトで実証済み):
- `@babel/plugin-transform-modules-systemjs` (7.x → 7.x)
- `@hono/node-server` (1.x → 1.x)
- `@isaacs/brace-expansion` (5.x → 5.x)
- `defu` (6.x → 6.x)
- `effect` (3.x → 3.x)
- `fast-uri` (3.x → 3.x)
- `fast-xml-parser` (5.x → 5.x)
- `form-data` (4.x → 4.x)
- `hono` (4.x → 4.x)
- `lodash` (4.x → 4.x)
- `seroval` (1.x → 1.x)
- `smol-toml` (1.x → 1.x)
- `tar` (7.x → 7.x)

##### C. Transitive 依存 — 複数メジャー並存 (要追加判断)

ツリー内に複数の major version が並存しており、グローバル `overrides` は片方を壊す。

| パッケージ | 並存例 | 判定 |
|---|---|---|
| `picomatch` | 2.x (chokidar/fast-glob 経由) + 4.x | API 互換性高 → `^4.0.4` 強制で OK (実証済) |
| `serialize-javascript` | 6.x (terser-webpack-plugin 経由) | `^7.0.5` 強制で動作確認済 |
| `undici` | 5.x (vercel CLI) + 6.x (@vercel/blob) | `^6.24.0` 強制で OK (5.x consumer は dev CLI のみ) |
| `minimatch` | 3.x (vercel/@ts-morph) + 10.x | **要注意**: v3→v10 で default-export 関数が named exports に変わる。`^10.2.5` で型/build/`vercel --version` は通るが、`vercel deploy` 実行時にランタイム失敗の可能性 |
| `path-to-regexp` | 1.x / 6.x (Next.js) / 8.x (vercel CLI 内部) | `^6.3.0` 強制で Next.js は安全。8.x consumer (vercel CLI 内部) は dev tool 一部失敗の可能性 |

##### D. dev / build 専用で defer 可能なもの

production runtime に影響しない (vercel CLI 内部、build tool 内部) ものは、上流ライブラリの修正版リリース待ちで defer も可。defer する場合は **PR 説明と CLAUDE.md に明記**。

### 3. リスク評価

各更新について以下を調査し、ユーザー向けに表で報告:

| 確認項目 | 方法 |
|---------|------|
| CHANGELOG / Release Notes | `context7` MCP でドキュメント取得、または GitHub Releases |
| 破壊的変更の有無 | CHANGELOGの "BREAKING CHANGES" セクション |
| 型定義の変化 | 該当ライブラリを使う `Grep` パターンで利用箇所列挙し型変化を予測 |
| peer 依存への影響 | `package.json` の他ライブラリの peer 範囲確認 |
| Codemod の有無 | major更新時、公式 codemod が提供されているか（Next.js, React, Mantineなど） |
| 既知のバグ | GitHub Issues の最近のレポート |

#### メンテモード — 報告フォーマット

```markdown
## 依存更新候補レポート

### 🟢 patch（自動マージ推奨）
| パッケージ | 現在 | 最新 | 備考 |
|----------|------|------|------|
| zod | 3.22.4 | 3.22.5 | バグ修正のみ |

### 🟡 minor（要レビュー）
| パッケージ | 現在 | 最新 | 影響範囲 | 備考 |
|----------|------|------|---------|------|
| @mantine/core | 7.10.0 | 7.14.0 | components全般 | 新コンポーネント追加・既存非破壊 |

### 🔴 major（個別計画）
| パッケージ | 現在 | 最新 | 破壊的変更 | 推奨 |
|----------|------|------|----------|------|
| next | 15.x | 16.x | App Router API変更, Cache挙動変更 | 専用PR・段階的 |
```

#### セキュリティモード — 報告フォーマット

```markdown
## 脆弱性解消方針

### 🔴 critical (N件)
| パッケージ | 現在 | 安全版 | 解消方法 | 備考 |
|---|---|---|---|---|
| fast-xml-parser | 5.2.5 | ^5.7.0 | overrides | GHSA-m7jm-9gc2-mpf2 |

### 🟠 high (M件)
| パッケージ | 現在 | 安全版 | 解消方法 | 備考 |
|---|---|---|---|---|
| next | 16.2.0 | 16.2.6 | 直接 bump | GHSA-... ×8 |
| @trpc/server | 11.1.0 | 11.17.0 | 直接 bump | GHSA-... ×2 |

### Defer (dev 専用 / 上流未対応)
- minimatch 3.x: vercel CLI 内部 (`@ts-morph/common`) で default-export 関数として使われており、`^10.2.5` 強制は runtime 失敗の可能性。dev tool のみのため defer。
```

### 4. 共通の bunfig.toml 制約

#### 4-1. `frozenLockfile = true` の一時切替

`bunfig.toml` の `frozenLockfile = true` だと `package.json` 変更後の install が `error: lockfile had changes, but lockfile is frozen` で弾かれる。

```bash
# 一時的に false に切替
sed -i '' 's/frozenLockfile = true/frozenLockfile = false/' bunfig.toml

bun install   # ここで bun add や overrides の追加が反映される

# 元に戻す（コミット前必須）
sed -i '' 's/frozenLockfile = false/frozenLockfile = true/' bunfig.toml
```

> **元に戻し忘れ厳禁**。lockfile drift の温床になる。コミット前に `bunfig.toml` の diff を必ず確認。

#### 4-2. `minimumReleaseAge` 制約

`bunfig.toml` に `minimumReleaseAge` が設定されている場合、その秒数 (= 日数) より新しい npm 公開バージョンは install で resolve 失敗する。

```toml
# 例
[install]
minimumReleaseAge = 604800  # 7 日
```

各 override / bump を書く前に **「N 日以上経過したバージョン」** を見つける:

```bash
npm view <pkg> time --json 2>/dev/null | bun -e '
const t = JSON.parse(require("fs").readFileSync(0,"utf-8"));
const now = Date.now();
const minDays = 7;  // bunfig の値に合わせて
Object.entries(t)
  .filter(([k]) => !["created","modified"].includes(k) && !/-(alpha|beta|rc)/.test(k))
  .map(([k,v]) => ({v:k, days: Math.floor((now-new Date(v).getTime())/86400000)}))
  .filter(x => x.days > minDays)
  .sort((a,b) => a.days - b.days)
  .slice(0,5)
  .forEach(x => console.log(x.v + ": " + x.days + " days"));'
```

ここで出る一番新しい (= days が一番小さい) 安全版を採用する。

#### 4-3. bun は **nested overrides 未対応**

```json
// ❌ NG: bun では警告が出て無視される
"overrides": {
  "@vercel/backends": { "path-to-regexp": "^8.4.2" }
}

// ⭕ OK: フラットな単一 override のみ
"overrides": {
  "path-to-regexp": "^6.3.0"
}
```

scoped override が必要なケース (カテゴリ C の複数 major 並存) でも、グローバル単一 version 指定しかできない。`^10.2.5` を選んだら 3.x consumer が壊れる、`^3.1.5` を選んだら 10.x consumer が壊れる、というトレードオフを受け入れる必要がある。

判断基準:
- 影響範囲が **production runtime** に及ぶ場合 → 慎重に。defer も検討
- 影響範囲が **dev tool (vercel CLI など)** のみ → 強制 bump を許容して PR で明記

### 5. PR 分割方針

#### メンテモード

| PR | 内容 |
|---|---|
| **patch まとめ** | dayjs / dotenv / lefthook / postcss 等の patch 一括（推奨：自動マージ可能） |
| **minor グループ** | UI関連 (`@mantine/*`) / DB関連 (`@prisma/*`, `prisma`) / React Query (`@tanstack/react-query`) 等を関連単位で分割 |
| **major 1 ライブラリずつ** | next / react / prisma 等の破壊的変更を個別 PR で |

#### セキュリティモード

| PR | 内容 | 対象 |
|---|---|---|
| **PR1** | `overrides` で transitive 一括修正 | カテゴリ B (単一 major) + カテゴリ C で安全と判断したもの |
| **PR2..N** | 直接依存の bump | カテゴリ A (1 ライブラリ 1 PR 推奨、ただし `aws-sdk` などファミリーはまとめて OK) |
| **PR-defer** | 残脆弱性の defer 明記 | カテゴリ C/D で対応見送りしたもの、CLAUDE.md と docs/security/ に記録 |

### 6. 各 PR の手順

#### 6-1. メンテモード — patch更新PR

```bash
git checkout -b chore/deps-patch-<YYYYMMDD>

# patchのみ明示的に。`bun update --latest` は major まで上げてしまうので使わない
bun add zod@3.22.5
bun add -d @types/node@20.11.30
# ... 他のpatch
```

#### 6-2. メンテモード — minor更新PR

```bash
git checkout -b chore/deps-minor-<group>-<YYYYMMDD>
# 該当パッケージのみ更新
bun add @mantine/core@7.14.0 @mantine/hooks@7.14.0 ...
```

利用箇所を `Grep` で抽出し、非推奨警告（deprecated）が新たに出ないか確認。

#### 6-3. メンテモード — major更新PR

```markdown
## <ライブラリ名> v<旧> → v<新> 更新計画

### 破壊的変更
1. <変更点1>: 影響箇所 N ファイル
2. <変更点2>: ...

### 利用箇所
- src/...: N箇所
- server/...: N箇所
- native/...: N箇所

### 移行戦略
- [ ] 公式 codemod の適用 (`npx ...`)
- [ ] 手動修正が必要な箇所
- [ ] 動作確認項目（E2E含む）
- [ ] ロールバック手順
```

ユーザー承認後:
```bash
git checkout -b chore/deps-major-<package>-v<new>
# 公式 codemod があれば適用
npx some-codemod-cli
# 手動修正
```

#### 6-4. セキュリティモード — `overrides` 一括 PR

```bash
git checkout -b chore/deps-overrides-security-<YYYYMMDD>

# bunfig 切替
sed -i '' 's/frozenLockfile = true/frozenLockfile = false/' bunfig.toml

# package.json の "overrides" を Edit で追記
# 例:
#   "overrides": {
#     "fast-xml-parser": "^5.7.0",
#     "tar": "^7.5.14",
#     "picomatch": "^4.0.4"
#   }

bun install

# bunfig 戻し
sed -i '' 's/frozenLockfile = false/frozenLockfile = true/' bunfig.toml
```

#### 6-5. セキュリティモード — 直接依存 bump PR

```bash
git checkout -b chore/deps-<pkg>-security-<safe-version>

# bunfig 切替 + bump + 戻し
sed -i '' 's/frozenLockfile = true/frozenLockfile = false/' bunfig.toml
bun add next@16.2.6
sed -i '' 's/frozenLockfile = false/frozenLockfile = true/' bunfig.toml
```

### 7. 検証 (必須・どのモードでも同じ)

PR 作成前に必ず以下を実行。**1 つでも失敗したらそこで停止し、override / version を調整**:

```bash
# 型チェック
bun run typecheck

# lint
bun run lint:check

# 本番ビルド (DB 不要にするため migrate deploy をスキップ)
SKIP_ENV_VALIDATION=1 NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 \
  bun run db:generate && \
  SKIP_ENV_VALIDATION=1 NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 \
  bunx next build

# unit test (あれば)
bun test server src

# vercel CLI の起動確認 (minimatch / path-to-regexp を override した場合は必須)
bunx vercel --version
bunx vercel --help

# audit 再実行で削減を確認 (セキュリティモード時)
bun audit 2>&1 | tail -3
```

minor / major 後は **`playwright-cli` skill で主要画面の動作確認**も実施。

#### 7-1. dev サーバーでのスモークテスト (推奨)

build が通っても **runtime 挙動の retrogression** が捕まらないので、主要ルートに HTTP 200 / 307 を確認:

```bash
bun run db:up
bun run db:migrate
PORT=3001 bun run dev:http &
sleep 8

for path in / /signin /signup /feed /posts /image-upload /chat /location /reset-password /api/health; do
  code=$(/usr/bin/curl -s -o /dev/null -w "%{http_code}" "http://localhost:3001$path")
  echo "$code  $path"
done

# tRPC public procedure が応答するか
/usr/bin/curl -s "http://localhost:3001/api/trpc/post.public.feed?batch=1&input=%7B%220%22%3A%7B%22json%22%3Anull%7D%7D"

pkill -f "next dev"
```

- 公開ページ: `200`
- 認証必須ページ (未ログイン): `307` (リダイレクト)
- `/api/health`: `200`

`200`/`307` 以外、または build 時に出なかった runtime エラー (`Cannot read properties of undefined` 等) が出たら、直前の override / bump を巻き戻して切り分け。

### 8. native / scrape の更新

#### 8-1. native/（Expo）
Expo は SDK のメジャー更新が peer 依存を一括で変えるため、専用フローを使う:

```bash
cd native
npx expo install --fix     # Expo SDK と整合する peer バージョンに揃える
npx expo-doctor            # 整合性チェック
```

SDK メジャー更新時は [Expo Upgrade Helper](https://expo.dev/upgrade-helper/) を必ず参照。

#### 8-2. scrape/
独立 Bunプロジェクト + Railway デプロイのため、ローカル更新後にDocker buildが通るか確認。

### 9. セキュリティアラート対応の SLA

GitHub Dependabot / `bun audit` でアラートが出た場合:

| 深刻度 | 対応 |
|--------|------|
| Critical / High | **24時間以内に対応PR起票**。majorしか修正がないなら緊急更新計画 |
| Moderate | 通常の更新サイクル内で対応 |
| Low | 次回定期更新時に同梱 |

### 10. PR 説明テンプレート (セキュリティモード用)

```markdown
## Summary
- `bun audit` の critical N → 0 / high N → M に削減
- (override か bump か、どのグループか)

## Resolved
| Severity | Advisory | Title |
|---|---|---|
| **critical** | GHSA-xxxx | ... |
| **high** | GHSA-xxxx | ... |

## ⚠️ 注意 (該当する場合のみ)
- メジャー bump で破壊的変更があるが dev 専用なので許容
- `vercel deploy` 等で実行時失敗の可能性 (本番ビルド・型チェックは OK)
- 上流が更新されたら override 削除可能

## Verification
- ✅ `bun install`
- ✅ `bun run typecheck`
- ✅ `bun run lint:check`
- ✅ `bunx next build`
- ✅ `bunx vercel --version` (CLI 起動)
- ✅ `bun audit`: critical X → 0 / high Y → Z

## Test plan
- [ ] レビュアー: `bun dev` で /feed /signin /posts など主要ルートが従来通り動作することを確認
- [ ] (該当する場合) レビュアー: `vercel deploy` 実行時に失敗しないことを確認
```

### 11. 完了報告

```markdown
## 依存更新サマリー

### マージ済み PR
- #N1 chore: deps patch update (M件)
- #N2 chore(security): ... (critical X / high Y 解消)

### audit 推移 (セキュリティモード時)
| | critical | high | moderate | low |
|---|---:|---:|---:|---:|
| 開始時 | a | b | c | d |
| 終了時 | 0 | 0 | e | f |

### Defer したもの
- パッケージ名: 理由 (dev 専用、上流未対応、API 破壊的等)
```

## 既知の落とし穴 (実プロジェクトで遭遇)

1. **bun は nested overrides 未対応** (`"foo": { "bar": "x" }` は警告で無視)。グローバル単一 version 指定で、片側を犠牲にするしかないケースがある。
2. **`frozenLockfile = true` の戻し忘れ**で次セッションが install できなくなる。必ずコミット前に diff 確認。
3. **`minimumReleaseAge`** で最新版が install できないので、最初に「N 日以上経過した安全版」を npm view で見つけてから override / bump を書く。
4. **直接依存 bump で `@types/*` peer 不整合**が出ることがある。代表例: `@types/pg` 8.16 → 8.20 で `prisma-adapter-pg` 同梱版と `Pool.connect()` の戻り値型が非互換 (`Promise<ClientBase>` vs `Promise<void>`)。`@types/*` だけ古い版に据え置きで回避。
5. **build が通っても runtime で型エラー**が出る箇所がある。代表例: `@supabase/supabase-js` 2.49 → 2.105 で `FileObject.metadata` が `FileMetadata | null` に、`created_at` が `string | null` に変更。dev スモークテスト (Step 7-1) で早期発見。
6. **`minimatch` v3 → v10 の default-export 関数 → named exports 変更** で vercel CLI 内部 (`@ts-morph/common`, `@vercel/build-utils`) が runtime 失敗する可能性。typecheck / build は通るので CI で検知できない。`bunx vercel --version` レベルは通っても `vercel deploy` で落ちる可能性。
7. **`/api/trpc/panel` (`trpc-ui`) は zod 4 と非互換**で 500 を返す。dev 専用なので無視 OK。本 skill のスコープ外 (別途 `trpc-ui` 撤廃検討)。
8. **path-to-regexp / minimatch などの multi-major transitive** は、グローバル override で片側を犠牲にするしかない。vercel CLI 等 dev tool 側を犠牲にして本番側を救う判断が現実的。

## 注意事項

### 絶対にやらないこと
- `bun update --latest` の無計画な実行（majorまで一気に上がる）
- `--force` での peer 依存無視
- 動作確認なしのリリース
- lockfile の手動編集
- `bunfig.toml` の `frozenLockfile` を `false` のままコミット

### 推奨運用
- **patch更新は月1回ペースで定期実行**
- **minor更新は四半期ペース**
- **major更新は四半期〜半期ペースで個別計画**
- **セキュリティアラートは 24 時間以内に対応 PR 起票**
- 各PRは **1カテゴリ・1グループ** に絞る（混ぜない）

### Bun 特有の注意
- `bun.lockb` (binary) と `bun.lock` (text) のどちらを使っているか `package.json` の設定を確認
- monorepo (workspaces) を使っている場合、ルート以外のworkspaceは個別に確認
- bun は **nested overrides 未対応**

### 連携するskill
- `github-pr` — 各カテゴリのPR作成
- `playwright-cli` — minor/major 後の主要画面動作確認
- `cleanup-unused` — 更新により不要になった依存があれば削除（Knipで検出）
- `react-doctor` — React / Next.js / `@tanstack/react-query` / `@mantine/*` 等 React 周辺の **major 更新後に必ず実行** してリグレッション検査。新しいルール（例: hydration 関連 / Suspense 必須化）の違反検知に有効。minor 以下でも `next` メジャー後は推奨
- `check-security` — アプリケーションコードの脆弱性 (依存以外) の網羅監査
- `incident-triage` — 本番障害として顕在化した依存の脆弱性対応
