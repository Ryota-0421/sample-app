import NextLink from 'next/link'
import type { FC } from 'react'
import { LogoutButton } from '../../components/LogoutButton'
import { getCurrentUser } from '~/lib/auth'
import { Box, Flex, Text, Stack, Divider } from '@mantine/core'
import { PROJECT_NAME } from '@/const/config'
import {
  SIDEBAR_ADMIN_LINKS,
  SIDEBAR_GUEST_LINKS,
  SIDEBAR_MAIN_LINKS,
  SIDEBAR_OTHER_LINKS,
  SIDEBAR_USER_LINKS,
  type SidebarNavLink
} from './sidebarNav'

const linkStyle = { textDecoration: 'none', color: 'inherit' } as const

function NavSection({
  title,
  links
}: {
  title: string
  links: SidebarNavLink[]
}) {
  return (
    <Box mb="md">
      <Text size="xs" c="dimmed" mb="xs">
        {title}
      </Text>
      <Stack gap="xs">
        {links.map((navLink) => (
          <NextLink key={navLink.label} href={navLink.href} style={linkStyle}>
            {navLink.label}
          </NextLink>
        ))}
      </Stack>
    </Box>
  )
}

export const Sidebar: FC = async () => {
  const user = await getCurrentUser()

  return (
    <Flex
      direction={'column'}
      justify={'space-between'}
      h="95vh"
      py="10"
      px="2"
      fz={14}
    >
      <Box style={{ overflowY: 'auto' }}>
        <Text size="lg" fw={700} mb="lg">
          {PROJECT_NAME}
        </Text>

        <NavSection title="管理者" links={SIDEBAR_ADMIN_LINKS} />
        <NavSection title="メインメニュー" links={SIDEBAR_MAIN_LINKS} />

        {!user && <NavSection title="認証" links={SIDEBAR_GUEST_LINKS} />}
        {user && <NavSection title="ユーザー" links={SIDEBAR_USER_LINKS} />}

        <NavSection title="その他" links={SIDEBAR_OTHER_LINKS} />
      </Box>

      {user && (
        <Box pt="xs">
          <Divider mb="xs" />
          <Text size="xs" c="dimmed" mb="xs">
            {user.email ?? ''}
          </Text>
          <LogoutButton />
        </Box>
      )}
    </Flex>
  )
}
