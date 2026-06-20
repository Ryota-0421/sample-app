'use client'

import {
  Button,
  Card,
  Container,
  Group,
  Select,
  Stack,
  Tabs,
  Text,
  TextInput,
  Textarea,
  Title,
  Alert,
  Badge,
  Paper,
  Code
} from '@mantine/core'
import { useForm } from '@mantine/form'
import { notifications } from '@mantine/notifications'
import {
  IconMail,
  IconSend,
  IconTestPipe,
  IconUser,
  IconAlertCircle,
  IconCheck
} from '@tabler/icons-react'
import { useState } from 'react'
import { clientApi } from '~/lib/trpc/client-api'

type EmailResult = {
  success: boolean
  message: string
  data?: {
    id: string
    [key: string]: unknown // その他のプロパティを許容
  }
}

export function EmailTestContent() {
  const [loading, setLoading] = useState(false)
  const [lastResult, setLastResult] = useState<EmailResult | null>(null)

  // API設定状態の確認
  const { data: configStatus } = clientApi.dev.email.checkConfig.useQuery()

  // カスタムメールフォーム
  const customForm = useForm({
    initialValues: {
      to: '',
      subject: '',
      message: '',
      type: 'html' as 'html' | 'text',
      from: configStatus?.fromEmail || 'onboarding@resend.dev'
    },
    validate: {
      to: (value) =>
        /^\S+@\S+$/.test(value)
          ? null
          : '有効なメールアドレスを入力してください',
      subject: (value) => (value ? null : '件名を入力してください'),
      message: (value) => (value ? null : 'メッセージを入力してください'),
      from: (value) =>
        /^\S+@\S+$/.test(value)
          ? null
          : '有効な送信元メールアドレスを入力してください'
    }
  })

  // テストメールフォーム
  const testForm = useForm({
    initialValues: {
      to: ''
    },
    validate: {
      to: (value) =>
        /^\S+@\S+$/.test(value)
          ? null
          : '有効なメールアドレスを入力してください'
    }
  })

  // ウェルカムメールフォーム
  const welcomeForm = useForm({
    initialValues: {
      to: '',
      name: ''
    },
    validate: {
      to: (value) =>
        /^\S+@\S+$/.test(value)
          ? null
          : '有効なメールアドレスを入力してください',
      name: (value) => (value ? null : '名前を入力してください')
    }
  })

  // メール送信処理
  const sendCustomEmail = clientApi.dev.email.send.useMutation({
    onSuccess: (data) => {
      notifications.show({
        title: '送信成功',
        message: 'メールが正常に送信されました',
        color: 'green',
        icon: <IconCheck />
      })
      setLastResult(data as EmailResult)
      customForm.reset()
    },
    onError: (error) => {
      notifications.show({
        title: '送信失敗',
        message: error.message,
        color: 'red',
        icon: <IconAlertCircle />
      })
    }
  })

  const sendTestEmail = clientApi.dev.email.sendTest.useMutation({
    onSuccess: (data) => {
      notifications.show({
        title: '送信成功',
        message: 'テストメールが正常に送信されました',
        color: 'green',
        icon: <IconCheck />
      })
      setLastResult(data as EmailResult)
      testForm.reset()
    },
    onError: (error) => {
      notifications.show({
        title: '送信失敗',
        message: error.message,
        color: 'red',
        icon: <IconAlertCircle />
      })
    }
  })

  const sendWelcomeEmail = clientApi.dev.email.sendWelcome.useMutation({
    onSuccess: (data) => {
      notifications.show({
        title: '送信成功',
        message: 'ウェルカムメールが正常に送信されました',
        color: 'green',
        icon: <IconCheck />
      })
      setLastResult(data as EmailResult)
      welcomeForm.reset()
    },
    onError: (error) => {
      notifications.show({
        title: '送信失敗',
        message: error.message,
        color: 'red',
        icon: <IconAlertCircle />
      })
    }
  })

  const handleCustomSubmit = customForm.onSubmit((values) => {
    setLoading(true)
    sendCustomEmail.mutate(values, {
      onSettled: () => setLoading(false)
    })
  })

  const handleTestSubmit = testForm.onSubmit((values) => {
    setLoading(true)
    sendTestEmail.mutate(values, {
      onSettled: () => setLoading(false)
    })
  })

  const handleWelcomeSubmit = welcomeForm.onSubmit((values) => {
    setLoading(true)
    sendWelcomeEmail.mutate(values, {
      onSettled: () => setLoading(false)
    })
  })

  return (
    <Container size="lg" py="xl">
      <Stack gap="lg">
        <div>
          <Title order={1} mb="xs">
            <Group gap="xs">
              <IconMail />
              <span>Resend メールテスト</span>
            </Group>
          </Title>
          <Text c="dimmed">Resendを使用したメール送信機能のテスト</Text>
        </div>

        <Alert
          icon={<IconAlertCircle />}
          color={configStatus?.configured ? 'green' : 'yellow'}
          variant="light"
        >
          <Stack gap="xs">
            <Text size="sm">{configStatus?.message}</Text>
            {configStatus?.fromEmail && (
              <Text size="sm">
                デフォルト送信元: <Code>{configStatus.fromEmail}</Code>
              </Text>
            )}
          </Stack>
        </Alert>

        <Tabs defaultValue="test">
          <Tabs.List>
            <Tabs.Tab value="test" leftSection={<IconTestPipe size={14} />}>
              テストメール
            </Tabs.Tab>
            <Tabs.Tab value="welcome" leftSection={<IconUser size={14} />}>
              ウェルカムメール
            </Tabs.Tab>
            <Tabs.Tab value="custom" leftSection={<IconSend size={14} />}>
              カスタムメール
            </Tabs.Tab>
          </Tabs.List>

          <Tabs.Panel value="test" pt="xl">
            <Card shadow="sm" p="lg" radius="md" withBorder>
              <form onSubmit={handleTestSubmit}>
                <Stack>
                  <TextInput
                    label="送信先メールアドレス"
                    placeholder="test@example.com"
                    leftSection={<IconMail size={16} />}
                    {...testForm.getInputProps('to')}
                  />
                  <Button
                    type="submit"
                    loading={loading}
                    disabled={loading}
                    leftSection={<IconSend size={16} />}
                  >
                    テストメールを送信
                  </Button>
                </Stack>
              </form>
            </Card>
          </Tabs.Panel>

          <Tabs.Panel value="welcome" pt="xl">
            <Card shadow="sm" p="lg" radius="md" withBorder>
              <form onSubmit={handleWelcomeSubmit}>
                <Stack>
                  <TextInput
                    label="送信先メールアドレス"
                    placeholder="user@example.com"
                    leftSection={<IconMail size={16} />}
                    {...welcomeForm.getInputProps('to')}
                  />
                  <TextInput
                    label="名前"
                    placeholder="山田太郎"
                    leftSection={<IconUser size={16} />}
                    {...welcomeForm.getInputProps('name')}
                  />
                  <Button
                    type="submit"
                    loading={loading}
                    disabled={loading}
                    leftSection={<IconSend size={16} />}
                  >
                    ウェルカムメールを送信
                  </Button>
                </Stack>
              </form>
            </Card>
          </Tabs.Panel>

          <Tabs.Panel value="custom" pt="xl">
            <Card shadow="sm" p="lg" radius="md" withBorder>
              <form onSubmit={handleCustomSubmit}>
                <Stack>
                  <TextInput
                    label="送信先メールアドレス"
                    placeholder="user@example.com"
                    leftSection={<IconMail size={16} />}
                    {...customForm.getInputProps('to')}
                  />
                  <TextInput
                    label="送信元メールアドレス（オプション）"
                    placeholder={
                      configStatus?.fromEmail || 'onboarding@resend.dev'
                    }
                    description="指定しない場合はデフォルト値が使用されます"
                    leftSection={<IconMail size={16} />}
                    {...customForm.getInputProps('from')}
                  />
                  <TextInput
                    label="件名"
                    placeholder="メールの件名"
                    {...customForm.getInputProps('subject')}
                  />
                  <Select
                    label="メールタイプ"
                    data={[
                      { value: 'html', label: 'HTML' },
                      { value: 'text', label: 'テキスト' }
                    ]}
                    {...customForm.getInputProps('type')}
                  />
                  <Textarea
                    label="メッセージ"
                    placeholder={
                      customForm.values.type === 'html'
                        ? '<h1>タイトル</h1>\n<p>本文</p>'
                        : 'メールの本文を入力してください'
                    }
                    rows={6}
                    {...customForm.getInputProps('message')}
                  />
                  <Button
                    type="submit"
                    loading={loading}
                    disabled={loading}
                    leftSection={<IconSend size={16} />}
                  >
                    カスタムメールを送信
                  </Button>
                </Stack>
              </form>
            </Card>
          </Tabs.Panel>
        </Tabs>

        {lastResult && (
          <Paper p="md" withBorder>
            <Stack gap="sm">
              <Group justify="space-between">
                <Text fw={600}>最後の送信結果</Text>
                <Badge color={lastResult.success ? 'green' : 'red'}>
                  {lastResult.success ? '成功' : '失敗'}
                </Badge>
              </Group>
              <Code block>{JSON.stringify(lastResult, null, 2)}</Code>
            </Stack>
          </Paper>
        )}
      </Stack>
    </Container>
  )
}
