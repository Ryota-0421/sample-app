'use client'

import { useState } from 'react'
import {
  Button,
  Stack,
  Paper,
  Title,
  Group,
  NumberInput,
  Alert,
  Text,
  Badge,
  Container
} from '@mantine/core'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { clientApi as api } from '~/lib/trpc/client-api'
import { showSuccessNotification } from '@/util/notification'
import { domainErrorSchema, type DomainErrorInput } from '~/schema/errorTest'

export function ErrorTestContent() {
  const [lastResult, setLastResult] = useState<string | null>(null)

  // ドメインエラーフォーム
  const {
    handleSubmit: handleSubmitDomain,
    formState: { errors: domainErrors },
    setValue: setDomainValue
  } = useForm<DomainErrorInput>({
    resolver: zodResolver(domainErrorSchema),
    defaultValues: {
      seats: 10,
      requestedSeats: 5
    }
  })

  // 各種エラーテスト用のmutation
  const successMutation = api.dev.errorTest.success.useMutation()
  const authenticationMutation =
    api.dev.errorTest.authenticationError.useMutation()
  const customAuthenticationMutation =
    api.dev.errorTest.customAuthenticationError.useMutation()
  const authorizationMutation =
    api.dev.errorTest.authorizationError.useMutation()
  const customAuthorizationMutation =
    api.dev.errorTest.customAuthorizationError.useMutation()
  const notFoundMutation = api.dev.errorTest.notFoundError.useMutation()
  const conflictMutation = api.dev.errorTest.conflictError.useMutation()
  const rateLimitMutation = api.dev.errorTest.rateLimitError.useMutation()
  const databaseMutation = api.dev.errorTest.databaseError.useMutation()
  const standardMutation = api.dev.errorTest.standardError.useMutation()
  const requireAuthMutation = api.dev.errorTest.requireAuth.useMutation()
  const requireAdminMutation = api.dev.errorTest.requireAdmin.useMutation()
  const transientMutation = api.dev.errorTest.transientError.useMutation()
  const internalMutation = api.dev.errorTest.internalError.useMutation()
  const domainMutation = api.dev.errorTest.domainError.useMutation()

  // ユーザー情報取得
  const userInfoQuery = api.auth.user.info.useQuery(undefined, {
    retry: false
  })

  const adminInfoQuery = api.auth.admin.info.useQuery(undefined, {
    retry: false
  })

  const isAuthenticated = userInfoQuery.isSuccess
  const isAdmin = adminInfoQuery.isSuccess

  const handleSuccess = async () => {
    const result = await successMutation.mutateAsync({
      message: 'カスタムメッセージ'
    })
    showSuccessNotification('処理が成功しました')
    setLastResult(JSON.stringify(result, null, 2))
  }

  const handleDomainSubmit = async (data: DomainErrorInput) => {
    const result = await domainMutation.mutateAsync(data)
    showSuccessNotification('座席予約成功')
    setLastResult(JSON.stringify(result, null, 2))
  }

  return (
    <Container size="lg" py="xl">
      <Stack gap="lg">
        <Title order={1}>エラーハンドリングテスト</Title>

        {/* 認証状態 */}
        <Paper p="md" withBorder>
          <Group gap="md">
            <Text fw={600}>認証状態:</Text>
            <Badge color={isAuthenticated ? 'green' : 'gray'}>
              {isAuthenticated ? '認証済み' : '未認証'}
            </Badge>
            {isAuthenticated && (
              <Badge color={isAdmin ? 'blue' : 'gray'}>
                {isAdmin ? '管理者' : '一般ユーザー'}
              </Badge>
            )}
          </Group>
        </Paper>

        {/* 成功レスポンス */}
        <Paper p="md" withBorder>
          <Stack gap="md">
            <Title order={3}>成功レスポンス</Title>
            <Button color="green" onClick={handleSuccess}>
              成功レスポンスをテスト
            </Button>
          </Stack>
        </Paper>

        {/* 認証・認可エラー */}
        <Paper p="md" withBorder>
          <Stack gap="md">
            <Title order={3}>認証・認可エラー</Title>
            <Group>
              <Button
                color="red"
                onClick={() => authenticationMutation.mutateAsync()}
              >
                認証エラー（デフォルト）
              </Button>
              <Button
                color="red"
                onClick={() => customAuthenticationMutation.mutateAsync()}
              >
                認証エラー（カスタム）
              </Button>
            </Group>
            <Group>
              <Button
                color="orange"
                onClick={() => authorizationMutation.mutateAsync()}
                disabled={!isAuthenticated}
              >
                認可エラー（デフォルト）
              </Button>
              <Button
                color="orange"
                onClick={() => customAuthorizationMutation.mutateAsync()}
                disabled={!isAuthenticated}
              >
                認可エラー（カスタム）
              </Button>
            </Group>
            {!isAuthenticated && (
              <Alert color="yellow">
                認可エラーテストにはログインが必要です
              </Alert>
            )}
          </Stack>
        </Paper>

        {/* リソースエラー */}
        <Paper p="md" withBorder>
          <Stack gap="md">
            <Title order={3}>リソースエラー</Title>
            <Group>
              <Button
                color="gray"
                onClick={() =>
                  notFoundMutation.mutateAsync({ resource: 'ユーザー' })
                }
              >
                NotFoundエラー
              </Button>
              <Button
                color="yellow"
                onClick={() => conflictMutation.mutateAsync()}
              >
                競合エラー
              </Button>
            </Group>
          </Stack>
        </Paper>

        {/* システムエラー */}
        <Paper p="md" withBorder>
          <Stack gap="md">
            <Title order={3}>システムエラー</Title>
            <Group>
              <Button
                color="violet"
                onClick={() => rateLimitMutation.mutateAsync()}
              >
                レート制限エラー
              </Button>
              <Button
                color="red"
                onClick={() =>
                  databaseMutation.mutateAsync({ operation: 'INSERT' })
                }
              >
                データベースエラー
              </Button>
              <Button
                color="dark"
                onClick={() => standardMutation.mutateAsync()}
              >
                標準エラー
              </Button>
            </Group>
          </Stack>
        </Paper>

        {/* 一時障害・内部エラー */}
        <Paper p="md" withBorder>
          <Stack gap="md">
            <Title order={3}>一時障害・内部エラー</Title>
            <Group>
              <Button
                color="yellow"
                onClick={() => transientMutation.mutateAsync()}
              >
                一時障害エラー（再試行推奨）
              </Button>
              <Button
                color="red"
                onClick={() => internalMutation.mutateAsync()}
              >
                内部エラー（バグ系）
              </Button>
            </Group>
          </Stack>
        </Paper>

        {/* ドメインエラー（業務ルール違反） */}
        <Paper p="md" withBorder>
          <form onSubmit={handleSubmitDomain(handleDomainSubmit)}>
            <Stack gap="md">
              <Title order={3}>ドメインエラー（業務ルール違反）</Title>
              <NumberInput
                label="残席数"
                min={0}
                max={100}
                value={10}
                onChange={(value) => {
                  setDomainValue('seats', value as number)
                }}
                error={domainErrors.seats?.message}
              />
              <NumberInput
                label="予約希望席数"
                min={1}
                value={5}
                onChange={(value) => {
                  setDomainValue('requestedSeats', value as number)
                }}
                error={domainErrors.requestedSeats?.message}
              />
              <Button type="submit">座席を予約</Button>
              <Text size="sm" c="dimmed">
                残席数より多い席数を予約しようとするとドメインエラーが発生します
              </Text>
            </Stack>
          </form>
        </Paper>

        {/* 権限必須エンドポイント */}
        <Paper p="md" withBorder>
          <Stack gap="md">
            <Title order={3}>権限必須エンドポイント</Title>
            <Group>
              <Button
                color="blue"
                onClick={async () => {
                  await requireAuthMutation.mutateAsync()
                  showSuccessNotification(
                    '認証済みユーザーとしてアクセスしました'
                  )
                }}
              >
                ユーザー認証必須
              </Button>
              <Button
                color="indigo"
                onClick={async () => {
                  await requireAdminMutation.mutateAsync()
                  showSuccessNotification('管理者としてアクセスしました')
                }}
              >
                管理者権限必須
              </Button>
            </Group>
            {!isAdmin && isAuthenticated && (
              <Alert color="blue">
                管理者権限テストには管理者ログインが必要です
              </Alert>
            )}
          </Stack>
        </Paper>

        {/* 最後の結果 */}
        {lastResult && (
          <Paper p="md" withBorder>
            <Stack gap="md">
              <Title order={3}>最後の成功結果</Title>
              <pre>{lastResult}</pre>
            </Stack>
          </Paper>
        )}
      </Stack>
    </Container>
  )
}
