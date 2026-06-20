import { EmailChangeForm } from './EmailChangeForm'
import { Container } from '@mantine/core'
import { requireAuth } from '@/serverActions/auth'

export const dynamic = 'force-dynamic'

export default async function Home() {
  const { user } = await requireAuth()
  return (
    <Container size="sm" px="md" py="xl">
      {user && <EmailChangeForm user={user} />}
    </Container>
  )
}
