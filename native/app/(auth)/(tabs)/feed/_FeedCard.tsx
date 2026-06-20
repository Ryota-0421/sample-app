import { useState } from 'react'
import { TouchableOpacity } from 'react-native'
import { FontAwesome } from '@expo/vector-icons'
import type { PublicFeedReturnType } from '~/server/router/post'
import { YStack, XStack, Text, Card, Avatar, Separator } from 'tamagui'

type FeedCardProps = {
  item: PublicFeedReturnType['data'][number]
}

export function FeedCard({ item }: FeedCardProps) {
  const [liked, setLiked] = useState(false)
  const [likeCount, setLikeCount] = useState(0)

  const handleLike = () => {
    setLiked(!liked)
    setLikeCount(liked ? likeCount - 1 : likeCount + 1)
  }

  return (
    <Card
      backgroundColor="$background"
      marginBottom="$sm"
      borderBottomWidth={1}
      borderColor="$borderColor"
      animation="lazy"
      pressStyle={{ scale: 0.98 }}
    >
      {/* ヘッダー */}
      <XStack padding="$md" alignItems="center">
        <Avatar circular size="$4">
          <Avatar.Image
            source={{
              uri:
                item.author?.avatar ||
                `https://i.pravatar.cc/150?u=${item.authorId}`
            }}
          />
          <Avatar.Fallback backgroundColor="$gray5" />
        </Avatar>
        <YStack flex={1} marginLeft="$md">
          <Text fontWeight="600" fontSize="$4">
            {item.author?.name || 'ユーザー'}
          </Text>
          <Text fontSize="$3" color="$gray10">
            @{item.author?.name?.toLowerCase().replace(/\s+/g, '') || 'user'} ·{' '}
            {new Date(item.createdAt).toLocaleDateString('ja-JP')}
          </Text>
        </YStack>
        <TouchableOpacity>
          <FontAwesome name="ellipsis-h" size={16} color="#6b7280" />
        </TouchableOpacity>
      </XStack>

      {/* タイトル */}
      {item.title && (
        <YStack paddingHorizontal="$md" paddingBottom="$sm">
          <Text fontSize="$5" fontWeight="600">
            {item.title}
          </Text>
        </YStack>
      )}

      {/* コンテンツ */}
      <YStack paddingHorizontal="$md" paddingBottom="$3">
        <Text fontSize="$3" lineHeight="$1" numberOfLines={10}>
          {item.content}
        </Text>
      </YStack>

      {/* 公開ステータス */}
      <XStack paddingHorizontal="$md" paddingBottom="$sm">
        <YStack
          backgroundColor={item.published ? '$green3' : '$gray3'}
          paddingHorizontal="$sm"
          paddingVertical="$xs"
          borderRadius="$2"
        >
          <Text fontSize="$3" color={item.published ? '$green10' : '$gray10'}>
            {item.published ? '公開中' : '下書き'}
          </Text>
        </YStack>
      </XStack>

      {/* アクションボタン */}
      <Separator />
      <XStack padding="$3" justifyContent="space-around">
        <TouchableOpacity onPress={handleLike}>
          <XStack alignItems="center" gap="$sm">
            <FontAwesome
              name={liked ? 'heart' : 'heart-o'}
              size={20}
              color={liked ? '#ef4444' : '#6b7280'}
            />
            <Text color={liked ? '$red10' : '$gray10'}>{likeCount}</Text>
          </XStack>
        </TouchableOpacity>

        <TouchableOpacity>
          <XStack alignItems="center" gap="$sm">
            <FontAwesome name="comment-o" size={20} color="#6b7280" />
            <Text color="$gray10">0</Text>
          </XStack>
        </TouchableOpacity>

        <TouchableOpacity>
          <XStack alignItems="center" gap="$sm">
            <FontAwesome name="share" size={20} color="#6b7280" />
            <Text color="$gray10">0</Text>
          </XStack>
        </TouchableOpacity>
      </XStack>
    </Card>
  )
}
