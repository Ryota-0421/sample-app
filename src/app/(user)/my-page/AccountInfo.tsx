import { Box, Title, Stack, Text } from '@mantine/core'
import type { UserFindMyUserOutput } from '~/server/router/user'

type Props = {
  user: UserFindMyUserOutput | null
}

export function AccountInfo({ user }: Props) {
  return (
    <Box>
      <Title order={3} mb="md">
        アカウント情報
      </Title>
      <Stack gap="sm">
        <div>
          <Text size="sm" c="dimmed">
            ユーザーID
          </Text>
          <Text size="sm" style={{ fontFamily: 'monospace' }}>
            {user?.id}
          </Text>
        </div>
        <div>
          <Text size="sm" c="dimmed">
            登録日
          </Text>
          <Text size="sm">
            {user?.createdAt
              ? new Date(user.createdAt).toLocaleDateString('ja-JP', {
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric'
                })
              : '-'}
          </Text>
        </div>
        <div>
          <Text size="sm" c="dimmed">
            最終更新日
          </Text>
          <Text size="sm">
            {user?.updatedAt
              ? new Date(user.updatedAt).toLocaleDateString('ja-JP', {
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit'
                })
              : '-'}
          </Text>
        </div>
      </Stack>
    </Box>
  )
}
