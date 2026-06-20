'use client'

import { useCallback } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { signin } from '@/serverActions/auth'
import { notifications } from '@mantine/notifications'
import { signInSchema } from '~/schema/auth'
import type { SignInSchema } from '~/schema/auth'
import { TEST_ACCOUNTS } from '~/const/testAccounts'

// Mantine のコンポーネント
import {
  Box,
  Button,
  TextInput,
  PasswordInput,
  Anchor,
  Text,
  Title,
  Stack,
  Group
} from '@mantine/core'
import { isProd } from '~/util/env'
import { FadeIn, TapReaction } from '~/components/animation'

export function SigninForm() {
  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting }
  } = useForm<SignInSchema>({
    resolver: zodResolver(signInSchema),
    // 開発環境ではテストアカウント(user)を初期値として設定
    defaultValues: !isProd
      ? {
          email: TEST_ACCOUNTS.user.email,
          password: TEST_ACCOUNTS.user.password
        }
      : undefined
  })

  const fillTestAccount = useCallback(
    (accountType: keyof typeof TEST_ACCOUNTS) => {
      const account = TEST_ACCOUNTS[accountType]
      setValue('email', account.email)
      setValue('password', account.password)
    },
    [setValue]
  )

  const onSignInSubmit = useCallback(
    async (data: SignInSchema) => {
      // 二重送信防止: isSubmittingは依存配列から除外
      const result = await signin(data)

      // resultがundefinedの場合は成功してリダイレクト中
      if (!result) return

      if (result.error) {
        !isProd && console.log(result.error)
        // エラーメッセージの解析と日本語化
        let displayMessage = 'ログインに失敗しました'

        // JSONパースを試みる
        try {
          const errorObj = JSON.parse(result.error)
          const errorMessage = errorObj.message || result.error

          // エラーメッセージを日本語に変換
          if (errorMessage.includes('Invalid login credentials')) {
            displayMessage = 'メールアドレスまたはパスワードが正しくありません'
          } else if (errorMessage.includes('Email not confirmed')) {
            displayMessage = 'メールアドレスが確認されていません'
          } else if (errorMessage.includes('User not found')) {
            displayMessage = 'ユーザーが見つかりません'
          } else {
            displayMessage = errorMessage
          }
        } catch {
          // JSONパースに失敗した場合は元のエラーメッセージを使用
          displayMessage = 'ログインに失敗しました'
        }

        notifications.show({
          title: 'ログインエラー',
          message: displayMessage,
          color: 'red'
        })
      }
    },
    [] // 依存配列を空に
  )

  return (
    <FadeIn direction="none">
      <Box>
        <Stack gap="xs" mb="lg">
          <Title order={2} ta="center">
            ログイン
          </Title>
          <Text size="sm" c="dimmed" ta="center">
            アカウントにログインしてください
          </Text>
        </Stack>
        <Stack gap="1rem">
          {!isProd && (
            <Stack gap="xs">
              <Text size="sm" c="dimmed">
                テストアカウント（開発環境のみ）
              </Text>
              <Group gap="xs">
                {(
                  Object.keys(TEST_ACCOUNTS) as Array<
                    keyof typeof TEST_ACCOUNTS
                  >
                ).map((key) => {
                  const labels: Record<string, string> = {
                    admin: '管理者',
                    user: 'ユーザー'
                  }
                  return (
                    <Button
                      key={key}
                      size="xs"
                      variant="light"
                      onClick={() => fillTestAccount(key)}
                      disabled={isSubmitting}
                    >
                      {labels[key]}
                    </Button>
                  )
                })}
              </Group>
            </Stack>
          )}

          <TextInput
            label="メールアドレス"
            placeholder="email"
            {...register('email')}
            error={errors.email?.message}
            disabled={isSubmitting}
          />

          <PasswordInput
            label="パスワード"
            placeholder="password"
            {...register('password')}
            error={errors.password?.message}
            disabled={isSubmitting}
          />

          <TapReaction>
            <Button
              onClick={handleSubmit(onSignInSubmit)}
              loading={isSubmitting}
              variant="filled"
              size="md"
              fullWidth
            >
              ログイン
            </Button>
          </TapReaction>
        </Stack>

        <Stack gap="xs" mt="md" ta="center">
          <TapReaction>
            <Anchor href="/reset-password" size="sm">
              パスワードを忘れた方はこちら
            </Anchor>
          </TapReaction>
          <Text size="sm" c="dimmed">
            アカウントをお持ちでない方は{' '}
            <TapReaction style={{ display: 'inline-block' }}>
              <Anchor href="/signup" size="sm">
                新規登録
              </Anchor>
            </TapReaction>
          </Text>
        </Stack>
      </Box>
    </FadeIn>
  )
}
