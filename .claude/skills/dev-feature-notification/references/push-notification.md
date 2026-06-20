# プッシュ通知 リファレンス実装

Expo Push Notifications を使ったプッシュ通知の実装コード集です。

---

## 必要なライブラリ

```bash
# サーバーサイド（Expo Push送信）
bun add expo-server-sdk

# Native側
cd native && bun add expo-notifications expo-device expo-constants
```

---

## プッシュ通知サービス

### `server/service/pushNotification.ts`

```typescript
import { Expo, type ExpoPushMessage } from 'expo-server-sdk'
import { pushTokenRepository } from '../repository/pushToken'
import { notificationRepository } from '../repository/notification'
import type { NotificationCreateInput } from '~/schema/notification'

const expo = new Expo()

export const pushNotificationService = {
  // 通知作成 + プッシュ送信
  async notify(input: NotificationCreateInput) {
    // 1. DB保存
    const notification = await notificationRepository.create({
      user: { connect: { id: input.userId } },
      type: input.type,
      title: input.title,
      body: input.body,
      link: input.link,
    })

    // 2. プッシュ通知送信
    await this.sendPush([input.userId], input.title, input.body, {
      notificationId: notification.id,
      link: input.link,
    })

    return notification
  },

  // 複数ユーザーへの一斉通知
  async notifyMany(userIds: string[], title: string, body: string, link?: string) {
    // 1. DB一括保存
    await notificationRepository.createMany(
      userIds.map((userId) => ({
        userId,
        type: 'info' as const,
        title,
        body,
        link,
      }))
    )

    // 2. プッシュ一斉送信
    await this.sendPush(userIds, title, body, { link })
  },

  // Expo Push送信
  async sendPush(
    userIds: string[],
    title: string,
    body: string,
    data?: Record<string, unknown>
  ) {
    const tokens = await pushTokenRepository.findByUserIds(userIds)
    if (tokens.length === 0) return

    const messages: ExpoPushMessage[] = tokens
      .filter((t) => Expo.isExpoPushToken(t.token))
      .map((t) => ({
        to: t.token,
        title,
        body,
        data,
        sound: 'default' as const,
      }))

    const chunks = expo.chunkPushNotifications(messages)

    for (const chunk of chunks) {
      try {
        const receipts = await expo.sendPushNotificationsAsync(chunk)
        // Handle failed tokens
        for (const receipt of receipts) {
          if (receipt.status === 'error' && receipt.details?.error === 'DeviceNotRegistered') {
            // Token is invalid, remove it
            const failedToken = tokens.find((t) => t.token === (receipt as unknown as { to: string }).to)
            if (failedToken) {
              await pushTokenRepository.delete(failedToken.token)
            }
          }
        }
      } catch (err) {
        console.error('Push notification error:', err)
      }
    }
  },
}
```

---

## Native - プッシュ通知登録

### `native/hooks/usePushNotifications.ts`

```typescript
import { useState, useEffect, useRef } from 'react'
import { Platform } from 'react-native'
import * as Notifications from 'expo-notifications'
import * as Device from 'expo-device'
import Constants from 'expo-constants'
import { nativeApi } from '~/lib/trpc/native-api'

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
})

export const usePushNotifications = () => {
  const [expoPushToken, setExpoPushToken] = useState<string>()
  const notificationListener = useRef<Notifications.EventSubscription>()
  const responseListener = useRef<Notifications.EventSubscription>()
  const registerMutation = nativeApi.notification.user.registerPushToken.useMutation()

  useEffect(() => {
    const register = async () => {
      if (!Device.isDevice) return

      const { status: existingStatus } =
        await Notifications.getPermissionsAsync()
      let finalStatus = existingStatus

      if (existingStatus !== 'granted') {
        const { status } = await Notifications.requestPermissionsAsync()
        finalStatus = status
      }

      if (finalStatus !== 'granted') return

      const projectId = Constants.expoConfig?.extra?.eas?.projectId
      const token = (
        await Notifications.getExpoPushTokenAsync({ projectId })
      ).data

      setExpoPushToken(token)

      // Register token on server
      await registerMutation.mutateAsync({
        token,
        platform: Platform.OS as 'ios' | 'android',
      })

      // Android channel
      if (Platform.OS === 'android') {
        await Notifications.setNotificationChannelAsync('default', {
          name: 'default',
          importance: Notifications.AndroidImportance.MAX,
        })
      }
    }

    register()

    // Listeners
    notificationListener.current =
      Notifications.addNotificationReceivedListener((notification) => {
        console.log('Notification received:', notification)
      })

    responseListener.current =
      Notifications.addNotificationResponseReceivedListener((response) => {
        const data = response.notification.request.content.data
        if (data?.link) {
          // Navigate to link
          // router.push(data.link)
        }
      })

    return () => {
      if (notificationListener.current) {
        Notifications.removeNotificationSubscription(
          notificationListener.current
        )
      }
      if (responseListener.current) {
        Notifications.removeNotificationSubscription(responseListener.current)
      }
    }
  }, [])

  return { expoPushToken }
}
```

---

## 他の機能からの通知送信例

```typescript
// server/router/post.ts 内
import { pushNotificationService } from '../service/pushNotification'

create: userProcedure
  .input(PostCreateSchema)
  .mutation(async ({ input, ctx: { userId } }) => {
    const post = await postRepository.create({ ...input, authorId: userId })

    // フォロワーに通知（非同期）
    const followers = await followRepository.findFollowerIds(userId)
    pushNotificationService
      .notifyMany(
        followers,
        '新しい投稿',
        `${ctx.userName}さんが新しい投稿を公開しました`,
        `/posts/${post.id}`
      )
      .catch(console.error)

    return post
  }),
```
