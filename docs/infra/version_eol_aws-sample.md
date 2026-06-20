# バージョン管理・EOL記録

## コンポーネントバージョン台帳

| コンポーネント | 現在バージョン | 指定方法 | EOL / サポート終了 | 選定理由 |
|-------------|------------|--------|-----------------|--------|
| Terraform | 1.14.8 | `required_version = "= 1.14.8"`（完全固定） | HashiCorpがBSLライセンスで継続提供。明確なEOLなし | 完全固定で再現性確保。**更新はDependabotのPR経由（月次）** |
| AWS Provider (hashicorp/aws) | 5.100.0 | `version = "= 5.100.0"`（完全固定） | N/A（継続更新） | 完全固定で再現性確保。**更新はDependabotのPR経由（月次）** |
| Random Provider | 3.8.1 | `version = "= 3.8.1"`（完全固定） | N/A | 同上 |
| PostgreSQL (RDS) | 18（メジャーのみ指定） | `engine_version = "18"` | **2029年11月頃**（PostgreSQLコミュニティ予定） | AWS RDS はコミュニティEOL後も数ヶ月サポート延長あり |
| Bun (本番Docker) | 1.3.9 | Dockerfile `FROM oven/bun:1.3.9-alpine`（完全固定） | Bun独自サイクル（LTS概念なし） | 全環境で統一。更新タイミングは下記「Bunバージョンアップ方針」参照 |
| Bun (CI: ci.yml) | 1.3.9 | `jdx/mise-action@v4`（`mise.toml`を参照） | N/A | miseで一元管理 |
| Bun (CI: cd.yml) | 1.3.9 | `jdx/mise-action@v4`（`mise.toml`を参照） | N/A | miseで一元管理（以前: setup-bun@v2） |
| Bun (ローカル) | 1.3.9 | `mise.toml` `bun = "1.3.9"`（mise管理） | N/A | miseで一元管理 |
| Node.js (ローカル) | 24.13.1 | `mise.toml` `node = "24.13.1"`（mise管理） | **2028年4月30日**（Node.js 24 LTS EOL）→ 次: Node.js 26（LTS: 2027年10月〜） | miseで一元管理。Bun内包のNodeと合わせて管理 |
| Ubuntu (GitHub Actions) | ubuntu-24.04 | `runs-on: ubuntu-24.04`（固定） | GitHubが廃止6ヶ月前に告知。告知時に次バージョンへ更新 | 固定済み ✅ |
| PostgreSQL (CI) | 18 | `image: postgres:18` | N/A | 本番 RDS(18) と一致 ✅ |

## バージョン整合性マトリクス

ローカル・CI・Docker・本番で同じバージョンが使われているかを確認するための表です。

| ツール | ローカル | CI テスト(ci.yml) | CI デプロイ(cd.yml) | Dockerfile | 本番(AWS) |
|-------|---------|----------|---------------|------------|---------|
| Terraform | 1.14.8（mise管理） | mise経由（1.14.8） | `bun run tf:deploy:*`（1.14.8） | N/A | N/A |
| Bun | **1.3.9**（mise管理） | mise経由（1.3.9） | **1.3.9**（mise管理） | **1.3.9-alpine** | N/A |
| Node.js | **24.13.1**（mise管理） | mise経由（24.13.1） | mise経由（24.13.1） | Bun内包 | N/A |
| PostgreSQL | **18**（docker-compose.yaml） | **18**（`image: postgres:18`） | **18**（`image: postgres:18`） | N/A | **18**（RDS） |

### 判明している不整合

なし（全環境で統一済み）

## アプリケーションパッケージ バージョン台帳

対象: `package.json` の主要依存パッケージ。npm パッケージに公式EOLはないが、メジャーバージョンのサポート状況を記録する。

### フレームワーク・ランタイム

