import { Platform } from 'react-native'
import { YStack, XStack, Text, Card } from 'tamagui'
import type { Notification } from 'expo-notifications'

type NotificationStatusProps = {
  isRegistered: boolean
  permissionStatus: string | undefined
  expoPushToken: string | undefined
  notification: Notification | undefined
  badgeCount: number
}

export function NotificationStatus({
  isRegistered,
  permissionStatus,
  expoPushToken,
  notification,
  badgeCount
}: NotificationStatusProps) {
  return (
    <Card padding="$md" backgroundColor="$background">
      <YStack gap="$3">
        <Text fontSize="$5" fontWeight="600">
          ステータス
        </Text>
        <XStack gap="$sm" alignItems="center">
          <Text fontSize="$3">登録状態:</Text>
          <Text>{isRegistered ? '✅' : '❌'}</Text>
        </XStack>
        <XStack gap="$sm" alignItems="center">
          <Text fontSize="$3">権限:</Text>
          <Text>{permissionStatus || '未確認'}</Text>
        </XStack>
        {Platform.OS === 'ios' && (
          <XStack gap="$sm" alignItems="center">
            <Text fontSize="$3">バッジ数:</Text>
            <Text>{badgeCount}</Text>
          </XStack>
        )}
        {expoPushToken && (
          <YStack
            marginTop="$sm"
            padding="$sm"
            backgroundColor="$gray3"
            borderRadius="$2"
          >
            <Text fontSize="$3" numberOfLines={2}>
              トークン: {expoPushToken}
            </Text>
          </YStack>
        )}
        {notification && (
          <YStack
            marginTop="$sm"
            padding="$sm"
            backgroundColor="$blue3"
            borderRadius="$2"
          >
            <Text fontSize="$3" fontWeight="600">
              最新の通知:
            </Text>
            <Text fontSize="$3">{notification.request.content.title}</Text>
            <Text fontSize="$3">{notification.request.content.body}</Text>
          </YStack>
        )}
      </YStack>
    </Card>
  )
}
