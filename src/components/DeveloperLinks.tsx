'use client'

import {
  ActionIcon,
  Affix,
  Anchor,
  Badge,
  Card,
  CloseButton,
  Group,
  ScrollArea,
  Stack,
  Text,
  Title,
  Tooltip
} from '@mantine/core'
import { useDisclosure } from '@mantine/hooks'
import {
  IconCloud,
  IconCode,
  IconExternalLink,
  IconHome,
  IconLock,
  IconSettings,
  IconTestPipe,
  IconUser,
  IconUsers
} from '@tabler/icons-react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import packageJson from '../../package.json'

type PageLink = {
  label: string
  href: string
  badge?: string
  description?: string
  external?: boolean
}

type PageSection = {
  title: string
  icon: React.ReactNode
  links: PageLink[]
}

// プロジェクト名をpackage.jsonから取得
const PROJECT_NAME = packageJson.name

// 環境変数から動的にURLを生成
const getExternalServiceUrls = () => {
  // Supabase URLから project ID を抽出
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || ''
  const supabaseProjectId =
    supabaseUrl.match(/https:\/\/([^.]+)\.supabase\.co/)?.[1] || ''

  return {
    vercel: `https://vercel.com/if-app/${PROJECT_NAME}`,
    supabase: supabaseProjectId
      ? `https://supabase.com/dashboard/project/${supabaseProjectId}`
      : 'https://supabase.com/dashboard',
    ably: 'https://ably.com/accounts/73140',
    vercelBlob: `https://vercel.com/if-app/${PROJECT_NAME}/stores`,
    github: `https://github.com/if-tech-system/${PROJECT_NAME}`
  }
}

const pageSections: PageSection[] = [
  {
    title: 'Public Pages',
    icon: <IconHome size={18} />,
    links: [
      { label: 'Home', href: '/', description: 'トップページ' },
      { label: 'Sign In', href: '/signin', description: 'ログイン' },
      { label: 'Sign Up', href: '/signup', description: '新規登録' },
      { label: 'Feed', href: '/feed', description: 'フィード一覧' },
      {
        label: 'Reset Password',
        href: '/reset-password',
        description: 'パスワードリセット'
      },
      {
        label: 'Maintenance',
        href: '/maintenance',
        description: 'メンテナンス画面'
      }
    ]
  },
  {
    title: 'User Pages',
    icon: <IconUser size={18} />,
    links: [
      { label: 'Posts', href: '/posts', description: '投稿管理' },
      { label: 'My Page', href: '/my-page', description: 'マイページ' },
      {
        label: 'Change Email',
        href: '/my-page/email',
        description: 'メール変更'
      },
      {
        label: 'Change Password',
        href: '/my-page/password',
        description: 'パスワード変更'
      },
      {
        label: 'Delete Account',
        href: '/my-page/delete-account',
        description: 'アカウント削除'
      },
      {
        label: 'Authors Ranking',
        href: '/authors/ranking',
        description: '著者ランキング'
      }
    ]
  },
  {
    title: 'Admin Pages',
    icon: <IconLock size={18} />,
    links: [
      {
        label: 'Admin Dashboard',
        href: '/admin',
        badge: 'Admin',
        description: '管理者ダッシュボード'
      },
      {
        label: 'Manage Posts',
        href: '/admin/posts',
        badge: 'Admin',
        description: '投稿管理'
      },
      {
        label: 'Manage Tags',
        href: '/admin/tags',
        badge: 'Admin',
        description: 'タグ管理'
      },
      {
        label: 'Manage Users',
        href: '/admin/users',
        badge: 'Admin',
        description: 'ユーザー管理'
      }
    ]
  },
  {
    title: 'Development Pages',
    icon: <IconTestPipe size={18} />,
    links: [
      {
        label: 'Image Upload Test',
        href: '/image-upload',
        badge: 'Dev',
        description: '画像アップロードテスト'
      },
      {
        label: 'Chat Test',
        href: '/chat',
        badge: 'Dev',
        description: 'チャットテスト'
      },
      {
        label: 'Error Test',
        href: '/error-test',
        badge: 'Dev',
        description: 'エラーテスト'
      },
      {
        label: 'Email Test',
        href: '/email-test',
        badge: 'Dev',
        description: 'Resendメール送信テスト'
      }
    ]
  },
  {
    title: 'API & Tools',
    icon: <IconSettings size={18} />,
    links: [
      {
        label: 'tRPC UI',
        href: '/api/trpc/panel',
        badge: 'API',
        description: 'tRPC開発UI'
      },
      {
        label: 'API Health Check',
        href: '/api/health',
        badge: 'API',
        description: 'APIヘルスチェック'
      }
    ]
  },
  {
    title: 'Test Accounts',
    icon: <IconUsers size={18} />,
    links: [
      {
        label: 'Admin Account',
        href: '#'
      }
    ]
  }
]

