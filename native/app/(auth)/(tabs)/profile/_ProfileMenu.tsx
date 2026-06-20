import { FontAwesome, Ionicons } from '@expo/vector-icons'
import { Card, ListItem, Text } from 'tamagui'
import type { ComponentProps } from 'react'

export type MenuItem = {
  id: string
  title: string
  icon: ComponentProps<typeof FontAwesome>['name']
  color?: string
  onPress?: () => void
}

type ProfileMenuProps = {
  menuItems: MenuItem[]
}

export function ProfileMenu({ menuItems }: ProfileMenuProps) {
  return (
    <Card marginTop="$sm" backgroundColor="$background">
      {menuItems.map((item, index) => (
        <ListItem
          key={item.id}
          onPress={item.onPress}
          padding="$md"
          borderBottomWidth={index < menuItems.length - 1 ? 1 : 0}
          borderColor="$borderColor"
          pressStyle={{ backgroundColor: '$gray3' }}
          icon={
            <FontAwesome
              name={item.icon}
              size={20}
              color={item.color || '#6b7280'}
            />
          }
          iconAfter={
            <Ionicons name="chevron-forward" size={20} color="#d1d5db" />
          }
        >
          <Text
            flex={1}
            marginLeft="$md"
            color={item.color ? '$red10' : '$gray12'}
          >
            {item.title}
          </Text>
        </ListItem>
      ))}
    </Card>
  )
}
