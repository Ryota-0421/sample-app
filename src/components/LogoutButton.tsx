'use client'

import { useCallback, useState } from 'react'
import { signOut } from '@/serverActions/auth'
import { Button } from '@mantine/core'
import { showNotification } from '@mantine/notifications'
import { TapReaction } from '@/components/animation'

type LogoutButtonProps = {
  isMobile?: boolean
}

export const LogoutButton = ({ isMobile }: LogoutButtonProps) => {
  const [isLoading, setIsLoading] = useState(false)

  const handleLogout = useCallback(async () => {
    if (isLoading) return
    setIsLoading(true)
    try {
      await signOut()
      showNotification({
        title: 'ログアウトしました',
        message: 'ログアウトしました',
        color: 'green'
      })
    } finally {
      setIsLoading(false)
    }
  }, [isLoading])

  return (
    <TapReaction>
      <Button
        onClick={handleLogout}
        loading={isLoading}
        disabled={isLoading}
        variant="filled"
        fullWidth={isMobile}
      >
        ログアウト
      </Button>
    </TapReaction>
  )
}
