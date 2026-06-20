'use client'

import { useState } from 'react'
import {
  Card,
  Title,
  Button,
  Table,
  TextInput,
  ColorInput,
  Modal,
  Stack,
  Group,
  Text,
  Badge,
  ActionIcon,
  Loader,
  Center,
  Box,
  LoadingOverlay
} from '@mantine/core'
import { IconPlus, IconEdit, IconTrash, IconTag } from '@tabler/icons-react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import type { z } from 'zod'
import { notifications } from '@mantine/notifications'
import { clientApi } from '~/lib/trpc/client-api'
import { tagCreateSchema, tagUpdateSchema } from '~/schema/tag'
import {
  FadeIn,
  StaggerContainer,
  StaggerItem,
  TapReaction,
  AnimatedListItem
} from '~/components/animation'
import type { TagCreateSchema, TagUpdateSchema } from '~/schema/tag'
import type { TagListItem } from '~/server/router/tag'

type TagManagementClientProps = {
  initialData?: TagListItem[]
}

type TagCreateFormValues = z.input<typeof tagCreateSchema>
type TagUpdateFormValues = z.input<typeof tagUpdateSchema>

export function TagManagementClient({ initialData }: TagManagementClientProps) {
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false)
  const [editingTag, setEditingTag] = useState<TagListItem | null>(null)
  const [isEditModalOpen, setIsEditModalOpen] = useState(false)

  const {
    data: tags,
    isLoading,
    refetch
  } = clientApi.tag.public.list.useQuery(undefined, {
    initialData,
    refetchOnMount: false,
    refetchOnWindowFocus: false
  })

  const createMutation = clientApi.tag.admin.create.useMutation({
    onSuccess: () => {
      notifications.show({
        title: '成功',
        message: 'タグを作成しました',
        color: 'green'
      })
      setIsCreateModalOpen(false)
      refetch()
    }
  })

  const updateMutation = clientApi.tag.admin.update.useMutation({
    onSuccess: () => {
      notifications.show({
        title: '成功',
        message: 'タグを更新しました',
        color: 'green'
      })
      setIsEditModalOpen(false)
      setEditingTag(null)
      refetch()
    }
  })

  const deleteMutation = clientApi.tag.admin.delete.useMutation({
    onSuccess: () => {
      notifications.show({
        title: '成功',
        message: 'タグを削除しました',
        color: 'green'
      })
      refetch()
    }
  })

  const handleDelete = async (id: string) => {
    if (deleteMutation.isPending) return
    if (confirm('このタグを削除してもよろしいですか？')) {
      await deleteMutation.mutateAsync(id)
    }
  }

  if (isLoading) {
    return (
      <Center py="xl">
        <Loader />
      </Center>
    )
  }

  return (
    <>
      <Card withBorder shadow="sm" radius="md" p="lg">
        <Group justify="space-between" mb="md">
          <FadeIn>
            <Title order={2}>タグ管理</Title>
          </FadeIn>
          <TapReaction>
            <Button
              leftSection={<IconPlus size={16} />}
              onClick={() => setIsCreateModalOpen(true)}
            >
              新規タグ作成
            </Button>
          </TapReaction>
        </Group>

        <Table highlightOnHover striped withTableBorder withColumnBorders>
          <Table.Thead>
            <Table.Tr>
              <Table.Th w={60}>色</Table.Th>
              <Table.Th>タグ名</Table.Th>
              <Table.Th>スラッグ</Table.Th>
              <Table.Th w={100}>投稿数</Table.Th>
              <Table.Th w={120}>操作</Table.Th>
            </Table.Tr>
          </Table.Thead>
          <StaggerContainer>
            <Table.Tbody>
              {tags?.length === 0 ? (
                <Table.Tr>
                  <Table.Td colSpan={5}>
                    <Text ta="center" c="dimmed" py="xl">
                      タグがありません
                    </Text>
                  </Table.Td>
                </Table.Tr>
              ) : (
                tags?.map((tag: TagListItem) => (
                  <StaggerItem key={tag.id}>
                    <AnimatedListItem layoutId={`tag-${tag.id}`}>
                      <Table.Tr>
                        <Table.Td>
                          <Box
                            w={30}
                            h={30}
                            style={{
                              backgroundColor: tag.color,
                              borderRadius: 4,
                              border: '1px solid #ddd'
                            }}
                          />
                        </Table.Td>
                        <Table.Td>
                          <Badge
                            size="lg"
                            variant="filled"
                            style={{
                              backgroundColor: tag.color
                            }}
                            leftSection={<IconTag size={14} />}
                          >
                            {tag.name}
                          </Badge>
                        </Table.Td>
                        <Table.Td>
                          <Text size="sm" c="dimmed">
                            {tag.slug}
                          </Text>
                        </Table.Td>
                        <Table.Td>
                          <Text ta="center">{tag._count?.posts || 0}</Text>
                        </Table.Td>
                        <Table.Td>
                          <Group gap="xs">
                            <TapReaction>
                              <ActionIcon
                                variant="subtle"
                                onClick={() => {
                                  setEditingTag(tag)
                                  setIsEditModalOpen(true)
                                }}
                              >
                                <IconEdit size={16} />
                              </ActionIcon>
                            </TapReaction>
                            <TapReaction>
                              <ActionIcon
                                variant="subtle"
                                color="red"
                                onClick={() => handleDelete(tag.id)}
                                disabled={
                                  deleteMutation.isPending ||
                                  (tag._count?.posts || 0) > 0
                                }
                              >
                                <IconTrash size={16} />
                              </ActionIcon>
                            </TapReaction>
                          </Group>
                        </Table.Td>
                      </Table.Tr>
                    </AnimatedListItem>
                  </StaggerItem>
                ))
              )}
            </Table.Tbody>
          </StaggerContainer>
        </Table>
      </Card>

      {/* 作成モーダル */}
      <Modal
        opened={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        title="新規タグ作成"
      >
        <CreateTagForm
          onSubmit={async (data) => {
            await createMutation.mutateAsync(data)
          }}
          onCancel={() => setIsCreateModalOpen(false)}
          isSubmitting={createMutation.isPending}
        />
      </Modal>

      {/* 編集モーダル */}
      <Modal
        opened={isEditModalOpen}
        onClose={() => {
          setIsEditModalOpen(false)
          setEditingTag(null)
        }}
        title="タグ編集"
      >
        {editingTag && (
          <EditTagForm
            tag={editingTag}
            onSubmit={async (data) => {
              await updateMutation.mutateAsync(data)
            }}
            onCancel={() => {
              setIsEditModalOpen(false)
              setEditingTag(null)
            }}
            isSubmitting={updateMutation.isPending}
          />
        )}
      </Modal>
    </>
  )
}

