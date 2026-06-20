import { redirect } from 'next/navigation'
import { DeleteAccountForm } from './DeleteAccountForm'
import { Container, Title, Box, Alert, Text } from '@mantine/core'
import { IconAlertCircle } from '@tabler/icons-react'
import { requireAuth } from '@/serverActions/auth'

export const dynamic = 'force-dynamic'

export default async function DeleteAccountPage() {
  const { user } = await requireAuth()
  if (!user) redirect('/signin')

  return (
    <Container size="sm" py="xl">
      <Title order={2} mb="xl">
        アカウント削除
      </Title>

      <Box>
        <Alert
          icon={<IconAlertCircle size={20} />}
          color="red"
          variant="light"
          mb="xl"
        >
          <Text size="sm" fw={500} mb="xs">
            アカウント削除に関する重要な注意事項
          </Text>
          <Text size="sm">
            • この操作は取り消すことができません
            <br />•
            すべてのデータ（投稿、プロフィール情報など）が完全に削除されます
            <br />• 削除後は同じメールアドレスで再登録することはできません
          </Text>
        </Alert>

        <DeleteAccountForm userEmail={user.email || ''} />
      </Box>
    </Container>
  )
}
