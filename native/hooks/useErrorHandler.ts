import { TRPCClientError } from '@trpc/client'
import { useToast } from './useToast'
import { useAuth } from './useAuth'
import { router } from 'expo-router'

export function useErrorHandler() {
  const { showErrorToast, showWarningToast } = useToast()
  const { signOut } = useAuth()

  // エラーメッセージを取得する関数
  const getErrorMessage = (error: unknown): string => {
    if (error instanceof TRPCClientError) {
      // Zodバリデーションエラーの場合
      if (error.data?.zodError) {
        const fieldErrors = error.data.zodError.fieldErrors
        const firstFieldError = Object.values(fieldErrors)[0]
        if (
          firstFieldError &&
          Array.isArray(firstFieldError) &&
          firstFieldError.length > 0
        ) {
          return firstFieldError[0]
        }
      }

      // カスタムエラーメッセージがある場合
      if (error.message) return error.message

      // エラーコードに基づくデフォルトメッセージ
      switch (error.data?.code) {
        case 'UNAUTHORIZED':
          return 'ログインが必要です'
        case 'FORBIDDEN':
          return '権限がありません'
        case 'NOT_FOUND':
          return 'リソースが見つかりません'
        case 'BAD_REQUEST':
          return '入力内容に誤りがあります'
        case 'CONFLICT':
          return 'データが競合しています'
        case 'TOO_MANY_REQUESTS':
          return 'リクエスト回数が制限を超えました。しばらくお待ちください'
        case 'INTERNAL_SERVER_ERROR':
          return 'サーバーエラーが発生しました'
        default:
          return '予期しないエラーが発生しました'
      }
    }

    if (error instanceof Error) return error.message

    return '予期しないエラーが発生しました'
  }

  // エラーコードに応じた処理
  const handleErrorByCode = async (error: unknown): Promise<void> => {
    if (error instanceof TRPCClientError) {
      const code = error.data?.code
      const message = getErrorMessage(error)

      switch (code) {
        case 'UNAUTHORIZED': {
          // 認証エラー: ログインページへリダイレクト
          showWarningToast(message)

          // サインアウトしてログイン画面に遷移
          setTimeout(async () => {
            await signOut()
            router.replace('/(public)/signin')
          }, 1500)
          break
        }

        case 'FORBIDDEN':
          // 認可エラー: 権限不足の警告を表示
          showErrorToast(message)

          // 管理者画面などから追い出す場合はホーム画面に遷移
          setTimeout(() => {
            router.replace('/(auth)/(tabs)/feed')
          }, 2000)
          break

        case 'NOT_FOUND':
          // リソース未検出: エラー表示のみ
          showErrorToast(message)
          break

        case 'CONFLICT':
          // 競合エラー: 詳細な説明を表示
          showErrorToast(message)
          break

        case 'TOO_MANY_REQUESTS':
          // レート制限: 待機を促す
          showWarningToast(message)
          break

        case 'TIMEOUT':
          // タイムアウト: リトライを促す
          showWarningToast(message)
          break

        case 'BAD_REQUEST':
          // バリデーション/ドメインエラー: 詳細を表示
          showErrorToast(message)
          break

        case 'INTERNAL_SERVER_ERROR':
          // 内部エラー: 一般的なメッセージ（詳細は隠蔽）
          showErrorToast(
            'システムエラーが発生しました。しばらくしてから再度お試しください。'
          )
          console.error('Internal server error:', error)
          break

        default:
          // その他のエラー
          showErrorToast(message)
          break
      }
    } else {
      // TRPCエラー以外
      showErrorToast(getErrorMessage(error))
    }
  }

  // ネットワークエラーの処理
  const handleNetworkError = (error: unknown): void => {
    if (error instanceof Error) {
      if (
        error.message.includes('Network request failed') ||
        error.message.includes('fetch')
      ) {
        showErrorToast(
          'ネットワークエラーが発生しました。接続を確認してください。'
        )
        return
      }
    }

    handleErrorByCode(error)
  }

  return {
    getErrorMessage,
    handleErrorByCode,
    handleNetworkError
  }
}
