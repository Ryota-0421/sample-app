'use client'

import { Group, Button, Text, Burger, Drawer, Stack } from '@mantine/core'
import { useDisclosure, useMediaQuery } from '@mantine/hooks'
import Link from 'next/link'
import { PROJECT_NAME } from '@/const/config'
import { LogoutButton } from './LogoutButton'

type HeaderProps = {
  isAuthenticated?: boolean
}

export function Header({ isAuthenticated = false }: HeaderProps) {
  const [opened, { toggle, close }] = useDisclosure(false)
  const isMobile = useMediaQuery('(max-width: 768px)')

  const AuthenticatedMenu = () => (
    <>
      <Button
        variant="subtle"
        component={Link}
        href="/feed"
        onClick={isMobile ? close : undefined}
        fullWidth={isMobile}
      >
        フィード
      </Button>
      <Button
        variant="subtle"
        component={Link}
        href="/posts"
        onClick={isMobile ? close : undefined}
        fullWidth={isMobile}
      >
        記事管理
      </Button>
      <Button
        variant="subtle"
        component={Link}
        href="/admin"
        onClick={isMobile ? close : undefined}
        fullWidth={isMobile}
      >
        管理画面
      </Button>
      <Button
        variant="subtle"
        component={Link}
        href="/my-page"
        onClick={isMobile ? close : undefined}
        fullWidth={isMobile}
      >
        マイページ
      </Button>
      <LogoutButton isMobile={isMobile} />
    </>
  )

  const PublicMenu = () => (
    <>
      <Button
        variant="subtle"
        component={Link}
        href="/signin"
        onClick={isMobile ? close : undefined}
        fullWidth={isMobile}
      >
        ログイン
      </Button>
      <Button
        variant="filled"
        component={Link}
        href="/signup"
        onClick={isMobile ? close : undefined}
        fullWidth={isMobile}
      >
        新規登録
      </Button>
    </>
  )

  return (
    <>
      <Group h="100%" px="md" justify="space-between">
        <Text component={Link} href="/" size="lg" fw={700} td="none" c="dark">
          {PROJECT_NAME}
        </Text>

        {isMobile ? (
          <Burger opened={opened} onClick={toggle} aria-label="Toggle menu" />
        ) : (
          <Group>
            {isAuthenticated ? <AuthenticatedMenu /> : <PublicMenu />}
          </Group>
        )}
      </Group>

      <Drawer
        opened={opened}
        onClose={close}
        position="right"
        title="メニュー"
        padding="md"
      >
        <Stack>
          {isAuthenticated ? <AuthenticatedMenu /> : <PublicMenu />}
        </Stack>
      </Drawer>
    </>
  )
}
