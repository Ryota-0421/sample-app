import React, { useState } from 'react'
import { FlatList, TouchableOpacity } from 'react-native'
import {
  YStack,
  XStack,
  Text,
  Spinner,
  Card,
  Button,
  Circle,
  Progress,
  ScrollView
} from 'tamagui'
import {
  IconCrown as Crown,
  IconTrophy as Trophy,
  IconMedal as Medal,
  IconStar as Star,
  IconChevronDown as ChevronDown
} from '@tabler/icons-react-native'
import { nativeApi } from '@/lib/trpc'
import { useToast } from '@/hooks/useToast'
import type { AuthorRankingOutput } from '~/server/router/author'

type SortBy = 'score' | 'posts' | 'recent' | 'engagement'

interface SortOption {
  value: SortBy
  label: string
}

const sortOptions: SortOption[] = [
  { value: 'score', label: '総合スコア' },
  { value: 'posts', label: '投稿数' },
  { value: 'recent', label: '最近の活動' },
  { value: 'engagement', label: 'エンゲージメント' }
]

const limitOptions = [
  { value: 10, label: '10件' },
  { value: 20, label: '20件' },
  { value: 50, label: '50件' }
]

export function AuthorRankingList() {
  const [sortBy, setSortBy] = useState<SortBy>('score')
  const [limit, setLimit] = useState(10)
  const [showSortMenu, setShowSortMenu] = useState(false)
  const [showLimitMenu, setShowLimitMenu] = useState(false)
  const { showErrorToast } = useToast()

  const {
    data: ranking,
    isLoading,
    error
  } = nativeApi.author.public.ranking.useQuery({
    limit,
    sortBy
  })

  React.useEffect(() => {
    if (error) {
      showErrorToast('ランキングの取得に失敗しました')
    }
  }, [error, showErrorToast])

  const getRankIcon = (rank: number) => {
    const iconSize = 24
    switch (rank) {
      case 1:
        return <Crown size={iconSize} color="gold" />
      case 2:
        return <Trophy size={iconSize} color="silver" />
      case 3:
        return <Medal size={iconSize} color="#CD7F32" />
      default:
        return (
          <Circle size={40} backgroundColor="$gray5">
            <Text fontWeight="bold" fontSize="$5">
              {rank}
            </Text>
          </Circle>
        )
    }
  }

  const getLevelColor = (level: number): string => {
    if (level >= 7) return '$red10'
    if (level >= 5) return '$orange10'
    if (level >= 3) return '$yellow10'
    return '$blue10'
  }

  const getLevelBadgeColor = (level: number): string => {
    if (level >= 7) return '$red5'
    if (level >= 5) return '$orange5'
    if (level >= 3) return '$yellow5'
    return '$blue5'
  }

  const renderSortSelector = () => (
    <YStack gap="$sm">
      <TouchableOpacity onPress={() => setShowSortMenu(!showSortMenu)}>
        <XStack
          alignItems="center"
          justifyContent="space-between"
          padding="$3"
          backgroundColor="$background"
          borderRadius="$4"
          borderWidth={1}
          borderColor="$borderColor"
        >
          <Text>
            並び替え:{' '}
            {sortOptions.find((option) => option.value === sortBy)?.label}
          </Text>
          <ChevronDown size={16} />
        </XStack>
      </TouchableOpacity>

      {showSortMenu && (
        <YStack
          backgroundColor="$background"
          borderRadius="$4"
          borderWidth={1}
          borderColor="$borderColor"
          elevation="$2"
        >
          {sortOptions.map((option) => (
            <TouchableOpacity
              key={option.value}
              onPress={() => {
                setSortBy(option.value)
                setShowSortMenu(false)
              }}
            >
              <YStack
                padding="$3"
                backgroundColor={
                  sortBy === option.value ? '$blue5' : 'transparent'
                }
              >
                <Text
                  color={sortBy === option.value ? '$blue11' : '$color'}
                  fontWeight={sortBy === option.value ? 'bold' : 'normal'}
                >
                  {option.label}
                </Text>
              </YStack>
            </TouchableOpacity>
          ))}
        </YStack>
      )}
    </YStack>
  )

  const renderLimitSelector = () => (
    <YStack gap="$sm">
      <TouchableOpacity onPress={() => setShowLimitMenu(!showLimitMenu)}>
        <XStack
          alignItems="center"
          justifyContent="space-between"
          padding="$3"
          backgroundColor="$background"
          borderRadius="$4"
          borderWidth={1}
          borderColor="$borderColor"
        >
          <Text>表示: {limit}件</Text>
          <ChevronDown size={16} />
        </XStack>
      </TouchableOpacity>

      {showLimitMenu && (
        <YStack
          backgroundColor="$background"
          borderRadius="$4"
          borderWidth={1}
          borderColor="$borderColor"
          elevation="$2"
        >
          {limitOptions.map((option) => (
            <TouchableOpacity
              key={option.value}
              onPress={() => {
                setLimit(option.value)
                setShowLimitMenu(false)
              }}
            >
              <YStack
                padding="$3"
                backgroundColor={
                  limit === option.value ? '$blue5' : 'transparent'
                }
              >
                <Text
                  color={limit === option.value ? '$blue11' : '$color'}
                  fontWeight={limit === option.value ? 'bold' : 'normal'}
                >
                  {option.label}
                </Text>
              </YStack>
            </TouchableOpacity>
          ))}
        </YStack>
      )}
    </YStack>
  )

  const renderAuthorCard = ({
    item: author,
    index: _index
  }: {
    item: AuthorRankingOutput[0]
    index: number
  }) => (
    <Card
      key={author.user.id}
      padding="$md"
      marginBottom="$3"
      backgroundColor="$background"
      borderRadius="$4"
      borderWidth={1}
      borderColor="$borderColor"
      elevation="$1"
    >
      <XStack justifyContent="space-between" alignItems="flex-start">
        {/* 左側: ランクとプロフィール */}
        <XStack gap="$3" alignItems="center" flex={1}>
          {/* ランク */}
          <YStack alignItems="center" width={60}>
            {getRankIcon(author.rank)}
          </YStack>

          {/* アバターと基本情報 */}
          <YStack flex={1}>
            <Circle size={50} backgroundColor="$blue5">
              <Text fontWeight="bold" color="$blue11">
                {author.user.name?.slice(0, 2).toUpperCase() || 'UN'}
              </Text>
            </Circle>

            <Text fontWeight="bold" fontSize="$5" marginTop="$sm">
              {author.user.name || 'Unknown'}
            </Text>

            <XStack
              alignItems="center"
              backgroundColor={getLevelBadgeColor(author.level)}
              paddingHorizontal="$sm"
              paddingVertical="$xs"
              borderRadius="$2"
              alignSelf="flex-start"
              marginTop="$1"
            >
              <Text
                fontSize="$3"
                color={getLevelColor(author.level)}
                fontWeight="bold"
              >
                Lv.{author.level} {author.levelTitle}
              </Text>
            </XStack>
          </YStack>
        </XStack>

        {/* 右側: スコアと進捗 */}
        <YStack alignItems="flex-end" gap="$sm">
          <XStack alignItems="center" gap="$xs">
            <Star size={16} color="gold" />
            <Text fontWeight="bold" fontSize="$6">
              {author.score.toLocaleString()}
            </Text>
            <Text fontSize="$3" color="$gray10">
              pts
            </Text>
          </XStack>

          {author.nextLevelScore < 999999 && (
            <YStack width={120} gap="$xs">
              <Progress
                value={(author.score / author.nextLevelScore) * 100}
                backgroundColor="$gray5"
              >
                <Progress.Indicator
                  backgroundColor={getLevelColor(author.level)}
                />
              </Progress>
              <Text fontSize="$3" color="$gray10" textAlign="center">
                次まで {(author.nextLevelScore - author.score).toLocaleString()}{' '}
                pts
              </Text>
            </YStack>
          )}
        </YStack>
      </XStack>

      {/* 統計情報 */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ paddingVertical: 12 }}
      >
        <XStack gap="$md">
          <YStack alignItems="center">
            <Text fontSize="$3" color="$gray10">
              投稿数
            </Text>
            <Text fontWeight="bold">{author.stats.postCount}</Text>
          </YStack>
          <YStack alignItems="center">
            <Text fontSize="$3" color="$gray10">
              公開記事
            </Text>
            <Text fontWeight="bold">{author.stats.publishedPostCount}</Text>
          </YStack>
          <YStack alignItems="center">
            <Text fontSize="$3" color="$gray10">
              総閲覧数
            </Text>
            <Text fontWeight="bold">
              {author.stats.totalViews.toLocaleString()}
            </Text>
          </YStack>
          <YStack alignItems="center">
            <Text fontSize="$3" color="$gray10">
              いいね
            </Text>
            <Text fontWeight="bold">
              {author.stats.totalLikes.toLocaleString()}
            </Text>
          </YStack>
          <YStack alignItems="center">
            <Text fontSize="$3" color="$gray10">
              使用タグ
            </Text>
            <Text fontWeight="bold">{author.stats.uniqueTagCount}</Text>
          </YStack>
          <YStack alignItems="center">
            <Text fontSize="$3" color="$gray10">
              最近の投稿
            </Text>
            <Text fontWeight="bold">{author.stats.recentPostCount}</Text>
          </YStack>
        </XStack>
      </ScrollView>

      {/* バッジ */}
      {author.badges && author.badges.length > 0 && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingTop: 8 }}
        >
          <XStack gap="$sm">
            {author.badges.map((badge: string) => (
              <XStack
                key={badge}
                backgroundColor="$gray5"
                paddingHorizontal="$sm"
                paddingVertical="$xs"
                borderRadius="$2"
                alignItems="center"
              >
                <Circle size={8} backgroundColor="$blue10" marginRight="$1" />
                <Text fontSize="$3">{badge}</Text>
              </XStack>
            ))}
          </XStack>
        </ScrollView>
      )}
    </Card>
  )

  if (isLoading) {
    return (
      <YStack
        flex={1}
        justifyContent="center"
        alignItems="center"
        padding="$md"
      >
        <Spinner size="large" />
        <Text marginTop="$md" color="$gray10">
          ランキングを読み込み中...
        </Text>
      </YStack>
    )
  }

  if (error) {
    return (
      <YStack
        flex={1}
        justifyContent="center"
        alignItems="center"
        padding="$md"
      >
        <Text color="$red10" textAlign="center">
          ランキングの取得に失敗しました
        </Text>
      </YStack>
    )
  }

  const ListHeader = () => (
    <YStack gap="$md" paddingBottom="$md">
      {/* 並び替えとフィルター */}
      <XStack gap="$3">
        <YStack flex={1}>{renderSortSelector()}</YStack>
        <YStack flex={1}>{renderLimitSelector()}</YStack>
      </XStack>
    </YStack>
  )

  const ListFooter = () => (
    <YStack paddingTop="$md">
      {/* もっと見るボタン */}
      {ranking && ranking.length >= limit && (
        <Button
          onPress={() => setLimit(limit + 10)}
          backgroundColor="$blue5"
          color="$blue11"
        >
          もっと見る
        </Button>
      )}
    </YStack>
  )

  const ListEmpty = () => (
    <YStack flex={1} justifyContent="center" alignItems="center" padding="$md">
      <Text color="$gray10" textAlign="center">
        ランキングデータがありません
      </Text>
    </YStack>
  )

  return (
    <YStack flex={1}>
      {ranking && ranking.length > 0 ? (
        <FlatList
          data={ranking}
          renderItem={renderAuthorCard}
          keyExtractor={(item) => item.user.id}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 20 }}
          ListHeaderComponent={ListHeader}
          ListFooterComponent={ListFooter}
        />
      ) : (
        <YStack flex={1}>
          <ListHeader />
          <ListEmpty />
        </YStack>
      )}
    </YStack>
  )
}
