---
name: refactor-from-analysis
description: >-
  Knip・jscpd の実行結果を解釈し、未使用コードの削除・重複の共通化・小さなヘルパー抽出まで実装する。
  「jscpd 結果でリファクタ」「knip 直して」「静的解析から直して」「重複を減らして実装まで」
  の依頼に使う。ツールの実行手順は cleanup-unused スキルと併用。
---

# 静的解析結果に基づくリファクタスキル

[Knip](https://knip.dev)（未使用ファイル・依存）と [jscpd](https://github.com/kucherenko/jscpd)（重複コード）の出力を材料に、**安全な範囲から**リファクタを実装する。

## いつ使うか

- 「Knip / jscpd を回した結果を元にコードを直して」
- 「重複を共通化して」「未使用は削除して」
- 「解析ツールの指摘を潰したい」

## 事前準備（ツール実行）

1. リポジトリルートで `bun run knip` と `bun run jscpd` を実行する（設定は `knip.json` / `.jscpd.json`）。
2. 手順の詳細・テンプレ報告は `.claude/skills/cleanup-unused/SKILL.md` の §0.5（Knip）・§0.6（jscpd）を参照。
3. **React 起因の問題まで踏み込む場合は `react-doctor` も併走** させる。実行・優先度分類は `.claude/skills/react-doctor/SKILL.md` に委譲し、本スキルは P0/P1 を実装入力として受け取る。

## 優先度（実装の進め方）

1. **react-doctor: P0**（あれば最優先）— Rules of Hooks 違反 / `effect-needs-cleanup` の本物のリーク / `no-nested-component-definition` 等、ランタイム破壊系を最初に潰す。
2. **Knip: Unused files** — 動的参照・将来用でないか確認のうえ削除、またはルーター／エントリに接続。
3. **Knip: Unused dependencies** — grep で本当に未使用か確認。テンプレ用なら `knip.json` の `ignoreDependencies` を検討。不要なら `package.json` から削除（`ai` / `@ai-sdk/openai` は `src/app/api/ai-chat` 等で使われていることがあるので注意）。
4. **react-doctor: P1** — `nextjs-no-redirect-in-try-catch` / `no-uncontrolled-input` / `no-fetch-in-effect` など、共通ヘルパー化で一括解消できるものを優先。
5. **jscpd: 同一ファイル内の重複** — 関数化・定数化でまとめやすい。
6. **jscpd: 近いパスの重複**（例: 2 つの dev ルーター、user/admin で対になる UI）— 共通ヘルパー・レイアウトコンポーネントを `server/lib/` や `src/components/` / ルート直下 `_components` に切り出す。
7. **大きな重複**（巨大コンポーネント同士）— 一度に全部やらず、ユーザーに範囲確認してから段階的に。
8. **react-doctor: P2/P3** — `prefer-dynamic-import`・微細最適化系は CLAUDE.md の「可読性・保守性優先」方針に照らして skip 可否を判断。

## このリポジトリで既に使っているパターン（参考）

| 状況 | 例 |
|------|-----|
| 複数ページで同じレイアウト | `src/app/(public)/_components/AuthFormShell.tsx` |
| tRPC の `try/catch` で `TRPCError` を組み立てる繰り返し | `server/lib/trpcInternalError.ts` の `trpcInternalError()` |
| Prisma の `where` でタイトル・本文検索の `OR` が繰り返し | `server/repository/post.ts` の `postWhereSearchFragment()` |
| 一覧 API のページング・検索オプション組み立て | `server/router/post.ts` の `pagedPostListOptionsForRepository` 等 |
| メール送信の二重モジュール | 送信は `~/lib/resend` に統一（`docs/development/email-guide.md`） |
| Supabase `auth.ts` / `auth-browser.ts` の重複 | `lib/supabase/mapSupabaseUser.ts`（`supabaseUserToAuthUser`・サインイン/サインアップ結果） |
| サイドバーのリンク定義の二重 | `src/app/admin/sidebarNav.ts` をサーバー `Sidebar` / クライアント `SidebarContent` で共有 |

## エージェントのチェックリスト

- [ ] 削除・共通化の前に **誤検知**（動的 import、文字列ルート、ミドルウェア専用）を `cleanup-unused` の注意事項と照合。
- [ ] 変更後に **触ったファイル** へ `bunx biome check --write`（必要な範囲）。
- [ ] ドキュメントやスキルが **削除したパス** を参照していれば更新する。
- [ ] リポジトリ全体の `typecheck` が既知で落ちている場合は、**変更ファイル**の整合性を明示する。

## 関連スキル

- `.claude/skills/cleanup-unused/SKILL.md` — Knip / jscpd の実行と探索フロー
- `.claude/skills/react-doctor/SKILL.md` — React 固有の問題（Hooks 違反・effect cleanup・hydration 等）の検出と優先度分類
- `.claude/skills/check-code/SKILL.md` — ルールに沿ったレビューが主目的のとき
