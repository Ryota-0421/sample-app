# AWS Terraform

Next.js + React Native テンプレートの AWS インフラを Terraform で管理します。

## 前提条件

### 必須ツール

| ツール | インストール | バージョン確認 |
|--------|-------------|---------------|
| Terraform | `brew install terraform` | `terraform version` |
| AWS CLI | `brew install awscli` | `aws --version` |
| Docker | [Docker Desktop](https://www.docker.com/products/docker-desktop/) | `docker version` |
| Bun | `curl -fsSL https://bun.sh/install \| bash` | `bun --version` |

### Terraform の更新

```bash
brew upgrade terraform
```

### AWS アカウント

- AWS アカウントが必要です
- IAM ユーザーまたは SSO プロファイルの設定が必要です

## セットアップ

### 1. AWS ログイン

```bash
cd aws && bun run tf:login
```

### 2. 初期セットアップ

S3 バケット（state 管理）と DynamoDB テーブル（state lock）を作成します。

```bash
cd aws && bun run tf:setup
```

以下の情報を入力します:
- アプリケーション名（例: `MyApp`）
- プロジェクト名（例: `my-project`）

セットアップ完了後、`.env` ファイルと `envs/*.tfvars` が自動更新されます。

### 3. 環境変数の確認

セットアップで生成される `.env` ファイル:

```
AWS_PROFILE=your-profile
AWS_REGION=ap-northeast-1
AWS_ACCOUNT_ID=123456789012
TF_APP_NAME=MyApp
TF_PROJECT_NAME=my-project
TF_STATE_BUCKET=myapp-terraform-state-123456789012
TF_LOCK_TABLE=MyApp-terraform-lock
```

## デプロイ

デプロイは **プロビジョニング**（インフラ構築）と**デプロイ**（アプリ更新）の 2 ステップで行います。

### 1. プロビジョニング（インフラ構築・更新）

Terraform でインフラを構築します。初回または設定変更時に実行します。

```bash
# 開発環境
cd aws && bun run tf:provision:dev

# 本番環境
cd aws && bun run tf:provision:prod
```

プロビジョニングフロー:
1. プロジェクト `.env` からアプリケーション環境変数を読み込み
2. `terraform init`（S3 バックエンド接続）
3. `terraform plan`（変更内容の確認）
4. 確認プロンプト（本番は `yes` 入力必須、dev は自動続行）
5. `terraform apply`
6. `.env` 同期（Cognito / CORS 情報をプロジェクトルートの `.env` に反映）
7. `README.md` にデプロイ情報を追記

### 2. デプロイ（アプリケーション更新）

Docker イメージをビルドして ECS サービスを更新します。

```bash
# 開発環境
cd aws && bun run tf:deploy:dev

# 本番環境
cd aws && bun run tf:deploy:prod
```

デプロイフロー:
1. Docker イメージのビルド（ARM64 / Graviton 対応）
2. ECR へプッシュ
3. ECS サービスの強制再デプロイ
4. サービス安定化の待機
5. ヘルスチェック

## その他のコマンド

```bash
cd aws

# リソース削除
bun run tf:destroy:dev

# リセット（削除 + 再プロビジョニング）
bun run tf:reset:dev
```

## 作成されるリソース

| リソース | 説明 |
|---------|------|
| VPC | 2 AZ、Public + Private Isolated サブネット、NAT Gateway なし |
| Cognito | User Pool、Client、Domain |
| RDS | PostgreSQL 15（dev: t3.micro / prod: t3.small） |
| ECS Fargate | ARM64（Graviton）コンテナ実行環境（dev: 1 タスク / prod: 2-10 タスク + AutoScaling） |
| ALB | Application Load Balancer（HTTP:80） |
| CloudFront | CDN（HTTPS、キャッシュ無効） |
| WAF | AWS マネージドルール 7 種（XSS、SQLi、ボット制御等） |
| ECR | Docker イメージリポジトリ |
| Secrets Manager | DB 認証情報 + アプリシークレット（Supabase 含む） |
| IAM | ECS Task Role + Execution Role |
| CloudWatch | ログ管理 |
| SES | メール送信（オプション） |

## 環境別設定

| 設定 | dev | prod |
|------|-----|------|
| DB インスタンス | db.t3.micro | db.t3.small |
| DB バックアップ保持 | 1 日 | 7 日 |
| DB 削除保護 | 無効 | 有効 |
| ECS CPU | 512 | 1024 |
| ECS メモリ | 1024 MB | 2048 MB |
| ECS タスク数 | 1 | 2（AutoScaling: 2-10） |
| ログ保持 | 3 日 | 7 日 |
| WAF | 有効 | 有効 |

設定値は `envs/dev.tfvars` と `envs/prod.tfvars` で管理されています。

## ファイル構成

```
aws/terraform/
├── main.tf                  # Terraform設定、プロバイダー、ローカル変数
├── variables.tf             # 入力変数
├── outputs.tf               # 出力値
├── vpc.tf                   # VPC、サブネット、IGW
├── security-groups.tf       # セキュリティグループ
├── cognito.tf               # Cognito User Pool + SES
├── database.tf              # RDS PostgreSQL + Secrets Manager
├── ecs.tf                   # ECR + ECS Cluster/Task/Service + CloudWatch
├── alb.tf                   # ALB
├── cloudfront.tf            # CloudFront
├── waf.tf                   # WAF（AWS マネージドルール）
├── iam.tf                   # IAM ロール
├── envs/
│   ├── dev.tfvars           # dev 環境値
│   └── prod.tfvars          # prod 環境値
└── script/
    ├── common.sh            # 共通関数
    ├── setup.sh             # 初期セットアップ
    ├── provision.sh         # インフラプロビジョニング
    ├── deploy.sh            # アプリデプロイ（Docker ビルド + ECS 更新）
    ├── build-and-push.sh    # Docker ビルド + ECR プッシュ
    ├── destroy.sh           # リソース削除
    └── aws-login.sh         # AWS ログイン
```

## GitHub Actions (CI/CD)

`.github/workflows/deploy.yml` で自動デプロイが設定されています。

### 必要な GitHub Secrets

| Secret | 説明 |
|--------|------|
| `AWS_ACCESS_KEY_ID` | AWS アクセスキー |
| `AWS_SECRET_ACCESS_KEY` | AWS シークレットキー |
| `TF_STATE_BUCKET` | Terraform state 用 S3 バケット名 |
| `TF_LOCK_TABLE` | Terraform state lock 用 DynamoDB テーブル名 |
| `TF_APP_NAME` | アプリケーション名 |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase プロジェクト URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY` | Supabase 公開キー |
| `SUPABASE_SECRET_KEY` | Supabase サービスロールキー |

### ブランチとデプロイ先

| ブランチ | 環境 |
|---------|------|
| `main` | dev |
| `release` | prod |

利用する場合は `deploy.yml` のコメントアウトを解除してください。

## トラブルシューティング

### Terraform のバージョンエラー

```
Error: Unsupported Terraform Core version
```

Terraform を最新版に更新してください:
```bash
brew upgrade terraform
```

### S3 バックエンドの接続エラー

```
Error: Backend initialization required
```

`terraform init` を再実行してください:
```bash
terraform init \
  -backend-config="bucket=<BUCKET_NAME>" \
  -backend-config="key=<ENV>/terraform.tfstate" \
  -backend-config="region=ap-northeast-1" \
  -backend-config="dynamodb_table=<TABLE_NAME>" \
  -reconfigure
```

### ECR ログインエラー

AWS 認証が有効か確認してください:
```bash
aws sts get-caller-identity
cd aws && bun run tf:login
```

