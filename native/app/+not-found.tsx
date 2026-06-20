import { Link, Stack } from 'expo-router'
import { YStack, Text, H1 } from 'tamagui'

export default function NotFoundScreen() {
  return (
    <>
      <Stack.Screen options={{ title: 'Oops!' }} />
      <YStack flex={1} alignItems="center" justifyContent="center" padding="$5">
        <H1>This screen doesn't exist.</H1>

        <Link
          href="/(auth)/(tabs)/feed"
          style={{ marginTop: 15, paddingVertical: 15 }}
        >
          <Text fontSize="$5" color="$blue10">
            Go to home screen!
          </Text>
        </Link>
      </YStack>
    </>
  )
}