| パッケージ | 現在バージョン | サポート状況 | 更新確認先 |
|----------|------------|-----------|---------|
| Next.js | `16.1.7` | 最新メジャー | [github.com/vercel/next.js/releases](https://github.com/vercel/next.js/releases) |
| React | `19.2.4` | 最新メジャー | [github.com/facebook/react/releases](https://github.com/facebook/react/releases) |
| TypeScript | `5.9.3` | 最新安定版（5.x） | [github.com/microsoft/TypeScript/releases](https://github.com/microsoft/TypeScript/releases) |

### データベース・ORM

| パッケージ | 現在バージョン | サポート状況 | 更新確認先 |
|----------|------------|-----------|---------|
| Prisma (`prisma` / `@prisma/client`) | `6.19.2` | 最新メジャー | [github.com/prisma/prisma/releases](https://github.com/prisma/prisma/releases) |
| `@prisma/adapter-pg` | `7.5.0` | — | 同上 |

### API・状態管理

| パッケージ | 現在バージョン | サポート状況 | 更新確認先 |
|----------|------------|-----------|---------|
| tRPC (`@trpc/*`) | `11.15.1` | 最新メジャー | [github.com/trpc/trpc/releases](https://github.com/trpc/trpc/releases) |
| TanStack Query | `5.90.21` | 最新メジャー | [github.com/TanStack/query/releases](https://github.com/TanStack/query/releases) |
| Zod | `4.3.6` | 最新メジャー | [github.com/colinhacks/zod/releases](https://github.com/colinhacks/zod/releases) |
| Zustand | `5.0.12` | 最新メジャー | [github.com/pmndrs/zustand/releases](https://github.com/pmndrs/zustand/releases) |

### UI

| パッケージ | 現在バージョン | サポート状況 | 更新確認先 |
|----------|------------|-----------|---------|
| `@mantine/core` / `modals` / `notifications` / `form` | `8.3.18` | 最新メジャー | [mantine.dev/changelog](https://mantine.dev/changelog/) |
| `@mantine/dates` / `hooks` | `7.17.8` | ⚠️ **v8と不整合（v8移行にはDatePickerInput・DatesProviderの破壊的変更対応が必要）** | 同上 |
| `@tabler/icons-react` | `3.40.0` | — | [github.com/tabler/tabler-icons/releases](https://github.com/tabler/tabler-icons/releases) |

**⚠️ Mantineバージョン不整合:** `@mantine/core` 等はv8だが、`@mantine/dates`・`@mantine/hooks` はv7。互換性の問題が起きる可能性があるため、v8に統一することを推奨。

### 開発ツール

| パッケージ | 現在バージョン | 更新確認先 |
|----------|------------|---------|
| Biome | `2.4.7` | [github.com/biomejs/biome/releases](https://github.com/biomejs/biome/releases) |
| Playwright | `1.58.2` | [github.com/microsoft/playwright/releases](https://github.com/microsoft/playwright/releases) |

### AWS SDK

| パッケージ | 現在バージョン | 更新確認先 |
|----------|------------|---------|
| `@aws-sdk/client-cognito-identity-provider` | `3.1010.0` | [github.com/aws/aws-sdk-js-v3/releases](https://github.com/aws/aws-sdk-js-v3/releases) |
| `aws-amplify` | `6.16.3` | [github.com/aws-amplify/amplify-js/releases](https://github.com/aws-amplify/amplify-js/releases) |

## GitHub Actions アクション バージョン台帳（2026-04-23 時点）

すべてのアクションはコミットSHAで固定。Dependabotが月次でPRを自動作成する。

| アクション | バージョン | SHA | Node.js互換 | 次回確認目安 |
|-----------|---------|-----|-----------|-----------|
| `actions/checkout` | v6.0.2 | `de0fac2e4500dabe0009e67214ff5f5447ce83dd` | Node 24 ✅ | Dependabot |
| `jdx/mise-action` | v4.0.1 | `1648a7812b9aeae629881980618f079932869151` | Node 24 ✅ | Dependabot |
| `actions/cache` | v5.0.5 | `27d5ce7f107fe9357f9df03efb73ab90386fccae` | Node 24 ✅ | Dependabot |
| `aws-actions/configure-aws-credentials` | v6.1.0 | `ec61189d14ec14c8efccab744f656cffd0e33f37` | Node 24 ✅ | Dependabot |
| `flatt-security/setup-takumi-guard-npm` | v1.1.0 | `3c4ad0e8c9e81d0efbccff304adac60e42e3f32d` | — | 手動確認 |

**Node.js 20廃止予定（2026-06-02）:** GitHubが2026年6月2日にNode.js 20を廃止・Node.js 24に移行。上記アクションはすべてNode.js 24対応済み。

詳細な更新手順・方針は [cicd-and-github-actions.md#github-actions-アクション-バージョン管理方針](./cicd-and-github-actions.md#github-actions-アクション-バージョン管理方針) を参照。

## EOL確認サイト

| コンポーネント | 確認先 |
|-------------|------|
| 全般（一括確認） | [endoflife.date](https://endoflife.date/) |
| PostgreSQL | [endoflife.date/postgresql](https://endoflife.date/postgresql) |
| Ubuntu（GitHub Actions） | [endoflife.date/ubuntu](https://endoflife.date/ubuntu) |
| Bun | [github.com/oven-sh/bun/releases](https://github.com/oven-sh/bun/releases) |
| Terraform | [developer.hashicorp.com/terraform/install](https://developer.hashicorp.com/terraform/install) |
| AWS Provider | [github.com/hashicorp/terraform-provider-aws/releases](https://github.com/hashicorp/terraform-provider-aws/releases) |

## バージョンアップ判断基準

| タイミング | 対応 |
|----------|-----|
| EOL 6ヶ月前 | バージョンアップ作業を計画・着手開始 |
| EOL 3ヶ月前 | stg環境での検証完了目標 |
| EOL 1ヶ月前 | prod環境への適用完了目標 |
| セキュリティパッチ（Critical/High CVE） | 即時対応（1週間以内） |
| セキュリティパッチ（Medium以下） | 次のメンテナンスウィンドウで対応 |

## Dependabot による自動バージョン管理

`.github/dependabot.yml` を設定し、バージョン更新PRをGitHubが自動作成する運用にしている。
これにより「気づいて手動で調べる」から「PRを確認してマージするだけ」に変わる。

| エコシステム | 対象 | スケジュール | 備考 |
|-----------|-----|-----------|-----|
| `npm` | npm/Bunパッケージ | **週次（毎週月曜 09:00 JST）** | メジャーバージョンアップは対象外（手動管理）。詳細は [dependency-management.md#メジャーバージョン更新方針](../development/dependency-management.md#メジャーバージョン更新方針) を参照 |
| `terraform` | Terraform本体・プロバイダー | 月次 | `= x.x.x` 完全固定のままPRで更新 |
| `docker` | Dockerfile の `FROM`（Bun） | 四半期 | 四半期ごとのBun更新方針に合わせた設定 |
| `github-actions` | GitHub Actionsの `uses:` | 月次 | `actions/checkout@v4` 等のバージョン固定 |

**CVE（セキュリティ脆弱性）検知:**
Dependabot security alerts を有効にすることで、CVEが発見された際にセキュリティアラートPRが自動作成される。
GitHub → Settings → Security → Dependabot alerts でオンにすること。

### PRのマージ判断基準

- CIが通っていることを確認
- マイナー/パッチバージョンアップは基本マージOK
- CHANGELOGで破壊的変更がないことを確認してからマージ
- Terraformの場合は `.terraform.lock.hcl` がコミットに含まれていることを確認

---

## Terraform / AWS Provider バージョンアップ方針

- **更新頻度:** 月次（Dependabotが自動PR作成）
- **指定方式:** 完全固定（`= x.x.x`）を維持。更新はDependabotのPRをマージすることで行う。
- **CVEが出た場合:** Critical/High CVEは1週間以内（Dependabot security alertsにより自動PR作成）

### 更新手順

1. Dependabot が作成したPRを確認
2. [Terraform CHANGELOG](https://github.com/hashicorp/terraform/blob/main/CHANGELOG.md) / [AWS Provider CHANGELOG](https://github.com/hashicorp/terraform-provider-aws/blob/main/CHANGELOG.md) で破壊的変更がないことを確認
3. CI（`terraform validate` / `terraform plan`）が通ればマージ
4. `.terraform.lock.hcl` がコミットに含まれていることを確認

---

## Bunバージョンアップ方針

- **更新頻度:** 四半期ごと（3ヶ月に1回）
- **理由:** 運用の手間を最小限にするため。Bunはリリース頻度が高いため毎回追うのは非効率。
- **セキュリティCVEが出た場合:** 随時対応（Critical/High CVEは1週間以内）

### 更新手順

1. [Bun リリースページ](https://github.com/oven-sh/bun/releases) で新バージョンを確認
2. 以下の2ファイルを同じバージョンに更新：
   - `mise.toml`: `bun = "x.x.x"`
   - `Dockerfile`: `FROM oven/bun:x.x.x-alpine`（2箇所）
3. ローカルで `mise install` を実行して動作確認
4. PRを作成してCIが通ることを確認してマージ

---

## Node.jsバージョンアップ方針

- **更新頻度:** 年次（LTS切り替えのタイミング）
- **理由:** Node.js は偶数バージョンが LTS。ローカル開発では Bun に内包されるが、`mise.toml` で明示固定することで環境差異を防ぐ。

### 現在のバージョンと次回アップグレード予定

| 現在 | EOL | 次バージョン | LTS開始 | 移行計画着手目安 |
|------|-----|-----------|--------|--------------|
| Node.js 24 | **2028年4月30日** | Node.js 26 | **2027年10月** | **2027年10月**（EOL 6ヶ月前） |

Node.js 26 が LTS になる 2027年10月 が移行の自然なタイミング。それ以前に EOL 対応が必要な場合も同月を目安として計画すること。

### 更新手順

1. [Node.js リリーススケジュール](https://nodejs.org/en/about/previous-releases) で新バージョンを確認
2. `mise.toml` の `node = "x.x.x"` を更新
3. `mise install` でローカル動作確認
4. PRを作成してCIが通ることを確認してマージ

---

## コンポーネント別アップグレード手順

- **Terraform**: [aws/terraform/README.md](../../aws/terraform/README.md) を参照
- **PostgreSQL (RDS)**: [rds.md#バージョンアップ手順](./rds.md#バージョンアップ手順) を参照
- **Bun / Node.js**: 上記「Bunバージョンアップ方針」および「Node.jsバージョンアップ方針」参照
- **GitHub Actions**: [cicd-and-github-actions.md#ubuntuバージョン管理](./cicd-and-github-actions.md#ubuntuバージョン管理) を参照

## TODO

- [x] **Dependabotによる自動バージョン管理の導入**
  - `.github/dependabot.yml` を設定（npm・terraform・docker・github-actions）
  - Terraform/AWS Providerの更新方針を本ドキュメントに追記（対応済み）
  - GitHub → Settings → Security → Dependabot alerts を手動でオンにすること（リポジトリ設定のため要手動）
- [x] **CIのPostgreSQLイメージを本番と同バージョンに固定**
  - `ci.yml` / `cd.yml`: `image: postgres` → `image: postgres:18`（対応済み）
- [x] **Bunバージョンを全環境で統一・固定**
  - `1.3.9` に固定。mise（`mise.toml`）で一元管理（対応済み）
  - 更新方針: 四半期ごと + セキュリティCVE随時対応
- [ ] **EOL通知の仕組み作り（任意）**
  - AWS RDSのEOL通知メールの受信者を確認・設定
  - AWS Personal Health Dashboardのアラートを設定
  - 担当: TBD / 期限: TBD
