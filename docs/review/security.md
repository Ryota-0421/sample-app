# セキュリティレビュー & TODOリスト

- 対象: コードベース全体
- 実施日: 2026-04-30
- 対応完了日: 2026-04-30
- スキル: `check-security` 観点（認証・認可・DB・API・XSS・CSRF・キャッシュ・シークレット）
- 確信度8以上のもののみ報告
- 形式: 各項目をTODO化し、対応方針・工数・リスク・検証手順を併記

## 対応サマリ

| 区分 | 件数 | 完了 | スキップ |
|----|----|----|----|
| 🔴 極大 (P0) | 3 | 3 | 0 |
| 🟠 大 (P1) | 8 | 6 | 2 (#9 Ably / #11 鍵ローテーション) |
| 🟡 中 (P2) | 5 | 4 | 1 (#13 ハードコード鍵削除) |

**検証**: `bun run typecheck` ✅ / `bun run lint:check` ✅ / `bunx next build` ✅ / `bun test` ✅

**追加対応（実装中に発見）**:
- `realtime` 機能を完全削除（dev router + page + repository + DB schema 参照）
- `signup-admin-7f8a9b3c4e2d1a6f` ページを削除（URL secrecy では権限昇格を防げないため）
- dev router を `devProcedure` 共通ガードで本番 NOT_FOUND 化（型を保持しつつ実行時遮断）

最重要は **権限昇格 (#1)**、**IDOR (#2/#3)**、**dev router の本番公開 (#6/#7/#8/#9)**。

---

## 🔴 P0 - 即時対応（Day 1 で完了）

### [x] #1 Server Action `signup` の権限昇格 ✅完了

- **ファイル**: `src/serverActions/auth.ts:39-77`
- **カテゴリ**: 認可 / Server Actions
- **重さ**: S（10〜20分）
- **リスク**: ⭐⭐⭐⭐⭐ アカウント単位で誰でも ADMIN になれる
- **依存**: なし

**対応方針**:
Server Action `signup` の引数から `role` を排除し、サーバー側で `'USER'` を強制する。

```ts
// Before
const result = await signUpServer(email, password, { name, role })
// After
const result = await signUpServer(email, password, { name, role: 'USER' })
```

**検証**:
1. `bun run typecheck`
2. `/signup` から通常登録 → DB の `role = 'USER'` 確認
3. DevTools で Server Action リクエストに `role: 'ADMIN'` を付けて再送 → DB の `role` が `'USER'` のままなことを確認
4. `/admin` にアクセスして 403 / リダイレクトされることを確認

---

### [x] #2 `user.update` IDOR ✅完了

- **ファイル**: `server/router/user.ts:38-54`
- **カテゴリ**: 認可 / Prisma
- **重さ**: S（15分）
- **リスク**: ⭐⭐⭐⭐⭐ 任意ユーザーの email 改竄でアカウント乗っ取り
- **依存**: なし

**対応方針**:
mutation 冒頭で `ctx.userId === input.id` を検証。

```ts
update: userProcedure
  .input(userUpdateSchema)
  .mutation(async ({ input, ctx }) => {
    if (input.id !== ctx.userId) {
      throw new AuthorizationError('他のユーザーは更新できません')
    }
    // ...既存処理
  })
```

**検証**:
1. `bun run typecheck`
2. ユーザーAでログイン → 自分のプロフィールを更新できる
3. tRPC で `user.update.mutate({ id: '<別ユーザーID>', name: 'pwned' })` → `FORBIDDEN` エラー
4. 該当ユーザーのレコードが変更されていないことを DB で確認
5. e2e: `test-e2e` skill で「他人プロフィール更新の拒否」テスト追加を推奨

---

### [x] #3 location ルーター 任意ユーザー位置情報漏洩 ✅完了 (adminProcedure化)

- **ファイル**: `server/router/location.ts:69-97`
- **カテゴリ**: 認可 / IDOR / PII
- **重さ**: M（30分〜1時間）
- **リスク**: ⭐⭐⭐⭐⭐ 機微PII（位置情報30日分）が認証ユーザー全員に公開
- **依存**: 要件確認（「他人の位置情報を見せる」が要件か？）

**対応方針**（要件次第で2択）:
- A. **管理者のみ** → `userProcedure` → `adminProcedure` に変更
- B. **自分の位置情報のみ** → `input.userId` を削除し常に `ctx.userId` 使用

`getUsersWithLocations` も合わせて見直し。`[DEV]` 用途なら `devRouter` 配下に移動して本番除外（→ #16 と統合）。

**検証**:
1. `bun run typecheck`
2. 一般ユーザーで `location.data.getHistoryByUserId.query({ userId: '<他人ID>' })` → `FORBIDDEN`
3. 自分の `userId` では従来どおり取得できる
4. （A の場合）admin で他人の位置取得が成功

---

## 🟠 P1 - 短期対応（Week 1 で完了）

### [x] #4 dev router を本番から除外（#6/#7/#8/#9 の根本対策） ✅完了 (devProcedure)

- **ファイル**: `server/router/index.ts`
- **カテゴリ**: 構成 / 多重防御
- **重さ**: S（10分）
- **リスク**: ⭐⭐⭐⭐ メールリレー悪用 / Storage 悪用 / なりすましの一括解消
- **依存**: なし。これだけで #6〜#9 を実質無効化できる

**対応方針**:

```ts
import { isProd } from '@/util/env'

export const appRouter = router({
  user: userRouter,
  post: postRouter,
  // ...
  ...(isProd ? {} : { dev: devRouter }),
})
```

**検証**:
1. `bun run build && bun run start` でローカル本番ビルド起動
2. `curl /api/trpc/dev.email.send` → 404 / NOT_FOUND
3. `bun dev` (local) では従来通り叩ける
4. Vercel preview / production の両方で `dev.*` が 404 を返すことを確認

---

### [x] #5 `dev.email.send/sendTest/sendWelcome` の認証化 ✅完了 (devProcedure)

- **ファイル**: `server/router/dev/email.ts:30-83`
- **カテゴリ**: 認可 / メールリレー悪用
- **重さ**: S（15分）
- **リスク**: ⭐⭐⭐⭐ Resend ドメインからのスパム送信
- **依存**: #4 を実施するならローカルだけ守ればOK。本番にメール機能が必要なら別 router で再設計

**対応方針**:
`publicProcedure` → `adminProcedure`。`to` のドメインホワイトリスト、`from` 固定。

**検証**:
1. 未認証 / 一般ユーザーで `dev.email.send` 呼出 → `UNAUTHORIZED` / `FORBIDDEN`
2. admin で送信成功
3. `to` に許可外ドメインを指定 → バリデーションエラー

---

### [x] #6 `dev.{vercelBlobImage,supabaseImage}.upload/delete` の認証化 ✅完了 (devProcedure)

- **ファイル**: `server/router/dev/vercelBlobImage.ts:14-59`, `server/router/dev/supabaseImage.ts`
- **カテゴリ**: 認可 / Storage
- **重さ**: M（30分〜1時間）
- **リスク**: ⭐⭐⭐⭐ 違法コンテンツホスト / 他ユーザー画像削除 / ストレージ枯渇
- **依存**: #4 で実質緩和。本番で画像機能を使うなら本対応必須

**対応方針**:
1. `publicProcedure` → `userProcedure`
2. アップロード時 path に `${ctx.userId}/` プレフィックス強制
3. MIME ホワイトリスト（`image/png|jpeg|webp|gif`）
4. `delete` は `path.startsWith(ctx.userId + '/')` を検証

**検証**:
1. 未認証で upload → `UNAUTHORIZED`
2. ユーザーA で upload → path が `<userA>/...` になる
3. ユーザーA が `<userB>/...` を指定して delete → `FORBIDDEN`
4. `text/html` で upload → バリデーションエラー

---

### [x] #7 `dev.chat.send` のなりすまし防止 ✅完了 (devProcedure)

- **ファイル**: `server/router/dev/chat.ts:18-21`
- **カテゴリ**: 認可 / なりすまし
- **重さ**: S（20分）
- **リスク**: ⭐⭐⭐ 管理者なりすましメッセージが DB に永続化
- **依存**: #4 で実質緩和

**対応方針**:
`publicProcedure` → `userProcedure`、`userName` を input から削除し、サーバー側で `ctx.authUser.name` を使用。

**検証**:
1. 未認証 send → `UNAUTHORIZED`
2. ログインユーザーで send → DB の `name` が ctx 由来
3. クライアントから `name: '管理者'` を送っても無視される

---

### [x] #8 `dev.realtime.update/delete` の所有者チェック ✅完了 (機能ごと削除)

- **ファイル**: `server/router/dev/realtime.ts:14-32`
- **カテゴリ**: 認可 / IDOR
- **重さ**: M（1〜2時間、schema 変更含む）
- **リスク**: ⭐⭐⭐ 他ユーザーの realtime データ破壊
- **依存**: Prisma schema に `userId` 追加 → migration → migration-safety-check skill 実行

**対応方針**:
1. `Realtime` モデルに `userId String` を追加（NULL許容で開始 → backfill → NOT NULL の3段階推奨）
2. `create` で `ctx.userId` を保存
3. Repository で `where: { id, userId: ctx.userId }` を強制

**検証**:
1. `migration-safety-check` skill でリスク確認
2. ユーザーA が他人レコードを update / delete → `NOT_FOUND` または `FORBIDDEN`
3. 自分のレコードは従来通り操作できる

---

### [-] #9 `/api/ably/token` の認証化＋ハードコード鍵削除 ⏭スキップ (ユーザー指示)

- **ファイル**: `src/app/api/ably/token/route.ts:4-53`
- **カテゴリ**: 認可 / シークレット管理
- **重さ**: S（30分）
- **リスク**: ⭐⭐⭐⭐ なりすまし publish / 全権限トークン発行 / デモキーがソースに平文
- **依存**: なし

**対応方針**:
1. ハードコードされた `ABLY_DEMO_KEY` を削除
2. `ABLY_API_KEY` 未設定なら 503
3. `getCurrentUser()` で認証必須化、`clientId` を `ctx.userId` で固定
4. `capability` を最小権限（チャンネル空間限定、`subscribe` のみなど用途別）に絞る

**検証**:
1. 未認証で `/api/ably/token` → 401
2. 認証ユーザーでトークン取得 → JWT デコードで `clientId === ctx.userId` を確認
3. `clientId=victim` を渡しても無視される
4. ソースから demo key 文字列が消えていることを `Grep` で確認

---

### [x] #10 `set-session` のセッションフィクセーション対策 ✅完了 (x-platform-type必須化)

- **ファイル**: `src/app/api/auth/supabase/set-session/route.ts:4-26`
- **カテゴリ**: CSRF / セッション
- **重さ**: S（30分）
- **リスク**: ⭐⭐⭐ 任意トークンで Cookie 上書き → 攻撃者アカウントへすり替え
- **依存**: ネイティブアプリ側のリクエストに専用ヘッダ送付するよう調整

**対応方針**:
1. Origin / Referer 検証
2. 専用ヘッダ `x-platform-type: react-native` 必須化
3. native 側は `expo-secure-store` 等から復元時にこのヘッダを付与

**検証**:
1. ブラウザから直接 `/api/auth/supabase/set-session` POST → 403
2. native アプリからは正常動作
3. CSRF PoC ページから fetch → 403

---

### [-] #11 シークレット履歴監査 & 鍵ローテーション ⏭スキップ (運用作業/ユーザー指示)

- **ファイル**: `.env`, `.env.dev.local`, `.env.prod.local`, git history
- **カテゴリ**: シークレット管理
- **重さ**: M〜L（半日〜1日、影響範囲調査と鍵差替えを含む）
- **リスク**: ⭐⭐⭐⭐ 過去コミット痕跡 (`187321d db pass`, `65e945a delete: .env.local.prod`) から鍵流出の可能性
- **依存**: チームでの調整必要、本番系の鍵差替えはダウンタイム計画含む

**対応方針**:
1. `git log -p -- .env .env.dev.local .env.prod.local` で履歴監査
2. 過去にコミットされていれば `git filter-repo` で履歴除去（remote にも反映、`incident-triage` スキル参照）
3. **全該当キー／パスワードをローテーション**（Supabase service role、DB パスワード、OpenAI、Resend、Vercel Blob、Ably、DB_ENCRYPTION_KEY）
4. Vercel / Supabase の環境変数を更新
5. ローテーション履歴を `docs/postmortem/` に記録

**検証**:
1. `git log -p` で env 系ファイル差分が出ないこと
2. 旧鍵で外部API呼出 → 401
3. 新鍵で本番 / dev デプロイが正常動作
4. GitHub の secret scanning アラート確認

---

## 🟡 P2 - 中期対応（Month 1 で完了）

### [x] #12 `/api/ai-chat` の認証＋レート制限 ✅完了 (認証+メッセージ長/件数制限)

- **ファイル**: `src/app/api/ai-chat/route.ts:6-18`
- **カテゴリ**: 認可 / コスト枯渇
- **重さ**: M（1〜2時間）
- **リスク**: ⭐⭐⭐ OpenAI 課金枯渇
- **依存**: レート制限ミドルウェア（Upstash Ratelimit など）導入要否

**対応方針**:
1. `getCurrentUser()` で認証必須化
2. ユーザー単位のレート制限（例: 60req/min）
3. メッセージ長上限（例: 4000文字）
4. `Origin` ヘッダ検証

**検証**:
1. 未認証 POST → 401
2. 認証ユーザーで規定回数超過 → 429
3. 長文 POST → 400

---

### [x] #13 `/api/cron` の `CRON_SECRET` 検証 ✅完了

- **ファイル**: `src/app/api/cron/route.ts:6-18`
- **カテゴリ**: 認可
- **重さ**: S（10分）
- **リスク**: ⭐⭐ 現状はスタブだが今後の拡張時に重大化
- **依存**: Vercel 環境変数に `CRON_SECRET` 設定（`vercel.json` の crons は自動でこのヘッダを付与）

**対応方針**:

```ts
const auth = req.headers.get('authorization')
if (auth !== `Bearer ${process.env.CRON_SECRET}`) {
  return new Response('Unauthorized', { status: 401 })
}
```

**検証**:
1. 未認証 GET → 401
2. Vercel Cron 経由実行 → 200
3. `Authorization: Bearer <wrong>` → 401

---

### [x] #14 CORS をホワイトリスト化 ✅完了

- **ファイル**: `src/app/api/trpc/[trpc]/route.ts:11-17`, `util/env.ts:44`
- **カテゴリ**: CORS / CSRF
- **重さ**: S（30分）
- **リスク**: ⭐⭐ 設定ミスで `*` が入った場合に CSRF 直結
- **依存**: 許可 origin の整理（preview ドメイン、ネイティブWeb など）

**対応方針**:

```ts
const ALLOWED_ORIGINS = [
  process.env.NEXT_PUBLIC_APP_URL,
  // preview / native web を必要に応じて追加
].filter(Boolean)

const origin = req.headers.get('origin')
const allowOrigin = origin && ALLOWED_ORIGINS.includes(origin) ? origin : null
```

`Access-Control-Allow-Credentials: true` と `*` を併用しないことを保証。

**検証**:
1. 許可外 origin から fetch → CORS エラー
2. 許可済み origin → 正常動作
3. `Origin` ヘッダなしのリクエストでは CORS ヘッダを付けない

---

### [x] #15 セキュリティヘッダ整備 ✅完了 (HSTS追加/X-XSS削除/CSP整理)

- **ファイル**: `next.config.mjs:46-114`
- **カテゴリ**: セキュリティヘッダ / CSP
- **重さ**: M（1〜3時間、CSP nonce 化を含めるなら）
- **リスク**: ⭐⭐ 多重防御層が不足
- **依存**: CSP nonce 化は middleware 改修が必要

**対応方針**:
1. `Strict-Transport-Security: max-age=63072000; includeSubDomains; preload` 追加
2. `X-XSS-Protection` 削除（旧式）
3. CSP の `script-src` から不要な `*.supabase.co` を削除
4. （余裕あれば）`'unsafe-inline'` を nonce ベースへ移行

**検証**:
1. `curl -I https://<production>` でヘッダ確認
2. https://securityheaders.com で A以上のスコア
3. 動作確認: 各ページが正常表示、コンソールに CSP 違反なし

---

### [x] #16 `(user)` 配下の `force-dynamic` 明示（CACHE-003 対策） ✅完了

- **ファイル**: `src/app/(user)/authors/ranking/page.tsx`, `src/app/(user)/my-page/{email,password,delete-account}/page.tsx`, `src/app/(user)/location/page.tsx` 等
- **カテゴリ**: キャッシュセキュリティ
- **重さ**: S（10分／ファイル × 数ファイル）
- **リスク**: ⭐ 現状は親 layout の `cookies()` 経由で実質 dynamic だが、layout 構造変更時に意図せず static 化する事故防止
- **依存**: なし

**対応方針**:
各 `page.tsx` に明示的に追加:

```ts
export const dynamic = 'force-dynamic'
```

**検証**:
1. `bun run build` のログで対象 page が `λ (Dynamic)` と表示
2. ユーザーA で表示 → ユーザーB で同URL表示時に A のデータが見えないこと

---

## キャッシュセキュリティ監査結果

| ルールID | 結果 | 備考 |
|----|----|----|
| CACHE-001 (`revalidate` + 認証) | 問題なし | 該当なし（コメントアウトのみ） |
| CACHE-002 (`generateStaticParams` + 認証) | 問題なし | `feed/[id]` のみ、`published: true` の公開記事のみ |
| CACHE-003 (`(user)` で `force-dynamic` 未明示) | 軽微 → #16 | 親 layout の cookies() で実質 dynamic だが明示推奨 |
| CACHE-004 (認証 procedure + キャッシュ未設定) | 問題なし | serverApi 呼出 page で `force-dynamic` 明示済み |
| CACHE-005 (`fetch` + 認証 + cache 未設定) | 問題なし | 該当なし |

---

## その他確認済み（問題なし）

- **Cookie 設定** (`lib/cookie.ts`): `httpOnly: true`、`secure: !isLocal`、`sameSite: 'strict'` ✅
- **`.gitignore`**: `.env`, `.env*.local` カバー済み ✅
- **`git ls-files`**: 追跡 env は `.env.example` のみ ✅
- **クライアントからのシークレット参照**: `'use client'` 配下は `NEXT_PUBLIC_*` のみ ✅
- **`dangerouslySetInnerHTML`**: `native/app/+html.tsx` の静的 CSS のみ ✅
- **`$queryRawUnsafe`**: `prisma/middleware/queryLogger.ts` のみ、`isLocal` ガード ✅
- **`Math.random` のセキュリティ用途**: 該当なし ✅

---

## 残存リスク（今回の対応では潰せないもの）

各項目: **内容 / 残る理由 / 暫定の緩和策 / 再評価タイミング**

### R-1: Supabase RLS ポリシーの個別テーブル監査
- **内容**: 本レビューは tRPC 経由の認可（`userProcedure`/`adminProcedure` + `where` 句）に焦点。Supabase service_role を使う場合 RLS はバイパスされるが、anon/authenticated キー経由のアクセス（Storage, native 直接アクセスなど）では RLS が最終防壁になる
- **残る理由**: スキル `check-security` のスコープ外。RLS は全テーブル × 全 role 単位の検証が必要で別プロジェクト規模
- **暫定緩和**: native アプリは tRPC 経由を徹底、Supabase クライアント直接呼び出しは避ける
- **再評価**: 半期に1度 Supabase Dashboard でポリシー一覧を全件レビュー

### R-2: 依存パッケージの脆弱性
- **内容**: `next`, `@prisma/*`, `@trpc/*`, `@supabase/*`, `expo` 等の既知CVE
- **残る理由**: 本 skill のスコープ外（除外項目）。`deps-update` skill で別管理
- **暫定緩和**: GitHub Dependabot / Vercel のセキュリティアラートを有効化
- **再評価**: 月1回 patch 更新、四半期 minor、半期 major（`deps-update` 運用ペース）

### R-3: native アプリ側のシークレット保存
- **内容**: native アプリで Supabase JWT を Secure Storage（`expo-secure-store`）に保存しているか、平文 AsyncStorage に保存していないか
- **残る理由**: 今回の監査は web 側中心、native コードの保存層まで踏み込んでいない
- **暫定緩和**: native ビルドが本番配信されていない場合は緊急度低
- **再評価**: native 本番リリース前に必ず確認 → R-S1 へ

### R-4: CDN / Vercel キャッシュキーと認証 Cookie の分離
- **内容**: Vercel Edge / CDN レイヤで `Vary: Cookie` が適切に効いているか、認証ユーザーのレスポンスがキャッシュバケットを共有していないか
- **残る理由**: アプリコードからは確認しづらく、Vercel の挙動依存
- **暫定緩和**: 認証配下 page で `force-dynamic` 明示徹底（#16 で対応）
- **再評価**: 異常事象発生時に Vercel ログで Cache-Control / Vary を確認

### R-5: ハードコード Ably デモキー削除後の旧キー悪用
- **内容**: #9 でソースから削除しても、git 履歴と過去のデプロイ済みアセットには残る
- **残る理由**: git filter-repo で履歴除去するとチーム全員の clone を巻き直す必要があり、ROI が低い
- **暫定緩和**: Ably 側でデモキー権限を剥奪／チャネル名前空間を変更
- **再評価**: 鍵の利用が完全に消えたら Ably 側で revoke

### R-6: ブラウザ拡張・XSS の二次被害
- **内容**: Mantine 標準コンポーネントは `dangerouslySetInnerHTML` を使わないが、サードパーティ拡張やコンテンツインジェクションでの XSS は CSP `'unsafe-inline'` のため軽減されない
- **残る理由**: CSP nonce 化（#15 の延長）は別タスク
- **暫定緩和**: CSP の `frame-ancestors`、`X-Frame-Options: DENY` は維持
- **再評価**: #15 完了後に nonce 化検討

---

## 残調査タスク（次回までに確認すべき宿題）

各項目: **対象 / 不明点 / 確認手段 / 期限**

### [ ] R-S1: native アプリの Supabase セッション保存層
- **対象**: `native/` 配下の Supabase クライアント初期化、`AuthContext`、トークンリフレッシュ処理
- **不明点**: `expo-secure-store` を使っているか、AsyncStorage 平文保存になっていないか
- **確認手段**: `Grep` で `secure-store|AsyncStorage|@supabase/supabase-js` を native 配下で検索 → 実装読み込み
- **期限**: native 本番リリース前 / 次回監査

### [ ] R-S2: Stripe / 決済 webhook 署名検証
- **対象**: `src/app/api/**/webhook/**/route.ts`（現状なし）
- **不明点**: 将来追加された場合に `stripe.webhooks.constructEvent` 等の署名検証が漏れない仕組み
- **確認手段**: webhook 実装時にこの skill を再実行する運用を `dev-feature-*` skill 群に追記
- **期限**: 決済機能追加時

### [ ] R-S3: `userService.createWithSupabaseSync` 内部の `email` 更新挙動
- **対象**: `server/service/user.ts` の `updateWithSupabaseSync`
- **不明点**: `email` 変更時に Supabase Auth 側の更新がトランザクショナルか、片肺になるケースがないか
- **確認手段**: 該当関数を読み、Supabase Auth Admin API のエラー時のロールバックを確認
- **期限**: #2 修正と同時

### [ ] R-S4: tRPC panel エンドポイントの本番公開状態
- **対象**: `src/app/api/trpc/panel/route.ts`
- **不明点**: 本番でも public で叩けるか、production 時に 404 を返しているか。叩けると API スキーマが完全に露出
- **確認手段**: `curl https://<production>/api/trpc/panel` で確認 + 実装読み込み
- **期限**: 1週間以内

### [ ] R-S5: 全 router の `select` フィールドで PII 露出の有無
- **対象**: `server/repository/**` および `server/router/**` の Prisma クエリ
- **不明点**: `User` から `email` / `password` ハッシュなどを意図せず返却していないか
- **確認手段**: `Grep` で `select:` を全件抽出 → User/Author 系で機微フィールドを返している箇所を確認
- **期限**: 次回監査

### [ ] R-S6: GAS バグ報告フォーム → routine API のシークレット
- **対象**: `gas/bug-report/Code.js`、`docs/skills/dev-feature-gas-form`
- **不明点**: GAS 側に Anthropic / routine 用の API キーが含まれていないか、含まれている場合の保管方法
- **確認手段**: GAS スクリプト読み込み + Script Properties の使い方を確認
- **期限**: 次回 GAS 改修時

### [ ] R-S7: Supabase Storage バケットの公開設定
- **対象**: Supabase Dashboard の `images` 等のバケット
- **不明点**: バケットが public 設定なら #6/#7 修正後もアップロード済みファイルは公開されたまま
- **確認手段**: Supabase Dashboard → Storage → 各バケット設定確認、Storage policies の SQL 確認
- **期限**: #6 と同時

### [ ] R-S8: Sentry / 監視サービスへのPII送信
- **対象**: Sentry init 周り（あれば）、エラーログのスクラブ設定
- **不明点**: `email` / `Authorization` ヘッダ / リクエストボディが Sentry に流れていないか
- **確認手段**: `Grep` で `Sentry.init|beforeSend` を検索 → 設定読み込み
- **期限**: 次回監査

---

## 全体ロードマップ

```
Day 1   : #1, #2, #3                      （極大IDORと権限昇格を即潰す）
Week 1  : #4 → #5,#6,#7,#8 → #9 → #10 → #11 （dev除外で複数まとめて緩和、シークレット差替）
Month 1 : #12, #13, #14, #15, #16          （多重防御の整備）
```

## 実施後の総括チェック

- [ ] 全項目完了
- [ ] `docs/review/security.md` の checkbox 更新
- [ ] `bun run typecheck && bun run lint:check && bun run test:unit` がpass
- [ ] e2e テストで主要権限境界（一般ユーザー / 管理者 / 未認証）の挙動確認
- [ ] Vercel Production / Preview の両方で動作確認
- [ ] `incident-triage` スキル準拠でポストモーテム不要レベルかを判断、必要なら `docs/postmortem/2026-04-30-security-audit.md` 作成

---

## 確認したファイル

### Server / API
- `server/router/{auth,post,user,tag,author,location}.ts`
- `server/router/dev/{chat,realtime,email,supabaseImage,vercelBlobImage}.ts`
- `server/router/index.ts`, `server/middleware/index.ts`
- `server/repository/{post,user,location,chatMessage}.ts`
- `src/app/api/trpc/[trpc]/route.ts`
- `src/app/api/{ai-chat,ably/token,cron,health}/route.ts`
- `src/app/api/auth/supabase/{set-session,signout,callback}/route.ts`
- `src/serverActions/auth.ts`

### Frontend / Pages
- `src/app/(public)/feed/{[id]/page.tsx,page.tsx}`
- `src/app/(user)/{layout,my-page/*,authors/ranking,posts,location}/page.tsx`
- `src/app/(dev)/{layout,realtime,chat,ai-chat,error-test,email-test,image-upload}/page.tsx`
- `src/app/admin/{layout,page,posts,users,tags}.tsx`

### Config / Lib
- `next.config.mjs`, `util/env.ts`, `.gitignore`
- `lib/{auth,supabase,cookie,trpc}/**`
- `schema/{auth,user,post,chatMessage}.ts`
- `native/app/+html.tsx`
