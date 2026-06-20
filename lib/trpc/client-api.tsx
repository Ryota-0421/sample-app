'use client'

import { createTRPCReact } from '@trpc/react-query'
import type { AppRouter } from '~/server/router'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { httpBatchLink } from '@trpc/client'
import { TRPCClientError } from '@trpc/client'
import { useState } from 'react'
import superjson from 'superjson'
import {
  showErrorNotification,
  showWarningNotification
} from '~/src/util/notification'
import { NOT_AUTH_REDIRECT_URL } from '~/src/const/config'

export const clientApi = createTRPCReact<AppRouter>({})

// エラーメッセージを取得する関数
function getErrorMessage(error: unknown): string {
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

/**
 * エラーコードに応じた処理
 *
 * @param error - 発生したエラー
 * @returns void
 */
function handleErrorByCode(error: unknown): void {
  if (error instanceof TRPCClientError) {
    const code = error.data?.code
    const message = getErrorMessage(error)

    switch (code) {
      case 'UNAUTHORIZED': {
        // 認証エラー: ログインページへリダイレクト
        showWarningNotification(message)
        // 現在のURLを保存してログイン後に戻れるようにする
        const currentPath = window.location.pathname + window.location.search
        if (
          currentPath !== NOT_AUTH_REDIRECT_URL &&
          !currentPath.startsWith('/auth')
        ) {
          sessionStorage.setItem('redirectAfterLogin', currentPath)
          // 少し遅延を入れてからリダイレクト（トースト表示のため）
          setTimeout(() => {
            window.location.href = NOT_AUTH_REDIRECT_URL
          }, 1500)
        }
        break
      }

      case 'FORBIDDEN':
        // 認可エラー: 権限不足の警告を表示
        showErrorNotification(message)
        // 管理者ページから一般ユーザーを追い出す
        if (window.location.pathname.startsWith('/admin')) {
          setTimeout(() => {
            window.location.href = '/'
          }, 2000)
        }
        break

      case 'NOT_FOUND':
        // リソース未検出: エラー表示のみ
        showErrorNotification(message)
        break

      case 'CONFLICT':
        // 競合エラー: 詳細な説明を表示
        showErrorNotification(message)
        break

      case 'TOO_MANY_REQUESTS':
        // レート制限: 待機を促す
        showWarningNotification(message)
        break

      case 'TIMEOUT':
        // タイムアウト: リトライを促す
        showWarningNotification(message)
        break

      case 'BAD_REQUEST':
        // バリデーション/ドメインエラー: 詳細を表示
        showErrorNotification(message)
        break

      case 'INTERNAL_SERVER_ERROR':
        // 内部エラー: 一般的なメッセージ（詳細は隠蔽）
        showErrorNotification(
          'システムエラーが発生しました。しばらくしてから再度お試しください。'
        )
        console.error('Internal server error:', error)
        break

      default:
        // その他のエラー
        showErrorNotification(message)
        break
    }
  } else {
    // TRPCエラー以外
    showErrorNotification(getErrorMessage(error))
  }
}

export function TRPCProvider({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          mutations: {
            onError: (error) => {
              console.error('Mutation error:', error)
              // エラーコードに応じた処理を実行
              handleErrorByCode(error)
            }
          },
          queries: {
            retry: (failureCount, error) => {
              // 認証エラーの場合はリトライしない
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
        }
      })
  )

  const [trpcClient] = useState(() =>
    clientApi.createClient({
      links: [
        httpBatchLink({
          url: '/api/trpc',
          transformer: superjson,
          fetch: (url, options) => {
            // CORS 設定を含めた fetch のカスタマイズ
            return fetch(url, {
              ...(options as RequestInit),
              credentials: 'include' // 認証情報（Cookieなど）を含める
            })
          }
        })
      ]
    })
  )

  return (
    <clientApi.Provider client={trpcClient} queryClient={queryClient}>
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    </clientApi.Provider>
  )
}
