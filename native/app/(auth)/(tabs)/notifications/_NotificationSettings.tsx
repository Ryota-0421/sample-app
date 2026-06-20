import { YStack, Text, Card, Input, Label } from 'tamagui'

type NotificationSettingsProps = {
  notificationTitle: string
  notificationBody: string
  onTitleChange: (value: string) => void
  onBodyChange: (value: string) => void
}

export function NotificationSettings({
  notificationTitle,
  notificationBody,
  onTitleChange,
  onBodyChange
}: NotificationSettingsProps) {
  return (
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
            onChangeText={onTitleChange}
          />
        </YStack>
        <YStack gap="$sm">
          <Label htmlFor="body">本文</Label>
          <Input
            id="body"
            placeholder="本文"
            value={notificationBody}
            onChangeText={onBodyChange}
            multiline
            minHeight={80}
          />
        </YStack>
      </YStack>
    </Card>
  )
}
