import { useState } from 'react'
import { ScrollView, Alert, KeyboardAvoidingView, Platform } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useRouter } from 'expo-router'
import { nativeApi } from '@/lib/trpc'
import { CreatePostHeader } from './_CreatePostHeader'
import { CreatePostForm } from './_CreatePostForm'

export default function CreatePostScreen() {
  const router = useRouter()
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [published, setPublished] = useState(false)
  const [selectedTagIds, setSelectedTagIds] = useState<string[]>([])

  // タグ一覧を取得
  const { data: tagsData } = nativeApi.tag.public.list.useQuery()

  const createPostMutation = nativeApi.post.user.create.useMutation({
    onSuccess: () => {
      Alert.alert(
        '投稿完了',
        published ? '投稿が公開されました' : '下書きとして保存されました',
        [
          {
            text: 'OK',
            onPress: () => router.back()
          }
        ]
      )
    },
    onError: (error) => {
      Alert.alert('エラー', `投稿の作成に失敗しました: ${error.message}`)
    }
  })

  const handleSubmit = async () => {
    if (!title.trim()) {
      Alert.alert('エラー', 'タイトルを入力してください')
      return
    }

    if (!content.trim()) {
      Alert.alert('エラー', '本文を入力してください')
      return
    }

    createPostMutation.mutate({
      title: title.trim(),
      content: content.trim(),
      published,
      tagIds: selectedTagIds
    })
  }

  const handleCancel = () => {
    if (title || content) {
      Alert.alert('確認', '編集内容を破棄しますか？', [
        {
          text: 'キャンセル',
          style: 'cancel'
        },
        {
          text: '破棄',
          style: 'destructive',
          onPress: () => router.back()
        }
      ])
    } else {
      router.back()
    }
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#f9fafb' }}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <CreatePostHeader
          onCancel={handleCancel}
          onSubmit={handleSubmit}
          isPending={createPostMutation.isPending}
          published={published}
        />

        <ScrollView showsVerticalScrollIndicator={false}>
          <CreatePostForm
            title={title}
            content={content}
            selectedTagIds={selectedTagIds}
            tagsData={tagsData || []}
            published={published}
            onTitleChange={setTitle}
            onContentChange={setContent}
            onTagIdsChange={setSelectedTagIds}
            onPublishedChange={setPublished}
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}
