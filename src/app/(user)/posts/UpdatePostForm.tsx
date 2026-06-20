'use client'

import { useCallback, useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import type { z } from 'zod'
import { clientApi } from '~/lib/trpc/client-api'
import { postUpdateSchema } from '~/schema/post'
import type { PostListItem } from '~/server/router/post'
import type { TagFindByPostIdOutput, TagListItem } from '~/server/router/tag'
import {
  Badge,
  Button,
  Fieldset,
  Group,
  LoadingOverlay,
  MultiSelect,
  Select,
  Stack,
  TextInput
} from '@mantine/core'
import { IconTag } from '@tabler/icons-react'

type Props = {
  post: PostListItem
  onSuccess: () => void
}

type PostUpdateFormValues = z.input<typeof postUpdateSchema>

export const UpdatePostForm = ({ post, onSuccess }: Props) => {
  const { data: tags } = clientApi.tag.public.list.useQuery()
  const { data: postTags } = clientApi.tag.public.findByPostId.useQuery(post.id)

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors }
  } = useForm<PostUpdateFormValues>({
    resolver: zodResolver(postUpdateSchema),
    defaultValues: {
      id: post.id,
      title: post.title,
      content: post.content,
      published: post.published,
      tagIds: []
    }
  })

  useEffect(() => {
    if (!postTags) return

    setValue(
      'tagIds',
      postTags.map((tag: TagFindByPostIdOutput[number]) => tag.id)
    )
  }, [postTags, setValue])

  const updatePost = clientApi.post.user.update.useMutation({
    onSuccess: () => {
      onSuccess()
    }
  })

  const published = watch('published') ?? false
  const tagIds = watch('tagIds') ?? []

  const onSubmit = useCallback(
    async (data: PostUpdateFormValues) => {
      if (updatePost.isPending) return
      await updatePost.mutateAsync({ ...data, id: post.id })
    },
    [updatePost, post.id]
  )

  return (
    <Fieldset pos="relative">
      <LoadingOverlay visible={updatePost.isPending} zIndex={10} />
      <form onSubmit={handleSubmit(onSubmit)}>
        <Stack gap="1rem">
          <TextInput
            label="タイトル"
            placeholder="投稿のタイトル"
            {...register('title')}
            error={errors.title?.message}
          />
          <TextInput
            label="内容"
            placeholder="投稿の内容"
            {...register('content')}
            error={errors.content?.message}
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
          <Button
            type="submit"
            loading={updatePost.isPending}
            variant="outline"
          >
            更新
          </Button>
        </Stack>
      </form>
    </Fieldset>
  )
}
