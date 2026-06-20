import { useState } from 'react'
import { ScrollView, Alert, Platform } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useNotifications } from '@/hooks/useNotifications'
import {
  YStack,
  XStack,
  Text,
  Card,
  Button,
  Input,
  Switch,
  H2,
  Label
} from 'tamagui'
import { FontAwesome } from '@expo/vector-icons'

export default function NotificationScreen() {
  const {
    expoPushToken,
    notification,
    isRegistered,
    permissionStatus,
    badgeCount,
    registerForPushNotifications,
    sendLocalNotification,
    scheduleNotification,
    scheduleNotificationAtDate,
    scheduleRepeatingNotification,
    cancelAllNotifications,
    getScheduledNotifications,
    updateBadgeCount,
    dismissAllNotifications
  } = useNotifications({
    onNotificationReceived: (notification) => {
      console.log('通知を受信しました:', notification)
    },
    onNotificationResponse: (response) => {
      console.log('通知がタップされました:', response)
      Alert.alert(
        '通知タップ',
        `通知ID: ${response.notification.request.identifier}`
      )
    }
  })

  const [notificationTitle, setNotificationTitle] = useState('テスト通知')
  const [notificationBody, setNotificationBody] = useState(
    'これはテスト通知メッセージです'
  )
  const [delaySeconds, setDelaySeconds] = useState('5')
  const [badgeNumber, setBadgeNumber] = useState('1')
  const [repeatDaily, setRepeatDaily] = useState(false)

  // 即座に通知を送信
  const handleSendNotification = async () => {
    const id = await sendLocalNotification(
      notificationTitle,
      notificationBody,
      {
        testData: 'test value'
      }
    )
    Alert.alert('成功', `通知を送信しました (ID: ${id})`)
  }

  // 遅延通知を送信
  const handleScheduleNotification = async () => {
    const seconds = Number.parseInt(delaySeconds, 10) || 5
    const id = await scheduleNotification(
      notificationTitle,
      notificationBody,
      seconds,
      { scheduled: true }
    )
    Alert.alert('成功', `${seconds}秒後に通知を送信します (ID: ${id})`)
  }

  // 日時指定通知
  const handleScheduleDateNotification = async () => {
    const date = new Date()
    date.setMinutes(date.getMinutes() + 1) // 1分後
    const id = await scheduleNotificationAtDate(
      notificationTitle,
      notificationBody,
      date,
      { scheduled: true, date: date.toISOString() }
    )
    Alert.alert('成功', `1分後に通知を送信します (ID: ${id})`)
  }

  // 繰り返し通知
  const handleRepeatingNotification = async () => {
    if (!repeatDaily) {
      Alert.alert('エラー', '繰り返し設定をオンにしてください')
      return
    }

    const now = new Date()
    const id = await scheduleRepeatingNotification(
      '毎日のリマインダー',
      'これは毎日同じ時刻に送信される通知です',
      {
        hour: now.getHours(),
        minute: now.getMinutes() + 1,
        repeats: true
      },
      { type: 'daily_reminder' }
    )
    Alert.alert('成功', `毎日のリマインダーを設定しました (ID: ${id})`)
  }

  // スケジュール済み通知を表示
  const handleShowScheduled = async () => {
    const scheduled = await getScheduledNotifications()
    Alert.alert(
      'スケジュール済み通知',
      scheduled.length > 0
        ? scheduled
            .map((n) => `ID: ${n.identifier}\nタイトル: ${n.content.title}`)
            .join('\n\n')
        : '通知はありません'
    )
  }

  // バッジ数を更新
  const handleUpdateBadge = async () => {
    if (Platform.OS === 'ios') {
      const count = Number.parseInt(badgeNumber, 10) || 0
      const success = await updateBadgeCount(count)
      if (success) {
        Alert.alert('成功', `バッジ数を${count}に設定しました`)
      }
    } else {
      Alert.alert('情報', 'バッジ機能はiOSでのみ利用可能です')
    }
  }

  // 権限をリクエスト
  const handleRequestPermission = async () => {
    const token = await registerForPushNotifications()
    if (token) {
      Alert.alert('成功', `プッシュトークン: ${token}`)
    } else {
      Alert.alert('エラー', '通知権限が拒否されました')
    }
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#f9fafb' }}>
      <ScrollView showsVerticalScrollIndicator={false}>
        <YStack padding="$md" gap="$md">
          <YStack marginBottom="$sm">
            <H2>通知テスト画面</H2>
            <Text color="$gray10">iOS通知機能のテスト</Text>
          </YStack>

          {/* ステータス表示 */}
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
                  <Text fontSize="$3">
                    {notification.request.content.title}
                  </Text>
                  <Text fontSize="$3">{notification.request.content.body}</Text>
                </YStack>
              )}
            </YStack>
          </Card>

          {/* 権限リクエスト */}
          {!isRegistered && (
            <Button
              onPress={handleRequestPermission}
              backgroundColor="$blue10"
              size="$5"
              icon={<FontAwesome name="bell" size={16} color="white" />}
            >
              <Text color="white" fontWeight="600">
                通知権限をリクエスト
              </Text>
            </Button>
          )}

          {/* 通知設定 */}
          <Card padding="$md" backgroundColor="$background">
            <YStack gap="$3">
              <Text fontSize="$5" fontWeight="600">
                通知内容
              </Text>
              <YStack gap="$sm">
                <Label htmlFor="title">タイトル</Label>
                <Input
                  id="title"
                  placeholder="タイトル"
                  value={notificationTitle}
                  onChangeText={setNotificationTitle}
                />
              </YStack>
              <YStack gap="$sm">
                <Label htmlFor="body">本文</Label>
                <Input
                  id="body"
                  placeholder="本文"
                  value={notificationBody}
                  onChangeText={setNotificationBody}
                  multiline
                  minHeight={80}
                />
              </YStack>
            </YStack>
          </Card>

          {/* 即座に送信 */}
          <Button
            onPress={handleSendNotification}
            backgroundColor="$green10"
            size="$5"
            icon={<FontAwesome name="send" size={16} color="white" />}
          >
            <Text color="white" fontWeight="600">
              即座に通知を送信
            </Text>
          </Button>

          {/* 遅延通知 */}
          <Card padding="$md" backgroundColor="$background">
            <YStack gap="$3">
              <Text fontSize="$5" fontWeight="600">
                遅延通知
              </Text>
              <XStack gap="$sm" alignItems="center">
                <Input
                  flex={1}
                  placeholder="秒数"
                  value={delaySeconds}
                  onChangeText={setDelaySeconds}
                  keyboardType="numeric"
                />
                <Text>秒後</Text>
              </XStack>
              <Button
                onPress={handleScheduleNotification}
                backgroundColor="$yellow10"
                size="$4"
              >
                <Text color="white" fontWeight="600">
                  遅延通知を送信
                </Text>
              </Button>
            </YStack>
          </Card>

          {/* 日時指定通知 */}
          <Button
            onPress={handleScheduleDateNotification}
            backgroundColor="$purple10"
            size="$5"
            icon={<FontAwesome name="clock-o" size={16} color="white" />}
          >
            <Text color="white" fontWeight="600">
              1分後に通知を送信
            </Text>
          </Button>

          {/* 繰り返し通知 */}
          <Card padding="$md" backgroundColor="$background">
            <YStack gap="$3">
              <Text fontSize="$5" fontWeight="600">
                繰り返し通知
              </Text>
              <XStack justifyContent="space-between" alignItems="center">
                <Text>毎日同じ時刻に通知</Text>
                <Switch
                  checked={repeatDaily}
                  onCheckedChange={setRepeatDaily}
                  backgroundColor={repeatDaily ? '$blue10' : '$gray5'}
                />
              </XStack>
              <Button
                onPress={handleRepeatingNotification}
                backgroundColor="$purple10"
                size="$4"
              >
                <Text color="white" fontWeight="600">
                  毎日の通知を設定
                </Text>
              </Button>
            </YStack>
          </Card>

          {/* バッジ設定（iOS） */}
          {Platform.OS === 'ios' && (
            <Card padding="$md" backgroundColor="$background">
              <YStack gap="$3">
                <Text fontSize="$5" fontWeight="600">
                  バッジ数（iOSのみ）
                </Text>
                <Input
                  placeholder="バッジ数"
                  value={badgeNumber}
                  onChangeText={setBadgeNumber}
                  keyboardType="numeric"
                />
                <Button
                  onPress={handleUpdateBadge}
                  backgroundColor="$orange10"
                  size="$4"
                >
                  <Text color="white" fontWeight="600">
                    バッジ数を更新
                  </Text>
                </Button>
              </YStack>
            </Card>
          )}

          {/* 管理機能 */}
          <YStack gap="$sm">
            <Button
              onPress={handleShowScheduled}
              backgroundColor="$gray10"
              size="$5"
              icon={<FontAwesome name="list" size={16} color="white" />}
            >
              <Text color="white" fontWeight="600">
                スケジュール済み通知を表示
              </Text>
            </Button>

            <Button
              onPress={cancelAllNotifications}
              backgroundColor="$red9"
              size="$5"
              icon={<FontAwesome name="times-circle" size={16} color="white" />}
            >
              <Text color="white" fontWeight="600">
                すべての通知をキャンセル
              </Text>
            </Button>

            <Button
              onPress={dismissAllNotifications}
              backgroundColor="$red10"
              size="$5"
              icon={<FontAwesome name="trash" size={16} color="white" />}
            >
              <Text color="white" fontWeight="600">
                通知センターをクリア
              </Text>
            </Button>
          </YStack>
        </YStack>
      </ScrollView>
    </SafeAreaView>
  )
}
