'use client'

import { useState } from 'react'
import {
  Card,
  Badge,
  Group,
  Text,
  Select,
  Loader,
  Stack,
  Avatar,
  Progress,
  Button,
  Container
} from '@mantine/core'
import { IconTrophy, IconCrown, IconMedal, IconStar } from '@tabler/icons-react'
import { clientApi } from '~/lib/trpc/client-api'
import {
  StaggerContainer,
  StaggerItem,
  ScaleOnHover,
  TapReaction
} from '@/components/animation'

type SortBy = 'score' | 'posts' | 'recent' | 'engagement'

export function AuthorRankingList() {
  const [sortBy, setSortBy] = useState<SortBy>('score')
  const [limit, setLimit] = useState(10)

  const { data: ranking, isLoading } = clientApi.author.public.ranking.useQuery(
    {
      limit,
      sortBy
    }
  )

  const getRankIcon = (rank: number) => {
    switch (rank) {
      case 1:
        return <IconCrown size={24} color="gold" />
      case 2:
        return <IconTrophy size={24} color="silver" />
      case 3:
        return <IconMedal size={24} color="#CD7F32" />
      default:
        return (
          <Text fw={700} size="lg">
            {rank}
          </Text>
        )
    }
  }

  const getLevelColor = (level: number) => {
    if (level >= 7) return 'red'
    if (level >= 5) return 'orange'
    if (level >= 3) return 'yellow'
    return 'blue'
  }

  if (isLoading) {
    return (
      <Container>
        <Stack align="center" py="xl">
          <Loader size="lg" />
          <Text c="dimmed">ランキングを読み込み中...</Text>
        </Stack>
      </Container>
    )
  }

  return (
    <Stack gap="lg">
      <Group justify="space-between">
        <TapReaction>
          <Select
            label="並び替え"
            value={sortBy}
            onChange={(value) => setSortBy(value as SortBy)}
            data={[
              { value: 'score', label: '総合スコア' },
              { value: 'posts', label: '投稿数' },
              {
                value: 'recent',
                label: '最近の活動'
              },
              {
                value: 'engagement',
                label: 'エンゲージメント'
              }
            ]}
            w={200}
          />
        </TapReaction>

        <TapReaction>
          <Select
            label="表示件数"
            value={String(limit)}
            onChange={(value) => setLimit(Number(value))}
            data={[
              { value: '10', label: '10件' },
              { value: '20', label: '20件' },
              { value: '50', label: '50件' }
            ]}
            w={120}
          />
        </TapReaction>
      </Group>

      <StaggerContainer>
        {ranking?.map((author) => (
          <StaggerItem key={author.user.id}>
            <ScaleOnHover>
              <Card shadow="sm" padding="lg" radius="md" withBorder mb="lg">
                <Group justify="space-between">
                  <Group>
                    <div
                      style={{
                        width: 60,
                        textAlign: 'center'
                      }}
                    >
                      {getRankIcon(author.rank)}
                    </div>

                    <Avatar size="lg" radius="xl">
                      {author.user.name?.slice(0, 2).toUpperCase()}
                    </Avatar>

                    <div>
                      <Text size="lg" fw={600}>
                        {author.user.name || 'Unknown'}
                      </Text>
                      <Badge
                        color={getLevelColor(author.level)}
                        variant="light"
                      >
                        Lv.{author.level} {author.levelTitle}
                      </Badge>
                    </div>
                  </Group>

                  <Stack gap="xs" align="flex-end">
                    <Group gap="xs">
                      <IconStar size={16} />
                      <Text fw={700} size="xl">
                        {author.score.toLocaleString()}
                      </Text>
                      <Text size="sm" c="dimmed">
                        pts
                      </Text>
                    </Group>

                    {author.nextLevelScore < 999999 && (
                      <div style={{ width: 150 }}>
                        <Progress
                          value={(author.score / author.nextLevelScore) * 100}
                          size="sm"
                          radius="xl"
                        />
                        <Text size="xs" c="dimmed" ta="center" mt={4}>
                          次のレベルまで{' '}
                          {(
                            author.nextLevelScore - author.score
                          ).toLocaleString()}{' '}
                          pts
                        </Text>
                      </div>
                    )}
                  </Stack>
                </Group>

                <Group mt="md" gap="xl">
                  <div>
                    <Text size="xs" c="dimmed">
                      投稿数
                    </Text>
                    <Text fw={600}>{author.stats.postCount}</Text>
                  </div>
                  <div>
                    <Text size="xs" c="dimmed">
                      公開記事
                    </Text>
                    <Text fw={600}>{author.stats.publishedPostCount}</Text>
                  </div>
                  <div>
                    <Text size="xs" c="dimmed">
                      総閲覧数
                    </Text>
                    <Text fw={600}>
                      {author.stats.totalViews.toLocaleString()}
                    </Text>
                  </div>
                  <div>
                    <Text size="xs" c="dimmed">
                      いいね
                    </Text>
                    <Text fw={600}>
                      {author.stats.totalLikes.toLocaleString()}
                    </Text>
                  </div>
                  <div>
                    <Text size="xs" c="dimmed">
                      使用タグ
                    </Text>
                    <Text fw={600}>{author.stats.uniqueTagCount}</Text>
                  </div>
                  <div>
                    <Text size="xs" c="dimmed">
                      最近の投稿
                    </Text>
                    <Text fw={600}>{author.stats.recentPostCount}</Text>
                  </div>
                </Group>

                {author.badges && author.badges.length > 0 && (
                  <Group mt="md" gap="xs">
                    {author.badges.map((badge, index) => (
                      // biome-ignore lint/suspicious/noArrayIndexKey: badges are static strings without unique ids
                      <Badge key={index} variant="dot" size="sm">
                        {badge}
                      </Badge>
                    ))}
                  </Group>
                )}
              </Card>
            </ScaleOnHover>
          </StaggerItem>
        ))}
      </StaggerContainer>

      {ranking && ranking.length >= limit && (
        <TapReaction>
          <Button
            variant="light"
            onClick={() => setLimit(limit + 10)}
            fullWidth
          >
            もっと見る
          </Button>
        </TapReaction>
      )}
    </Stack>
  )
}
