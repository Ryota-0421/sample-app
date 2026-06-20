import { AuthFormShell } from '../_components/AuthFormShell'
import { PasswordResetForm } from './PasswordResetForm'

export default async function ResetPasswordPage() {
  return (
    <AuthFormShell>
      <PasswordResetForm />
    </AuthFormShell>
  )
}
