import { isProd } from '~/util/env'
import { Box, Flex } from '@mantine/core'
import { Sidebar } from '@/app/admin/Sidebar'

export default function DevLayout({ children }: { children: React.ReactNode }) {
  if (isProd) return null
  return (
    <Flex mih="100vh">
      <Box
        w={250}
        p="md"
        style={{
          borderRight: '1px solid var(--mantine-color-gray-3)'
        }}
      >
        <Sidebar />
      </Box>
      <Box flex={1}>{children}</Box>
    </Flex>
  )
}
