import { useCallback } from 'react'
import { ScrollView, Alert } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { FontAwesome } from '@expo/vector-icons'
import { useRouter } from 'expo-router'
import { useAuth } from '@/hooks/useAuth'
import { nativeApi } from '@/lib/trpc'
import { YStack, Text, Button, Spinner } from 'tamagui'
import { ProfileHeader } from './_ProfileHeader'
import { ProfileMenu, type MenuItem } from './_ProfileMenu'

export default function ProfileScreen() {
  const router = useRouter()
  const { user, signOut } = useAuth()

  // 著者詳細情報を取得（統計情報を含む）
  const { data: authorDetails, isLoading: isLoadingStats } =
    nativeApi.author.user.getMyDetails.useQuery(undefined, {
      enabled: !!user
    })

  // 統計情報を整形
  const stats = {
    posts: authorDetails?.stats.postCount || 0,
    followers: 0, // 将来的に実装予定
    following: 0 // 将来的に実装予定
  }

  const handleSignOut = useCallback(async () => {
    Alert.alert('ログアウト', 'ログアウトしてもよろしいですか？', [
      { text: 'キャンセル', style: 'cancel' },
      {
        text: 'ログアウト',
        style: 'destructive',
        onPress: async () => {
          const { error } = await signOut()
          if (error) Alert.alert('エラー', error.message)
          // サインアウト成功はuseAuthで自動的にリダイレクトされる
        }
      }
    ])
  }, [signOut])

  const menuItems: MenuItem[] = [
    {
      id: '1',
      title: 'プロフィール編集',
      icon: 'edit',
      onPress: () => Alert.alert('編集', 'プロフィール編集画面を開きます')
    },
    {
      id: '2',
      title: '通知設定',
      icon: 'bell',
      onPress: () => router.push('/(auth)/(tabs)/notifications' as const)
    },
    {
      id: '3',
      title: 'プライバシー設定',
      icon: 'lock',
      onPress: () => Alert.alert('プライバシー', 'プライバシー設定を開きます')
    },
    {
      id: '4',
      title: 'ヘルプ',
      icon: 'question-circle',
      onPress: () => Alert.alert('ヘルプ', 'ヘルプセンターを開きます')
    },
    {
      id: '5',
      title: 'ログアウト',
      icon: 'sign-out',
      color: '#ef4444',
      onPress: handleSignOut
    }
  ]

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#f9fafb' }}>
      <ScrollView showsVerticalScrollIndicator={false}>
        {isLoadingStats ? (
          <YStack padding="$10" alignItems="center">
            <Spinner size="large" color="$blue10" />
            <Text marginTop="$md" color="$gray10">
              読み込み中...
            </Text>
          </YStack>
        ) : (
          <>
            <ProfileHeader userInfo={user || undefined} stats={stats} />
            <ProfileMenu menuItems={menuItems} />
          </>
        )}

        {/* バージョン情報 */}
        <YStack paddingVertical="$6" alignItems="center">
          <Text color="$gray10" fontSize="$3">
            バージョン 1.0.0
          </Text>
        </YStack>
      </ScrollView>

      {/* 投稿作成FAB */}
      <Button
        position="absolute"
        bottom="$6"
        right="$6"
        circular
        size="$6"
        backgroundColor="$blue10"
        elevation="$4"
        onPress={() => router.push('/(auth)/(tabs)/feed/create-post' as const)}
      >
        <FontAwesome name="plus" size={24} color="white" />
      </Button>
    </SafeAreaView>
  )
}
