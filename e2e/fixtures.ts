import { test as base } from '@playwright/test'

// LocatorJSを無効にするためのフィクスチャ
export const test = base.extend({
  context: async ({ context }, use) => {
    // LocatorJSを無効にするフラグを設定
    await context.addInitScript(() => {
      window.localStorage.setItem('DISABLE_LOCATORJS', '1')
    })
    await use(context)
  }
})

export { expect } from '@playwright/test'
