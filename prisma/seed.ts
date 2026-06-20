import { PrismaClient, Role } from '@prisma/client'
import { PrismaPg } from '@prisma/adapter-pg'
import { TEST_ACCOUNTS } from '~/const/testAccounts'
import { pool } from './pgPool'

// Auth Provider の判定
const authProvider = process.env.NEXT_PUBLIC_AUTH_PROVIDER
const isCognito = authProvider === 'cognito'

// PostgreSQLアダプターの初期化
const adapter = new PrismaPg(pool)

const prisma = new PrismaClient({ adapter })

// テストアカウントデータ（3件に拡張）
const testAccountsData = [
  {
    email: TEST_ACCOUNTS.admin.email,
    password: TEST_ACCOUNTS.admin.password,
    name: '山田太郎',
    role: 'ADMIN' as const
  },
  {
    email: TEST_ACCOUNTS.user.email,
    password: TEST_ACCOUNTS.user.password,
    name: 'テストユーザー',
    role: 'USER' as const
  }
]

// Cognito用: ユーザー作成してsubを取得
const createCognitoAuthUsers = async () => {
  const { adminCreateUser, adminGetUser } = await import('~/lib/cognito/admin')

  const createdAuthUsers: {
    email: string
    id: string
    role: 'ADMIN' | 'USER'
  }[] = []

  for (const account of testAccountsData) {
    // 既存ユーザーを確認
    const existingResult = await adminGetUser(account.email)

    if (existingResult.success && existingResult.user) {
      const sub = existingResult.user.attributes.sub
      if (sub) {
        console.log(`🔄 既存Cognitoユーザー: ${account.email} (sub: ${sub})`)
        createdAuthUsers.push({
          email: account.email,
          id: sub,
          role: account.role
        })
        continue
      }
    }

    // 新規ユーザーを作成
    const createResult = await adminCreateUser(
      account.email,
      account.password,
      { name: account.name, suppressEmail: true }
    )

    if (!createResult.success) {
      console.error(
        `❌ Cognitoユーザー作成エラー (${account.email}):`,
        createResult.error
      )
      continue
    }

    // sub を取得
    const getUserResult = await adminGetUser(account.email)
    if (getUserResult.success && getUserResult.user) {
      const sub = getUserResult.user.attributes.sub
      if (sub) {
        console.log(`✅ Cognitoユーザー作成: ${account.email} (sub: ${sub})`)
        createdAuthUsers.push({
          email: account.email,
          id: sub,
          role: account.role
        })
      }
    }
  }

  return createdAuthUsers
}