// 作成フォーム
function CreateTagForm({
  onSubmit,
  onCancel,
  isSubmitting
}: {
  onSubmit: (data: TagCreateSchema) => Promise<void>
  onCancel: () => void
  isSubmitting: boolean
}) {
  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors }
  } = useForm<TagCreateFormValues, undefined, TagCreateSchema>({
    resolver: zodResolver(tagCreateSchema),
    defaultValues: {
      name: '',
      slug: '',
      color: '#000000'
    }
  })

  const colorValue = watch('color')

  return (
    <form onSubmit={handleSubmit(onSubmit)}>
      <Stack pos="relative">
        <LoadingOverlay visible={isSubmitting} zIndex={10} />
        <TextInput
          label="タグ名"
          placeholder="例: JavaScript"
          {...register('name')}
          error={errors.name?.message}
          required
        />
        <TextInput
          label="スラッグ"
          placeholder="例: javascript"
          {...register('slug')}
          error={errors.slug?.message}
          description="URLに使用される識別子（小文字英数字とハイフンのみ）"
          required
        />
        <ColorInput
          label="色"
          value={colorValue}
          onChange={(value) => setValue('color', value)}
          format="hex"
          required
        />
        <Group justify="flex-end">
          <Button variant="light" onClick={onCancel} disabled={isSubmitting}>
            キャンセル
          </Button>
          <Button type="submit" loading={isSubmitting}>
            作成
          </Button>
        </Group>
      </Stack>
    </form>
  )
}

// 編集フォーム
function EditTagForm({
  tag,
  onSubmit,
  onCancel,
  isSubmitting
}: {
  tag: TagListItem
  onSubmit: (data: TagUpdateSchema) => Promise<void>
  onCancel: () => void
  isSubmitting: boolean
}) {
  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors }
  } = useForm<TagUpdateFormValues>({
    resolver: zodResolver(tagUpdateSchema),
    defaultValues: {
      id: tag.id,
      name: tag.name,
      slug: tag.slug,
      color: tag.color
    }
  })

  const colorValue = watch('color')

  return (
    <form onSubmit={handleSubmit(onSubmit)}>
      <Stack pos="relative">
        <LoadingOverlay visible={isSubmitting} zIndex={10} />
        <TextInput
          label="タグ名"
          placeholder="例: JavaScript"
          {...register('name')}
          error={errors.name?.message}
        />
        <TextInput
          label="スラッグ"
          placeholder="例: javascript"
          {...register('slug')}
          error={errors.slug?.message}
          description="URLに使用される識別子（小文字英数字とハイフンのみ）"
        />
        <ColorInput
          label="色"
          value={colorValue || '#000000'}
          onChange={(value) => setValue('color', value)}
          format="hex"
        />
        <Group justify="flex-end">
          <Button variant="light" onClick={onCancel} disabled={isSubmitting}>
            キャンセル
          </Button>
          <Button type="submit" loading={isSubmitting}>
            更新
          </Button>
        </Group>
      </Stack>
    </form>
  )
}
