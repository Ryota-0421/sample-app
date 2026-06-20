import { Box } from '@mantine/core'
import { Header } from '@/components/Header'
import { checkAuth } from '@/serverActions/auth'

export default async function PublicLayout({
  children
}: {
  children: React.ReactNode
}) {
  const { isAuthenticated } = await checkAuth()

  return (
    <Box>
      <Box
        h={60}
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 100,
          backgroundColor: 'white',
          borderBottom: '1px solid #e0e0e0'
        }}
      >
        <Header isAuthenticated={isAuthenticated} />
      </Box>
      <Box>{children}</Box>
    </Box>
  )
}
