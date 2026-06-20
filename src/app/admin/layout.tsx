import { NOT_AUTH_REDIRECT_URL } from '@/const/config'
import { checkAuth } from '@/serverActions/auth'
import { redirect } from 'next/navigation'
import { AdminLayoutClient } from './AdminLayoutClient'
import { getCurrentUser } from '~/lib/auth'

export default async function AdminLayout({
  children
}: {
  children: React.ReactNode
}) {
  const authStatus = await checkAuth()
  if (!authStatus.isAuthenticated) redirect(NOT_AUTH_REDIRECT_URL)
  if (!authStatus.isAdmin) redirect('/')

  const user = await getCurrentUser()

  return (
    <AdminLayoutClient userEmail={user?.email ?? null}>
      {children}
    </AdminLayoutClient>
  )
}
