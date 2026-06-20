import { Stack } from 'expo-router'

export default function PublicLayout() {
  return (
    <Stack
      screenOptions={{
        headerStyle: {
          backgroundColor: '#ffffff'
        },
        headerTintColor: '#111827',
        headerTitleStyle: {
          fontWeight: '600'
        }
      }}
    >
      <Stack.Screen
        name="feed/index"
        options={{
          title: '公開フィード',
          headerShown: true
        }}
      />
      <Stack.Screen
        name="signin/index"
        options={{
          title: 'サインイン',
          headerShown: true
        }}
      />
      <Stack.Screen
        name="signup/index"
        options={{
          title: '新規登録',
          headerShown: true
        }}
      />
      <Stack.Screen
        name="reset-password/index"
        options={{
          title: 'パスワードリセット',
          headerShown: true
        }}
      />
    </Stack>
  )
}
