---
name: check-security
description: サーバーサイド・フロントエンド・キャッシュのセキュリティチェックを実行し、レポートを生成します。「セキュリティチェックをしたい」「脆弱性を確認したい」「キャッシュのセキュリティをチェックしたい」といったセキュリティ検証に最適です。
---

# セキュリティチェックスキル

このスキルは、サーバーサイド、フロントエンド、Next.js キャッシュの実装コードに対してセキュリティチェックを実行し、`docs/review/security.md` にレポートを作成します。
指定がなければコードベース全体をチェックしてください。

## いつ使用するか

- 「セキュリティチェックをしたい」
- 「セキュリティレビューをしたい」
- 「脆弱性を確認したい」
- 「セキュリティレポートを作成して」
- 「キャッシュのセキュリティをチェックしたい」
- 「ISR ページで認証データが漏洩していないか確認したい」

## 事前読み込みファイル

実行前に以下を確認してください：
- `server/` 配下のサーバーサイド実装
- `src/` 配下のフロントエンド実装
- `src/serverActions/` 配下の Server Actions
- `src/app/api/**/route.ts` の Route Handler
- `next.config.mjs`、`util/env.ts`、`.gitignore`、`.env*`
- `lib/{auth,supabase,cookie}/**`

## 実行ステップ

### 1. 実装コードを読み込む
複数のサブエージェントを並列させて、以下を独立に調査します：
- (a) tRPC router 認可監査（`server/router/**`）
- (b) Server Actions / Route Handler 認可監査（`src/serverActions/**`、`src/app/api/**/route.ts`）
- (c) Next.js キャッシュセキュリティ監査（`src/app/**/*.tsx`）
- (d) Cookie / CSP / CORS / 環境変数 / シークレット監査

### 2. セキュリティレポート兼TODOリストを作成する
`docs/review/security.md` を**「対応TODOリスト」形式**で作成・更新します。
単なる発見リストではなく、各項目が **そのまま着手できるアクションアイテム** になっていること。

#### レポートの必須構成

1. **サマリ表**: 区分（🔴極大 / 🟠大 / 🟡中 / 🟢小）ごとの件数と合計工数目安
2. **優先度別セクション** (🔴 P0 即時 / 🟠 P1 短期 / 🟡 P2 中期 / 🟢 P3 任意)
3. **各TODO項目には以下を必ず含める**:
   - `[ ]` チェックボックス + 連番 + タイトル
   - **ファイル**: `path/to/file.ts:line-line`
   - **カテゴリ**: 認可 / Server Actions / IDOR / CSRF / シークレット など
   - **重さ**: S（〜30分）/ M（〜半日）/ L（半日〜1日）
   - **リスク**: ⭐1〜5 + 一文の影響説明（誰がどう悪用できて何が起きるか）
   - **依存**: 前提タスク・必要なステークホルダー調整
   - **対応方針**: 具体的な diff / コード例
   - **検証**: 修正完了の確認手順を箇条書き（typecheck・テスト・手動確認・curl など）
4. **キャッシュセキュリティ監査結果表**（CACHE-001〜005 ごとの結果）
5. **その他確認済み（問題なし）** セクション
6. **全体ロードマップ**（Day1 / Week1 / Month1 のスケジュール）
7. **残存リスク**: 今回の対応では潰せないリスク（受容 or 別計画）
   - 各項目に「内容 / 残る理由 / 暫定の緩和策 / 再評価タイミング」
   - 例: 古い依存パッケージの脆弱性は `deps-update` skill で別管理 / Supabase RLS 全テーブル監査は別プロジェクト
8. **残調査タスク**: 今回の監査で確信度が足りず判断保留したもの・スコープ外で追って確認が必要なもの
   - 各項目に「対象 / 不明点 / 確認手段（grep / 実装読み込み / 担当者ヒアリング） / 期限」
   - 例: Supabase RLS ポリシーの妥当性、Stripe webhook の署名検証、native アプリの secure-store 利用、CDN キャッシュキー設計
9. **実施後の総括チェック**（全項目チェックボックス）
10. **確認したファイル一覧**

