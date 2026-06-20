import { TouchableOpacity } from 'react-native'
import {
  YStack,
  XStack,
  Text,
  Card,
  Avatar,
  Button,
  H2,
  Separator
} from 'tamagui'

type ProfileStats = {
  posts: number
  followers: number
  following: number
}

type ProfileHeaderProps = {
  userInfo:
    | {
        name?: string | null
        email?: string | null
        avatar?: string | null
      }
    | undefined
  stats: ProfileStats
}

export function ProfileHeader({ userInfo, stats }: ProfileHeaderProps) {
  return (
    <Card backgroundColor="$background" paddingBottom="$lg">
      {/* カバー画像 */}
      <YStack
        height={128}
        backgroundColor="$blue10"
        borderTopLeftRadius="$4"
        borderTopRightRadius="$4"
      />

      {/* プロフィール情報 */}
      <YStack paddingHorizontal="$md" marginTop={-48}>
        <XStack alignItems="flex-end" marginBottom="$md">
          <Avatar circular size="$10" borderWidth={4} borderColor="white">
            <Avatar.Image
              source={{
                uri: userInfo?.avatar || 'https://i.pravatar.cc/150?img=8'
              }}
            />
            <Avatar.Fallback backgroundColor="$gray5" />
          </Avatar>
          <Button
            marginLeft="auto"
            marginBottom="$sm"
            backgroundColor="$blue10"
            borderRadius="$10"
            size="$3"
          >
            <Text color="white" fontWeight="600">
              編集
            </Text>
          </Button>
        </XStack>

        <H2>{userInfo?.name || '山田太郎'}</H2>
        <Text color="$gray10" marginBottom="$sm">
          @{userInfo?.email?.split('@')[0] || 'yamada'}
        </Text>
        <Text color="$gray11" marginBottom="$md">
          テクノロジーとデザインに興味があります。
          日々新しいことを学んでいます。
        </Text>

        {/* 統計情報 */}
        <Separator marginBottom="$md" />
        <XStack justifyContent="space-around">
          <TouchableOpacity>
            <YStack alignItems="center">
              <Text fontSize="$6" fontWeight="bold">
                {stats.posts}
              </Text>
              <Text fontSize="$3" color="$gray10">
                投稿
              </Text>
            </YStack>
          </TouchableOpacity>
          <TouchableOpacity>
            <YStack alignItems="center">
              <Text fontSize="$6" fontWeight="bold">
                {stats.followers}
              </Text>
              <Text fontSize="$3" color="$gray10">
                フォロワー
              </Text>
            </YStack>
          </TouchableOpacity>
          <TouchableOpacity>
            <YStack alignItems="center">
              <Text fontSize="$6" fontWeight="bold">
                {stats.following}
              </Text>
              <Text fontSize="$3" color="$gray10">
                フォロー中
              </Text>
            </YStack>
          </TouchableOpacity>
        </XStack>
      </YStack>
    </Card>
  )
}
