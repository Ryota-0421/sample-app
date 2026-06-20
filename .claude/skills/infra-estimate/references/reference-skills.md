# 参照スキル（外部スキルの呼び出し方針）

> このファイルは `infra-estimate` スキルから参照されます。
> 設計時、プラットフォームごとに以下の専用スキルを `Skill` ツールで呼び出して**最新仕様を必ず参照する**。
> スキル呼び出しは「メモリ上の古い知識による誤設計」を防ぐためであり、**省略不可**。

## AWS（パターン A・B 用）

AWS 専用スキルはないため、**AWS Well-Architected Framework**（6 本柱）を WebFetch で参照する。
Well-Architected はクラウドアーキテクチャ設計のベストプラクティス集で、設計の意思決定の「根拠」となる：

| 観点（柱）          | 公式 URL                                                                              | 確認する論点                                          |
| --------------- | ----------------------------------------------------------------------------------- | ----------------------------------------------- |
| 運用上の優秀性         | https://docs.aws.amazon.com/wellarchitected/latest/operational-excellence-pillar/   | IaC（Terraform）、CI/CD（OIDC）、デプロイ自動化、ログ集約         |
| セキュリティ          | https://docs.aws.amazon.com/wellarchitected/latest/security-pillar/                 | IAM 最小権限、KMS 暗号化、WAF、Pre-signed URL、ネットワーク分離     |
| 信頼性             | https://docs.aws.amazon.com/wellarchitected/latest/reliability-pillar/              | Multi-AZ、バックアップ、リカバリ目標、Auto Scaling             |
| パフォーマンス効率       | https://docs.aws.amazon.com/wellarchitected/latest/performance-efficiency-pillar/   | Fargate サイズ、RDS サイズ、CDN（CloudFront）、キャッシュ       |
| コスト最適化          | https://docs.aws.amazon.com/wellarchitected/latest/cost-optimization-pillar/        | NAT Gateway／VPC Endpoint、STG 縮退、Savings Plan |
| サステナビリティ        | https://docs.aws.amazon.com/wellarchitected/latest/sustainability-pillar/           | リージョン選択、リソース最適化                                 |

> 設計判断（特に Multi-AZ／NAT Gateway／WAF 適用範囲）は、必ず該当の柱の指針を引用しつつ採否を書く。
> 例：「NAT Gateway は採用する。理由：Well-Architected セキュリティ柱の『プライベートサブネット推奨』と、人為的ミスによる公開リスク回避のため」

## Vercel（パターン C 用）

Skill ツールで以下を順次呼び出して最新仕様を確認する。
Vercel は仕様更新が早く、メモリ上の知識が古いことが多い（例：Edge Functions → Fluid Compute、Vercel Postgres 廃止 等）：

| スキル                          | 確認内容                                                | 何を確認するか・なぜ呼ぶか                                                 |
| ---------------------------- | --------------------------------------------------- | ----------------------------------------------------------- |
| `vercel:knowledge-update`    | 最新の Vercel プラットフォーム情報                                | セッション開始時に自動適用済み。古い知識を上書きする最重要スキル                            |
| `vercel:nextjs`              | Next.js App Router、SSR/RSC、Cache Components         | フロントエンド実行モデルの最新仕様                                            |
| `vercel:vercel-functions`    | Fluid Compute、タイムアウト 300s、Cron Jobs                 | サーバレス関数の仕様、バッチ実装可否                                           |
| `vercel:vercel-storage`      | Blob、Edge Config、Marketplace ストレージ                  | ストレージ選択肢の整理                                                  |
| `vercel:routing-middleware`  | セキュリティヘッダ配信                                          | CSP/HSTS 設定の実装方法                                             |
| `vercel:env-vars`            | 環境変数の運用ルール、ローテーション                                   | シークレット管理ルール                                                  |
| `vercel:marketplace`         | Supabase 等の統合プロビジョニング、課金一元化                          | 顧客請求の一元化可否                                                  |
| `vercel:ai-gateway`          | 将来の AI 統合（マルチプロバイダ）                                  | Phase 2 設計の参考                                                |
| `vercel:deployments-cicd`    | Git Integration、Preview Deployment、Rolling Releases | デプロイ戦略・カナリアリリースの可否                                          |

## Supabase（パターン C 用）

| スキル          | 確認内容                                                                   | なぜ呼ぶか                                  |
| ------------ | ---------------------------------------------------------------------- | -------------------------------------- |
| `supabase`   | Database / Auth / Storage / Edge Functions / Realtime / Cron / Queues、RLS、Pro プラン仕様 | Pro プランの必須要件（バックアップ等）、RLS による認可設計、最新料金 |

## スキル呼び出しの優先順位

1. **Vercel/Supabase スキルを先に呼び出す**：マネージド側の現行仕様を確定させてから AWS 側に「同等機能を実装する」設計に落とす方が、機能の取りこぼしが減る
2. **AWS Well-Architected は柱ごとに必要なときだけ WebFetch**：6 本柱を一度に取り込まず、設計判断のタイミングで参照（コンテキスト節約）
3. **メモリ的知識は最終手段**：必ず公式・最新スキルを優先する

## メール送信・エラー監視等の補助サービス

3 パターン共通で外部 SaaS を採用する場合、以下の公式 Pricing を WebFetch で確認する：

| サービス       | 公式 URL                          | 用途                |
| ---------- | ------------------------------- | ----------------- |
| Resend     | https://resend.com/pricing      | メール送信（C メインだが A/B でも採用可） |
| Sentry     | https://sentry.io/pricing/      | エラー監視（全パターン共通）    |
| CloudFlare | https://www.cloudflare.com/plans/ | DNS／追加 WAF（顧客保有が多い） |
