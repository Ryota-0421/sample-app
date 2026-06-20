# エラーハンドリング仕様書

## 概要

本プロジェクトでは、エラーの種類に応じて適切な処理を行う統一的なエラーハンドリング機構を実装しています。
各エラークラスには明確な責務があり、フロントエンドでは自動的に適切な処理が実行されます。

## アーキテクチャ

### エラーフロー

**想定内のエラー（アプリケーション制御）**:
```
1. アプリケーションが明示的にエラーをthrow
   例: throw new NotFoundError('ユーザー')
   ↓
2. tRPCがTRPCErrorとして伝播
   ↓
3. フロントエンドでエラーコードに応じた処理（自動）
   ・トースト表示
   ・リダイレクト（認証エラー時）
```

**想定外のエラー（DBエラー等）**:
```
1. DBエラー発生
   ↓
2. Prismaミドルウェアで自動変換
   ↓
3. 統一されたエラークラスにマッピング
   ↓
4. フロントエンドでエラーコードに応じた処理（自動）
   ・トースト表示
   ・リダイレクト（認証エラー時）
```

### APIエラークラス定義

`server/lib/errors.ts` で統一されたエラークラスを定義：

- **AppError** - 基底クラス（TRPCErrorを継承）
- **ValidationError** - 入力検証エラー (400)
- **AuthenticationError** - 認証エラー (401)
- **AuthorizationError** - 認可エラー (403)
- **NotFoundError** - リソース未検出 (404)
- **ConflictError** - 競合エラー (409)
- **DatabaseError** - DB操作エラー (500)
- その他、用途別のエラークラス

### Prismaエラーの自動変換

`prisma/prismaClient.ts` のミドルウェアで全てのDBエラーを自動変換：

```typescript
export const prisma = basePrisma.$extends({
  query: {
    async $allOperations({ operation, model, args, query }) {
      try {
        return await query(args)
      } catch (error) {
        throw handlePrismaError(error)  // 自動変換
      }
    }
  }
})
```

| Prismaエラー | 変換先 |
|------------|--------|
| P2002（ユニーク制約違反） | ConflictError |
| P2025（レコード未検出） | NotFoundError |
| P2003（外部キー制約違反） | ValidationError |

### フロントエンドの自動エラーハンドリング

`lib/trpc/client-api.tsx` でグローバルエラー処理を実装：

```typescript
// 全mutationのエラーを自動処理
new QueryClient({
  defaultOptions: {
    mutations: {
      onError: (error) => {
        handleErrorByCode(error)  // エラーコードに応じた処理
      }
    }
  }
})
```

**エラーコード別の処理**:
- `UNAUTHORIZED` → 警告トースト + ログインページへリダイレクト
- `FORBIDDEN` → エラートースト + 管理者ページから追い出し
- `NOT_FOUND` → エラートースト表示
- `CONFLICT` → 競合内容をトーストで説明
- その他 → 適切な色のトースト表示

## エラークラス仕様

### 1. ValidationError (400 BAD_REQUEST)

**概要**: 入力値の検証エラー

**発生条件**:
- フォームの入力値が不正
- 必須パラメータの不足
- データ形式の不正

**フロントエンド処理**:
- 赤色のエラートーストを表示
- フォームのエラー箇所をハイライト
- ユーザーの入力待機（リダイレクトなし）

**実装例**:
```typescript
// Backend
if (input.confirmText !== 'DELETE') {
  throw new ValidationError('確認テキストが正しくありません')
}

// Frontend
// 自動的に「確認テキストが正しくありません」というトーストが表示される
```

---

### 2. AuthenticationError (401 UNAUTHORIZED)

**概要**: 認証が必要なリソースへの未認証アクセス

**発生条件**:
- ログインが必要なページへの未認証アクセス
- セッションの有効期限切れ
- 無効な認証トークン

**フロントエンド処理**:
1. 黄色の警告トーストを表示
2. 現在のURLを`sessionStorage`に保存
3. 1.5秒後に`NOT_AUTH_REDIRECT_URL`（`/signin`）へリダイレクト
4. ログイン成功後、元のページへ自動リダイレクト

**実装例**:
```typescript
// Backend (middleware)
if (!ctx.userId) {
  throw new AuthenticationError('ログインが必要です')
}

// Frontend
// 自動的に以下が実行される:
// 1. 「ログインが必要です」トースト表示
// 2. sessionStorage.setItem('redirectAfterLogin', currentPath)
// 3. window.location.href = NOT_AUTH_REDIRECT_URL
```

