# 用語集（AWS / Vercel / Supabase / インフラ全般）

> このファイルは `infra-estimate` スキルから参照される用語集です。
> 出力ドキュメントでも主要用語は初出時に簡潔な説明を添えてください。
> 顧客提案書にそのまま転記しても通じる、平易な日本語表現にしています。

## AWS 主要サービス

| 用語                  | 解説（顧客にも分かる表現）                                                                                  |
| ------------------- | -------------------------------------------------------------------------------------------- |
| **VPC**             | AWS 内に作る「専用の閉じたネットワーク」。家でいう敷地・塀。外部と通信するゲート（IGW／NAT）を経由してインターネットと繋がる                            |
| **ALB**             | Application Load Balancer。HTTP/HTTPS リクエストを複数のサーバに振り分ける装置。HTTPS の終端も担う                       |
| **ECS Fargate**     | Docker コンテナをサーバレスで動かすサービス。EC2 と違いインスタンス管理不要。Web アプリの実行基盤                                       |
| **RDS**             | マネージド PostgreSQL／MySQL 等。バックアップ・パッチ適用を AWS が自動実行                                              |
| **Single-AZ / Multi-AZ** | 単一データセンター稼働 / 複数データセンターに同期コピーを持つ構成。Multi-AZ は障害時の自動切替で停止時間を最小化（数分）                          |
| **S3**              | オブジェクトストレージ。ファイル保管・配信に使う。容量無制限・耐久性 99.999999999%（11 9s）                                        |
| **Glacier**         | 長期保管用の極めて安価なストレージ。10 年保管等の法令要件に対応。取り出しに数時間〜要する                                                |
| **CloudFront**      | CDN（コンテンツ配信網）。世界中のエッジに静的ファイルをキャッシュし、海外利用者にも高速配信                                                |
| **WAF**             | Web Application Firewall。SQLi／XSS など攻撃通信を遮断するファイアウォール                                          |
| **Cognito**         | ユーザー認証基盤。サインアップ・ログイン・MFA・SSO を提供                                                              |
| **SES**             | Simple Email Service。AWS のメール送信基盤。DKIM/SPF/DMARC で到達率向上                                       |
| **KMS**             | Key Management Service。暗号化キーを安全に保管・利用する仕組み。CMK（顧客管理鍵）で利用権限を制御                                 |
| **CloudTrail**      | AWS の全 API 操作（誰がいつ何を変更したか）を記録する監査ログ。改竄防止オプション（Object Lock）あり                                     |
| **CloudWatch**      | メトリクス・ログを集約する監視基盤。アラート発火・ダッシュボード化                                                              |
| **NAT Gateway**     | プライベートサブネット内のサーバが外部へ通信するための出口。月 32 ドル前後。AWS 内で完結する場合は不要                                          |
| **VPC Endpoint**    | AWS サービスへの通信を NAT 経由せず直接行うための入口。NAT コスト圧縮に有効                                                   |
| **GuardDuty**       | 機械学習で AWS 環境の脅威（不正アクセス・暗号通貨マイニング等）を自動検知                                                       |
| **Security Hub**    | セキュリティ状態を一元的に可視化・スコアリング（CSPM）                                                                  |
| **EventBridge**     | スケジューラ／イベントバス。Cron 起動・サービス間連携に使う                                                              |
| **Inspector**       | ECR コンテナ・Fargate の脆弱性を自動スキャンするサービス                                                            |
| **Macie**           | S3 内のクレジットカード番号・マイナンバー等の機密情報を機械学習で検出                                                          |
| **AWS Config**      | リソース構成変更を継続記録し、コンプライアンス準拠を自動評価                                                                |
| **AWS Backup**      | EBS／RDS／S3 等のバックアップを一元管理。Vault Lock で改竄防止                                                     |
| **Secrets Manager** | DB 認証情報・API キー等の機密情報を安全に保管・自動ローテーション                                                          |
| **AWS Shield**      | DDoS 防御。Standard は無料で自動有効、Advanced は月 $3,000                                                  |
| **Lambda**          | サーバレス関数。15 分・10GB の上限あり、長時間バッチには不向き                                                          |
| **ECR**             | Elastic Container Registry。Docker イメージの保管庫。Image Scanning で脆弱性自動検出                            |

## Vercel / Supabase / その他主要サービス

