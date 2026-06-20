import { AuthFormShell } from '../_components/AuthFormShell'
import { SigninForm } from './SigninForm'

export default async function SigninPage() {
  return (
    <AuthFormShell>
      <SigninForm />
    </AuthFormShell>
  )
}
