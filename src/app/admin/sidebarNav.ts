import type { LinkProps } from 'next/link'

export type SidebarNavLink = {
  href: LinkProps['href']
  label: string
}

export const SIDEBAR_ADMIN_LINKS: SidebarNavLink[] = [
  { href: '/admin', label: '管理画面' },
  { href: '/admin/posts', label: '記事管理' },
  { href: '/admin/tags', label: 'タグ管理' },
  { href: '/admin/users', label: 'ユーザー一覧' }
]

export const SIDEBAR_MAIN_LINKS: SidebarNavLink[] = [
  { href: '/', label: 'ホーム' },
  { href: '/feed', label: '公開記事フィード' },
  { href: '/posts', label: '記事一覧' },
  { href: '/authors/ranking', label: '著者ランキング' }
]

export const SIDEBAR_GUEST_LINKS: SidebarNavLink[] = [
  { href: '/signin', label: 'ログイン' },
  { href: '/signup', label: '新規登録' },
  { href: '/reset-password', label: 'パスワードリセット' }
]

export const SIDEBAR_USER_LINKS: SidebarNavLink[] = [
  { href: '/my-page', label: 'マイページ' },
  { href: '/my-page/email', label: 'メール変更' },
  { href: '/my-page/password', label: 'パスワード変更' }
]

export const SIDEBAR_OTHER_LINKS: SidebarNavLink[] = [
  { href: '/maintenance', label: 'メンテナンス' },
  { href: '/chat', label: 'チャット' },
  { href: '/ai-chat', label: 'AIチャット' },
  { href: '/error-test', label: 'エラーテスト' },
  { href: '/image-upload', label: '画像アップロード' }
]
