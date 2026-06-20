import { useEffect, useState, useMemo } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { httpBatchLink, TRPCClientError } from '@trpc/client'
import { createTRPCReact } from '@trpc/react-query'
import type { AppRouter } from '~/server/router'
import { supabase } from './supabase'
import superjson from 'superjson'
import Constants from 'expo-constants'
import type { Session } from '@supabase/supabase-js'
import { Alert } from 'react-native'
import * as Sentry from '@sentry/react-native'

export const nativeApi = createTRPCReact<AppRouter>({})

// デフォルトエラーハンドラー
const handleDefaultError = (error: unknown, context: 'query' | 'mutation') => {
  console.error(`${context} error:`, error)

  if (error instanceof TRPCClientError) {
    // 認証エラーの場合は自動でリダイレクト処理（useAuthで処理されるのでここでは警告のみ）
    if (
      error.data?.code === 'UNAUTHORIZED' ||
      error.data?.code === 'FORBIDDEN'
    ) {
      console.warn(
        'Authentication error detected, redirect should be handled by useAuth'
      )
      return
    }

    // バリデーションエラー
    if (error.data?.code === 'BAD_REQUEST') {
      Alert.alert('入力エラー', error.message || '入力内容を確認してください')
      return
    }

    // サーバーエラー（Web 側 onError で Sentry 送信済みなのでここでは送らない）
    if (error.data?.code === 'INTERNAL_SERVER_ERROR') {
      Alert.alert('サーバーエラー', 'しばらく時間をおいて再度お試しください')
      return
    }

    // その他のtRPCエラー
    Alert.alert('エラー', error.message || '予期しないエラーが発生しました')
    return
  }

  // tRPC 以外のエラー（ネットワーク / fetch 失敗 / JSON parse 等）は
  // Native でしか観測できないため Sentry に送信
  Sentry.captureException(error, {
    tags: {
      trpc_context: context,
      error_kind: 'non_trpc_client_error'
    }
  })

  // 一般的なエラー
  Alert.alert('エラー', '予期しないエラーが発生しました')
}

// 成功メッセージ表示のヘルパー
export const showSuccess = (message: string) => {
  Alert.alert('成功', message, [{ text: 'OK' }])
}

/**
 * tRPCの使用方法
 *
 * 基本的な使用方法：
 * ```typescript
 * // エラーハンドリングは自動で適用される
 * const mutation = nativeApi.user.create.useMutation({
 *   onSuccess: () => showSuccess('作成しました')
 * })
 * ```
 *
 * カスタムエラーハンドリングが必要な場合：
 * ```typescript
 * const mutation = nativeApi.user.create.useMutation({
 *   onError: (error) => {
 *     // カスタムエラー処理（デフォルトを上書き）
 *     console.log('Custom error handling')
 *   },
 *   onSuccess: () => showSuccess('作成しました')
 * })
 * ```
 *
 * 成功メッセージが不要な場合：
 * ```typescript
 * const mutation = nativeApi.user.create.useMutation()
 * // エラーハンドリングのみ自動適用される
 * ```
 */

// カスタムフック：デフォルトエラーハンドリングを無効化したい場合に使用
export const useCustomTRPC = () => {
  return {
    // エラーハンドリングを無効化したmutation
    // biome-ignore lint/suspicious/noExplicitAny: options can be any mutation options
    mutationWithoutDefaultError: (options: any) => ({
      ...options,
      onError: options.onError || (() => {}) // デフォルトエラーハンドリングを上書き
    })
  }
}

export function NativeTRPCProvider({
  children
}: {
  children: React.ReactNode
}) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          mutations: {
            onError: (error: unknown) => {
              handleDefaultError(error, 'mutation')
            }
          },
          queries: {
            retry: (failureCount, error) => {
              // 認証エラーの場合はリトライしない
              if (error instanceof TRPCClientError) {
                console.error('[Native tRPC] Query error:', {
                  code: error.data?.code,
                  message: error.message,
                  failureCount
                })
                if (
                  error.data?.code === 'UNAUTHORIZED' ||
                  error.data?.code === 'FORBIDDEN'
                ) {
                  return false
                }
              } else {
                console.error(
                  '[Native tRPC] Query error (not TRPCClientError):',
                  error
                )
              }
              // その他のエラーは3回までリトライ
              return failureCount < 3
            },

            refetchOnWindowFocus: false,
            staleTime: 5 * 60 * 1000 // 5分間キャッシュ
          }
        }
      })
  )

  // 開発環境では、iOSシミュレーター/実機から接続できるようにIPアドレスを使用
  // 本番環境では環境変数で設定されたURLを使用
  const getOrigin = () => {
    // 環境変数が設定されている場合はそれを使用
    const envOrigin =
      Constants.expoConfig?.extra?.EXPO_PUBLIC_ORIGIN ||
      process.env.EXPO_PUBLIC_ORIGIN

    return envOrigin
  }

  const origin = getOrigin()
  const url = `${origin}/api/trpc`
  console.log('[Native tRPC] Config:', {
    url,
    origin,
    isDev: __DEV__,
    envOrigin:
      Constants.expoConfig?.extra?.EXPO_PUBLIC_ORIGIN ||
      process.env.EXPO_PUBLIC_ORIGIN
  })

  const [session, setSession] = useState<Session | null>(null)

  const trpcClient = useMemo(
    () =>
      nativeApi.createClient({
        links: [
          httpBatchLink({
            url,
            transformer: superjson,
            async headers() {
              const headers: Record<string, string> = {
                'x-platform-type': 'react-native'
              }

              if (session?.access_token) {
                headers.Authorization = `Bearer ${session.access_token}`
                console.log('[Native tRPC] Request with auth token')
              } else {
                console.log('[Native tRPC] Request without auth token')
              }

              console.log('[Native tRPC] Request headers:', {
                url,
                hasAuth: !!session?.access_token,
                platformType: 'react-native'
              })

              return headers
            }
          })
        ]
      }),
    [url, session]
  )

  useEffect(() => {
    // 初回のセッション取得
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
    })

    // Supabaseの認証状態の変更を監視
    const authListener = supabase.auth.onAuthStateChange(
      (_event, newSession) => {
        setSession(newSession)
      }
    )

    // クリーンアップ関数でリスナーを解除
    return () => {
      authListener.data.subscription.unsubscribe()
    }
  }, [])

  return (
    <nativeApi.Provider client={trpcClient} queryClient={queryClient}>
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    </nativeApi.Provider>
  )
}
