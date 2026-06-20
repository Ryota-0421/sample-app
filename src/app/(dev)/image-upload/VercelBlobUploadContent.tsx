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
  Stack,
  Paper,
  Alert,
  Badge,
  Group,
  ActionIcon,
  CopyButton,
  Tooltip,
  Loader
} from '@mantine/core'
import { showNotification } from '@mantine/notifications'
import {
  IconUpload,
  IconPhoto,
  IconAlertCircle,
  IconCopy,
  IconCheck,
  IconExternalLink,
  IconBrandVercel,
  IconTrash,
  IconRefresh
} from '@tabler/icons-react'
import { clientApi } from '~/lib/trpc/client-api'

export function VercelBlobUploadContent() {
  const [file, setFile] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [uploading, setUploading] = useState(false)

  const utils = clientApi.useUtils()
  const { data: images, isLoading } =
    clientApi.dev.vercelBlobImage.list.useQuery()

  const uploadMutation = clientApi.dev.vercelBlobImage.upload.useMutation({
    onSuccess: () => {
      showNotification({
        title: '成功',
        message: '画像がアップロードされました',
        color: 'green'
      })
      setFile(null)
      setPreviewUrl(null)
      utils.dev.vercelBlobImage.list.invalidate()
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

  const deleteMutation = clientApi.dev.vercelBlobImage.delete.useMutation({
    onSuccess: () => {
      showNotification({
        title: '成功',
        message: '画像が削除されました',
        color: 'green'
      })
      utils.dev.vercelBlobImage.list.invalidate()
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

  const handleDelete = async (url: string) => {
    if (confirm('この画像を削除しますか？')) {
      await deleteMutation.mutateAsync({ url })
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
        <Title order={2}>画像アップロード (Vercel Blob)</Title>
        <Group>
          <Button
            variant="subtle"
            leftSection={<IconRefresh size={14} />}
            onClick={() => utils.dev.vercelBlobImage.list.invalidate()}
            loading={isLoading}
            size="sm"
          >
            更新
          </Button>
          <Badge leftSection={<IconBrandVercel size={14} />} variant="light">
            Vercel Blob Storage
          </Badge>
        </Group>
      </Group>

      <Alert
        icon={<IconAlertCircle />}
        title="Vercel Blob Storage設定"
        color="blue"
      >
        <Stack gap="xs">
          <Text size="sm">
            Vercel
            Blobを使用するには、Vercelプロジェクトで以下の設定が必要です：
          </Text>
          <ol style={{ margin: 0, paddingLeft: 20 }}>
            <li>Vercelダッシュボードでプロジェクトを選択</li>
            <li>Storage → Create Database → Blob を選択して作成</li>
            <li>環境変数 BLOB_READ_WRITE_TOKEN を.envに設定</li>
          </ol>
        </Stack>
      </Alert>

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
              {file && (
                <Text size="xs" c="dimmed" mt="xs">
                  ファイルサイズ: {formatFileSize(file.size)}
                </Text>
              )}
            </Box>
          )}

          <Button
            leftSection={<IconUpload size={14} />}
            onClick={handleUpload}
            disabled={!file || uploading}
            loading={uploading}
          >
            Vercel Blobにアップロード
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
                key={image.url}
                span={{ base: 12, xs: 6, sm: 4, md: 3 }}
              >
                <Card shadow="sm" padding="sm" radius="md" withBorder>
                  <Card.Section>
                    <Image src={image.url} height={200} alt={image.pathname} />
                  </Card.Section>

                  <Stack gap="xs" mt="sm">
                    <Text size="xs" truncate fw={500}>
                      {image.pathname}
                    </Text>
                    <Text size="xs" c="dimmed">
                      {formatFileSize(image.size)}
                    </Text>
                    <Text size="xs" c="dimmed">
                      {new Date(image.uploadedAt).toLocaleString('ja-JP')}
                    </Text>

                    <Group gap="xs">
                      <CopyButton value={image.url} timeout={2000}>
                        {({ copied, copy }) => (
                          <Tooltip
                            label={copied ? 'コピーしました' : 'URLをコピー'}
                          >
                            <ActionIcon
                              color={copied ? 'teal' : 'gray'}
                              variant="subtle"
                              onClick={copy}
                              size="sm"
                            >
                              {copied ? (
                                <IconCheck size={16} />
                              ) : (
                                <IconCopy size={16} />
                              )}
                            </ActionIcon>
                          </Tooltip>
                        )}
                      </CopyButton>

                      <Tooltip label="新しいタブで開く">
                        <ActionIcon
                          component="a"
                          href={image.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          variant="subtle"
                          size="sm"
                        >
                          <IconExternalLink size={16} />
                        </ActionIcon>
                      </Tooltip>

                      <Tooltip label="削除">
                        <ActionIcon
                          color="red"
                          variant="subtle"
                          onClick={() => handleDelete(image.url)}
                          size="sm"
                          loading={deleteMutation.isPending}
                          disabled={deleteMutation.isPending}
                        >
                          <IconTrash size={16} />
                        </ActionIcon>
                      </Tooltip>
                    </Group>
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
            まだアップロードされた画像はありません。
          </Alert>
        )}
      </Box>
    </Stack>
  )
}