---

### 3. AuthorizationError (403 FORBIDDEN)

**概要**: 権限不足によるアクセス拒否

**発生条件**:
- 管理者限定ページへの一般ユーザーアクセス
- 他ユーザーのプライベートリソースへのアクセス
- ロール変更権限の不足

**フロントエンド処理**:
- 赤色のエラートーストを表示
- 管理者ページ（`/admin/*`）からの場合、2秒後にホームへリダイレクト
- その他のページでは現在のページに留まる

**実装例**:
```typescript
// Backend
if (currentUser.role !== 'ADMIN') {
  throw new AuthorizationError('管理者権限が必要です')
}

// Frontend
// /admin/users にいる場合:
// 1. 「管理者権限が必要です」トースト表示
// 2. 2秒後に / へリダイレクト
```

---

### 4. NotFoundError (404 NOT_FOUND)

**概要**: リソースが見つからない

**発生条件**:
- 存在しないIDでのリソース取得
- 削除済みリソースへのアクセス
- 間違ったURLパラメータ

**フロントエンド処理**:
- 赤色のエラートーストを表示
- 現在のページに留まる（404ページへの遷移は個別実装）

**実装例**:
```typescript
// Backend
const user = await userRepository.findUnique(id)
if (!user) {
  throw new NotFoundError('ユーザー')
}

// Frontend
// 「ユーザーが見つかりません」トースト表示
```

---

### 5. ConflictError (409 CONFLICT)

**概要**: データの競合

**発生条件**:
- ユニーク制約違反（重複メールアドレス等）
- 参照関係のあるリソースの削除試行
- 同時更新による競合

**フロントエンド処理**:
- 赤色のエラートーストを表示
- 競合の詳細を説明
- 現在のページに留まる

**実装例**:
```typescript
// Backend
if (postCount > 0) {
  throw new ConflictError(
    `このタグは${postCount}件の投稿で使用されています。削除できません。`
  )
}

// Frontend
// 「このタグは5件の投稿で使用されています。削除できません。」トースト表示
```

---

### 6. RateLimitError (429 TOO_MANY_REQUESTS)

**概要**: API呼び出し回数の制限超過

**発生条件**:
- 短時間での大量リクエスト
- APIレート制限の超過

**フロントエンド処理**:
- 黄色の警告トーストを表示
- リトライまでの待機を促す
- 現在のページに留まる

**実装例**:
```typescript
// Backend
throw new RateLimitError('リクエスト回数が制限を超えました。1分後に再試行してください')

// Frontend
// 「リクエスト回数が制限を超えました。1分後に再試行してください」警告トースト表示
```

---

### 7. TransientError (408 TIMEOUT)

**概要**: 一時的な障害（リトライ可能）

**発生条件**:
- ネットワークタイムアウト
- 一時的なサービス障害
- リソースの一時的な利用不可

**フロントエンド処理**:
- 黄色の警告トーストを表示
- リトライを促すメッセージ
- 自動リトライの実装を推奨

**実装例**:
```typescript
// Backend
throw new TransientError('サーバーが一時的に利用できません')

// Frontend
// 「サーバーが一時的に利用できません」警告トースト表示
// QueryClientの設定により3回まで自動リトライ
```

---

### 8. ExternalServiceError (500 INTERNAL_SERVER_ERROR)

**概要**: 外部サービスのエラー

**発生条件**:
- Supabase認証エラー
- 外部API連携エラー
- メール送信サービスエラー

**フロントエンド処理**:
- 一般的なシステムエラーメッセージを表示（詳細は隠蔽）
- エラーの詳細はコンソールにログ出力
- 現在のページに留まる

**実装例**:
```typescript
// Backend
try {
  const { error } = await supabaseAdmin.auth.admin.deleteUser(id)
  if (error) {
    throw new ExternalServiceError('Supabase', error)
  }
} catch (error) {
  // ...
}

// Frontend
// 「システムエラーが発生しました。しばらくしてから再度お試しください。」トースト表示
// console.error に詳細を出力
```

---

### 9. DatabaseError (500 INTERNAL_SERVER_ERROR)

**概要**: データベース操作エラー

**発生条件**:
- Prismaエラー（自動変換）
- データベース接続エラー
- トランザクション失敗

