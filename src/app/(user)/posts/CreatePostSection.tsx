import { Card, Title } from '@mantine/core'
import { CreatePostForm } from './CreatePostForm'

export function CreatePostSection() {
  return (
    <Card withBorder shadow="sm" radius="md" p="md" mb="xl">
      <Title order={2} size="h4" mb="sm">
        記事新規作成
      </Title>
      <CreatePostForm />
    </Card>
  )
}
