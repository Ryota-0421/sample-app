'use client'

import { Title, Text, Stack, Group, Button } from '@mantine/core'
import { PROJECT_NAME } from '@/const/config'
import Link from 'next/link'
import { FadeIn, TapReaction } from '~/components/animation'

type HeroSectionProps = {
  isAuthenticated: boolean
}

export const HeroSection = ({ isAuthenticated }: HeroSectionProps) => (
  <Stack gap="md" ta="center">
    <FadeIn delay={0}>
      <Title order={1} size={48}>
        {PROJECT_NAME}
      </Title>
    </FadeIn>
    <FadeIn delay={0.15}>
      <Text size="lg" c="dimmed">
        シンプルで使いやすい記事管理プラットフォーム
      </Text>
    </FadeIn>
    <FadeIn delay={0.3}>
      <Group justify="center" gap="md" mt="md">
        {isAuthenticated ? (
          <>
            <TapReaction>
              <Link href="/feed" style={{ textDecoration: 'none' }}>
                <Button size="lg">記事を見る</Button>
              </Link>
            </TapReaction>
            <TapReaction>
              <Link href="/posts" style={{ textDecoration: 'none' }}>
                <Button variant="outline" size="lg">
                  記事管理
                </Button>
              </Link>
            </TapReaction>
          </>
        ) : (
          <>
            <TapReaction>
              <Link href="/signup" style={{ textDecoration: 'none' }}>
                <Button size="lg">今すぐ始める</Button>
              </Link>
            </TapReaction>
            <TapReaction>
              <Link href="/signin" style={{ textDecoration: 'none' }}>
                <Button variant="outline" size="lg">
                  ログイン
                </Button>
              </Link>
            </TapReaction>
          </>
        )}
      </Group>
    </FadeIn>
  </Stack>
)