**フロントエンド処理**:
- 一般的なシステムエラーメッセージを表示
- エラーの詳細はコンソールにログ出力
- 現在のページに留まる

**実装例**:
```typescript
// Prismaミドルウェアで自動的に変換される
// P2002 (Unique constraint) → ConflictError
// P2025 (Record not found) → NotFoundError
// その他 → DatabaseError

// Frontend
// 「システムエラーが発生しました。しばらくしてから再度お試しください。」トースト表示
```

---

### 10. InternalError (500 INTERNAL_SERVER_ERROR)

**概要**: 予期しない内部エラー

**発生条件**:
- プログラムのバグ
- 未処理の例外
- 予期しないエラー

**フロントエンド処理**:
- 一般的なシステムエラーメッセージを表示
- エラーの詳細はコンソールにログ出力
- 開発環境では詳細なスタックトレースを表示

**実装例**:
```typescript
// Backend
throw new InternalError('予期しないエラーが発生しました')

// Frontend
// 「システムエラーが発生しました。しばらくしてから再度お試しください。」トースト表示
// console.error に詳細を出力
```

---

### 11. DomainError (400 BAD_REQUEST)

**概要**: ドメインルール違反

**発生条件**:
- ドメインロジックの制約違反
- ドメイン固有の検証エラー

**フロントエンド処理**:
- 赤色のエラートーストを表示
- 具体的なドメインルール違反の内容を表示
- 現在のページに留まる

**実装例**:
```typescript
// Backend
if (requestedSeats > availableSeats) {
  throw new DomainError(`残席数${availableSeats}を超える予約はできません`)
}

// Frontend
// 「残席数10を超える予約はできません」トースト表示
```

## フロントエンド実装詳細

### リダイレクト先の設定

リダイレクト先は `src/const/config.ts` で定数管理されています：

```typescript
export const NOT_AUTH_REDIRECT_URL = '/signin'  // 認証エラー時のリダイレクト先
```

### リトライ

```typescript
queries: {
  retry: (failureCount, error) => {
    // 認証・認可エラーはリトライしない
    if (error instanceof TRPCClientError) {
      if (
        error.data?.code === 'UNAUTHORIZED' ||
        error.data?.code === 'FORBIDDEN'
      ) {
        return false
      }
    }
    // その他のエラーは3回までリトライ
    return failureCount < 3
  }
}
```

## Prismaエラーの自動変換

Prismaミドルウェア（`prisma/prismaClient.ts`）で自動的に以下の変換が行われます：

| Prismaエラーコード | 説明 | 変換先 |
|-----------------|------|--------|
| P2002 | ユニーク制約違反 | ConflictError |
| P2025 | レコード未検出 | NotFoundError |
| P2003 | 外部キー制約違反 | ValidationError |
| その他 | 不明なデータベースエラー | DatabaseError |

## テスト環境

開発環境では `/dev/error-test` ページで各種エラーをテストできます。

## 実装チェックリスト

### 新しいエラー処理を実装する際のチェックリスト
- [ ] 定義されたエラークラスを選択
- [ ] エラーメッセージは日本語で具体的に記述

### エラーハンドリングのベストプラクティス

1. **エラーメッセージは具体的に**
   ```typescript
   // ❌ Bad
   throw new Error('エラーが発生しました')
   
   // ✅ Good
   throw new ValidationError('メールアドレスの形式が正しくありません')
   ```

2. **定義されたエラークラスを使用**
   ```typescript
   // ❌ Bad
   throw new Error('権限がありません')
   
   // ✅ Good
   throw new AuthorizationError('管理者権限が必要です')
   ```

3. **Prismaエラーは自動処理に任せる**
   ```typescript
   // ❌ Bad (不要なtry-catch)
   try {
     return await prisma.user.findMany()
   } catch (error) {
     throw handlePrismaError(error)
   }
   
   // ✅ Good (自動処理)
   return await prisma.user.findMany()
   ```

4. **エラーは明示的に**
   ```typescript
   // ✅ Good
   const user = await userRepository.findUnique(id)
   if (!user) throw new NotFoundError('ユーザー')
   ```

# エラーハンドリング カスタマイズガイド

## 1. 新しいエラークラスを追加する

```typescript
// server/lib/errors.ts に追加
export class PaymentError extends AppError {
  constructor(message = '決済処理に失敗しました') {
    super('PAYMENT_REQUIRED', message)  // 402 Payment Required
  }
}
```

