import { useErrorHandler } from './useErrorHandler'

/**
 * tRPCクエリ・ミューテーション用のエラーハンドリングフック
 * 各コンポーネントでuseQuery/useMutationのonErrorオプションに渡して使用
 */
export function useTRPCErrorHandling() {
  const { handleErrorByCode, handleNetworkError } = useErrorHandler()

  // ミューテーション用のエラーハンドラー（積極的にエラー表示）
  const handleMutationError = (error: unknown) => {
    console.error('Mutation error:', error)
    handleErrorByCode(error)
  }

  // クエリ用のエラーハンドラー（重要なエラーのみ表示）
  const handleQueryError = (error: unknown) => {
    console.error('Query error:', error)

    // TRPCClientErrorの場合は特定のエラーのみ表示
    if (error && typeof error === 'object' && 'data' in error) {
      const trpcError = error as { data?: { code?: string } }
      const code = trpcError.data?.code

      // 重要なエラーのみ表示
      if (
        code === 'UNAUTHORIZED' ||
        code === 'FORBIDDEN' ||
        code === 'INTERNAL_SERVER_ERROR'
      ) {
        handleErrorByCode(error)
      }
    } else {
      // ネットワークエラーなどの場合
      handleNetworkError(error)
    }
  }

  // サイレントクエリ用（エラー表示なし、ログのみ）
  const handleSilentQueryError = (error: unknown) => {
    console.error('Silent query error:', error)
    // エラー表示はしないが、認証エラーの場合のみリダイレクト処理
    if (error && typeof error === 'object' && 'data' in error) {
      const trpcError = error as { data?: { code?: string } }
      const code = trpcError.data?.code

      if (code === 'UNAUTHORIZED') {
        handleErrorByCode(error)
      }
    }
  }

  return {
    handleMutationError,
    handleQueryError,
    handleSilentQueryError
  }
}

/**
 * 使用例:
 *
 * const { handleMutationError, handleQueryError } = useTRPCErrorHandling()
 *
 * // ミューテーション
 * const mutation = nativeApi.user.create.useMutation({
 *   onError: handleMutationError,
 *   onSuccess: () => showSuccessToast('作成しました')
 * })
 *
 * // クエリ（重要なエラーのみ表示）
 * const { data } = nativeApi.user.list.useQuery(
 *   { page: 1 },
 *   { onError: handleQueryError }
 * )
 *
 * // サイレントクエリ（認証エラー以外は表示しない）
 * const { data: profile } = nativeApi.user.profile.useQuery(
 *   undefined,
 *   { onError: handleSilentQueryError }
 * )
 */