#### 残存リスク・残調査タスクの書き方
発見済み脆弱性の TODO 化だけでは不十分。**「今回見ていない」「見たが判断保留」「対応はするが完全には消えない」**領域を必ず明示する。
- 残存リスク = ユーザーが受容する／別 skill で扱う 既知のリスク
- 残調査タスク = 次回監査・追加調査で潰すべき宿題
- どちらも空でも構わないが、その場合は「該当なし（理由）」と明記する。「思いつかなかった」で省略しない

#### 確信度
- 確信度 8 以上のもののみ報告（理論的な指摘・スタイル指摘は除外）
- DoS、レート制限、ログのユーザー入力サニタイズ、古い依存パッケージは除外

#### ロードマップの書き方例
```
Day 1   : #1, #2, #3                       （極大IDORと権限昇格を即潰す）
Week 1  : #4 → #5,#6,#7,#8 → #9 → #10 → #11  （dev除外で複数まとめて緩和、鍵差替）
Month 1 : #12, #13, #14, #15, #16          （多重防御の整備）
```

## セキュリティチェック項目

### 認証
- トークン管理: JWT やセッションは `httpOnly` かつ `Secure` な Cookie で扱う
- Cookie 属性: `SameSite=Strict` または `Lax`、`secure: !isLocal`
- セッションフィクセーション: 外部から `access_token` を受け取って Cookie 化するエンドポイント（例: `set-session`）には Origin/Referer 検証または専用ヘッダ要求を必須化

### 認可（最重要）

**procedure の選択ルール:**
- 公開データのみ → `publicProcedure`
- 認証必須 → `userProcedure`
- 管理者のみ → `adminProcedure`
- **dev 配下の機能（メール送信、Storage、Chat、Realtime、Image など）も本番ルーターに乗っている場合は同じ基準で procedure を選ぶ。`publicProcedure` のままで本番デプロイしない**

**所有者チェック (IDOR 対策):**
- `update` / `delete` / `getByUserId` 系 mutation・query で `input.id` / `input.userId` をそのまま Repository に渡していないか
- 所有者は **Router 層で `ctx.userId === input.id` を検証**、または **Repository 層で `where: { id, userId: ctx.userId }` を強制**
- `id` を input から外して常に `ctx.userId` を使う設計が最も安全

**Server Actions の権限昇格対策:**
- Server Action は実質的な公開 RPC エンドポイント。フォームから渡される値（特に `role`、`isAdmin`、`status` 等の権限フィールド）を信用しない
- サーバー側で危険フィールドを必ず上書き（例: `role: 'USER'` 強制）

**Prisma での認可:**
- `findMany` / `findUnique` / `update` / `delete` で `where` 句に所有者条件を必ず含める
- `select` で機微情報（password ハッシュ、認証トークン等）を露出させない

### データベース
- SQL Injection: `$queryRaw` / `$executeRaw` で文字列補間禁止。`$queryRawUnsafe` は `isLocal` ガード必須
- Prisma Schema でのバリデーション
- データフィルタリング: `select` / `where` を活用し、不要フィールドを返さない

### API（tRPC / Route Handler）

**入力バリデーション:**
- tRPC は `.input(zodSchema)` 必須
- Route Handler は zod / valibot で検証

**コスト枯渇エンドポイント:**
- 外部API（OpenAI、Resend、Ably、Supabase Storage、Vercel Blob 等）を叩くエンドポイントは認証必須
- 認証なし `publicProcedure` で外部API呼び出しがあったら**認証コスト枯渇脆弱性**として報告

**Cron エンドポイント:**
- `src/app/api/cron/**` は `Authorization: Bearer ${CRON_SECRET}` を必須化

**CORS:**
- `Access-Control-Allow-Origin` は単一文字列固定でなく、許可 origin ホワイトリストとリクエストの `Origin` ヘッダ突合せ
- `Access-Control-Allow-Credentials: true` と `*` の併用は禁止

