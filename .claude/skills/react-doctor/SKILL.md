---
name: react-doctor
description: react-doctor を実行し、結果を精査して P0〜P3 の優先度付き修正プランを提案するスキル。実行・error の false-positive 判定・PR 分割提案までを担当し、修正は別指示で実施。機能追加後・バグ修正後・コード品質改善時に使用。
version: "2.0.0"
---

# React Doctor — 実行・整理・優先度提案

react-doctor を実行し、出力を構造的に精査して **P0〜P3 の優先度付き修正プラン** を返す。修正は提案までに留め、着手は別指示で行う。

## フロー

### 1. 実行

`npx -y react-doctor@latest . --verbose --diff` を試す。

権限ポリシーで拒否された場合は **npx キャッシュから直接起動** にフォールバックする:

```bash
# キャッシュ位置を確認
find ~/.npm/_npx -name "react-doctor" -type d 2>/dev/null | head -1

# 見つかった bin を node で起動して全ログを保存
node ~/.npm/_npx/<HASH>/node_modules/react-doctor/bin/react-doctor.js . --verbose --diff > /tmp/react-doctor-full.log 2>&1
```

キャッシュも無ければユーザーに `npx -y react-doctor@latest` の権限を Bash 設定で許可するよう依頼する。

ログは必ず `/tmp/react-doctor-full.log` に保存する（後段で `Read` する）。

### 2. 集計

ルール一覧と件数を抽出:

```bash
grep -nE "^  (✗|⚠) " /tmp/react-doctor-full.log
```

出力ヘッダで以下を確認:
- スキャンモード（フルスキャンへフォールバックしているか）
- 検出フレームワーク / React バージョン / ファイル数
- 各サブプロジェクト（sandbox 等）のスコア

**未コミット変更なしのときは `--diff` がフルスキャンへフォールバック** する。その場合は「リグレッション検査ではなく **ベースライン取得** である」と冒頭で明示する。

### 3. 精査（重要 — ここを飛ばさない）

**すべての error (✗) について実コードを `Read` で確認**し、以下を判定する:

- 本物のランタイムリスクか
- `biome-ignore` / `eslint-disable` で意図的に許可されているか
- 既に別の防御（CSRF ヘッダ等）でカバーされているか
- 早期 return が Hook 群の前にあるか後ろにあるか
- Hook が `.map()` / 条件分岐 / try-catch の中で呼ばれていないか

高頻度 warning（件数 10 件以上）からは **代表ファイルを 1-2 件 Read** して影響度を見極める。特に確認すべきもの:

- `nextjs-no-redirect-in-try-catch` — 共通ヘルパー由来で 1 修正が複数件をまとめて解消する可能性
- `effect-needs-cleanup` — cleanup が返り値として **即時呼び出し** されていないか（`return removeEventListener(...)` は罠）
- `no-uncontrolled-input` — `value` 渡しで `onChange` 無し（黙って入力が無効化される）
- `rules-of-hooks` 早期 return パターン — SSR/CSR 差で Hook 数不一致

### 4. 優先度分類

| 優先度 | 基準 | 例 |
|---|---|---|
| **P0** | React がクラッシュする / データ破壊 / セキュリティ侵害 | `rules-of-hooks`（特に `.map()` / 条件呼び出し）、`effect-needs-cleanup` で本物のリーク、`no-nested-component-definition`、未防御の CSRF |
| **P1** | 本物のバグ・UX劣化（クラッシュはしないが機能不全） | `nextjs-no-redirect-in-try-catch`、`nextjs-no-use-search-params-without-suspense`（CSR フォールバック）、`no-uncontrolled-input`、`rendering-hydration-mismatch-time`、`no-fetch-in-effect` |
| **P2** | クリーンアップ・バンドル削減 | `knip/*`（types/files/exports）、`prefer-dynamic-import`（Monaco 等の重量ライブラリ）、`react-compiler-destructure-method`、`no-array-index-as-key` |
| **P3** | 微細最適化・スタイル | `js-combine-iterations`、`js-batch-dom-css`、`async-await-in-loop`、`no-transition-all`、`no-tiny-text`、`no-side-tab-border` |
| **意図的・対応不要** | `biome-ignore` 等で明示的に許可されているもの | `no-eval`（サンドボックス）、`no-danger`（GTM）など。**列挙はするが「対応不要」と明記** |

CLAUDE.md の方針 *「パフォーマンスよりも可読性・保守性を優先」* に該当する微細最適化（P3）は「**意図的に skip** してよい」と提案する。

### 5. PR 分割提案

修正は **PR 単位で分割** する形で提案する。1 PR = 1 関心 = レビュー可能サイズ。

例（実際の構成は精査結果に応じて調整）:

1. **PR #1 (P0 中核)**: クラッシュ直結の Hook 違反のみ（最少ファイル数）
2. **PR #2 (P0 リーク系)**: `effect-needs-cleanup` + `no-nested-component-definition`
3. **PR #3 (P0 残り)**: 早期 return パターンの一斉修正
4. **PR #4 (P1 共通ヘルパー)**: 1 ファイル修正で複数件解消できるもの優先
5. **P2 以降は別トラック**: knip 系は誤検出リスクがあるので**ディレクトリ単位で段階削除**、`bunx knip --fix` は避ける

### 6. 報告

ユーザー向け出力フォーマット:

```
## 全体像
Score X/100、Errors N件（M ルール）、Warnings K件（L ルール）。
（リグレッション検査かベースラインかを明示）

## P0: 即修正
表形式で「場所 / 問題 / 影響」を列挙。実コード確認済みのもののみ。

## P1: 今週中
表形式で「ルール / 件数 / 何が起きるか / 代表ファイル」。

## P2: クリーンアップ
件数の多い knip 系・dynamic-import 等を表で。

## P3: 微細最適化
ルール名のみ列挙。「可読性優先方針なら skip 可」と明記。

## false-positive / 意図的
biome-ignore 等で対応不要なものを明示。

## おすすめの進め方
PR #1〜#N の順序提案。最後に「どこから着手しますか？」で締める。
```

末尾は必ず **ユーザーに着手 PR を選ばせる** 質問で終わる。**勝手に修正に着手しない**。

## 補足: スコアリグレッション検査として使うとき

ブランチに未コミット変更がある状態で `--diff` が機能する場合は、上記のフロー 3〜5 をスキップし、

- 変更ファイルで新規発生した issue のみ列挙
- スコアが下がっていれば回帰原因を特定し、修正提案

の簡略版で報告する。

## フラグ参照

| フラグ        | 用途                                       |
| ----------- | --------------------------------------------- |
| `.`         | カレントディレクトリをスキャン                        |
| `--verbose` | 影響ファイル / 行番号をルール毎に表示 |
| `--diff`    | ベースブランチ比較で変更ファイルのみスキャン        |
| `--score`   | スコア数値のみ出力                          |
