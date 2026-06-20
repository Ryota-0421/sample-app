import type { User } from '@supabase/supabase-js'
import type { AuthUser, SignInResult, SignUpResult } from '~/lib/auth/types'

export function extractRoleFromUserMetadata(
  userMetadata?: Record<string, unknown> | null
): string | undefined {
  if (!userMetadata) return undefined
  const role = userMetadata.role
  return typeof role === 'string' ? role : undefined
}

function nameFromUserMetadata(
  userMetadata: User['user_metadata']
): string | undefined {
  if (!userMetadata || typeof userMetadata !== 'object') return undefined
  const name = (userMetadata as Record<string, unknown>).name
  return typeof name === 'string' ? name : undefined
}

export function supabaseUserToAuthUser(user: User): AuthUser {
  const meta = user.user_metadata as Record<string, unknown> | undefined
  return {
    id: user.id,
    email: user.email ?? '',
    name: nameFromUserMetadata(user.user_metadata),
    role: extractRoleFromUserMetadata(meta),
    metadata: meta
  }
}

type AuthErrorLike = { message: string }

export function signInResultFromPasswordFlow(
  user: User | null,
  error: AuthErrorLike | null
): SignInResult {
  if (error) return { success: false, error: error.message }
  if (!user) return { success: false, error: 'ユーザーが見つかりません' }
  return { success: true, user: supabaseUserToAuthUser(user) }
}

export function signUpResultFromSupabase(
  user: User | null | undefined,
  error: AuthErrorLike | null
): SignUpResult {
  if (error) return { success: false, error: error.message }
  if (user?.identities?.length === 0) {
    return { success: true, needsConfirmation: true }
  }
  return {
    success: true,
    user: user ? supabaseUserToAuthUser(user) : undefined
  }
}
