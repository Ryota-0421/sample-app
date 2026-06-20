import { TRPCError } from '@trpc/server'

/**
 * アプリケーション共通エラークラス
 * TRPCErrorを継承し、統一的なエラーハンドリングを実現
 */
export class AppError extends TRPCError {
  constructor(code: TRPCError['code'], message: string, cause?: unknown) {
    super({ code, message, cause })
  }
}

/**
 * バリデーションエラー (400 BAD_REQUEST)
 *
 * 使用場面:
 * - 入力値の検証に失敗した場合
 * - 必須パラメータが不足している場合
 * - データ形式が不正な場合
 *
 * フロントエンド処理:
 * - エラーメッセージをトーストで表示
 * - フォームのエラー箇所をハイライト
 * - 入力値の修正を促す
 *
 * @example
 * throw new ValidationError('メールアドレスの形式が正しくありません')
 */
export class ValidationError extends AppError {
  constructor(message: string, cause?: unknown) {
    super('BAD_REQUEST', message, cause)
  }
}

/**
 * 認証エラー (401 UNAUTHORIZED)
 *
 * 使用場面:
 * - ログインが必要なリソースに未認証でアクセス
 * - セッションが期限切れ
 * - 無効な認証トークン
 *
 * フロントエンド処理:
 * - ログインページへリダイレクト
 * - 元のURLを保存し、ログイン後に戻る
 * - セッション切れの場合は再ログインを促す
 *
 * @example
 * throw new AuthenticationError('ログインが必要です')
 * throw new AuthenticationError('セッションの有効期限が切れました')
 */
export class AuthenticationError extends AppError {
  constructor(message = 'ログインが必要です') {
    super('UNAUTHORIZED', message)
  }
}

/**
 * 認可エラー (403 FORBIDDEN)
 *
 * 使用場面:
 * - 権限不足でリソースにアクセスできない
 * - 管理者限定機能への一般ユーザーのアクセス
 * - 他ユーザーのプライベートリソースへのアクセス
 *
 * フロントエンド処理:
 * - エラーメッセージをトーストで表示
 * - ホームページまたは前のページへリダイレクト
 * - 権限アップグレードの案内を表示（必要に応じて）
 *
 * @example
 * throw new AuthorizationError('管理者権限が必要です')
 * throw new AuthorizationError('このリソースへのアクセス権限がありません')
 */
export class AuthorizationError extends AppError {
  constructor(message = '権限がありません') {
    super('FORBIDDEN', message)
  }
}

/**
 * リソース未検出エラー (404 NOT_FOUND)
 *
 * 使用場面:
 * - 指定されたIDのリソースが存在しない
 * - 削除済みのリソースへのアクセス
 * - 間違ったURLパラメータ
 *
 * フロントエンド処理:
 * - 404ページを表示
 * - エラーメッセージをトーストで表示
 * - 一覧ページへの戻るリンクを提供
 *
 * @example
 * throw new NotFoundError('ユーザー')
 * throw new NotFoundError('投稿')
 */
export class NotFoundError extends AppError {
  constructor(resource: string) {
    super('NOT_FOUND', `${resource}が見つかりません`)
  }
}

/**
 * 競合エラー (409 CONFLICT)
 *
 * 使用場面:
 * - ユニーク制約違反（重複するメールアドレスなど）
 * - 削除できない参照関係のあるリソース
 * - 同時更新による競合
 *
 * フロントエンド処理:
 * - エラーメッセージをトーストで表示
 * - 競合内容を具体的に説明
 * - 代替アクションを提案
 *
 * @example
 * throw new ConflictError('このメールアドレスは既に登録されています')
 * throw new ConflictError('このタグは投稿で使用されているため削除できません')
 */
export class ConflictError extends AppError {
  constructor(message: string) {
    super('CONFLICT', message)
  }
}

/**
 * レート制限エラー (429 TOO_MANY_REQUESTS)
 *
 * 使用場面:
 * - API呼び出し回数が制限を超えた
 * - 短時間での大量リクエスト
 * - DDoS攻撃の防御
 *
 * フロントエンド処理:
 * - 警告メッセージをトーストで表示
 * - リトライまでの待機時間を表示
 * - 自動リトライの実装（指数バックオフ）
 *
 * @example
 * throw new RateLimitError('リクエスト回数が制限を超えました。1分後に再試行してください')
 */
export class RateLimitError extends AppError {
  constructor(message = 'リクエスト回数が制限を超えました') {
    super('TOO_MANY_REQUESTS', message)
  }
}

/**
 * 外部サービスエラー (500 INTERNAL_SERVER_ERROR)
 *
 * 使用場面:
 * - Supabase認証エラー
 * - 外部API連携エラー
 * - メール送信サービスエラー
 *
 * フロントエンド処理:
 * - エラーメッセージをトーストで表示
 * - リトライボタンを提供
 * - サポート連絡先を案内（重要な場合）
 *
 * @example
 * throw new ExternalServiceError('Supabase', error)
 * throw new ExternalServiceError('SendGrid', error)
 */
export class ExternalServiceError extends AppError {
  constructor(service: string, cause?: unknown) {
    super('INTERNAL_SERVER_ERROR', `${service}でエラーが発生しました`, cause)
  }
}

