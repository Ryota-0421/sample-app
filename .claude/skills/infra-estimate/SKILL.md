---
name: infra-estimate
description: 業務フロー・機能仕様・非機能要件・アクター一覧から、AWS（最小構成／万全構成）とVercel+Supabase+Resendの3パターンインフラ構成・月額見積もり書（aws-resources-YYYY-MM-DD.md）を作成します。AWS Well-Architected Framework に従い、Vercel/Supabase は専用スキルを参照して最新仕様で設計します。IPA「非機能要求グレード」の6大項目に準拠した顧客ヒアリング項目リストを生成し、用語解説と理由付きで顧客説明できる形にまとめます。「インフラ見積もりを作りたい」「インフラ構成案を出したい」「AWSとVercelで比較したい」「3パターン比較したい」といった依頼で起動します。
---

# インフラ見積もりスキル（3 パターン比較版）

業務フロー・機能仕様・非機能要件・アクター一覧を横断的に読み込み、
**AWS 最小構成（A）／AWS 万全構成（B）／Vercel + Supabase + Resend（C）** の 3 パターンを比較した
インフラ構成書・月額見積もりを作成するスキルです。

**設計方針：**
- AWS は **AWS Well-Architected Framework**（6 本柱）に準拠
- Vercel/Supabase は専用スキル（`vercel:*` / `supabase`）で最新仕様を参照
- 顧客ヒアリングは **IPA「非機能要求グレード」** の 6 大項目に準拠した質問リストを生成
- 用語・サービス・理由は教育的に解説し、提案フェーズで顧客説明にそのまま使える形で出力する

## 目次

