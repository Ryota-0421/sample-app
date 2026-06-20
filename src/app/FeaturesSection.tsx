'use client'

import { Title, Text, Stack, SimpleGrid, Card } from '@mantine/core'
import { ScrollReveal } from '~/components/animation'

const FEATURES = [
  {
    title: 'シンプルな管理',
    description: '直感的なUIで記事の作成・編集が簡単にできます'
  },
  {
    title: '高速検索',
    description: 'セマンティック検索で関連記事をすぐに発見できます'
  },
  {
    title: '安全な管理',
    description: '権限管理で安心して運用できます'
  }
] as const

export const FeaturesSection = () => (
  <SimpleGrid cols={{ base: 1, sm: 3 }} spacing="lg" mt={60}>
    {FEATURES.map((feature, index) => (
      <ScrollReveal key={feature.title} delay={index * 0.1}>
        <Card withBorder padding="lg" radius="md">
          <Stack gap="xs">
            <Title order={3} size="h4">
              {feature.title}
            </Title>
            <Text size="sm" c="dimmed">
              {feature.description}
            </Text>
          </Stack>
        </Card>
      </ScrollReveal>
    ))}
  </SimpleGrid>
)
