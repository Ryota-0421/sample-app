'use client'

import {
  Card,
  Container,
  Title,
  Text,
  Badge,
  Group,
  Stack,
  Divider
} from '@mantine/core'
import dayjs from 'dayjs'
import { FadeIn } from '~/components/animation'

type PostTag = {
  tag: { id: string; name: string; color: string | null }
}

type FeedDetailContentProps = {
  post: {
    title: string
    content: string | null
    published: boolean
    createdAt: Date
    updatedAt: Date | null
    tags?: PostTag[]
  }
  isDev: boolean
}

export const FeedDetailContent = ({ post, isDev }: FeedDetailContentProps) => (
  <Container size="md" py="xl">
    <Card shadow="sm" padding="lg" radius="md" withBorder>
      <Stack gap="md">
        {/* タイトル */}
        <FadeIn delay={0}>
          <Title order={1}>{post.title}</Title>
        </FadeIn>

        {/* メタ情報 */}
        <FadeIn delay={0.1}>
          <Group justify="space-between">
            <Text size="sm" c="dimmed">
              投稿日: {dayjs(post.createdAt).format('YYYY年MM月DD日 HH:mm')}
            </Text>
            {post.updatedAt && post.updatedAt !== post.createdAt && (
              <Text size="sm" c="dimmed">
                更新日: {dayjs(post.updatedAt).format('YYYY年MM月DD日 HH:mm')}
              </Text>
            )}
          </Group>
        </FadeIn>

        {/* タグ */}
        {post.tags && post.tags.length > 0 && (
          <FadeIn delay={0.15}>
            <Group gap="xs">
              {post.tags.map((postTag: PostTag) => (
                <Badge key={postTag.tag.id} variant="light" color="blue">
                  {postTag.tag.name}
                </Badge>
              ))}
            </Group>
          </FadeIn>
        )}

        <FadeIn delay={0.2}>
          <Divider />
        </FadeIn>

        {/* 本文 */}
        <FadeIn delay={0.25}>
          <Text
            size="md"
            style={{
              whiteSpace: 'pre-wrap',
              lineHeight: 1.8
            }}
          >
            {post.content || '内容がありません'}
          </Text>
        </FadeIn>

        {/* 公開状態 */}
        <FadeIn delay={0.3}>
          <Group justify="flex-end">
            <Badge
              variant="filled"
              color={post.published ? 'teal' : 'gray'}
              size="lg"
            >
              {post.published ? '公開中' : '下書き'}
            </Badge>
          </Group>
        </FadeIn>

        {/* 動的レンダリングの確認用（開発環境のみ） */}
        {isDev && (
          <Text size="xs" c="dimmed" ta="right">
            レンダリング時刻: {dayjs().format('YYYY-MM-DD HH:mm:ss')}
            （動的レンダリング: キャッシュなし）
          </Text>
        )}
      </Stack>
    </Card>
  </Container>
)