### XSS 対策
- `dangerouslySetInnerHTML` は原則禁止。使う場合は静的文字列のみで、ユーザー入力混入禁止
- CSP: `next.config.mjs` で設定。`script-src` の `'unsafe-inline'` は nonce 化を検討
- `eval` / `new Function` 禁止

### セキュリティヘッダ（`next.config.mjs`）

| ヘッダ | 推奨値 |
|----|----|
| `Strict-Transport-Security` | `max-age=63072000; includeSubDomains; preload` |
| `X-Frame-Options` | `DENY` |
| `X-Content-Type-Options` | `nosniff` |
| `Referrer-Policy` | `strict-origin-when-cross-origin` |
| `X-XSS-Protection` | 設定しない（旧式・無効） |

### CSRF
- Cookie の `SameSite=Strict`/`Lax` を確認
- 状態変更エンドポイント（POST / PUT / DELETE）に Origin / Referer 検証
- 特に外部から JWT を受け取る `set-session` 系は CSRF 必須対策

### シークレット管理
- `.gitignore` に `.env`、`.env*.local` が含まれているか
- `git ls-files` で env ファイルがトラックされていないか
- ハードコードされた API キー / デモキー / トークンがないか（`Grep` で `Bearer `、`sk-`、`API_KEY:`、Ably/OpenAI/Resend のキー prefix を検索）
- 過去コミットに env が含まれた履歴があれば**鍵ローテーション必須**として報告
- `NEXT_PUBLIC_*` でないシークレットを `'use client'` ファイルから参照していないか

### キャッシュセキュリティ（Next.js App Router）

Next.js App Router の ISR/SSG と認証の組み合わせによるデータ漏洩リスクを検出します。

| ルールID | リスクレベル | パターン | 影響 |
|----|----|----|----|
| CACHE-001 | 極大 | `revalidate` + `checkAuth()` / `getCurrentUser()` | 認証状態のレスポンスが全ユーザーに配信 |
| CACHE-002 | 極大 | `generateStaticParams` + 認証データ | ビルド時の認証状態が永続化 |
| CACHE-003 | 大 | `(user)/*` `(admin)/*` で `force-dynamic` 未明示 | ユーザー固有データの漏洩リスク |
| CACHE-004 | 大 | Server Component で `userProcedure`/`adminProcedure` を呼びキャッシュ設定なし | 認証必須APIデータの漏洩 |
| CACHE-005 | 中 | `fetch` + 認証ヘッダ + `cache: 'no-store'` 未指定 | 認証データのキャッシュ |

#### チェック手順
```bash
# revalidate / generateStaticParams / dynamic / checkAuth の存在を網羅検索
grep -r "export const revalidate" src/app --include="*.tsx"
grep -r "generateStaticParams" src/app --include="*.tsx"
grep -r "export const dynamic" src/app --include="*.tsx"
grep -r "checkAuth\|getCurrentUser" src/app --include="*.tsx"

# 認証ページ配下で force-dynamic が無いものを抽出
# (user)/ (admin)/ の page.tsx と dynamic 設定を突合
```

#### 修正方法
- 認証依存ページ: `export const dynamic = 'force-dynamic'` を **page.tsx ごとに明示**（layout 経由の cookies() 依存に頼らない）
- ISR + 認証分岐: 公開データのみキャッシュ、認証依存部分は CC で取得
- fetch + 認証: `cache: 'no-store'` を指定

#### 補足: Route Group の `(user)/layout.tsx` で `cookies()` を使うと配下全体が動的レンダリングになるが、page 個別に `force-dynamic` を明示する方が安全（layout の構造変更で意図せず static 化する事故を防ぐ）

### dev / 開発用機能の本番除外

- `server/router/dev/**` のような **開発用 router** は `isProd` で本番リクエストを遮断する
- 除外していない場合、`dev.email.send` / `dev.image.upload` / `dev.chat.send` 等が**本番でもエンドポイントとして公開される**
- ページ側 (`(dev)/layout.tsx`) で `null` を返しても、**API は別経路で到達可能**

#### パターン A（推奨）: `devProcedure` ミドルウェアで実行時遮断

