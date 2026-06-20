import { useState } from 'react'
import { Modal, Pressable, StyleSheet, TouchableOpacity } from 'react-native'
import { useRouter } from 'expo-router'
import { XStack, YStack, Text, ScrollView, Button } from 'tamagui'
import { FontAwesome } from '@expo/vector-icons'

type PageLink = {
  label: string
  path: string
  group: string
}

const PAGES: PageLink[] = [
  // Public
  { label: 'サインイン', path: '/(public)/signin', group: 'Public' },
  { label: 'サインアップ', path: '/(public)/signup', group: 'Public' },
  {
    label: 'パスワードリセット',
    path: '/(public)/reset-password',
    group: 'Public'
  },
  // Auth - Tabs
  { label: 'フィード', path: '/(auth)/(tabs)/feed', group: 'Auth' },
  {
    label: '投稿作成',
    path: '/(auth)/(tabs)/feed/create-post',
    group: 'Auth'
  },
  { label: '検索', path: '/(auth)/(tabs)/search', group: 'Auth' },
  { label: 'ランキング', path: '/(auth)/(tabs)/ranking', group: 'Auth' },
  { label: '通知', path: '/(auth)/(tabs)/notifications', group: 'Auth' },
  { label: 'プロフィール', path: '/(auth)/(tabs)/profile', group: 'Auth' },
  { label: '位置情報', path: '/(auth)/(tabs)/location', group: 'Auth' }
]

export function DebugNavigation() {
  const [isOpen, setIsOpen] = useState(false)
  const router = useRouter()

  const navigateTo = (path: string) => {
    setIsOpen(false)
    router.push(path as never)
  }

  const groupedPages = PAGES.reduce<Record<string, PageLink[]>>((acc, page) => {
    if (!acc[page.group]) {
      acc[page.group] = []
    }
    acc[page.group].push(page)
    return acc
  }, {})

  // Only show in development mode
  if (!__DEV__) return null
  return (
    <>
      {/* Floating Button */}
      <TouchableOpacity
        style={styles.floatingButton}
        onPress={() => setIsOpen(true)}
        activeOpacity={0.8}
      >
        <FontAwesome name="bug" size={20} color="#fff" />
      </TouchableOpacity>

      {/* Modal */}
      <Modal
        visible={isOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setIsOpen(false)}
      >
        <Pressable style={styles.overlay} onPress={() => setIsOpen(false)}>
          <Pressable
            style={styles.modalContent}
            onPress={(e) => e.stopPropagation()}
          >
            <YStack padding="$4" gap="$4">
              <XStack justifyContent="space-between" alignItems="center">
                <Text fontSize="$6" fontWeight="bold">
                  Debug Navigation
                </Text>
                <TouchableOpacity onPress={() => setIsOpen(false)}>
                  <FontAwesome name="close" size={24} color="#666" />
                </TouchableOpacity>
              </XStack>

              <ScrollView style={styles.scrollView}>
                <YStack gap="$4" paddingBottom="$4">
                  {Object.entries(groupedPages).map(([group, pages]) => (
                    <YStack key={group} gap="$2">
                      <Text
                        fontSize="$3"
                        color="$gray10"
                        fontWeight="600"
                        textTransform="uppercase"
                      >
                        {group}
                      </Text>
                      <YStack gap="$2">
                        {pages.map((page) => (
                          <Button
                            key={page.path}
                            size="$4"
                            onPress={() => navigateTo(page.path)}
                            backgroundColor="$gray3"
                            pressStyle={{ backgroundColor: '$gray5' }}
                          >
                            <XStack
                              gap="$2"
                              alignItems="center"
                              width="100%"
                              justifyContent="flex-start"
                            >
                              <Text fontSize="$4">{page.label}</Text>
                              <Text fontSize="$3" color="$gray9">
                                {page.path}
                              </Text>
                            </XStack>
                          </Button>
                        ))}
                      </YStack>
                    </YStack>
                  ))}
                </YStack>
              </ScrollView>
            </YStack>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  )
}

const styles = StyleSheet.create({
  floatingButton: {
    position: 'absolute',
    bottom: 100,
    right: 20,
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#ff6b6b',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
    zIndex: 9999
  },
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end'
  },
  modalContent: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '80%'
  },
  scrollView: {
    maxHeight: 400
  }
})
