import { Tabs } from 'expo-router'
import { FontAwesome } from '@expo/vector-icons'
import { useClientOnlyValue } from '@/components/useClientOnlyValue'
import { Platform } from 'react-native'

function TabBarIcon(props: {
  name: React.ComponentProps<typeof FontAwesome>['name']
  color: string
}) {
  return <FontAwesome size={24} style={{ marginBottom: -3 }} {...props} />
}

export default function TabLayout() {
  // 認証チェックは親の(auth)/_layout.tsxで実施

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: '#3b82f6',
        tabBarInactiveTintColor: '#6b7280',
        headerShown: useClientOnlyValue(false, true),
        tabBarStyle: {
          height: Platform.OS === 'ios' ? 88 : 68,
          paddingBottom: Platform.OS === 'ios' ? 24 : 8,
          paddingTop: 8,
          backgroundColor: '#ffffff',
          borderTopWidth: 1,
          borderTopColor: '#e5e7eb'
        },
        tabBarLabelStyle: {
          fontSize: 12,
          fontWeight: '500'
        },
        headerStyle: {
          backgroundColor: '#ffffff'
        },
        headerTintColor: '#111827',
        headerTitleStyle: {
          fontWeight: '600'
        }
      }}
    >
      <Tabs.Screen
        name="feed/index"
        options={{
          title: 'フィード',
          headerTitle: 'フィード',
          tabBarIcon: ({ color }: { color: string }) => (
            <TabBarIcon name="home" color={color} />
          )
        }}
      />
      <Tabs.Screen
        name="search/index"
        options={{
          title: '検索',
          headerTitle: '検索',
          tabBarIcon: ({ color }: { color: string }) => (
            <TabBarIcon name="search" color={color} />
          )
        }}
      />
      <Tabs.Screen
        name="notifications/index"
        options={{
          title: '通知',
          headerTitle: '通知設定',
          tabBarIcon: ({ color }: { color: string }) => (
            <TabBarIcon name="bell" color={color} />
          )
        }}
      />
      <Tabs.Screen
        name="profile/index"
        options={{
          title: 'マイページ',
          headerTitle: 'マイページ',
          tabBarIcon: ({ color }: { color: string }) => (
            <TabBarIcon name="user" color={color} />
          )
        }}
      />
      <Tabs.Screen
        name="location/index"
        options={{
          title: '位置情報',
          headerTitle: '位置情報',
          tabBarIcon: ({ color }: { color: string }) => (
            <TabBarIcon name="map-marker" color={color} />
          )
        }}
      />
      <Tabs.Screen
        name="feed/create-post/index"
        options={{
          href: null, // タブバーに表示しない
          headerShown: false
        }}
      />
    </Tabs>
  )
}
