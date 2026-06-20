import React, { useState, useCallback, useMemo } from 'react'
import { RefreshControl, FlatList } from 'react-native'
import type { ListRenderItem } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { FontAwesome } from '@expo/vector-icons'
import { nativeApi } from '@/lib/trpc'
import { useRouter } from 'expo-router'
import { YStack, XStack, Text, Card, Avatar, Button, Spinner } from 'tamagui'
import { FeedCard } from './_FeedCard'
import type { PublicFeedReturnType } from '~/server/router/post'

const PAGE_SIZE = 20

type ListItem =
  | { type: 'create-post' }
  | { type: 'post'; item: PublicFeedReturnType['data'][number] }
  | { type: 'loading' }
  | { type: 'empty' }
  | { type: 'pagination'; total: number; current: number; hasMore: boolean }

export default function FeedScreen() {
  const router = useRouter()
  const [refreshing, setRefreshing] = useState(false)
  const [page, setPage] = useState(1)
  const [allPosts, setAllPosts] = useState<PublicFeedReturnType['data']>([])

  // tRPCを使って投稿を取得
  const {
    data: feedData,
    isLoading,
    error,
    refetch
  } = nativeApi.post.public.feed.useQuery({
    page,
    pageSize: PAGE_SIZE
  })

  // デバッグログ: クエリの状態を監視
  React.useEffect(() => {
    console.log('[Feed] Query state:', {
      isLoading,
      hasError: !!error,
      hasData: !!feedData,
      dataLength: feedData?.data?.length ?? 0,
      page
    })
    if (feedData) {
      console.log('[Feed] Query success:', {
        total: feedData.total,
        dataLength: feedData.data.length,
        page: feedData.page,
        totalPages: feedData.totalPages
      })
    }
    if (error) {
      console.error('[Feed] Query error:', error)
    }
  }, [feedData, isLoading, error, page])

  // データを累積して保存
  React.useEffect(() => {
    console.log('[Feed] feedData changed:', {
      hasData: !!feedData,
      dataLength: feedData?.data?.length ?? 0,
      page,
      isLoading
    })
    if (feedData?.data) {
      if (page === 1) {
        // 最初のページまたはリフレッシュ時は置き換え
        setAllPosts(feedData.data)
      } else {
        // 2ページ目以降は追加
        setAllPosts((prev) => [...prev, ...feedData.data])
      }
    }
  }, [feedData, page, isLoading])

  const onRefresh = useCallback(async () => {
    setRefreshing(true)
    setPage(1)
    setAllPosts([])
    await refetch()
    setRefreshing(false)
  }, [refetch])

  const handleLoadMore = useCallback(() => {
    if (feedData && page < feedData.totalPages && !isLoading) {
      setPage((prev) => prev + 1)
    }
  }, [feedData, page, isLoading])

  const hasMore = useMemo(() => {
    return feedData ? page < feedData.totalPages : false
  }, [feedData, page])

  const handleCreatePost = () => {
    router.push('./create-post' as const)
  }

  // FlatList用のデータリストを生成
  const listData = useMemo<ListItem[]>(() => {
    const items: ListItem[] = []

    // 投稿作成エリア
    items.push({ type: 'create-post' })

    // ローディング状態
    if (isLoading && page === 1) {
      items.push({ type: 'loading' })
      return items
    }

    // 空状態
    if (allPosts.length === 0 && !isLoading) {
      items.push({ type: 'empty' })
      return items
    }

    // 投稿リスト
    allPosts.forEach((item) => {
      items.push({ type: 'post', item })
    })

    // 読み込み中インジケーター（2ページ目以降）
    if (isLoading && page > 1) {
      items.push({ type: 'loading' })
    }

    // ページネーション情報
    if (feedData && feedData.total > 0) {
      items.push({
        type: 'pagination',
        total: feedData.total,
        current: allPosts.length,
        hasMore
      })
    }

    return items
  }, [allPosts, isLoading, page, feedData, hasMore])

  const renderItem: ListRenderItem<ListItem> = useCallback(
    ({ item }) => {
      switch (item.type) {
        case 'create-post':
          return (
            <Card
              marginBottom="$sm"
              backgroundColor="$background"
              borderBottomWidth={1}
              borderColor="$borderColor"
              pressStyle={{ scale: 0.98 }}
              onPress={handleCreatePost}
            >
              <XStack padding="$md" alignItems="center">
                <Avatar circular size="$4" backgroundColor="$gray5">
                  <Avatar.Fallback backgroundColor="$gray5" />
                </Avatar>
                <Text flex={1} marginLeft="$md" color="$gray10">
                  いま何してる？
                </Text>
                <FontAwesome name="image" size={20} color="#6b7280" />
              </XStack>
            </Card>
          )

        case 'post':
          return <FeedCard key={item.item.id} item={item.item} />

        case 'loading':
          return (
            <YStack padding="$10" alignItems="center">
              <Spinner size="large" color="$blue10" />
            </YStack>
          )

        case 'empty':
          return (
            <YStack padding="$10" alignItems="center">
              <FontAwesome name="inbox" size={48} color="#d1d5db" />
              <Text color="$gray10" marginTop="$md">
                まだ投稿がありません
              </Text>
              <Button
                marginTop="$md"
                backgroundColor="$blue10"
                borderRadius="$10"
                paddingHorizontal="$lg"
                onPress={handleCreatePost}
              >
                <Text color="white" fontWeight="600">
                  最初の投稿を作成
                </Text>
              </Button>
            </YStack>
          )

        case 'pagination':
          return (
            <YStack padding="$md" alignItems="center">
              <Text fontSize="$3" color="$gray10">
                {item.total}件中 {item.current}件を表示
              </Text>
              {item.hasMore && (
                <Button
                  marginTop="$sm"
                  variant="outlined"
                  size="$3"
                  borderColor="$blue10"
                  onPress={handleLoadMore}
                  disabled={isLoading}
                >
                  <Text color="$blue10">
                    {isLoading ? '読み込み中...' : 'さらに読み込む'}
                  </Text>
                </Button>
              )}
            </YStack>
          )

        default:
          return null
      }
    },
    [handleCreatePost, handleLoadMore, isLoading]
  )

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#f9fafb' }}>
      <FlatList
        data={listData}
        renderItem={renderItem}
        keyExtractor={(item, index) => {
          if (item.type === 'post') {
            return `post-${item.item.id}`
          }
          return `${item.type}-${index}`
        }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor="#3b82f6"
          />
        }
        showsVerticalScrollIndicator={false}
        contentContainerStyle={
          listData.length === 0 ? { flexGrow: 1 } : undefined
        }
      />
    </SafeAreaView>
  )
}
