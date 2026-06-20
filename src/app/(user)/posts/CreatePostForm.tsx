'use client'

import { useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { clientApi } from '~/lib/trpc/client-api'
import { postCreateSchema } from '~/schema/post'
import type { z } from 'zod'
import type { TagListItem } from '~/server/router/tag'
import {
  Badge,
  Button,
  Fieldset,
  Group,
  LoadingOverlay,
  MultiSelect,
  Select,
  Stack,
  TextInput,
  Textarea
} from '@mantine/core'
import { IconTag } from '@tabler/icons-react'

type Props = {
  onSuccess?: () => void
}

type PostCreateFormValues = z.input<typeof postCreateSchema>

export const CreatePostForm = ({ onSuccess }: Props) => {
  const router = useRouter()

  const { data: tags } = clientApi.tag.public.list.useQuery()

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors }
  } = useForm<PostCreateFormValues>({
    resolver: zodResolver(postCreateSchema),
    defaultValues: {
      published: false,
      tagIds: []
    }
  })

  const createPost = clientApi.post.user.create.useMutation({
    onSuccess: () => {
      reset()
      router.refresh()
      onSuccess?.()
    }
  })

  const published = watch('published') ?? false
  const tagIds = watch('tagIds') ?? []

  const onSubmit = useCallback(
    async (data: PostCreateFormValues) => {
      if (createPost.isPending) return
      await createPost.mutateAsync(data)
    },
    [createPost]
  )

  return (
    <Fieldset pos="relative">
      <LoadingOverlay visible={createPost.isPending} zIndex={10} />
      <form onSubmit={handleSubmit(onSubmit)}>
        <Stack gap="1rem">
          <TextInput
            label="タイトル"
            placeholder="タイトルを入力"
            {...register('title')}
            error={errors.title?.message}
          />
          <Textarea
            label="内容"
            placeholder="投稿内容を入力"
            {...register('content')}
            error={errors.content?.message}
            minRows={4}
            autosize
          />
          <Select
            label="公開設定"
            placeholder="公開設定を選択"
            data={[
              { value: 'true', label: '公開' },
              { value: 'false', label: '非公開' }
            ]}
            value={published ? 'true' : 'false'}
            onChange={(value) =>
              setValue('published', value === 'true', {
                shouldDirty: true,
                shouldValidate: true
              })
            }
          />
          <MultiSelect
            label="タグ"
            placeholder="タグを選択"
            data={
              tags?.map((tag: TagListItem) => ({
                value: tag.id,
                label: tag.name
              })) || []
            }
            value={tagIds}
            onChange={(values) =>
              setValue('tagIds', values, {
                shouldDirty: true,
                shouldValidate: true
              })
            }
            leftSection={<IconTag size={16} />}
            renderOption={({ option }) => {
              const tag = tags?.find((item) => item.id === option.value)

              return (
                <Group gap="xs">
                  <Badge size="sm" variant="filled" bg={tag?.color}>
                    {option.label}
                  </Badge>
                </Group>
              )
            }}
          />
          <Button type="submit" loading={createPost.isPending}>
            作成
          </Button>
        </Stack>
      </form>
    </Fieldset>
  )
}
