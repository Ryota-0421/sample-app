import { useState } from 'react'
import { ScrollView, TouchableOpacity, Alert } from 'react-native'
import { FontAwesome } from '@expo/vector-icons'
import {
  YStack,
  XStack,
  Text,
  Card,
  Button,
  Input,
  TextArea,
  Switch,
  Separator
} from 'tamagui'
import type { TagListOutput } from '~/server/router/tag'

type CreatePostFormProps = {
  title: string
  content: string
  selectedTagIds: string[]
  tagsData: TagListOutput
  published: boolean
  onTitleChange: (text: string) => void
  onContentChange: (text: string) => void
  onTagIdsChange: (tagIds: string[]) => void
  onPublishedChange: (value: boolean) => void
}

export function CreatePostForm({
  title,
  content,
  selectedTagIds,
  tagsData,
  published,
  onTitleChange,
  onContentChange,
  onTagIdsChange,
  onPublishedChange
}: CreatePostFormProps) {
  const [showAllTags, setShowAllTags] = useState(false)

  const handleTagToggle = (tagId: string) => {
    if (selectedTagIds.includes(tagId)) {
      onTagIdsChange(selectedTagIds.filter((id) => id !== tagId))
    } else {
      if (selectedTagIds.length < 5) {
        // 最大5つまで選択可能
        onTagIdsChange([...selectedTagIds, tagId])
      } else {
        Alert.alert('エラー', 'タグは最大5つまで選択できます')
      }
    }
  }

  const selectedTags = tagsData.filter((tag) => selectedTagIds.includes(tag.id))
  const displayTags = showAllTags ? tagsData : tagsData.slice(0, 10)
  return (
    <YStack gap="$sm">
      <Card backgroundColor="$background">
        {/* タイトル入力 */}
        <Input
          paddingHorizontal="$md"
          paddingVertical="$md"
          fontSize="$5"
          fontWeight="600"
          placeholder="タイトルを入力"
          placeholderTextColor="$gray10"
          value={title}
          onChangeText={onTitleChange}
          maxLength={100}
          borderWidth={0}
        />

        <Separator />

        {/* 本文入力 */}
        <TextArea
          paddingHorizontal="$md"
          paddingVertical="$md"
          fontSize="$4"
          minHeight={200}
          placeholder="どんなことを共有しますか？"
          placeholderTextColor="$gray10"
          value={content}
          onChangeText={onContentChange}
          maxLength={5000}
          borderWidth={0}
          textAlignVertical="top"
        />
      </Card>

      {/* タグ選択 */}
      <Card padding="$md" backgroundColor="$background">
        <XStack gap="$sm" alignItems="center" marginBottom="$sm">
          <FontAwesome name="hashtag" size={16} color="#6b7280" />
          <Text fontWeight="500">タグ</Text>
          <Text fontSize="$3" color="$gray10">
            ({selectedTagIds.length}/5)
          </Text>
        </XStack>

        {/* 選択されたタグ */}
        {selectedTags.length > 0 && (
          <YStack marginBottom="$sm">
            <Text fontSize="$3" color="$gray10" marginBottom="$xs">
              選択中:
            </Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <XStack gap="$xs" flexWrap="wrap">
                {selectedTags.map((tag) => (
                  <TouchableOpacity
                    key={tag.id}
                    onPress={() => handleTagToggle(tag.id)}
                  >
                    <XStack
                      backgroundColor="$blue10"
                      paddingHorizontal="$sm"
                      paddingVertical="$xs"
                      borderRadius="$3"
                      alignItems="center"
                      gap="$xs"
                    >
                      <Text fontSize="$3" color="white">
                        {tag.name}
                      </Text>
                      <FontAwesome
                        name="times-circle"
                        size={12}
                        color="white"
                      />
                    </XStack>
                  </TouchableOpacity>
                ))}
              </XStack>
            </ScrollView>
          </YStack>
        )}

        {/* タグ一覧 */}
        {tagsData.length > 0 ? (
          <YStack gap="$xs">
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={{ maxHeight: showAllTags ? 200 : 100 }}
            >
              <XStack gap="$xs" flexWrap="wrap">
                {displayTags.map((tag) => {
                  const isSelected = selectedTagIds.includes(tag.id)
                  return (
                    <TouchableOpacity
                      key={tag.id}
                      onPress={() => handleTagToggle(tag.id)}
                    >
                      <XStack
                        backgroundColor={isSelected ? '$blue5' : '$gray3'}
                        borderWidth={isSelected ? 2 : 1}
                        borderColor={isSelected ? '$blue10' : '$gray5'}
                        paddingHorizontal="$sm"
                        paddingVertical="$xs"
                        borderRadius="$3"
                        alignItems="center"
                        gap="$xs"
                      >
                        {isSelected && (
                          <FontAwesome name="check" size={12} color="#3b82f6" />
                        )}
                        <Text
                          fontSize="$3"
                          color={isSelected ? '$blue10' : '$gray10'}
                        >
                          {tag.name}
                        </Text>
                      </XStack>
                    </TouchableOpacity>
                  )
                })}
              </XStack>
            </ScrollView>

            {tagsData.length > 10 && (
              <Button
                size="$3"
                variant="outlined"
                borderColor="$gray5"
                backgroundColor="transparent"
                onPress={() => setShowAllTags(!showAllTags)}
              >
                <Text fontSize="$3" color="$gray10">
                  {showAllTags
                    ? 'タグを折りたたむ'
                    : `すべて表示 (${tagsData.length}件)`}
                </Text>
              </Button>
            )}
          </YStack>
        ) : (
          <Text fontSize="$3" color="$gray10">
            タグがありません
          </Text>
        )}
      </Card>

      {/* 公開設定 */}
      <Card padding="$md" backgroundColor="$background">
        <XStack justifyContent="space-between" alignItems="center">
          <XStack gap="$3" alignItems="center" flex={1}>
            <FontAwesome
              name={published ? 'globe' : 'lock'}
              size={20}
              color="#6b7280"
            />
            <YStack flex={1}>
              <Text fontSize="$4" fontWeight="500">
                {published ? '公開' : '下書き'}
              </Text>
              <Text fontSize="$3" color="$gray10">
                {published
                  ? '全員に表示されます'
                  : '自分だけが見ることができます'}
              </Text>
            </YStack>
          </XStack>
          <Switch
            checked={published}
            onCheckedChange={onPublishedChange}
            backgroundColor={published ? '$blue10' : '$gray5'}
          />
        </XStack>
      </Card>

      {/* 文字数カウント */}
      <YStack paddingHorizontal="$md" paddingVertical="$sm">
        <Text fontSize="$3" color="$gray10" textAlign="right">
          タイトル: {title.length}/100 | 本文: {content.length}/5000
        </Text>
      </YStack>

      {/* オプション（今後の拡張用） */}
      <Card backgroundColor="$background" marginBottom="$md">
        <Button
          size="$5"
          justifyContent="flex-start"
          backgroundColor="transparent"
          borderBottomWidth={1}
          borderColor="$borderColor"
          borderRadius={0}
          icon={<FontAwesome name="image" size={20} color="#6b7280" />}
        >
          <Text flex={1} marginLeft="$md">
            画像を追加
          </Text>
          <Text fontSize="$3" color="$gray10">
            開発中
          </Text>
        </Button>

        <Button
          size="$5"
          justifyContent="flex-start"
          backgroundColor="transparent"
          borderRadius={0}
          icon={<FontAwesome name="calendar" size={20} color="#6b7280" />}
        >
          <Text flex={1} marginLeft="$md">
            予約投稿
          </Text>
          <Text fontSize="$3" color="$gray10">
            開発中
          </Text>
        </Button>
      </Card>
    </YStack>
  )
}