## 2. フロントエンドの処理を追加する

```typescript
// lib/trpc/client-api.tsx の handleErrorByCode() に追加
case 'PAYMENT_REQUIRED':
  showErrorNotification(message)
  // 決済ページへリダイレクト
  window.location.href = '/payment'
  break
```

## 3. リトライ設定のカスタマイズ

### デフォルトのリトライ設定を変更

```typescript
// lib/trpc/client-api.tsx の QueryClient設定
new QueryClient({
  defaultOptions: {
    queries: {
      retry: (failureCount, error) => {
        // 認証・認可エラーはリトライしない
        if (error instanceof TRPCClientError) {
          const code = error.data?.code
          if (code === 'UNAUTHORIZED' || code === 'FORBIDDEN') {
            return false
          }
          // レート制限エラーは5回までリトライ
          if (code === 'TOO_MANY_REQUESTS') {
            return failureCount < 5
          }
        }
        // その他のエラーは3回までリトライ（デフォルト）
        return failureCount < 3
      },
      // リトライ間隔の設定（指数バックオフ）
      retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000)
    }
  }
})
```

### 特定のmutationでリトライを無効化

```typescript
const mutation = clientApi.user.create.useMutation({
  retry: false,  // このmutationはリトライしない
  // または条件付きリトライ
  retry: (failureCount, error) => {
    // カスタムリトライロジック
    return failureCount < 2
  }
})
```

## 4. リダイレクト設定のカスタマイズ

### リダイレクト先URLの変更

```typescript
// src/const/config.ts で定数を変更
export const NOT_AUTH_REDIRECT_URL = '/auth/login'  // デフォルト: '/signin'
export const ADMIN_REDIRECT_URL = '/dashboard'  // 管理者ページからの退出先
export const PAYMENT_REDIRECT_URL = '/billing'  // 決済エラー時のリダイレクト先
```

### エラーコード別のリダイレクト設定

```typescript
// lib/trpc/client-api.tsx の handleErrorByCode() をカスタマイズ
import { 
  NOT_AUTH_REDIRECT_URL,
  ADMIN_REDIRECT_URL,
  PAYMENT_REDIRECT_URL 
} from '@/const/config'

function handleErrorByCode(error: unknown): void {
  if (error instanceof TRPCClientError) {
    const code = error.data?.code
    const message = getErrorMessage(error)

    switch (code) {
      case 'UNAUTHORIZED': {
        showWarningNotification(message)
        // リダイレクト前の処理をカスタマイズ
        const currentPath = window.location.pathname + window.location.search
        
        // 特定のパスではリダイレクトしない
        const excludePaths = ['/public', '/about', '/help']
        if (excludePaths.some(path => currentPath.startsWith(path))) {
          return
        }
        
        // リダイレクト先の判定ロジックをカスタマイズ
        if (currentPath.startsWith('/premium')) {
          sessionStorage.setItem('redirectAfterLogin', currentPath)
          window.location.href = '/premium/login'
        } else {
          sessionStorage.setItem('redirectAfterLogin', currentPath)
          setTimeout(() => {
            window.location.href = NOT_AUTH_REDIRECT_URL
          }, 1500)
        }
        break
      }

      case 'FORBIDDEN':
        showErrorNotification(message)
        // 権限不足時のリダイレクトをカスタマイズ
        if (window.location.pathname.startsWith('/admin')) {
          setTimeout(() => {
            window.location.href = ADMIN_REDIRECT_URL
          }, 2000)
        } else if (window.location.pathname.startsWith('/premium')) {
          // プレミアム機能へのアクセス拒否
          setTimeout(() => {
            window.location.href = '/upgrade'
          }, 2000)
        }
        break
    }
  }
}
```

## 5. トースト通知のカスタマイズ

### トーストの表示設定を変更

