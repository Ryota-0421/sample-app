import {
  Box,
  Group,
  Avatar,
  Title,
  Text,
  Badge,
  Button,
  Stack
} from '@mantine/core'
import { IconUser, IconEdit } from '@tabler/icons-react'
import type { UserFindMyUserOutput } from '~/server/router/user'

type Props = {
  user: UserFindMyUserOutput | null
  onEditProfile?: () => void
}

export function ProfileCard({ user, onEditProfile }: Props) {
  return (
    <Box>
      <Group justify="space-between" align="flex-start">
        <Group>
          <Avatar src={user?.avatar} size="xl" radius="xl">
            <IconUser size={40} />
          </Avatar>
          <Stack gap="xs">
            <div>
              <Title order={2}>{user?.name || 'ユーザー名未設定'}</Title>
              <Text c="dimmed">{user?.email}</Text>
            </div>
            {user?.role === 'ADMIN' && (
              <Badge color="red" variant="light">
                管理者
              </Badge>
            )}
          </Stack>
        </Group>
        {onEditProfile && (
          <Button
            variant="light"
            leftSection={<IconEdit size={16} />}
            onClick={onEditProfile}
          >
            プロフィール編集
          </Button>
        )}
      </Group>
    </Box>
  )
}
