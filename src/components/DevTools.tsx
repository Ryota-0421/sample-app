'use client'

import dynamic from 'next/dynamic'
import { useEffect, useState } from 'react'
import { isProd } from '~/util/env'

const DeveloperLinks = dynamic(
  () => import('@/components/DeveloperLinks').then((mod) => mod.DeveloperLinks),
  { ssr: false }
)

export function DevTools() {
  const [shouldLoad, setShouldLoad] = useState(false)

  useEffect(() => {
    if (typeof window === 'undefined') return

    // 自動化ツール（Playwright等）実行中は無効化
    if (navigator.webdriver) return

    const isTestMode = window.localStorage.getItem('DISABLE_LOCATORJS') === '1'
    const isDevelopment = !isProd

    if (isDevelopment && !isTestMode) {
      setShouldLoad(true)
    }
  }, [])

  if (isProd || !shouldLoad) return null
  return <DeveloperLinks />
}
