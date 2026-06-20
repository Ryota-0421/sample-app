'use client'

import { Box, Title, Stack, Button } from '@mantine/core'
import { IconChevronRight } from '@tabler/icons-react'
import Link from 'next/link'

export function AccountSettings() {
  return (
    <Box>
      <Title order={3} mb="md">
        アカウント設定
      </Title>
      <Stack gap="xs">
        <Button
          variant="subtle"
          component={Link}
          href="/my-page/email"
          justify="space-between"
          rightSection={<IconChevronRight size={16} />}
        >
          メールアドレスを変更
        </Button>
        <Button
          variant="subtle"
          component={Link}
          href="/my-page/password"
          justify="space-between"
          rightSection={<IconChevronRight size={16} />}
        >
          パスワードを変更
        </Button>
        <Button
          variant="subtle"
          color="red"
          component={Link}
          href="/my-page/delete-account"
          justify="space-between"
          rightSection={<IconChevronRight size={16} />}
        >
          アカウントを削除
        </Button>
      </Stack>
    </Box>
  )
}
