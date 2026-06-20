'use client'

import NextLink from 'next/link'
import { LogoutButton } from '../../components/LogoutButton'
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

type SidebarContentProps = {
  userEmail: string | null
  onLinkClick?: () => void
}

const linkStyle = { textDecoration: 'none', color: 'inherit' } as const

const paddedBoxStyle = {
  padding: '8px 12px',
  borderRadius: '8px',
  transition: 'all 0.2s'
} as const

function NavSection({
  title,
  links,
  onLinkClick
}: {
  title: string
  links: SidebarNavLink[]
  onLinkClick?: () => void
}) {
  return (
    <Box mb="md">
      <Text size="xs" c="dimmed" mb="xs">
        {title}
      </Text>
      <Stack gap="xs">
        {links.map((navLink) => (
          <Box key={navLink.label} style={paddedBoxStyle}>
            <NextLink
              href={navLink.href}
              style={linkStyle}
              onClick={onLinkClick}
            >
              {navLink.label}
            </NextLink>
          </Box>
        ))}
      </Stack>
    </Box>
  )
}

export function SidebarContent({
  userEmail,
  onLinkClick
}: SidebarContentProps) {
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

        <NavSection
          title="管理者"
          links={SIDEBAR_ADMIN_LINKS}
          onLinkClick={onLinkClick}
        />
        <NavSection
          title="メインメニュー"
          links={SIDEBAR_MAIN_LINKS}
          onLinkClick={onLinkClick}
        />

        {!userEmail && (
          <NavSection
            title="認証"
            links={SIDEBAR_GUEST_LINKS}
            onLinkClick={onLinkClick}
          />
        )}
        {userEmail && (
          <NavSection
            title="ユーザー"
            links={SIDEBAR_USER_LINKS}
            onLinkClick={onLinkClick}
          />
        )}

        <NavSection
          title="その他"
          links={SIDEBAR_OTHER_LINKS}
          onLinkClick={onLinkClick}
        />
      </Box>

      {userEmail && (
        <Box pt="xs">
          <Divider mb="xs" />
          <Text size="xs" c="dimmed" mb="xs">
            {userEmail}
          </Text>
          <LogoutButton />
        </Box>
      )}
    </Flex>
  )
}
