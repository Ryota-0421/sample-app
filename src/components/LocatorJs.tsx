'use client'

import { useEffect, useState } from 'react'

export const LocatorJs = () => {
  const [shouldLoad, setShouldLoad] = useState(false)

  useEffect(() => {
    // Playwrightテスト実行中はLocatorJSを無効にする
    if (typeof window === 'undefined') return

    // 自動化ツール（Playwright等）実行中は無効化
    if (navigator.webdriver) return

    // localStorageでテスト実行フラグをチェック
    const isTestMode = window.localStorage.getItem('DISABLE_LOCATORJS') === '1'
    const isDevelopment = process.env.NODE_ENV === 'development'

    if (isDevelopment && !isTestMode) {
      setShouldLoad(true)
    }
  }, [])

  useEffect(() => {
    if (shouldLoad) {
      import('@locator/runtime').then((runtime) => {
        runtime.default()
      })
    }
  }, [shouldLoad])

  return null
}
