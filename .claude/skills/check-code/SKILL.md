---
name: review-code
description: コーディングルール・仕様書に基づいてコードレビューを実施し、優先度付きのチェックリスト・違反レポート生成・修正までを一貫して行います。「コードレビューしたい」「仕様準拠をチェックしたい」「ルール違反はある？」「レビューして修正して」といったコードレビュー・仕様準拠検証に最適です。
---

# コードレビュー・仕様準拠検証スキル

このスキルは、プロジェクトのコーディングルール・実装ルール・仕様書に基づいてコードレビューを実施し、違反・改善点をレポート化、必要に応じて修正まで一貫して行います。

## いつ使用するか

- 「コードレビューしたい」「コードを見直したい」
- 「レビューして修正して」「変更箇所をレビューして」
- 「現在の実装が仕様に準拠しているかチェックして」
- 「ルール違反はある？」「any型を使っていないか確認して」
- 「実装が正しいか検証して」「ドキュメントのルールに従っているか確認して」

## 実行モード

ユーザーの指示に応じて以下から選択。指定がなければ確認する。

| モード | 用途 | 出力 |
|-------|-----|------|
| **report** | 検証・違反レポートのみ | `docs/review/code-review-yyyymmdd.md` に違反詳細＋修正案 |
| **fix** | レビュー＋優先度中以上の修正実施 | レポート＋実コード修正＋低優先度のドキュメント化 |

デフォルトは `fix`。「チェックだけ」「レポートだけ」と言われたら `report`。

## 事前読み込みファイル

実行前に以下を読み込む：

### コーディングルール
- `.claude/rules/2-typescript.md`
- `.claude/rules/3-react.md`
- `.claude/rules/4-nextjs.md`
- `.claude/rules/5-reactnative.md`
- `.claude/rules/6-prisma.md`

### 実装ルール
- `.claude/rules/frontend-implementation.md`
- `.claude/rules/backend-implementation.md`

### ディレクトリREADME
- `src/README.md`
- `schema/README.md`
- `server/router/README.md`
- `server/repository/README.md`
- `server/service/README.md`
- `server/middleware/README.md`

### 仕様書（必要時）
- `docs/requirement/features.md`（機能仕様）
- `docs/requirement/screens.md`（画面仕様）
- `docs/spec/auth.md`（認可仕様）

### Git情報
- `git status`
- `git diff HEAD`

## スコープ

- `server/`、`server/core/`
- `src/`
- `native/`
- `schema/`
- `util/`

特に `git diff HEAD` の範囲を重視する。

## 実行ステップ

### 1. レビュー範囲確認

範囲が明確ならスキップ。不明確なら以下から選択をユーザーに確認：

1. 全範囲
2. `git diff HEAD` の範囲
3. 範囲を入力

### 2. 対象ファイル洗い出し

`docs/review/code-review-yyyymmdd.md` に階層がわかるチェックリストを書き出す。

```md
# レビュー範囲
- server/router/
  [ ] xxx.ts
  [ ] yyy.ts
- src/app/users/
  [ ] page.tsx
```

### 3. レイヤー判別とチェック

ファイルパスからレイヤーを特定し、レイヤー別チェックリストを適用する。

| パス | レイヤー | 主な参照ルール |
|-----|---------|---------------|
| `src/app/**` | Frontend | `frontend-implementation.md`、`3-react.md`、`4-nextjs.md` |
| `native/**` | Native | `5-reactnative.md` |
| `server/router/**` | Router | `backend-implementation.md` |
| `server/repository/**` | Repository | `6-prisma.md`、`backend-implementation.md` |
| `server/service/**` | Service | `backend-implementation.md` |
| `server/core/**` | Core | `backend-implementation.md` |
| `schema/**` | Schema | `6-prisma.md`、`2-typescript.md` |
| `*.ts`/`*.tsx` 全般 | TypeScript共通 | `2-typescript.md` |

#### 3.1 共通チェック（`2-typescript.md`より）

- [ ] any型禁止
- [ ] interface禁止 → type使用
- [ ] null禁止 → undefined使用
- [ ] Enum禁止 → Union型使用
- [ ] `as` の濫用禁止

#### 3.2 Frontend層 `src/`

- [ ] page.tsxはサーバーコンポーネントか
- [ ] クライアントコンポーネントは `_components/` 配下に分離されているか
- [ ] tRPCのローディング状態を使用（`useState` でのisLoading管理は不要）
- [ ] フォームはReact Hook Form + zod（`schema/` のスキーマを利用）
- [ ] 二重クリック防止（`isPending`チェック）
- [ ] APIクライアントのクエリ型はrouter層からimport
- [ ] レスポンシブはMantineで実装、styleプロップスより組み込みユーティリティ優先
- [ ] 共通処理はhooksに集約

#### 3.3 Schema層 `schema/`

- [ ] zodでバリデーション定義
- [ ] DB型と一致
- [ ] フロント用返り値の型をexport
- [ ] PrismaのEnumはNativeEnum

#### 3.4 Router層 `server/router/`

- [ ] inputは `schema/` からimport
- [ ] フロント用返り値の型をexport
- [ ] 適切なprocedure（public/user/admin）— 認可は `docs/spec/auth.md` 準拠
- [ ] prisma直叩き禁止 → repository経由
- [ ] 適切なエラークラス（ValidationError, NotFoundError等）
- [ ] ファットコントローラー回避 → ビジネスロジックはservice層へ

