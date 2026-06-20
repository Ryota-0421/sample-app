import { requireAuth } from '@/serverActions/auth'
import { PasswordChangeForm } from './PasswordChangeForm'
import { Container } from '@mantine/core'
import { redirect } from 'next/navigation'

export const dynamic = 'force-dynamic'

export default async function Home() {
  const { user } = await requireAuth()
  if (!user) redirect('/signin')
  return (
    <Container size="sm" px="md" py="xl">
      <PasswordChangeForm />
    </Container>
  )
}