| 用語                       | 解説                                                                                          |
| ------------------------ | ------------------------------------------------------------------------------------------- |
| **Vercel**               | Next.js を作った会社が提供するホスティング & コンピュート基盤。Git push で自動デプロイ                                       |
| **Fluid Compute**        | Vercel の最新コンピュート方式。1 つの関数インスタンスで複数リクエストを並行処理し、コールドスタートを低減（旧 Edge Functions の上位互換）           |
| **Vercel Functions**     | サーバレス関数。Node.js 24 LTS 標準、タイムアウト 300 秒                                                     |
| **Routing Middleware**   | リクエストをキャッシュ前にフックする層。セキュリティヘッダ配信、A/B テスト、認証ガード等                                              |
| **Vercel Firewall + BotID** | Vercel 純正の WAF とボット検知。Pro プランで基本ルール標準同梱                                                    |
| **Vercel Cron Jobs**     | Pro プランで利用できるスケジュール実行機能。Vercel Functions と統合                                                |
| **Vercel Edge Network**  | 100 以上の世界エッジロケーション。CDN・HTTPS 終端を兼ねる                                                        |
| **Vercel AI Gateway**    | 複数の AI プロバイダ（OpenAI／Anthropic／Bedrock 等）を統一 API で扱える基盤                                      |
| **Supabase**             | PostgreSQL ベースのマネージド BaaS。Database / Auth / Storage / Edge Functions / Realtime を統合提供        |
| **RLS（Row Level Security）** | PostgreSQL の行単位アクセス制御。テナント分離や認可を DB 層で強制できる                                                 |
| **Supabase Storage**     | S3 互換のファイルストレージ。RLS と Signed URL でアクセス制御                                                    |
| **Supabase Auth**        | 認証基盤。メール OTP・SSO・MFA・SSR Cookie に対応                                                         |
| **Supavisor**            | Supabase の Connection Pooler。サーバレスからの DB 接続管理                                               |
| **Resend**               | メール送信 SaaS。SES のサンドボックス申請が不要、開発者体験が良い。月 50,000 通 $20                                        |
| **Sentry**               | エラー監視 SaaS。フロント／API のエラーをスタックトレース付きで捕捉し、Slack 等に通知                                          |
| **CloudFlare**           | DNS・CDN・WAF サービス。顧客がドメインを保有しているケースが多い                                                       |

## インフラ全般用語

| 用語                  | 解説                                                                                          |
| ------------------- | -------------------------------------------------------------------------------------------- |
| **RTO**             | Recovery Time Objective。障害発生から復旧までの目標時間。「翌営業日復旧」「数分」など                                       |
| **RPO**             | Recovery Point Objective。「どの時点までのデータに戻せれば良いか」。バックアップ頻度を決定                                  |
| **CDN**             | Content Delivery Network。世界中のエッジサーバにキャッシュし、近い拠点から配信する仕組み                                    |
| **Pre-signed URL**  | 時限付きの一時 URL。S3／Storage のファイルを「10 分だけ閲覧可」のように制限付き配信できる                                       |
| **OIDC**            | OpenID Connect。アクセスキー不要で GitHub Actions ↔ AWS の認証ができる方式（推奨）                                |
| **IaC**             | Infrastructure as Code。Terraform 等でインフラをコード化し、再現性・差分管理を可能にする                                |
| **Multi-AZ**        | 複数のデータセンター（Availability Zone）に冗長配置すること。可用性が劇的に向上、コストは概ね 2 倍                                  |
| **MFA**             | Multi-Factor Authentication。多要素認証。パスワード + メール OTP / TOTP / パスキーなど                            |
| **TOTP**            | Time-based One-Time Password。Google Authenticator 等が生成する 30 秒ごとの 6 桁コード                     |
| **PITR**            | Point-in-Time Recovery。任意の時点までデータベースを復元する機能。RDS では標準提供                                       |
| **CMK**             | Customer Managed Key。顧客が管理する暗号化鍵。利用権限・ローテーション周期を顧客側で制御                                       |
| **DKIM / SPF / DMARC**  | メール送信者認証の 3 つの規格。なりすまし防止と到達率向上のために必須                                                       |
| **HSTS**            | HTTP Strict Transport Security。HTTPS 通信を強制するセキュリティヘッダ                                       |
| **CSP**             | Content Security Policy。XSS 対策のセキュリティヘッダ。許可されたソースのみ読み込み可能にする                                |
| **CSPM**            | Cloud Security Posture Management。クラウド設定のセキュリティ状態を継続評価・可視化                                  |
| **RPO/RTO の使い分け**   | RPO は「データの新しさ」、RTO は「復旧の速さ」。両者を別々に決めることが重要                                                 |
| **Blue/Green デプロイ**  | 新旧 2 つの環境を並行稼働させ、瞬時に切替えるデプロイ手法。ダウンタイムゼロ                                                    |
| **Auto Scaling**    | 負荷に応じてサーバ台数を自動増減する仕組み。ピーク対応とコスト最適化を両立                                                       |