#### 3.5 Service層 `server/service/`

- [ ] 共通処理・ビジネスロジックを集約

#### 3.6 Repository層 `server/repository/`

- [ ] メソッド名はPrismaを踏襲
- [ ] 引数・返り値はPrisma自動生成型を利用（無理に独自定義しない）
- [ ] where条件整形はrepository内に隠蔽

#### 3.7 Core層 `server/core/`

- [ ] 純粋関数（副作用なし）
- [ ] 外部依存なし（DB/API/I/O）
- [ ] フレームワーク非依存
- [ ] 入出力型が明確
- [ ] ビジネスルールがコード内でドキュメント化
- [ ] テスタブル
- [ ] 命名: `calculate〜`/`is〜`/`has〜`/`can〜`/`get〜`/`convert〜`/`format〜`/`sort〜`
- [ ] エッジケース考慮、再利用性

### 4. 優先度付与

```md
# 修正点チェックリスト
[ ] xxx.ts (極高) any型使用
[ ] yyy.ts (高) マジックナンバー
[ ] zzz.ts (中) 可読性
```

| 優先度 | 内容 |
|-------|------|
| 極高 | ルール違反、バグ、パフォーマンス・セキュリティ問題 |
| 高 | マジックナンバー、スタイリング一貫性 |
| 中 | 可読性、保守性 |
| 低 | 不要コード、未使用変数、命名 |
| 極低 | ドキュメント・テスト不足、軽微な最適化、Server Component活用余地、コメントアウト削除 |
| 除外 | ログ削除 |

### 5. 違反レポート生成

```md
## 仕様準拠検証レポート

### サマリー
- ✅ 準拠: X件
- ⚠️ 警告: Y件
- ❌ 違反: Z件

### 違反詳細（優先度: 極高）

#### 1. any型使用
- **ファイル**: `src/app/users/page.tsx:15`
- **ルール**: `.claude/rules/2-typescript.md`
- **現状**: `const data: any = ...`
- **修正案**: `const data: UserListReturnType = ...`

#### 2. prisma直叩き
- **ファイル**: `server/router/user.ts:42`
- **ルール**: `.claude/rules/backend-implementation.md`
- **現状**: `prisma.user.findMany()`
- **修正案**: `userRepository.findMany()` を使用
```

### 6. レビュー完了マーク

完了ファイルは `docs/review/code-review-yyyymmdd.md` のチェックリストに `[x]` を付ける。

### 7. 修正実施（モード: `fix` のみ）

優先度中以上で範囲が狭いものを修正。完了後：

```bash
bun run typecheck
bun run lint:fix
```

### 8. 残課題のドキュメント化

優先度低以下、または範囲が広く今回見送る修正点を `docs/review/code-review-yyyymmdd.md` に残す。

## 修正例

### 例: バックエンドRouter

**対象**: `server/router/user.ts`

```typescript
// 修正前
export const userRouter = router({
  delete: userProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ input }) => {
      const user = await prisma.user.findUnique({ where: { id: input.id } })
      if (!user) throw new Error('ユーザーが見つかりません')
      return await prisma.user.delete({ where: { id: input.id } })
    })
})
```

**違反**: 不適切procedure / schema未import / prisma直叩き / 不適切エラークラス

```typescript
// 修正後
// schema/user.ts
export const userDeleteSchema = z.object({ id: z.string().uuid() })

// server/router/user.ts
import { NotFoundError } from '~/server/lib/errors'
import { userDeleteSchema } from '~/schema/user'
import { userRepository } from '~/server/repository/user'

export const userRouter = router({
  delete: adminProcedure
    .input(userDeleteSchema)
    .mutation(async ({ input }) => {
      const user = await userRepository.findUnique(input.id)
      if (!user) throw new NotFoundError('ユーザー')
      return await userRepository.delete(input.id)
    })
})
```

## 検出補助コマンド

```bash
# any型
grep -rn ": any" src/ server/ schema/

# interface使用
grep -rn "^interface " src/ server/ schema/

# prisma直叩き
grep -rn "prisma\." server/router/

# enum使用
grep -rn "^enum " src/ server/ schema/
```

## 注意事項

1. **全レイヤーを網羅的にチェック** — Frontend/Router/Service/Repository/Schema/Core/共通
2. **優先度を必ず明示** — 極高/高/中/低/極低/除外
3. **修正案は具体的に** — 現状コードと修正後コードを比較、参照ルールを明示
4. **モードを意識** — `report` ならコード変更しない。`fix` でも極高〜中のみ手を入れ、低以下はドキュメント化
5. **既存スキルとの連携**
   - 修正後は `checker` で型チェック・Biome
   - 最終的に `code-reviewer` で品質再レビュー
   - React 固有のリスク（Rules of Hooks 違反 / `effect-needs-cleanup` のリーク / hydration mismatch 等）は本スキルの静的ルールでは拾い切れない。**フロントを触った場合は `.claude/skills/react-doctor/SKILL.md` を併走** させ、P0/P1 を本レポートの「極高」「高」に同期する。