1. [いつ使用するか](#いつ使用するか)
2. [出力物](#出力物)
3. [参照ファイル一覧](#参照ファイル一覧必読)
4. [入力ソース](#入力ソース事前読み込み)
5. [処理フロー](#処理フロー)
6. [実行手順](#実行手順)
7. [注意事項・運用ルール](#注意事項運用ルール)
8. [参考リンク](#参考リンク)

---

## いつ使用するか

- 「インフラ見積もりを作りたい」「インフラ構成案を出したい」
- 「AWS と Vercel/Supabase でどちらが安いか比較したい」
- 「3 パターン比較したい」「最小／万全／マネージドで出して」
- 「提案フェーズで構成と費用を顧客に提示したい」
- 「Well-Architected で設計してほしい」
- 「非機能要件の顧客ヒアリング項目を作りたい」

## 出力物

```
docs/design/infra/<案件番号>_infra-estimate/
├── aws-resources-YYYY-MM-DD.md          # 3 パターン比較見積もり書（YYYY-MM-DD は実行日）
├── appendix-YYYY-MM-DD.md              # 付録（付録 A: リソース対応表、付録 B: 用語集）
└── 顧客確認項目-YYYY-MM-DD.md           # 情報不足項目がある場合のみ生成
```

> 過去版を残したい場合、同フォルダに既存ファイルがあれば日付サフィックスでバージョン管理する。

---

## 参照ファイル一覧（必読）

スキル本体は処理フローのみを記述し、詳細はすべて references/ 配下に分離している。
**実行時は必ず該当の references/*.md を読み込むこと**：

| 参照ファイル                                       | 用途                                                                         | いつ読むか                     |
| -------------------------------------------- | -------------------------------------------------------------------------- | ------------------------- |
| `references/glossary.md`                     | 用語集（AWS／Vercel／Supabase／インフラ全般、平易な日本語解説）                                   | 用語が登場するたび、`appendix-YYYY-MM-DD.md` 付録 B 転記時 |
| `references/customer-hearing-checklist.md`   | 顧客確認項目（IPA 6 大項目・全 50 項目・確認内容/理由/影響/質問例付き）                                  | Step 2 情報充足チェック、Step 3 リスト生成 |
| `references/reference-skills.md`             | 外部スキル呼び出し方針（AWS Well-Architected 6 本柱、Vercel スキル一覧、Supabase スキル、優先順位） | Step 5 外部スキル呼び出し、Step 7 各設計判断時 |
| `references/design-decisions.md`             | 設計判断のチェックポイント（NAT GW／RDS／Multi-AZ／WAF／バッチ等の採否、落とし穴）                          | Step 7 パターン詳細組み立て         |
| `references/output-template.md`              | 出力テンプレート（章立て・記法ルール・各セクションで書くべき内容）                                          | Step 11 ファイル出力            |
| `references/validation-checklist.md`         | 検証チェックリスト（A〜I の最終確認項目）                                                       | Step 11 出力前               |

## 入力ソース（事前読み込み）

実行前に以下を読み込む。**ファイル名は固定ではなく、フォルダ内の該当ドキュメントを使用する**。

| ファイル                      | 用途                                       |
| ------------------------- | ---------------------------------------- |
| `work-flow.md`            | 業務フロー（負荷想定・連携先・ピーク時間帯の把握）              |
| `functions.md`            | 機能一覧（バッチ・連携・PDF 生成等の有無で構成要素を判断）          |
| `non-functions.md`        | 非機能要件（可用性・性能・データ量・海外利用・データ保管期間 等）       |
| `actor.md`                | アクター一覧（管理者／一般／海外利用者の数と権限）                 |
| 過去の `aws-resources*.md`   | 過去構成・社内レビュー反映ポイント（あれば差分根拠に使用）              |
| 過去の議事録 `*議事録*.md`         | 方針判断の根拠（あれば参照）                            |

入力フォルダの場所は `docs/design/infra/<案件番号>_infra-estimate/` を既定とし、見つからない場合はユーザーに確認する。

---

## 処理フロー

```
[Step 1: 入力読み込み]
   ↓
[Step 2: 情報充足チェック ← references/customer-hearing-checklist.md と突き合わせ]
   ↓
[Step 3: 不足項目があれば 顧客確認項目-YYYY-MM-DD.md を生成 & 暫定値で続行]
   ↓
[Step 4: 要件整理（IPA 6 大項目別）]
   ↓
[Step 5: 外部スキル呼び出し ← references/reference-skills.md の方針に従う]
   ↓
[Step 6: 確定方針サマリの作成（理由付き）]
   ↓
[Step 7: パターン A／B／C 構成詳細 ← references/design-decisions.md 参照、用語は references/glossary.md 参照]
   ↓
[Step 8: コスト試算（USD/月、円換算 150 円/$）]
   ↓
[Step 9: 比較表・推奨フェーズマッピング]
   ↓
[Step 10: 残タスク・次のステップ]
   ↓
[Step 11: 検証 ← references/validation-checklist.md & ファイル出力 ← references/output-template.md に従う]
```

## 実行手順

### Step 1: 入力読み込み

1. 案件フォルダ（`docs/design/infra/<案件番号>_infra-estimate/`）を確認
2. 業務フロー／機能／非機能／アクターを並列読み込み
3. 既存 `aws-resources*.md` があれば参照（過去レビュー反映ポイントを継承するため）
4. 議事録があれば方針判断の根拠として参照

> 不足ファイルがあればユーザーに確認する。**勝手にダミー値で進めない**。

### Step 2: 情報充足チェック（IPA 6 大項目）

`references/customer-hearing-checklist.md` を読み込み、A.1〜F.10 の各項目について、入力資料から読み取れるかを確認する。

判定基準：
- **読み取れる**：そのまま採用
- **推定可能**（要件定義から類推できる）：推定値を採用しつつ、確認項目リストに「再確認」として残す
- **読み取れない**：必ず確認項目リストに追加し、暫定値を明示

### Step 3: 確認項目リストの生成（不足があれば）

不足項目があった場合：

1. `顧客確認項目-YYYY-MM-DD.md` を新規作成
   - **テンプレートは `references/customer-hearing-checklist.md` 末尾の出力テンプレートに従う**
   - IPA 6 大項目（A〜F）の構造を維持
2. 各項目には **確認内容・なぜ必要か・設計への影響・質問例** を必ず記載（リファレンスからコピー可）
3. 暫定値とその根拠を併記する
4. `aws-resources-YYYY-MM-DD.md` の `§6 残タスク・次のステップ` に未確定事項として転記
5. 本文中の該当箇所には `[要確認: A.1]` のような参照タグを入れる

### Step 4: 要件整理

IPA 6 大項目をベースに、設計判断に直結する形で表に整理する：

| 観点         | 抽出する情報                                | 参照する確認項目  |
| ---------- | ------------------------------------- | --------- |
| 可用性        | 24/7 / 業務時間、RTO/RPO、Multi-AZ 要否         | A.1〜A.7   |
| 性能・拡張性     | 利用者数、同時接続、応答時間 SLA、ピーク変動                | B.1〜B.7   |
| 運用・保守性     | 監視、通知、リリース承認、ログ保持、サポート体制                | C.1〜C.8   |
| 移行性        | 既存システム、移行データ、並行稼働                       | D.1〜D.5   |
| セキュリティ     | 認証方式、MFA 範囲、暗号化、監査、規制要件                  | E.1〜E.13  |
| システム環境     | 国内／海外、ドメイン、外部連携、予算、AWS 契約形態              | F.1〜F.10  |

### Step 5: 外部スキルの呼び出し

`references/reference-skills.md` の方針に従って、Vercel/Supabase スキルと AWS Well-Architected を参照する。

要点：
1. **Vercel/Supabase スキルを先に**呼び出し、マネージド側の現行仕様を確定
2. **AWS Well-Architected は柱ごとに必要なときだけ** WebFetch（コンテキスト節約）
3. **メモリ的知識は最終手段**

### Step 6: 確定方針サマリの作成

主要項目を表で固める（過去レビュー反映ポイントを継承）。
各方針に **「なぜそうするか」**（IPA 要件・Well-Architected の柱・Vercel/Supabase 仕様のいずれか）を必ず添える。

12〜15 項目の主要論点（認証基盤、アプリ実行環境、DB 可用性、ドメイン管理、AI 機能、WAF 範囲、STG 稼働、2 段階認証、データ保管、監査ログ、DB ユーザ分離、エラー監視 等）について決定事項を表化する。

**未確定事項は §6「残タスク・次のステップ」の残タスク欄に集約する**。

### Step 7: パターン A／B／C 詳細

各パターンの構成詳細は `references/output-template.md` の §2「3 パターン詳細」テンプレートに従う。

- **設計判断**：`references/design-decisions.md` を参照し、NAT Gateway／RDS スペック／Multi-AZ／WAF 範囲／バッチ実装等の採否を決める
- **用語解説**：各サービス初出時に `references/glossary.md` から引用する（`appendix-YYYY-MM-DD.md` 付録 B にも転記）

### Step 8: コスト試算

金額表記ルールは `references/output-template.md` の「記法ルール」に従う。各コスト項目に **「なぜこの金額か」** を添えること。

#### 試算ソース

- AWS：[AWS Pricing Calculator](https://calculator.aws/)（WebFetch で最新単価確認可）
- Vercel：[Pricing](https://vercel.com/pricing)
- Supabase：[Pricing](https://supabase.com/pricing)
- Resend：[Pricing](https://resend.com/pricing)
- Sentry：[Pricing](https://sentry.io/pricing/)

### Step 9: 比較・評価軸マトリクス

`references/output-template.md` の §3 テンプレートに従い、評価軸マトリクス・比較表・推奨フェーズマッピングを作成する。

### Step 10: 残タスク・次のステップ

残タスク（採用パターン確定・顧客ヒアリング未確定事項・社内タスク）と次のステップ（IaC スケルトン作成・コスト精緻化等）を `§6 残タスク・次のステップ` にまとめて記載する。

### Step 11: 検証 & 出力

1. **検証**：`references/validation-checklist.md` の A〜I の全項目を確認
2. **出力**：`references/output-template.md` の章立て・記法ルールに従って生成

```
docs/design/infra/<案件番号>_infra-estimate/aws-resources-<YYYY-MM-DD>.md
docs/design/infra/<案件番号>_infra-estimate/appendix-<YYYY-MM-DD>.md
docs/design/infra/<案件番号>_infra-estimate/顧客確認項目-<YYYY-MM-DD>.md  ← 不足項目がある場合のみ
```

ファイル先頭の更新日は **実行日（YYYY-MM-DD）**。
旧版が既にある場合は上書きせず、新規日付ファイルとして共存させる。

---

## 注意事項・運用ルール

### 必ず守ること

- **`references/` を必ず参照**：用語集・確認項目・参照スキル・設計判断・出力テンプレ・検証チェックは references/ 配下にあり、コピーせず引用する
- **入力資料を必ず読む**：勝手に推測しない。不足があれば顧客への確認項目リストに記載
- **情報不足を「決定済み」にしない**：暫定値であることを明示し、確認後に再算出する旨を記載
- **IPA 6 大項目を網羅**：A〜F のいずれかが完全に抜けることがないようにする
- **教育的な説明を添える**：主要サービス・用語は初出時に解説、専門用語の連発を避ける
- **理由を明示**：方針決定、コスト項目、各種採否の判断に「なぜそうするか」を必ず併記
- **金額は最新単価で**：可能なら AWS Pricing Calculator／Vercel・Supabase 公式 Pricing を WebFetch で参照
- **Well-Architected 引用**：「なぜこの構成を選んだか」の根拠として 6 本柱を引用
- **過去版を上書きしない**：日付付きで新規ファイルを作成し、過去版（v0/v1 等）は残す
- **顧客確認項目リストを必ず併走**：不足があれば `顧客確認項目-YYYY-MM-DD.md` を同時に生成する

### 避けるべきこと

- AWS Well-Architected を参照せずに「なんとなくの AWS 構成」を出す
- Vercel / Supabase の旧仕様（Vercel Postgres / Edge Functions 推奨 等）で書く ← `vercel:knowledge-update` の上書きを尊重
- 顧客ヒアリング未確定事項を「決定済み」かのように書く
- 専門用語を解説なしで連発する（提案フェーズでは非エンジニアも読む前提で書く）
- 「なぜ」を欠いた構成提示（顧客は理由が分からないと判断できない）
- 金額の表記揺れ（`~$NNN` と `$NNN~` の混在）
- 設計図の二度作成（構成図は Terraform スケルトン側に寄せる方針）
- references/ の内容を SKILL.md に重複記載する（一元管理のため）

---

## 参考リンク

- IPA 非機能要求グレード：https://www.ipa.go.jp/sec/softwareengineering/std/ent03-b.html
- AWS Well-Architected Framework：https://aws.amazon.com/architecture/well-architected/
- Vercel Pricing：https://vercel.com/pricing
- Supabase Pricing：https://supabase.com/pricing
