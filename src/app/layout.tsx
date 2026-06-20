import type { Metadata } from 'next'
import './globals.css'
import { TRPCProvider } from '~/lib/trpc/client-api'
import '@mantine/core/styles.css'
import '@mantine/notifications/styles.css'
import { ColorSchemeScript } from '@mantine/core'
import { ThemeProvider } from '@/components/ThemeProvider'
import { DevTools } from '@/components/DevTools'
import { LocatorJs } from '@/components/LocatorJs'
import { PROJECT_NAME } from '@/const/config'
import { isProd } from '~/util/env'

export const metadata: Metadata = {
  title: isProd ? PROJECT_NAME : `[Dev] ${PROJECT_NAME}`
  // description: `${PROJECT_NAME} Description`
}

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="ja" suppressHydrationWarning>
      <head>
        <ColorSchemeScript defaultColorScheme="light" />
      </head>
      <body suppressHydrationWarning>
        <TRPCProvider>
          <ThemeProvider colorScheme="light">
            {children}
            <DevTools />
            <LocatorJs />
          </ThemeProvider>
        </TRPCProvider>
      </body>
    </html>
  )
}