```typescript
// util/notification.ts で通知設定をカスタマイズ
import { notifications } from '@mantine/notifications'

export const showErrorNotification = (message: string) => {
  notifications.show({
    title: 'エラー',
    message,
    color: 'red',
    position: 'top-right',  // 表示位置
    autoClose: 5000,  // 自動で閉じるまでの時間（ms）
    withCloseButton: true,  // 閉じるボタンの表示
    icon: <IconX />,  // カスタムアイコン
  })
}

export const showWarningNotification = (message: string) => {
  notifications.show({
    title: '警告',
    message,
    color: 'yellow',
    position: 'top-center',
    autoClose: 3000,
    withCloseButton: true,
    icon: <IconAlertTriangle />,
  })
}

// エラーレベル別の通知関数
export const showCriticalError = (message: string) => {
  notifications.show({
    title: '重大なエラー',
    message,
    color: 'red',
    position: 'top-center',
    autoClose: false,  // 自動で閉じない
    withCloseButton: true,
    styles: {
      root: { backgroundColor: '#ff0000' },
      title: { color: 'white' },
      description: { color: 'white' }
    }
  })
}
```

### エラーコード別のトースト表示

```typescript
// lib/trpc/client-api.tsx でエラーコード別にトーストをカスタマイズ
import { 
  showErrorNotification, 
  showWarningNotification,
  showInfoNotification,
  showCriticalError 
} from '@/util/notification'

function handleErrorByCode(error: unknown): void {
  if (error instanceof TRPCClientError) {
    const code = error.data?.code
    const message = getErrorMessage(error)

    switch (code) {
      case 'TOO_MANY_REQUESTS':
        // レート制限は情報として表示
        showInfoNotification(message)
        break
        
      case 'INTERNAL_SERVER_ERROR':
        // 内部エラーは重大エラーとして表示
        showCriticalError('システムに問題が発生しました。サポートにお問い合わせください。')
        // エラーIDを生成して表示
        const errorId = `ERR_${Date.now()}`
        console.error(`Error ID: ${errorId}`, error)
        break
        
      case 'CONFLICT':
        // 競合エラーは詳細情報付きで表示
        showErrorNotification(message)
        // 追加のヘルプテキストを表示
        setTimeout(() => {
          showInfoNotification('データを更新してから再度お試しください')
        }, 1000)
        break
    }
  }
}
```

## 6. エラーログのカスタマイズ

```typescript
// lib/trpc/client-api.tsx にエラーログ機能を追加
interface ErrorLog {
  timestamp: Date
  code: string
  message: string
  url: string
  userId?: string
}

// エラーログをサーバーに送信
async function logError(error: TRPCClientError) {
  const errorLog: ErrorLog = {
    timestamp: new Date(),
    code: error.data?.code || 'UNKNOWN',
    message: error.message,
    url: window.location.href,
    userId: getUserId()  // 実装に応じて取得
  }
  
  // 開発環境ではコンソールに出力
  if (process.env.NODE_ENV === 'development') {
    console.table(errorLog)
  }
  
  // 本番環境ではエラー監視サービスに送信
  if (process.env.NODE_ENV === 'production') {
    // Sentryなどに送信
    // Sentry.captureException(error, { extra: errorLog })
  }
}

// QueryClientの設定に追加
new QueryClient({
  defaultOptions: {
    mutations: {
      onError: (error) => {
        if (error instanceof TRPCClientError) {
          logError(error)  // エラーログを記録
        }
        handleErrorByCode(error)
      }
    }
  }
})
```

## 7. セッションストレージのカスタマイズ

```typescript
// lib/trpc/client-api.tsx でセッション管理をカスタマイズ
const SESSION_KEYS = {
  REDIRECT_AFTER_LOGIN: 'redirectAfterLogin',
  ERROR_COUNT: 'errorCount',
  LAST_ERROR_TIME: 'lastErrorTime'
} as const

// エラー発生回数の記録
function recordErrorOccurrence(code: string) {
  const errorCount = parseInt(sessionStorage.getItem(SESSION_KEYS.ERROR_COUNT) || '0')
  sessionStorage.setItem(SESSION_KEYS.ERROR_COUNT, String(errorCount + 1))
  sessionStorage.setItem(SESSION_KEYS.LAST_ERROR_TIME, new Date().toISOString())
  
  // 短時間に多くのエラーが発生した場合の処理
  if (errorCount > 10) {
    showCriticalError('エラーが頻発しています。ページを再読み込みしてください。')
    setTimeout(() => {
      window.location.reload()
    }, 3000)
  }
}

// リダイレクト後の復帰処理
function handlePostLoginRedirect() {
  const redirectUrl = sessionStorage.getItem(SESSION_KEYS.REDIRECT_AFTER_LOGIN)
  if (redirectUrl) {
    sessionStorage.removeItem(SESSION_KEYS.REDIRECT_AFTER_LOGIN)
    window.location.href = redirectUrl
  }
}
```
