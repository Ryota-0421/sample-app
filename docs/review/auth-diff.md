# 認可仕様と実装の差分レポート

## 1. サマリー

認可仕様書（@docs/spec/auth.md）と現在の実装（@server/router/）を比較した結果、以下の差分が発見されました。

## 2. ロール定義の差分

### 仕様書で定義されているロール
| ロールID | ロール名 | 実装状況 |
|---------|----------|----------|
| ROLE-001 | 未ログインユーザー | ✅ 実装済み |
| ROLE-002 | 一般ユーザー | ✅ 実装済み（USER） |
| ROLE-004 | 管理者 | ✅ 実装済み（ADMIN） |

### 現在のPrismaスキーマ（/prisma/schema.prisma）
```prisma
enum Role {
  USER   // 一般ユーザーに相当
  ADMIN  // 管理者に相当
}
```

**差分**: ユーザー（USER）ロールが未実装

## 3. ミドルウェアの差分

### 仕様書で定義されているミドルウェア
| ミドルウェア名 | 状態 | 実装場所 |
|----------------|------|----------|
| publicProcedure | ✅ 実装済み | /server/middleware/index.ts:11 |
| userProcedure | ✅ 実装済み | /server/middleware/index.ts:16 |
| adminProcedure | ✅ 実装済み | /server/middleware/index.ts:21 |
| ownerProcedure | ❌ **未実装** | - |

## 4. 機能別認可の差分

### 投稿（Post）機能の差分

| 機能 | 仕様書の要件 | 現在の実装 | 差分 |
|------|------------|-----------|------|
| 投稿一覧表示 | publicProcedure（全ユーザー） | userProcedure（認証必須） | ⚠️ **制限が厳しい** |
| 投稿詳細表示 | publicProcedure（全ユーザー） | userProcedure（認証必須） | ⚠️ **制限が厳しい** |
| 投稿作成 | userProcedure | userProcedure | ✅ 一致 |
| 投稿編集 | 所有者チェック必要 | userProcedure（所有者チェックなし） | ❌ **セキュリティリスク** |
| 投稿削除 | 所有者または管理者 | userProcedure（所有者チェックなし） | ❌ **セキュリティリスク** |

### ユーザー管理機能の差分

| 機能 | 仕様書の要件 | 現在の実装 | 差分 |
|------|------------|-----------|------|
| ユーザー一覧 | adminProcedure（管理者のみ） | userProcedure（全認証ユーザー） | ❌ **セキュリティリスク** |
| ユーザー詳細 | adminProcedure（管理者のみ） | userProcedure（全認証ユーザー） | ❌ **セキュリティリスク** |
| プロファイル表示（自分） | userProcedure | userProcedure | ✅ 一致 |
| プロファイル編集 | userProcedure（自分のみ） | userProcedure（IDチェックなし） | ⚠️ **要確認** |

## 5. 重要な問題点

### 🔴 緊急対応が必要な項目

1. **投稿の所有者チェックが未実装**
   - 現状: 任意のユーザーが他人の投稿を編集・削除可能
   - 影響: データの整合性とプライバシーに深刻な問題
   - 対応: ownerProcedureミドルウェアの実装が必要

2. **ユーザー管理機能の権限不足**
   - 現状: 一般ユーザーが全ユーザー情報を閲覧可能
   - 影響: 個人情報漏洩のリスク
   - 対応: adminProcedureへの変更が必要

### 🟡 中期的に対応が必要な項目

1. **投稿一覧・詳細の公開制限**
   - 現状: 認証が必要
   - 期待: 未認証ユーザーも閲覧可能であるべき
   - 対応: publicProcedureへの変更を検討

## 6. 推奨される対応順序

### Phase 1: セキュリティリスクの解消（緊急）
1. ownerProcedureミドルウェアの実装
2. 投稿の編集・削除に所有者チェックを追加
3. ユーザー管理機能をadminProcedureに変更

### Phase 2: 機能拡張（中期）
1. PrismaスキーマにCONTENT_MANAGERロールを追加
2. contentManagerProcedureミドルウェアの実装
3. 投稿一覧・詳細をpublicProcedureに変更

### Phase 3: 運用改善（長期）
1. レート制限の実装
2. 監査ログシステムの構築
3. 異常アクセス検知の実装

## 7. 実装サンプル

### ownerProcedureの実装例

```typescript
// server/middleware/owner.ts
export const ownerProcedure = userProcedure.use(
  async ({ next, ctx, input }) => {
    const resourceId = input?.id;
    const userId = ctx.userId;
    
    // リソースの所有者チェックロジック
    const resource = await repository.findUnique(resourceId);
    if (resource?.userId !== userId) {
      throw new TRPCError({
        code: 'FORBIDDEN',
        message: 'You do not have permission to access this resource'
      });
    }
    
    return next({ ctx });
  }
);
```

### CONTENT_MANAGERロールの追加例

```prisma
// prisma/schema.prisma
enum Role {
  USER
  CONTENT_MANAGER  // 追加
  ADMIN
}
```

## 8. 結論

現在の実装は基本的な認証・認可の仕組みは整っていますが、以下の点で仕様書との差分があります：

1. **セキュリティ上の重大な問題**: 投稿の所有者チェックとユーザー管理の権限制御
3. **アクセシビリティの問題**: 公開コンテンツへの不要な認証要求

これらの差分について、優先度に従って対応することを推奨します。