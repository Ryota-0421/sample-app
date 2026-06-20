import { SafeAreaView } from 'react-native-safe-area-context'
import { YStack, Text } from 'tamagui'
import { AuthorRankingList } from './_AuthorRankingList'

export default function AuthorRankingScreen() {
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#f9fafb' }}>
      <YStack flex={1} padding="$md" gap="$md">
        {/* ヘッダー */}
        <YStack gap="$sm">
          <Text fontSize="$8" fontWeight="bold" textAlign="center">
            著者ランキング
          </Text>
          <Text
            fontSize="$4"
            color="$gray10"
            textAlign="center"
            marginBottom="$md"
          >
            活動的な著者をチェックしよう
          </Text>
        </YStack>

        {/* ランキングリスト */}
        <AuthorRankingList />
      </YStack>
    </SafeAreaView>
  )
}
