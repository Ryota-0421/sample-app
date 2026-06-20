'use client'

import { SimpleGrid, Card, Title, Text, Button, Stack } from '@mantine/core'
import Link from 'next/link'
import {
  FadeIn,
  StaggerContainer,
  StaggerItem,
  ScaleOnHover,
  TapReaction
} from '~/components/animation'

export function AdminDashboardContent() {
  return (
    <Stack p="xl">
      <FadeIn>
        <Title order={3}>ダッシュボード</Title>
      </FadeIn>
      <StaggerContainer>
        <SimpleGrid cols={{ base: 1, sm: 2, lg: 3 }} spacing="lg">
          <StaggerItem>
            <ScaleOnHover>
              <TapReaction>
                <Card shadow="sm" padding="lg" radius="md" withBorder>
                  <Stack>
                    <Title order={4}>記事管理</Title>
                    <Text size="sm" c="dimmed">
                      全ユーザーの記事を管理できます
                    </Text>
                    <Button
                      component={Link}
                      href="/admin/posts"
                      variant="light"
                    >
                      記事一覧へ
                    </Button>
                  </Stack>
                </Card>
              </TapReaction>
            </ScaleOnHover>
          </StaggerItem>

          <StaggerItem>
            <ScaleOnHover>
              <TapReaction>
                <Card shadow="sm" padding="lg" radius="md" withBorder>
                  <Stack>
                    <Title order={4}>タグ管理</Title>
                    <Text size="sm" c="dimmed">
                      記事のタグを管理できます
                    </Text>
                    <Button component={Link} href="/admin/tags" variant="light">
                      タグ一覧へ
                    </Button>
                  </Stack>
                </Card>
              </TapReaction>
            </ScaleOnHover>
          </StaggerItem>

          <StaggerItem>
            <ScaleOnHover>
              <TapReaction>
                <Card shadow="sm" padding="lg" radius="md" withBorder>
                  <Stack>
                    <Title order={4}>ユーザー管理</Title>
                    <Text size="sm" c="dimmed">
                      登録ユーザーを管理できます
                    </Text>
                    <Button
                      component={Link}
                      href="/admin/users"
                      variant="light"
                    >
                      ユーザー一覧へ
                    </Button>
                  </Stack>
                </Card>
              </TapReaction>
            </ScaleOnHover>
          </StaggerItem>
        </SimpleGrid>
      </StaggerContainer>
    </Stack>
  )
}
