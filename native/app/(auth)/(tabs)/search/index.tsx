import React, { useState, useCallback } from 'react'
import { ScrollView, RefreshControl } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { nativeApi } from '@/lib/trpc'
import { useToast } from '@/hooks/useToast'
import { YStack, XStack, Text, Input, Card, Spinner, Button } from 'tamagui'
import { FontAwesome } from '@expo/vector-icons'
import { FeedCard } from '../feed/_FeedCard'

export default function SearchScreen() {
  const [searchQuery, setSearchQuery] = useState('')
  const [debouncedQuery, setDebouncedQuery] = useState('')
  const [refreshing, setRefreshing] = useState(false)
  const { showErrorToast } = useToast()

  // デバウンス処理
  React.useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(searchQuery)
    }, 500)

    return () => clearTimeout(timer)
  }, [searchQuery])

  // 通常の検索（フィード検索）
  const {
    data: feedData,
    isLoading: isLoadingFeed,
    refetch: refetchFeed
  } = nativeApi.post.public.feed.useQuery(
    {
      page: 1,
      pageSize: 20,
      search: debouncedQuery || undefined
    },
    {
      enabled: debouncedQuery.length > 0
    }
  )

  const onRefresh = useCallback(async () => {
    setRefreshing(true)
    try {
      await refetchFeed()
    } catch {
      showErrorToast('検索結果の更新に失敗しました')
    } finally {
      setRefreshing(false)
    }
  }, [refetchFeed, showErrorToast])

  const isLoading = isLoadingFeed
  const hasResults = feedData?.data && feedData.data.length > 0

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#f9fafb' }}>
      <YStack flex={1} padding="$md" gap="$md">
        {/* 検索バー */}
        <Card backgroundColor="$background" padding="$md">
          <XStack gap="$sm" alignItems="center">
            <FontAwesome name="search" size={20} color="#6b7280" />
            <Input
              flex={1}
              placeholder="投稿を検索..."
              placeholderTextColor="$gray10"
              value={searchQuery}
              onChangeText={setSearchQuery}
              fontSize="$4"
              borderWidth={0}
              backgroundColor="transparent"
            />
            {searchQuery.length > 0 && (
              <Button
                size="$3"
                circular
                backgroundColor="transparent"
                onPress={() => setSearchQuery('')}
              >
                <FontAwesome name="times-circle" size={18} color="#6b7280" />
              </Button>
            )}
          </XStack>
        </Card>

        {/* 検索結果 */}
        {!debouncedQuery ? (
          <YStack
            flex={1}
            alignItems="center"
            justifyContent="center"
            gap="$md"
          >
            <FontAwesome name="search" size={64} color="#d1d5db" />
            <Text fontSize="$5" color="$gray10" textAlign="center">
              検索キーワードを入力してください
            </Text>
            <Text fontSize="$3" color="$gray10" textAlign="center">
              投稿のタイトルや内容から検索できます
            </Text>
          </YStack>
        ) : isLoading ? (
          <YStack flex={1} alignItems="center" justifyContent="center">
            <Spinner size="large" color="$blue10" />
            <Text marginTop="$md" color="$gray10">
              検索中...
            </Text>
          </YStack>
        ) : hasResults ? (
          <ScrollView
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={onRefresh}
                tintColor="#3b82f6"
              />
            }
            showsVerticalScrollIndicator={false}
          >
            {/* 検索結果 */}
            {feedData?.data && feedData.data.length > 0 && (
              <YStack>
                <XStack alignItems="center" gap="$sm" marginBottom="$sm">
                  <FontAwesome name="list" size={16} color="#6b7280" />
                  <Text fontSize="$4" fontWeight="600">
                    検索結果
                  </Text>
                  <Text fontSize="$3" color="$gray10">
                    ({feedData.total}件)
                  </Text>
                </XStack>
                {feedData.data.map((item) => (
                  <FeedCard key={item.id} item={item} />
                ))}
              </YStack>
            )}
          </ScrollView>
        ) : (
          <YStack
            flex={1}
            alignItems="center"
            justifyContent="center"
            gap="$md"
          >
            <FontAwesome name="inbox" size={64} color="#d1d5db" />
            <Text fontSize="$5" color="$gray10" textAlign="center">
              検索結果が見つかりませんでした
            </Text>
            <Text fontSize="$3" color="$gray10" textAlign="center">
              別のキーワードで検索してみてください
            </Text>
          </YStack>
        )}
      </YStack>
    </SafeAreaView>
  )
}
