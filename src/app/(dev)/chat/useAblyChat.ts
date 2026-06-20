import { useEffect, useRef, useState, useCallback } from 'react'
import { Realtime } from 'ably'
import Spaces, { type Space } from '@ably/spaces'
import { showNotification } from '@mantine/notifications'

export type ChatMessage = {
  id: string
  userName: string
  message: string
  createdAt: Date | string
}

type UseAblyChatProps = {
  roomName?: string
  userName: string
  enabled: boolean
  onMessage?: (message: ChatMessage) => void
}

export function useAblyChat({
  roomName = 'chat-room',
  userName,
  enabled,
  onMessage
}: UseAblyChatProps) {
  const [isConnected, setIsConnected] = useState(false)
  const clientRef = useRef<Realtime | undefined>(undefined)
  const spacesRef = useRef<Spaces | undefined>(undefined)
  const spaceRef = useRef<Space | undefined>(undefined)

  const sendMessage = useCallback(async (message: ChatMessage) => {
    if (!spaceRef.current) throw new Error('Not connected to chat room')
    try {
      await spaceRef.current.channel.publish('chat-message', message)
    } catch (error) {
      showNotification({
        title: 'エラー',
        message: 'メッセージの送信に失敗しました',
        color: 'red'
      })
      throw error
    }
  }, [])

  useEffect(() => {
    if (!enabled || !userName) return

    const setupConnection = async () => {
      const clientId =
        userName || `user-${Math.random().toString(36).substring(7)}`

      try {
        // Ablyクライアントの初期化（トークン認証を使用）
        const client = new Realtime({
          authCallback: async (_tokenParams, callback) => {
            try {
              const response = await fetch(
                `/api/ably/token?clientId=${encodeURIComponent(clientId)}`
              )

              if (!response.ok) {
                const errorText = await response.text()
                throw new Error(
                  `Token fetch failed: ${response.status} - ${errorText}`
                )
              }

              const data = await response.json()

              if (data.error) {
                throw new Error(data.error)
              }

              callback(null, data.tokenRequest)
            } catch (error) {
              // Ablyのcallbackは第一引数にstring | ErrorInfo | nullを期待
              // Errorオブジェクトを文字列に変換
              const errorMessage =
                error instanceof Error ? error.message : String(error)
              callback(errorMessage, null)
            }
          },
          clientId,
          echoMessages: false,
          autoConnect: true
        })

        clientRef.current = client

        // Spacesの初期化
        const spaces = new Spaces(client)
        spacesRef.current = spaces

        // スペースを取得
        const space = await spaces.get(roomName)
        spaceRef.current = space

        // スペースに入る
        await space.enter({ name: userName || 'Anonymous' })
        setIsConnected(true)

        // 接続状態の監視
        client.connection.on('connected', () => setIsConnected(true))
        // 初回接続チェック
        if (client.connection.state === 'connected') setIsConnected(true)
        client.connection.on('disconnected', () => setIsConnected(false))

        client.connection.on('failed', (stateChange) => {
          setIsConnected(false)
          showNotification({
            title: '接続エラー',
            message: `リアルタイム接続に失敗: ${stateChange.reason?.message || 'Unknown error'}`,
            color: 'red'
          })
        })

        // メッセージの受信
        space.channel.subscribe('chat-message', (message) => {
          if (
            message.data &&
            typeof message.data === 'object' &&
            'id' in message.data &&
            'userName' in message.data &&
            'message' in message.data &&
            'createdAt' in message.data
          ) {
            const newMessage: ChatMessage = {
              id: String(message.data.id),
              userName: String(message.data.userName),
              message: String(message.data.message),
              createdAt: message.data.createdAt
            }
            onMessage?.(newMessage)
          }
        })
      } catch (_error) {
        showNotification({
          title: 'エラー',
          message: 'リアルタイム接続のセットアップに失敗しました',
          color: 'red'
        })
      }
    }

    setupConnection()

    // クリーンアップ
    return () => {
      if (spaceRef.current) spaceRef.current.leave().catch(console.error)
      if (clientRef.current) {
        clientRef.current.close()
        clientRef.current = undefined
      }
      if (spacesRef.current) spacesRef.current = undefined
    }
  }, [enabled, userName, roomName, onMessage])

  return {
    isConnected,
    sendMessage
  }
}
