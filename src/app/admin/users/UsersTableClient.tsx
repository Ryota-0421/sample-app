'use client'

import { useState } from 'react'
import {
  Table,
  Title,
  Container,
  ScrollArea,
  Badge,
  Group,
  Text,
  Card,
  TextInput,
  ActionIcon,
  Avatar,
  Modal,
  Stack,
  Button
} from '@mantine/core'
import { useMediaQuery } from '@mantine/hooks'
import { IconSearch, IconEdit, IconUser } from '@tabler/icons-react'
import { clientApi } from '~/lib/trpc/client-api'
import { UpdateUserForm } from './UpdateUserForm'
import { DeleteUserButton } from './DeleteUserButton'
import {
  FadeIn,
  StaggerContainer,
  StaggerItem,
  TapReaction
} from '~/components/animation'
import type { UserListItem } from '~/server/router/user'

type UsersTableClientProps = {
  initialData?: UserListItem[]
}

export function UsersTableClient({ initialData }: UsersTableClientProps) {
  const [searchQuery, setSearchQuery] = useState('')
  const [editingUser, setEditingUser] = useState<UserListItem | null>(null)
  const [isEditModalOpen, setIsEditModalOpen] = useState(false)
  const isMobile = useMediaQuery('(max-width: 768px)')

  // 動的クエリでサーバーから取得
  const { data: users, refetch } = clientApi.user.admin.list.useQuery(
    {
      search: searchQuery
    },
    {
      initialData,
      refetchOnMount: false,
      refetchOnWindowFocus: false
    }
  )

  const handleEdit = (user: UserListItem) => {
    setEditingUser(user)
    setIsEditModalOpen(true)
  }

  return (
    <>
      <Container size="lg" py="xl">
        <Card withBorder shadow="sm" radius="md" p="lg">
          <Group justify="space-between" mb="md">
            <FadeIn>
              <Title order={2}>ユーザー管理</Title>
            </FadeIn>
            <FadeIn delay={0.1}>
              <TextInput
                placeholder="名前またはメールで検索"
                leftSection={<IconSearch size={16} />}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                w={isMobile ? '100%' : 300}
              />
            </FadeIn>
          </Group>

          {isMobile ? (
            <StaggerContainer>
              <Stack gap="md" mt="md">
                {!users || users.length === 0 ? (
                  <Text ta="center" c="dimmed" py="xl">
                    ユーザーが見つかりません
                  </Text>
                ) : (
                  users.map((user: UserListItem) => (
                    <StaggerItem key={user.id}>
                      <Card withBorder padding="md" radius="md">
                        <Stack gap="sm">
                          {/* アバター・名前 */}
                          <Group gap="sm">
                            <Avatar src={user.avatar} size="md" radius="xl">
                              <IconUser size={20} />
                            </Avatar>
                            <Stack gap={0}>
                              <Text fw={600}>{user.name}</Text>
                              <Text size="sm" c="dimmed">
                                {user.email}
                              </Text>
                            </Stack>
                          </Group>

                          {/* ロール・登録日 */}
                          <Group justify="space-between" wrap="wrap">
                            <Badge
                              color={user.role === 'ADMIN' ? 'red' : 'blue'}
                              variant="light"
                            >
                              {user.role === 'ADMIN'
                                ? '管理者'
                                : '一般ユーザー'}
                            </Badge>
                            <Text size="xs" c="dimmed">
                              {new Date(user.createdAt).toLocaleDateString(
                                'ja-JP'
                              )}
                            </Text>
                          </Group>

                          {/* アクションボタン */}
                          <Group gap="xs" justify="flex-end">
                            <TapReaction>
                              <Button
                                variant="subtle"
                                size="xs"
                                leftSection={<IconEdit size={16} />}
                                onClick={() => handleEdit(user)}
                              >
                                編集
                              </Button>
                            </TapReaction>
                            <TapReaction>
                              <DeleteUserButton
                                userId={user.id}
                                userName={user.name}
                                onSuccess={refetch}
                              />
                            </TapReaction>
                          </Group>
                        </Stack>
                      </Card>
                    </StaggerItem>
                  ))
                )}
              </Stack>
            </StaggerContainer>
          ) : (
            <ScrollArea>
              <Table
                highlightOnHover
                striped
                withTableBorder
                withColumnBorders
                styles={{
                  tr: {
                    transition: 'background-color 0.2s',
                    '&:hover': {
                      backgroundColor: 'var(--mantine-color-blue-0)'
                    }
                  }
                }}
              >
                <Table.Thead>
                  <Table.Tr>
                    <Table.Th w={40}>アバター</Table.Th>
                    <Table.Th>名前</Table.Th>
                    <Table.Th>メールアドレス</Table.Th>
                    <Table.Th>ロール</Table.Th>
                    <Table.Th w={150}>登録日</Table.Th>
                    <Table.Th w={120}>操作</Table.Th>
                  </Table.Tr>
                </Table.Thead>
                <StaggerContainer>
                  <Table.Tbody>
                    {!users || users.length === 0 ? (
                      <Table.Tr>
                        <Table.Td colSpan={6}>
                          <Text ta="center" c="dimmed" py="xl">
                            ユーザーが見つかりません
                          </Text>
                        </Table.Td>
                      </Table.Tr>
                    ) : (
                      users.map((user: UserListItem) => (
                        <StaggerItem key={user.id}>
                          <Table.Tr>
                            <Table.Td>
                              <Avatar src={user.avatar} size="sm" radius="xl">
                                <IconUser size={16} />
                              </Avatar>
                            </Table.Td>
                            <Table.Td>
                              <Text fw={500}>{user.name}</Text>
                            </Table.Td>
                            <Table.Td>
                              <Text size="sm">{user.email}</Text>
                            </Table.Td>
                            <Table.Td>
                              <Badge
                                color={user.role === 'ADMIN' ? 'red' : 'blue'}
                                variant="light"
                              >
                                {user.role === 'ADMIN'
                                  ? '管理者'
                                  : '一般ユーザー'}
                              </Badge>
                            </Table.Td>
                            <Table.Td>
                              <Text size="sm">
                                {new Date(user.createdAt).toLocaleDateString(
                                  'ja-JP'
                                )}
                              </Text>
                            </Table.Td>
                            <Table.Td>
                              <Group gap="xs">
                                <TapReaction>
                                  <ActionIcon
                                    variant="subtle"
                                    onClick={() => handleEdit(user)}
                                  >
                                    <IconEdit size={16} />
                                  </ActionIcon>
                                </TapReaction>
                                <TapReaction>
                                  <DeleteUserButton
                                    userId={user.id}
                                    userName={user.name}
                                    onSuccess={refetch}
                                  />
                                </TapReaction>
                              </Group>
                            </Table.Td>
                          </Table.Tr>
                        </StaggerItem>
                      ))
                    )}
                  </Table.Tbody>
                </StaggerContainer>
              </Table>
            </ScrollArea>
          )}

          <Text size="sm" c="dimmed" mt="md">
            全 {users?.length || 0} 件のユーザー
          </Text>
        </Card>
      </Container>

      {/* 編集モーダル */}
      <Modal
        opened={isEditModalOpen}
        onClose={() => {
          setIsEditModalOpen(false)
          setEditingUser(null)
        }}
        title="ユーザー編集"
        size="lg"
      >
        {editingUser && (
          <UpdateUserForm
            user={editingUser}
            onSuccess={() => {
              refetch()
              setIsEditModalOpen(false)
              setEditingUser(null)
            }}
          />
        )}
      </Modal>
    </>
  )
}
