import { Text, Flex, Container, Title } from '@mantine/core'

export default async function MaintenancePage() {
  return (
    <Container size="sm" py="xl">
      <Flex direction="column" align="center" justify="center" mih="60vh">
        <Title order={1} mb="md">
          メンテナンス中
        </Title>
        <Text c="dimmed">
          現在システムメンテナンス中です。しばらくお待ちください。
        </Text>
      </Flex>
    </Container>
  )
}