型を保持したまま本番アクセスを遮断できるため、フロントエンドのコンパイルエラー（`clientApi.dev` が optional になる問題）を回避できる。

```ts
// server/middleware/index.ts
import { isProd } from '~/util/env'

export const devProcedure = publicProcedure.use(async ({ next }) => {
  if (isProd) {
    throw new TRPCError({ code: 'NOT_FOUND', message: 'Not found' })
  }
  return next()
})

// server/router/dev/*.ts
import { devProcedure } from '~/server/middleware'
export const emailRouter = router({
  send: devProcedure.input(...).mutation(...),
  // ...
})
```

#### パターン B: 条件マウント（型が optional になる）

```ts
import { isProd } from '@/util/env'

export const appRouter = router({
  user: userRouter,
  ...(isProd ? {} : { dev: devRouter }),
})
```

→ `clientApi.dev` が `T | undefined` になり、利用側で optional chaining が必要。型エラーが連鎖するためパターン A 推奨。

#### dev 機能で「使われていない」ものは削除する

監査で発見された未使用の dev 機能（例: `realtime` テストルーター）は、所有者チェックを足すよりも**機能ごと削除**するのが最も安全。
- router (`server/router/dev/realtime.ts`)
- repository (`server/repository/realtime.ts`)
- frontend page (`src/app/(dev)/realtime/`)
- DB schema 参照（`prisma/schema.prisma` の `Realtime` モデルが他で使われていないことを確認）
- ナビゲーション参照（`sidebarNav.ts`、`DeveloperLinks.tsx` 等）

#### URL secrecy に依存した admin 作成エンドポイントは削除する

例: `/signup-admin-7f8a9b3c4e2d1a6f` のような「URL を知っている人だけ管理者になれる」ページは、URL が漏れた瞬間に Vuln 1（権限昇格）と同等。
- 管理者作成は **DB seed** または **既存 admin の `adminProcedure` 経由** に限定
- 「秘密 URL ページ」は発見次第削除する

### アプリケーション構成
- 環境変数の管理: `.env` を Git にコミットしない
- 依存パッケージの管理: 脆弱性を定期的に確認

## 過去の検出事例（リファレンス）

類似プロジェクトで実際に検出された代表的な脆弱性パターン。新規実装やレビュー時の chechk list として参照してください。

### 権限昇格 / IDOR
1. **Server Action `signup` で `role` を信用** → サーバー側で `'USER'` 強制（`SignupData` 型から `role` 削除）
2. **`user.update` で `input.id` の所有者チェック欠如** → `ctx.userId` と一致確認
3. **`location.getHistoryByUserId` が任意の userId を受付** → `adminProcedure` 化または `ctx.userId` のみ
4. **未使用 dev 機能（例: `realtime`）の所有者チェックなし** → 機能ごと削除が最善
5. **URL secrecy 依存の admin 作成ページ** → 削除し、admin は seed / adminProcedure 経由のみ

### 認証なしの外部API呼び出し
1. **`/api/ai-chat`** が認証なしで OpenAI 実行 → 認証＋レート制限
2. **`/api/ably/token`** が認証なしで全権限トークン発行 → 認証＋capability 最小化
3. **`dev.email.send`** が `publicProcedure` でメール中継器化 → `adminProcedure` ＋ devRouter 本番除外
4. **`dev.{vercelBlobImage,supabaseImage}.upload/delete`** が認証なし → 認証＋所有者プレフィックス

### セッション・認可
1. **`/api/auth/supabase/set-session`** に CSRF 対策なし → Origin 検証＋専用ヘッダ
2. **`/api/cron`** に `CRON_SECRET` 検証なし → `Authorization` 検証

### シークレット
1. **Ably デモAPIキーがソースに平文ハードコード** → 削除＋未設定時は 503
2. **`.env*` の過去コミット痕跡** → 履歴監査＋全鍵ローテーション

### セキュリティヘッダ
1. **HSTS 未設定** → `Strict-Transport-Security` 追加
2. **CSP に過剰な許可ドメイン** → 不要な `*.supabase.co` 等を script-src から削除