// Supabase用: 既存のロジック
const createSupabaseAuthUsers = async () => {
  const { createClient } = await import('@supabase/supabase-js')

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const supabaseServiceKey = process.env.SUPABASE_SECRET_KEY

  if (!supabaseUrl || !supabaseServiceKey) {
    throw new Error('Missing Supabase environment variables')
  }

  const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false
    }
  })

  const createdAuthUsers: {
    email: string
    id: string
    role: 'ADMIN' | 'USER'
  }[] = []

  for (const account of testAccountsData) {
    // 既存ユーザーをメールで検索
    const { data: existingUsers } = await supabaseAdmin.auth.admin.listUsers()
    const existingUser = existingUsers?.users.find(
      (u) => u.email === account.email
    )

    if (existingUser) {
      // 既存ユーザーのuser_metadataを更新（roleを正しく設定）
      const { error: updateError } =
        await supabaseAdmin.auth.admin.updateUserById(existingUser.id, {
          user_metadata: {
            name: account.name,
            role: account.role
          }
        })

      if (updateError) {
        console.error(
          `❌ ユーザー更新エラー (${account.email}):`,
          updateError.message
        )
      } else {
        console.log(
          `🔄 既存ユーザー更新: ${account.email} (role: ${account.role})`
        )
      }

      createdAuthUsers.push({
        email: account.email,
        id: existingUser.id,
        role: account.role
      })
      continue
    }

    // 新規ユーザーを作成
    const { data, error } = await supabaseAdmin.auth.admin.createUser({
      email: account.email,
      password: account.password,
      email_confirm: true,
      user_metadata: {
        name: account.name,
        role: account.role
      }
    })

    if (error) {
      console.error(`❌ ユーザー作成エラー (${account.email}):`, error.message)
      continue
    }

    if (data.user) {
      console.log(`✅ Supabase Authユーザー作成: ${account.email}`)
      createdAuthUsers.push({
        email: account.email,
        id: data.user.id,
        role: account.role
      })
    }
  }

  // Supabase Authからユーザー一覧を取得してPrismaに同期
  console.log('\n📥 Supabase Authからユーザーを取得中...')
  const { data: authUsers, error } = await supabaseAdmin.auth.admin.listUsers()

  if (error) {
    console.error('❌ Supabase Authユーザー取得エラー:', error)
  } else {
    console.log(`✅ ${authUsers.users.length}人のユーザーを取得`)

    // Supabase Authに存在するがPrismaに存在しないユーザーを作成
    for (const authUser of authUsers.users) {
      const existingUser = await prisma.user.findUnique({
        where: { id: authUser.id }
      })

      if (!existingUser && authUser.email) {
        // user_metadataからroleを取得、なければUSER
        const role =
          authUser.user_metadata?.role === 'ADMIN' ? Role.ADMIN : Role.USER

        const newUser = {
          id: authUser.id,
          name: authUser.email.split('@')[0] || 'ユーザー',
          email: authUser.email,
          role,
          avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${authUser.id}`,
          web: ''
        }

        await prisma.user.upsert({
          where: { email: newUser.email },
          update: {
            id: newUser.id,
            name: newUser.name,
            role: newUser.role,
            avatar: newUser.avatar,
            web: newUser.web
          },
          create: newUser
        })
        console.log(
          `✅ Supabaseユーザーを追加: ${newUser.name} (${newUser.email})`
        )
      }
    }
  }

  return createdAuthUsers
}

async function main() {
  // テストアカウントをAuth Providerに作成
  const providerLabel = isCognito ? 'Cognito' : 'Supabase Auth'
  console.log(`🔐 ${providerLabel}にテストアカウントを作成中...`)

  const createdAuthUsers = isCognito
    ? await createCognitoAuthUsers()
    : await createSupabaseAuthUsers()

  // ユーザーデータ（Auth IDがあれば使用）
  const adminAuthUser = createdAuthUsers.find(
    (u) => u.email === 'admin@if-tech.co.jp'
  )

  const userAuthUser = createdAuthUsers.find(
    (u) => u.email === 'user@if-tech.co.jp'
  )

  // ユーザーデータ（Auth IDがあれば使用）
  const usersData = [
    {
      id: adminAuthUser?.id ?? '9bf5aed7-ad62-4ce4-96fd-208b639fcd0f',
      name: '山田太郎',
      email: 'admin@if-tech.co.jp',
      role: Role.ADMIN,
      avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=admin',
      web: 'https://example.com/admin'
    },

    {
      id: userAuthUser?.id ?? 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
      name: 'テストユーザー',
      email: 'user@if-tech.co.jp',
      role: Role.USER,
      avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=user',
      web: ''
    }
  ]

  // ユーザーを作成
  console.log('📝 ユーザーを作成中...')
  for (const user of usersData) {
    await prisma.user.upsert({
      where: { email: user.email },
      update: {
        id: user.id,
        name: user.name,
        role: user.role,
        avatar: user.avatar,
        web: user.web
      },
      create: user
    })
    console.log(`✅ ユーザー作成: ${user.name} (${user.email})`)
  }

  // タグデータ
  const tagsData = [
    { name: 'Next.js', slug: 'nextjs', color: '#000000' },
    { name: 'React', slug: 'react', color: '#61DAFB' },
    {
      name: 'TypeScript',
      slug: 'typescript',
      color: '#3178C6'
    },
    {
      name: 'JavaScript',
      slug: 'javascript',
      color: '#F7DF1E'
    },
    { name: 'CSS', slug: 'css', color: '#1572B6' },
    { name: 'Docker', slug: 'docker', color: '#2496ED' },
    { name: 'Prisma', slug: 'prisma', color: '#2D3748' },
    { name: 'tRPC', slug: 'trpc', color: '#398CCB' },
    { name: 'Git', slug: 'git', color: '#F05032' },
    { name: 'VSCode', slug: 'vscode', color: '#007ACC' },
    { name: 'テスト', slug: 'test', color: '#4CAF50' },
    {
      name: '初心者向け',
      slug: 'beginner',
      color: '#FF9800'
    }
  ]

  // タグをアップサート
  console.log('\n🏷️ タグをアップサート中...')
  const createdTags = []
  for (const tag of tagsData) {
    const created = await prisma.tag.upsert({
      where: { slug: tag.slug },
      update: {
        name: tag.name,
        color: tag.color
      },
      create: tag
    })
    createdTags.push(created)
    console.log(`✅ タグアップサート: ${created.name} (#${created.color})`)
  }

  // 投稿データ（Prismaから実際のユーザーIDを取得して設定）
  const adminUser = await prisma.user.findUnique({
    where: { email: 'admin@if-tech.co.jp' }
  })
  const userUser = await prisma.user.findUnique({
    where: { email: 'user@if-tech.co.jp' }
  })

  if (!adminUser || !userUser) {
    throw new Error(
      'テストユーザーが見つかりません。先にユーザーを作成してください。'
    )
  }

  const adminId = adminUser.id
  const userId = userUser.id

  const postsData = [
    // 山田太郎（管理者）の投稿
    {
      title: 'Next.js 15の新機能について',
      content: `Next.js 15がリリースされました！主な新機能をご紹介します。

## 主な新機能

### 1. React 19のサポート
最新のReact 19に対応し、Server Componentsの性能が大幅に向上しました。

### 2. Turbopackの安定版
開発ビルドの速度が従来の5倍以上に高速化されました。

### 3. 部分的プリレンダリング
静的コンテンツと動的コンテンツを効率的に組み合わせることができます。

これらの新機能により、開発体験が大幅に向上しています。`,
      published: true,
      authorId: adminId
    },
    {
      title: 'TypeScriptのベストプラクティス',
      content: `TypeScriptを使う上で知っておきたいベストプラクティスをまとめました。

## 1. 厳格な型チェックを有効にする
\`\`\`json
{
  "compilerOptions": {
    "strict": true
  }
}
\`\`\`

## 2. anyの使用を避ける
型が不明な場合はunknownを使用しましょう。

## 3. インターフェースと型エイリアスを使い分ける
オブジェクトの形状を定義する場合はインターフェース、ユニオン型や複雑な型の場合は型エイリアスを使用します。`,
      published: true,
      authorId: adminId
    },
    {
      title: '【下書き】新しいプロジェクトの構想',
      content: '新しいWebアプリケーションのアイデアをメモ。まだ公開しない。',
      published: false,
      authorId: adminId
    },

    {
      title: 'Prismaでデータベース操作を簡単に',
      content: `Prismaを使ってデータベース操作を型安全に行う方法を解説します。

## Prismaとは？
Node.js/TypeScript向けの次世代ORMです。

## 主な特徴
- 型安全なクエリ
- 自動マイグレーション
- 直感的なAPI

## 基本的な使い方
\`\`\`typescript
const users = await prisma.user.findMany()
\`\`\``,
      published: true,
      authorId: adminId
    },
    {
      title: 'tRPCで型安全なAPIを構築',
      content: `tRPCを使用して、フロントエンドとバックエンド間で型安全な通信を実現する方法を紹介します。

## tRPCの利点
- エンドツーエンドの型安全性
- 自動補完のサポート
- RESTやGraphQLよりシンプル

実装例とベストプラクティスを含めて解説していきます。`,
      published: true,
      authorId: adminId
    },

    // テストユーザー（一般ユーザー）の投稿
    {
      title: 'Web開発を始めて1年経った感想',
      content: `Web開発を始めて1年が経ちました。振り返ってみると、たくさんのことを学びました。

最初はHTMLとCSSから始めて、JavaScriptを学び、今ではReactとNext.jsを使えるようになりました。

これからも頑張って学習を続けていきたいと思います！`,
      published: true,
      authorId: userId
    },
    {
      title: 'GitHubの便利な機能まとめ',
      content: `GitHubには便利な機能がたくさんあります。

- Issues: バグ報告や機能要望の管理
- Pull Requests: コードレビューとマージ
- Actions: CI/CDの自動化
- Projects: タスク管理

これらを活用することで、効率的な開発が可能になります。`,
      published: true,
      authorId: userId
    },
    {
      title: '個人的なメモ',
      content: '明日のタスク：ドキュメント更新、テストコード追加',
      published: false,
      authorId: userId
    }
  ]

  // 投稿とタグの関連付けデータ
  const postTagRelations = [
    {
      postTitle: 'Next.js 15の新機能について',
      tagSlugs: ['nextjs', 'react', 'typescript']
    },
    {
      postTitle: 'TypeScriptのベストプラクティス',
      tagSlugs: ['typescript', 'javascript']
    },
    {
      postTitle: 'Reactフックの使い方完全ガイド',
      tagSlugs: ['react', 'javascript', 'beginner']
    },
    {
      postTitle: 'Prismaでデータベース操作を簡単に',
      tagSlugs: ['prisma', 'typescript']
    },
    {
      postTitle: 'tRPCで型安全なAPIを構築',
      tagSlugs: ['trpc', 'typescript', 'react']
    },
    {
      postTitle: 'Web開発を始めて1年経った感想',
      tagSlugs: ['beginner', 'javascript']
    },
    {
      postTitle: 'GitHubの便利な機能まとめ',
      tagSlugs: ['git']
    }
  ]

  // 投稿をアップサート
  console.log('\n📚 投稿をアップサート中...')
  const createdPosts = []
  for (const post of postsData) {
    // titleとauthorIdの組み合わせで既存の投稿を検索
    const existingPost = await prisma.post.findFirst({
      where: {
        title: post.title,
        authorId: post.authorId
      }
    })

    const created = existingPost
      ? // 既存の投稿を更新
        await prisma.post.update({
          where: { id: existingPost.id },
          data: {
            content: post.content,
            published: post.published
          }
        })
      : // 新規投稿を作成
        await prisma.post.create({
          data: post
        })

    createdPosts.push(created)
    const status = created.published ? '✅ 公開' : '📝 下書き'
    const author = usersData.find((u) => u.id === post.authorId)?.name
    const action = existingPost ? '更新' : '作成'
    console.log(`${status} 投稿${action}: "${created.title}" by ${author}`)
  }

  // 投稿とタグを関連付け（アップサート）
  console.log('\n🔗 投稿とタグを関連付け中...')
  for (const relation of postTagRelations) {
    const post = createdPosts.find((p) => p.title === relation.postTitle)
    if (post) {
      for (const tagSlug of relation.tagSlugs) {
        const tag = createdTags.find((t) => t.slug === tagSlug)
        if (tag) {
          // postIdとtagIdの組み合わせでアップサート
          await prisma.postTag.upsert({
            where: {
              postId_tagId: {
                postId: post.id,
                tagId: tag.id
              }
            },
            update: {}, // 既存の場合は何もしない
            create: {
              postId: post.id,
              tagId: tag.id
            }
          })
        }
      }
      console.log(
        `✅ タグ付与: "${post.title}" <- ${relation.tagSlugs.join(', ')}`
      )
    }
  }

  // 統計情報を表示
  const userCount = await prisma.user.count()
  const postCount = await prisma.post.count()
  const publishedCount = await prisma.post.count({
    where: { published: true }
  })
  const draftCount = await prisma.post.count({
    where: { published: false }
  })
  const tagCount = await prisma.tag.count()
  const postTagCount = await prisma.postTag.count()

  console.log('\n📊 シードデータ作成完了:')
  console.log(`  👥 ユーザー: ${userCount}名`)
  console.log(`  📄 投稿総数: ${postCount}件`)
  console.log(`    ✅ 公開: ${publishedCount}件`)
  console.log(`    📝 下書き: ${draftCount}件`)
  console.log(`  🏷️ タグ: ${tagCount}件`)
  console.log(`  🔗 投稿-タグ関連: ${postTagCount}件`)
}

await main()
  .then(async () => {
    console.log('\n✨ シード処理が正常に完了しました')
    await prisma.$disconnect()
  })
  .catch(async (e) => {
    console.error('\n❌ エラーが発生しました:')
    console.error(e)
    await prisma.$disconnect()
    process.exit(1)
  })
