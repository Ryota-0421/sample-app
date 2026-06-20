'use client'

import { Box, Burger, Drawer, Title } from '@mantine/core'
import { useDisclosure, useMediaQuery } from '@mantine/hooks'
import type { ReactNode } from 'react'
import { SidebarContent } from './SidebarContent'

type AdminLayoutClientProps = {
  children: ReactNode
  userEmail: string | null
}

export function AdminLayoutClient({
  children,
  userEmail
}: AdminLayoutClientProps) {
  const [opened, { toggle, close }] = useDisclosure(false)
  const isMobile = useMediaQuery('(max-width: 768px)')

  return (
    <Box style={{ display: 'flex', minHeight: '100vh' }}>
      {/* PC用サイドバー */}
      {!isMobile && (
        <Box
          style={{
            width: 250,
            backgroundColor: '#f8f9fa',
            borderRight: '1px solid var(--mantine-color-gray-3)',
            padding: '1rem',
            position: 'sticky',
            top: 0,
            height: '100vh',
            overflowY: 'auto',
            boxShadow: '2px 0 8px rgba(0,0,0,0.05)'
          }}
        >
          <SidebarContent userEmail={userEmail} onLinkClick={close} />
        </Box>
      )}

      {/* メインコンテンツ */}
      <Box style={{ flex: 1 }}>
        <Box
          p="md"
          style={{
            borderBottom: '1px solid #e0e0e0',
            display: 'flex',
            alignItems: 'center',
            gap: '1rem'
          }}
        >
          {isMobile && (
            <Burger opened={opened} onClick={toggle} aria-label="メニュー" />
          )}
          <Title order={2}>管理画面</Title>
        </Box>
        <Box>{children}</Box>
      </Box>

      {/* スマホ用ドロワー */}
      {isMobile && (
        <Drawer
          opened={opened}
          onClose={close}
          position="left"
          title="メニュー"
          padding="md"
          size="sm"
        >
          <SidebarContent userEmail={userEmail} onLinkClick={close} />
        </Drawer>
      )}
    </Box>
  )
}
