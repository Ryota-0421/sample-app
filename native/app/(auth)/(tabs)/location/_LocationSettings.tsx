import { Card, YStack, XStack, Text, Button, Spinner } from 'tamagui'

type Props = {
  accuracy: 'high' | 'balanced' | 'low'
  onAccuracyChange: (accuracy: 'high' | 'balanced' | 'low') => void
  isLoading: boolean
}

const ACCURACY_OPTIONS = [
  {
    value: 'high' as const,
    label: '高精度',
    description: 'GPS + Wi-Fi + 基地局（電池消費大）'
  },
  {
    value: 'balanced' as const,
    label: 'バランス',
    description: 'Wi-Fi + 基地局（推奨）'
  },
  {
    value: 'low' as const,
    label: '省電力',
    description: '基地局のみ（精度低）'
  }
]

export function LocationSettings({
  accuracy,
  onAccuracyChange,
  isLoading
}: Props) {
  return (
    <Card padding="$4" bordered backgroundColor="$background">
      <XStack alignItems="center" gap="$2" marginBottom="$4">
        <Text fontSize="$5" fontWeight="bold">
          精度設定
        </Text>
        {isLoading && <Spinner size="small" />}
      </XStack>

      <YStack gap="$2">
        {ACCURACY_OPTIONS.map((option) => (
          <Button
            key={option.value}
            backgroundColor={
              accuracy === option.value ? '$blue2' : '$background'
            }
            borderColor={accuracy === option.value ? '$blue8' : '$gray6'}
            borderWidth={1}
            onPress={() => onAccuracyChange(option.value)}
            disabled={isLoading}
            pressStyle={{ opacity: 0.8 }}
          >
            <YStack alignItems="flex-start" flex={1}>
              <Text
                fontWeight={accuracy === option.value ? '600' : '400'}
                color={accuracy === option.value ? '$blue11' : '$gray12'}
              >
                {option.label}
              </Text>
              <Text
                fontSize="$3"
                color={accuracy === option.value ? '$blue10' : '$gray10'}
              >
                {option.description}
              </Text>
            </YStack>
          </Button>
        ))}
      </YStack>
    </Card>
  )
}