/**
 * データベースエラー (500 INTERNAL_SERVER_ERROR)
 *
 * 使用場面:
 * - データベース接続エラー
 * - クエリ実行エラー
 * - トランザクション失敗
 *
 * フロントエンド処理:
 * - 一般的なエラーメッセージを表示（詳細は隠蔽）
 * - 自動リトライ（可能な場合）
 * - 管理者への通知（本番環境）
 *
 * @example
 * throw new DatabaseError('INSERT', error)
 * throw new DatabaseError('トランザクション', error)
 */
export class DatabaseError extends AppError {
  constructor(operation: string, cause?: unknown) {
    super(
      'INTERNAL_SERVER_ERROR',
      `データベース操作でエラーが発生しました: ${operation}`,
      cause
    )
  }
}

/**
 * 一時的な障害エラー (408 TIMEOUT)
 *
 * 使用場面:
 * - ネットワークタイムアウト
 * - 一時的なサービス障害
 * - リソースの一時的な利用不可
 *
 * フロントエンド処理:
 * - 警告メッセージをトーストで表示
 * - 自動リトライ（3回まで、指数バックオフ）
 * - 手動リトライボタンを提供
 *
 * @example
 * throw new TransientError('サーバーが一時的に利用できません')
 */
export class TransientError extends AppError {
  constructor(
    message = '一時的な障害が発生しました。しばらくしてから再試行してください',
    cause?: unknown
  ) {
    super('TIMEOUT', message, cause)
  }
}

/**
 * 内部エラー (500 INTERNAL_SERVER_ERROR)
 *
 * 使用場面:
 * - 予期しないエラー
 * - プログラムのバグ
 * - 未処理の例外
 *
 * フロントエンド処理:
 * - 一般的なエラーメッセージを表示
 * - エラーIDを表示（サポート問い合わせ用）
 * - 開発環境では詳細なスタックトレースを表示
 *
 * @example
 * throw new InternalError('予期しないエラーが発生しました')
 */
export class InternalError extends AppError {
  constructor(message = '内部エラーが発生しました', cause?: unknown) {
    super('INTERNAL_SERVER_ERROR', message, cause)
  }
}

/**
 * ドメインエラー (400 BAD_REQUEST)
 *
 * 使用場面:
 * - ドメインルール違反
 * - ドメインロジックの制約違反
 * - ドメイン固有の検証エラー
 *
 * フロントエンド処理:
 * - 具体的なエラーメッセージをトーストで表示
 * - ドメインルールの説明を提供
 * - 正しい操作方法を案内
 *
 * @example
 * throw new DomainError('在庫数を超える注文はできません')
 * throw new DomainError('予約可能時間外です')
 */
export class DomainError extends AppError {
  constructor(message: string, cause?: unknown) {
    super('BAD_REQUEST', message, cause)
  }
}

/**
 * ビジネスエラー (400 BAD_REQUEST)
 *
 * 使用場面:
 * - ビジネスルール違反
 * - ユニーク制約違反（重複登録など）
 * - ドメインロジック違反
 *
 * フロントエンド処理:
 * - エラーメッセージをトーストで表示
 * - ユーザーに具体的な修正方法を案内
 *
 * @example
 * throw new BusinessError('DUPLICATE', '既に登録済みです')
 * throw new BusinessError('STOCK_SHORTAGE', '在庫が不足しています')
 */
export class BusinessError extends AppError {
  constructor(
    public readonly errorCode: string,
    message: string,
    cause?: unknown
  ) {
    super('BAD_REQUEST', message, cause)
  }
}

/**
 * Prisma P2025エラーかどうかを判定
 */
function isPrismaNotFoundError(error: unknown): boolean {
  return (
    error !== null &&
    typeof error === 'object' &&
    'code' in error &&
    (error as { code: string }).code === 'P2025'
  )
}

/**
 * P2025エラーをNotFoundErrorに変換するラッパー
 * update/deleteでレコードが存在しない場合にNotFoundErrorを投げる
 *
 * @example
 * ```typescript
 * async update(id: string, data: Prisma.UserUpdateInput) {
 *   return withNotFoundHandler('ユーザー', () =>
 *     prisma.user.update({ where: { id }, data })
 *   )
 * }
 * ```
 */
export async function withNotFoundHandler<T>(
  resourceName: string,
  operation: () => Promise<T>
): Promise<T> {
  try {
    return await operation()
  } catch (error) {
    if (isPrismaNotFoundError(error)) {
      throw new NotFoundError(resourceName)
    }
    throw error
  }
}

/**
 * Prismaエラーをアプリケーションエラーに変換
 */
export function handlePrismaError(error: unknown): AppError {
  if (error && typeof error === 'object' && 'code' in error) {
    const prismaError = error as { code: string; meta?: { target?: string[] } }

    switch (prismaError.code) {
      case 'P2002': // Unique constraint violation
        return new BusinessError(
          'DUPLICATE',
          '既に登録されているデータです',
          error
        )
      case 'P2025': // Record not found
        return new NotFoundError('データ')
      case 'P2003': // Foreign key constraint violation
        return new ValidationError('関連するデータが存在しません')
      case 'P2034': // Transaction conflict (write conflict)
        return new TransientError(
          'データの更新で競合が発生しました。再試行してください',
          error
        )
      case 'P2031': // Query timeout
        return new TransientError(
          'データベース処理がタイムアウトしました。再試行してください',
          error
        )
      default:
        return new DatabaseError('データ操作', error)
    }
  }

  return new DatabaseError('不明なエラー', error)
}
