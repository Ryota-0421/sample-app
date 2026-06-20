import { AuthFormShell } from '../_components/AuthFormShell'
import { SignupForm } from './SignupForm'

export default async function SignupPage() {
  return (
    <AuthFormShell>
      <SignupForm />
    </AuthFormShell>
  )
}
