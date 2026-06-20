import { zodResolver } from '@hookform/resolvers/zod'
import { Controller, useForm } from 'react-hook-form'
import { Alert } from 'react-native'
import type { Session } from '@supabase/supabase-js'
import { YStack, Input, Button, Text, Label } from 'tamagui'
import { nativeApi } from '@/lib/trpc'
import {
  userUpdateFromNativeSchema,
  type UserUpdateFromNativeSchema
} from '~/schema/user'

export function Account({ session: _session }: { session: Session }) {
  const updateMutation = nativeApi.user.user.updateFromNative.useMutation()
  const { data: userData } = nativeApi.user.user.findMyUser.useQuery()
  const {
    control,
    handleSubmit,
    formState: { errors }
  } = useForm<UserUpdateFromNativeSchema>({
    defaultValues: {
      name: userData?.name ?? '',
      web: userData?.web ?? '',
      avatar: userData?.avatar ?? ''
    },
    resolver: zodResolver(userUpdateFromNativeSchema)
  })

  const updateProfile = async (formData: UserUpdateFromNativeSchema) => {
    try {
      await updateMutation.mutateAsync({
        name: formData.name,
        web: formData.web ?? '',
        avatar: formData.avatar ?? ''
      })

      Alert.alert('Success', 'Profile updated successfully')
    } catch (_error) {
      Alert.alert('Error')
    }
  }

  return (
    <YStack gap="$md" marginTop="$lg" paddingHorizontal="$md">
      <YStack gap="$sm">
        <Label htmlFor="name">Name</Label>
        <Controller
          control={control}
          name="name"
          render={({ field: { onChange, onBlur, value } }) => (
            <Input
              id="name"
              onChangeText={onChange}
              onBlur={onBlur}
              value={value}
              placeholder="Name"
              borderColor={errors.name ? '$red10' : undefined}
            />
          )}
        />
        {errors.name && (
          <Text color="$red10" fontSize={12}>
            {errors.name.message}
          </Text>
        )}
      </YStack>

      <YStack gap="$sm">
        <Label htmlFor="web">Web</Label>
        <Controller
          control={control}
          name="web"
          render={({ field: { onChange, onBlur, value } }) => (
            <Input
              id="web"
              onChangeText={onChange}
              onBlur={onBlur}
              value={value}
              placeholder="Web"
              borderColor={errors.web ? '$red10' : undefined}
            />
          )}
        />
        {errors.web && (
          <Text color="$red10" fontSize={12}>
            {errors.web.message}
          </Text>
        )}
      </YStack>

      <YStack gap="$sm">
        <Label htmlFor="avatar">Avatar</Label>
        <Controller
          control={control}
          name="avatar"
          render={({ field: { onChange, onBlur, value } }) => (
            <Input
              id="avatar"
              onChangeText={onChange}
              onBlur={onBlur}
              value={value}
              placeholder="Avatar"
              borderColor={errors.avatar ? '$red10' : undefined}
            />
          )}
        />
        {errors.avatar && (
          <Text color="$red10" fontSize={12}>
            {errors.avatar.message}
          </Text>
        )}
      </YStack>

      <Button
        marginTop="$lg"
        onPress={handleSubmit(updateProfile)}
        backgroundColor="$blue10"
      >
        Update
      </Button>
    </YStack>
  )
}
