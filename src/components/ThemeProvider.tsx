'use client'

import { MantineProvider } from '@mantine/core'
import { Notifications } from '@mantine/notifications'
import { theme } from '@/const/theme'

type ThemeProviderProps = {
  children: React.ReactNode
  colorScheme?: 'light' | 'dark' | 'auto'
}

export function ThemeProvider({
  children,
  colorScheme = 'light'
}: ThemeProviderProps) {
  return (
    <MantineProvider
      theme={theme}
      defaultColorScheme={colorScheme}
      forceColorScheme={colorScheme !== 'auto' ? colorScheme : undefined}
    >
      <Notifications />
      {children}
    </MantineProvider>
  )
}