export function DeveloperLinks() {
  const [opened, { toggle }] = useDisclosure(false)
  const pathname = usePathname()
  const externalUrls = getExternalServiceUrls()

  // 動的に外部サービスセクションを追加
  const allSections: PageSection[] = [
    ...pageSections,
    {
      title: 'External Services',
      icon: <IconCloud size={18} />,
      links: [
        {
          label: 'Vercel Dashboard',
          href: externalUrls.vercel,
          badge: 'External',
          description: 'Deployment & Analytics',
          external: true
        },
        {
          label: 'Supabase Dashboard',
          href: externalUrls.supabase,
          badge: 'External',
          description: 'Database & Auth',
          external: true
        },
        {
          label: 'Ably Dashboard',
          href: externalUrls.ably,
          badge: 'External',
          description: 'Realtime Messaging',
          external: true
        },
        {
          label: 'Vercel Blob',
          href: externalUrls.vercelBlob,
          badge: 'External',
          description: 'File Storage',
          external: true
        },
        {
          label: 'GitHub Repository',
          href: externalUrls.github,
          badge: 'External',
          description: 'Source Code',
          external: true
        }
      ]
    }
  ]

  // 開発環境でのみ表示（本番環境では isProd で制御）
  // ここでのチェックは不要（layoutで既に制御済み）

  return (
    <>
      <Affix position={{ bottom: 80, right: 20 }} zIndex={1000}>
        <Tooltip label="Developer Links" withArrow position="left">
          <ActionIcon
            size="xl"
            radius="xl"
            variant="filled"
            color="dark"
            onClick={toggle}
          >
            <IconCode size={24} />
          </ActionIcon>
        </Tooltip>
      </Affix>

      {opened && (
        <Affix position={{ bottom: 140, right: 20 }} zIndex={999}>
          <Card
            shadow="xl"
            radius="md"
            p="lg"
            withBorder
            w={320}
            h="75vh"
            mah={650}
            style={{
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden'
            }}
          >
            <Group justify="space-between" mb="sm" style={{ flexShrink: 0 }}>
              <Title order={6}>Developer Links</Title>
              <CloseButton size="sm" onClick={toggle} />
            </Group>

            <ScrollArea flex={1} h={0} scrollbarSize={8}>
              <Stack gap="md">
                {allSections.map((section) => (
                  <div key={section.title}>
                    <Group gap="xs" mb="xs">
                      {section.icon}
                      <Text fw={600} size="sm">
                        {section.title}
                      </Text>
                    </Group>
                    <Stack gap={2}>
                      {section.links.map((link, linkIndex) => {
                        const isExternal = link.external
                        const isActive = pathname === link.href

                        if (isExternal) {
                          return (
                            <Anchor
                              key={`${link.href}-${linkIndex}`}
                              href={link.href}
                              target="_blank"
                              rel="noopener noreferrer"
                              style={{ textDecoration: 'none' }}
                            >
                              <Group
                                gap={6}
                                px={8}
                                py={4}
                                style={{
                                  borderRadius: 4,
                                  backgroundColor: 'transparent',
                                  transition: 'background-color 0.2s',
                                  cursor: 'pointer',
                                  '&:hover': {
                                    backgroundColor:
                                      'var(--mantine-color-gray-1)'
                                  }
                                }}
                              >
                                <Text size="xs" fw={400}>
                                  {link.label}
                                </Text>
                                {link.badge && (
                                  <Badge size="xs" variant="dot" color="blue">
                                    {link.badge}
                                  </Badge>
                                )}
                                <IconExternalLink
                                  size={12}
                                  style={{ marginLeft: 'auto', opacity: 0.5 }}
                                />
                              </Group>
                            </Anchor>
                          )
                        }

                        if (link.href.startsWith('#')) {
                          return (
                            <Group
                              key={`${link.href}-${linkIndex}`}
                              gap={6}
                              px={8}
                              py={4}
                              style={{
                                borderRadius: 4,
                                backgroundColor: 'transparent',
                                opacity: 0.7
                              }}
                            >
                              <Text size="xs" fw={400} c="dimmed">
                                {link.description}
                              </Text>
                            </Group>
                          )
                        }

                        return (
                          <Link
                            key={`${link.href}-${linkIndex}`}
                            // biome-ignore lint/suspicious/noExplicitAny: href can be route or external URL
                            href={link.href as any}
                            style={{ textDecoration: 'none' }}
                            passHref
                          >
                            <Group
                              gap={6}
                              px={8}
                              py={4}
                              style={{
                                borderRadius: 4,
                                backgroundColor: isActive
                                  ? 'var(--mantine-color-blue-0)'
                                  : 'transparent',
                                borderLeft: isActive
                                  ? '2px solid var(--mantine-color-blue-6)'
                                  : '2px solid transparent',
                                transition: 'all 0.2s',
                                cursor: 'pointer',
                                '&:hover': {
                                  backgroundColor: isActive
                                    ? 'var(--mantine-color-blue-0)'
                                    : 'var(--mantine-color-gray-1)'
                                }
                              }}
                            >
                              <Text size="xs" fw={isActive ? 600 : 400}>
                                {link.label}
                              </Text>
                              {link.badge && (
                                <Badge
                                  size="xs"
                                  variant="dot"
                                  color={isActive ? 'blue' : 'gray'}
                                >
                                  {link.badge}
                                </Badge>
                              )}
                            </Group>
                          </Link>
                        )
                      })}
                    </Stack>
                  </div>
                ))}
              </Stack>
            </ScrollArea>
          </Card>
        </Affix>
      )}
    </>
  )
}
