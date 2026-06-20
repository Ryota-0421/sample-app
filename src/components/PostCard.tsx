'use client'

import Link, { type LinkProps } from 'next/link'
import { Card, Text, Title, Group, Avatar, Badge, Stack } from '@mantine/core'
import { IconUser, IconCalendar } from '@tabler/icons-react'
import { formatDate } from '~/util/date'
import { ScaleOnHover, TapReaction } from '~/components/animation'

type PostCardProps = {
  post: {
    id: string
    title: string
    content: string
    published: boolean
    createdAt: Date
    author?: {
      name: string
      avatar?: string
    } | null
    similarity?: number
  }
  linkHref?: string
  truncateLength?: number
}

export default function PostCard({
  post,
  linkHref,
  truncateLength = 150
}: PostCardProps) {
  const truncateContent = (content: string, maxLength: number) => {
    if (content.length <= maxLength) return content
    return `${content.substring(0, maxLength)}...`
  }

  const cardContent = (
    <Stack gap="sm">
      <Group justify="space-between">
        <Title order={3} size="h4">
          {post.title}
        </Title>
        <Badge color="green" variant="light">
          公開
        </Badge>
      </Group>

      <Text c="dimmed" size="sm" lineClamp={3}>
        {truncateContent(post.content, truncateLength)}
      </Text>

      <Group justify="space-between">
        <Group gap="xs">
          {post.author ? (
            <>
              <Avatar src={post.author.avatar} size="sm" radius="xl">
                <IconUser size={16} />
              </Avatar>
              <Text size="sm">{post.author.name}</Text>
            </>
          ) : (
            <Text size="sm" c="dimmed">
              作成者情報なし
            </Text>
          )}
        </Group>

        <Group gap="xs">
          {typeof post.similarity === 'number' && (
            <Badge color="blue" variant="light" size="sm">
              類似度: {(post.similarity * 100).toFixed(0)}%
            </Badge>
          )}
          <IconCalendar size={16} stroke={1.5} />
          <Text size="sm" c="dimmed">
            {formatDate(post.createdAt)}
          </Text>
        </Group>
      </Group>
    </Stack>
  )

  if (linkHref) {
    return (
      <TapReaction>
        <Card
          withBorder
          shadow="sm"
          radius="md"
          p="lg"
          component={Link}
          href={linkHref as LinkProps['href']}
          style={{
            cursor: 'pointer',
            textDecoration: 'none',
            color: 'inherit'
          }}
        >
          {cardContent}
        </Card>
      </TapReaction>
    )
  }

  return (
    <ScaleOnHover>
      <Card withBorder shadow="sm" radius="md" p="lg">
        {cardContent}
      </Card>
    </ScaleOnHover>
  )
}
