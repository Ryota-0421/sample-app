'use client'

import { useState } from 'react'
import {
  Box,
  Button,
  Card,
  FileInput,
  Grid,
  Image,
  Text,
  Title,
  Group,
  Stack,
  Paper,
  Loader,
  Alert,
  Code,
  Collapse
} from '@mantine/core'
import { showNotification } from '@mantine/notifications'
import {
  IconUpload,
  IconTrash,
  IconPhoto,
  IconAlertCircle,
  IconInfoCircle
} from '@tabler/icons-react'
import { clientApi } from '~/lib/trpc/client-api'

export function SupabaseImageUploadContent() {
  const [file, setFile] = useState<File | null>(null)
  const [uploading, setUploading] = useState(false)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [showPolicyInfo, setShowPolicyInfo] = useState(false)

  const utils = clientApi.useUtils()
  const { data: images, isLoading } = clientApi.dev.image.list.useQuery()
  const { data: policySQL } = clientApi.dev.image.getPolicySQL.useQuery()

  const uploadMutation = clientApi.dev.image.upload.useMutation({
    onSuccess: () => {
      showNotification({
        title: '成功',
        message: '画像がアップロードされました',
        color: 'green'
      })
      setFile(null)
      setPreviewUrl(null)
      utils.dev.image.list.invalidate()
    },
    onError: (error: unknown) => {
      showNotification({
        title: 'エラー',
        message:
          error instanceof Error
            ? error.message
            : '画像のアップロードに失敗しました',
        color: 'red'
      })
    }
  })

  const deleteMutation = clientApi.dev.image.delete.useMutation({
    onSuccess: () => {
      showNotification({
        title: '成功',
        message: '画像が削除されました',
        color: 'green'
      })
      utils.dev.image.list.invalidate()
    },
    onError: (error: unknown) => {
      showNotification({
        title: 'エラー',
        message:
          error instanceof Error ? error.message : '画像の削除に失敗しました',
        color: 'red'
      })
    }
  })

  const handleFileChange = (file: File | null) => {
    setFile(file)

    if (file) {
      const reader = new FileReader()
      reader.onloadend = () => {
        setPreviewUrl(reader.result as string)
      }
      reader.readAsDataURL(file)
    } else {
      setPreviewUrl(null)
    }
  }

  const handleUpload = async () => {
    if (!file) return

    setUploading(true)

    const reader = new FileReader()
    reader.onloadend = async () => {
      const base64 = reader.result as string

      await uploadMutation.mutateAsync({
        base64,
        filename: file.name,
        mimetype: file.type
      })

      setUploading(false)
    }
    reader.readAsDataURL(file)
  }

  const handleDelete = async (path: string) => {
    if (confirm('この画像を削除しますか？')) {
      await deleteMutation.mutateAsync({ path })
    }
  }

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes'
    const k = 1024
    const sizes = ['Bytes', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return `${Math.round((bytes / k ** i) * 100) / 100} ${sizes[i]}`
  }

  return (
    <Stack gap="lg">
      <Group justify="space-between" align="center">
        <Title order={2}>画像アップロード (Supabase Storage)</Title>
        <Group>
          <Button
            variant="subtle"
            leftSection={<IconInfoCircle size={14} />}
            onClick={() => setShowPolicyInfo(!showPolicyInfo)}
            size="sm"
          >
            RLS設定情報
          </Button>
        </Group>
      </Group>

      <Collapse in={showPolicyInfo}>
        <Alert
          icon={<IconInfoCircle />}
          title="RLSポリシー設定が必要です"
          color="blue"
          mb="md"
        >
          <Stack gap="xs">
            <Text size="sm">
              画像のアップロード/削除でエラーが発生する場合は、Supabaseダッシュボードで以下のSQLを実行してください：
            </Text>
            {policySQL && (
              <Code block style={{ maxHeight: 300, overflow: 'auto' }}>
                {policySQL.sql}
              </Code>
            )}
            <Text size="xs" c="dimmed">
              ※
              これは開発環境用の設定です。本番環境では適切な認証ポリシーを設定してください。
            </Text>
          </Stack>
        </Alert>
      </Collapse>

      <Card shadow="sm" padding="lg" radius="md" withBorder>
        <Stack gap="md">
          <FileInput
            label="画像ファイルを選択"
            placeholder="クリックして画像を選択"
            leftSection={<IconPhoto size={14} />}
            value={file}
            onChange={handleFileChange}
            accept="image/*"
          />

          {previewUrl && (
            <Box>
              <Text size="sm" fw={500} mb="xs">
                プレビュー:
              </Text>
              <Paper p="xs" withBorder radius="md">
                <Image
                  src={previewUrl}
                  alt="Preview"
                  maw={300}
                  mx="auto"
                  radius="md"
                />
              </Paper>
            </Box>
          )}

          <Button
            leftSection={<IconUpload size={14} />}
            onClick={handleUpload}
            disabled={!file || uploading}
            loading={uploading}
          >
            アップロード
          </Button>
        </Stack>
      </Card>

      <Box>
        <Title order={3} mb="md">
          アップロード済み画像
        </Title>

        {isLoading ? (
          <Group justify="center" p="xl">
            <Loader size="lg" />
          </Group>
        ) : images && images.length > 0 ? (
          <Grid>
            {images.map((image) => (
              <Grid.Col
                key={image.path || image.filename}
                span={{ base: 12, xs: 6, sm: 4, md: 3 }}
              >
                <Card shadow="sm" padding="sm" radius="md" withBorder>
                  <Card.Section>
                    <Image src={image.url} height={200} alt={image.filename} />
                  </Card.Section>

                  <Stack gap="xs" mt="sm">
                    <Text size="xs" truncate fw={500}>
                      {image.filename}
                    </Text>
                    <Text size="xs" c="dimmed">
                      {formatFileSize(image.size)}
                    </Text>
                    <Text size="xs" c="dimmed">
                      {new Date(image.createdAt).toLocaleString('ja-JP')}
                    </Text>
                    <Button
                      variant="light"
                      color="red"
                      size="xs"
                      leftSection={<IconTrash size={14} />}
                      onClick={() =>
                        handleDelete(image.path || `public/${image.filename}`)
                      }
                      disabled={deleteMutation.isPending}
                    >
                      削除
                    </Button>
                  </Stack>
                </Card>
              </Grid.Col>
            ))}
          </Grid>
        ) : (
          <Alert
            icon={<IconAlertCircle size={16} />}
            title="画像がありません"
            color="gray"
          >
            <Stack gap="xs">
              <Text>まだアップロードされた画像はありません。</Text>
              <Text>初めて使う場合：</Text>
              <ol style={{ margin: 0, paddingLeft: 20 }}>
                <li>
                  「RLS設定情報」を確認してSupabaseダッシュボードでSQLを実行
                  https://supabase.com/dashboard/project/owqulfuifratdrqdiyom/sql/abd4a4a6-a946-42ff-bc2b-6b931a76b664
                </li>
                <li>画像をアップロード</li>
              </ol>
            </Stack>
          </Alert>
        )}
      </Box>
    </Stack>
  )
}
