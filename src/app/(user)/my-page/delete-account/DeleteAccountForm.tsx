'use client'

import { useState, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { Button, TextInput, Stack, Text, Checkbox, Group } from '@mantine/core'
import { notifications } from '@mantine/notifications'
import { clientApi } from '~/lib/trpc/client-api'
import { signOut } from '~/lib/auth/browser'
import { FadeIn, TapReaction } from '@/components/animation'

type DeleteAccountFormProps = {
  userEmail: string
}

export function DeleteAccountForm({ userEmail }: DeleteAccountFormProps) {
  const router = useRouter()
  const [confirmText, setConfirmText] = useState('')
  const [isConfirmed, setIsConfirmed] = useState(false)
  const deleteAccountMutation = clientApi.user.user.deleteSelf.useMutation()

  const handleDelete = useCallback(async () => {
    if (confirmText !== 'DELETE') {
      notifications.show({
        title: 'エラー',
        message: '確認テキストが正しくありません',
        color: 'red'
      })
      return
    }

    if (!isConfirmed) {
      notifications.show({
        title: 'エラー',
        message: 'チェックボックスを確認してください',
        color: 'red'
      })
      return
    }

    await deleteAccountMutation.mutateAsync({ confirmText })

    // 抽象化層からサインアウト
    await signOut()

    notifications.show({
      title: 'アカウント削除完了',
      message: 'アカウントが正常に削除されました',
      color: 'green'
    })

    // ページをリフレッシュしてログイン状態を更新
    window.location.href = '/'
  }, [confirmText, isConfirmed, deleteAccountMutation, router])

  return (
    <Stack>
      <FadeIn>
        <div>
          <Text size="sm" fw={500} mb="xs">
            現在のメールアドレス
          </Text>
          <Text size="sm" c="dimmed">
            {userEmail}
          </Text>
        </div>
      </FadeIn>

      <FadeIn delay={0.1}>
        <div>
          <Text size="sm" fw={500} mb="xs">
            削除を確認するため、以下のテキストを入力してください
          </Text>
          <Text size="lg" fw={700} c="red" mb="xs">
            DELETE
          </Text>
          <TextInput
            placeholder="DELETEと入力してください"
            value={confirmText}
            onChange={(e) => setConfirmText(e.target.value)}
            error={
              confirmText && confirmText !== 'DELETE'
                ? '正しいテキストを入力してください'
                : undefined
            }
          />
        </div>
      </FadeIn>

      <FadeIn delay={0.2}>
        <Checkbox
          label="アカウントを削除することに同意します"
          checked={isConfirmed}
          onChange={(e) => setIsConfirmed(e.currentTarget.checked)}
        />
      </FadeIn>

      <FadeIn delay={0.3}>
        <Group>
          <TapReaction style={{ width: '100%' }}>
            <Button
              color="red"
              onClick={handleDelete}
              loading={deleteAccountMutation.isPending}
              disabled={confirmText !== 'DELETE' || !isConfirmed}
              fullWidth
            >
              アカウントを削除する
            </Button>
          </TapReaction>
        </Group>
      </FadeIn>

      <Button
        variant="default"
        onClick={() => router.push('/my-page')}
        fullWidth
      >
        キャンセル
      </Button>
    </Stack>
  )
}
