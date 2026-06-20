import { XStack, Text, Card, Button, H3, Spinner } from 'tamagui'

type CreatePostHeaderProps = {
  onCancel: () => void
  onSubmit: () => void
  isPending: boolean
  published: boolean
}

export function CreatePostHeader({
  onCancel,
  onSubmit,
  isPending,
  published
}: CreatePostHeaderProps) {
  return (
    <Card
      backgroundColor="$background"
      borderBottomWidth={1}
      borderColor="$borderColor"
      paddingHorizontal="$md"
      paddingVertical="$md"
    >
      <XStack alignItems="center" justifyContent="space-between">
        <Button
          onPress={onCancel}
          variant="outlined"
          size="$3"
          borderColor="transparent"
        >
          <Text color="$gray10">キャンセル</Text>
        </Button>

        <H3>新規投稿</H3>

        <Button
          onPress={onSubmit}
          disabled={isPending}
          backgroundColor={isPending ? '$gray5' : '$blue10'}
          size="$3"
          borderRadius="$10"
        >
          {isPending ? (
            <Spinner size="small" color="white" />
          ) : (
            <Text color="white" fontWeight="600">
              {published ? '投稿' : '保存'}
            </Text>
          )}
        </Button>
      </XStack>
    </Card>
  )
}
