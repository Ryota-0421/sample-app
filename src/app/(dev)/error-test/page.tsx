import type { Metadata } from 'next'
import { ErrorTestContent } from './ErrorTestContent'

export const metadata: Metadata = {
  title: 'エラーハンドリングテスト',
  description: '開発環境用のエラーハンドリングテストページ',
  robots: 'noindex,nofollow'
}

export default function ErrorTestPage() {
  return <ErrorTestContent />
}
