import { createClient } from '@supabase/supabase-js'
import AsyncStorage from '@react-native-async-storage/async-storage'
import Constants from 'expo-constants'

type SignFormData = {
  email: string
  password: string
}

type SessionTokens = {
  access_token: string
  refresh_token: string
}

const SUPABASE_URL =
  Constants.expoConfig?.extra?.EXPO_PUBLIC_SUPABASE_URL ||
  process.env.EXPO_PUBLIC_SUPABASE_URL ||
  ''
const SUPABASE_PUBLISHABLE_KEY =
  Constants.expoConfig?.extra?.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
  process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
  ''

// React Native用のSupabaseクライアント（AsyncStorageを使用してセッションを永続化）
export const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false
  }
})
export async function signInSupabase(data: SignFormData) {
  return await supabase.auth.signInWithPassword(data)
}

export async function signUpSupabase(data: SignFormData) {
  return await supabase.auth.signUp(data)
}

export async function signOutSupabase() {
  const origin =
    Constants.expoConfig?.extra?.EXPO_PUBLIC_ORIGIN ||
    process.env.EXPO_PUBLIC_ORIGIN ||
    'http://localhost:3000'
  const url = `${origin}/api/auth/supabase/signout`

  return await fetch(url, {
    method: 'POST'
  })
}

export async function startAutoRefreshSupabase() {
  supabase.auth.startAutoRefresh()
}

export async function stopAutoRefreshSupabase() {
  supabase.auth.stopAutoRefresh()
}

export async function getSessionSupabase() {
  return await supabase.auth.getSession()
}

export async function setSessionTokens(data: SessionTokens) {
  const origin =
    Constants.expoConfig?.extra?.EXPO_PUBLIC_ORIGIN ||
    process.env.EXPO_PUBLIC_ORIGIN ||
    'http://localhost:3000'
  const url = `${origin}/api/auth/supabase/set-session`

  return await fetch(url, {
    method: 'POST',
    body: JSON.stringify(data)
  })
}
