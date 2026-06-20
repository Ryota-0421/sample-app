import { NOT_AUTH_REDIRECT_URL } from '@/const/config'
import { checkAuth } from '@/serverActions/auth'
import { redirect } from 'next/navigation'
import { Box } from '@mantine/core'
import { Header } from '@/components/Header'

export default async function UserLayout({
  children
}: {
  children: React.ReactNode
}) {
  const { isAuthenticated } = await checkAuth()
  if (!isAuthenticated) redirect(NOT_AUTH_REDIRECT_URL)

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
