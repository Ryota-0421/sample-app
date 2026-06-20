---
name: dev-feature-search
description: PostgreSQL全文検索・フィルタリング・ページネーション機能を実装します。「検索機能を実装したい」「全文検索を追加したい」「フィルタリングを実装したい」「ページネーションを追加したい」「検索・絞り込み・ソートを実装したい」といった検索機能開発に最適です。
---

# 検索・フィルタリング機能開発スキル

このスキルは、PostgreSQL全文検索、フィルタリング、ページネーションを、このテンプレートのアーキテクチャに沿って実装します。

## いつ使用するか

- 「検索機能を実装したい」
- 「全文検索を追加したい」
- 「フィルタリング・絞り込みを実装したい」
- 「ページネーションを追加したい」
- 「ソート機能を実装したい」
- 「一覧画面に検索を追加したい」

## サブエージェント体制

| フェーズ | 担当 | 役割 |
|---------|------|------|
| 設計 | planner | 検索仕様・インデックス設計 |
| 実装 | implementer | 検索API・検索UI実装 |
| 品質チェック | checker | 型チェック・リンター |

---

## アーキテクチャ

```
[検索UI]                    → [tRPC Router]        → [Repository]      → [PostgreSQL]
 検索キーワード               バリデーション          where条件構築       全文検索 / LIKE
 フィルター条件               ページ計算             orderBy構築        インデックス利用
 ソート指定                                         skip/take           COUNT
 ページ番号
```

### 検索方式

| 方式 | 用途 | パフォーマンス |
|------|------|-------------|
| Prisma `contains` | 部分一致（LIKE） | 小〜中規模 |
| PostgreSQL 全文検索 | 日本語形態素解析 | 中〜大規模 |
| pgvector セマンティック | 意味ベース検索 | → `dev-feature-rag` 参照 |

---

## Reference: Schema層

### `schema/search.ts`

```typescript
import { z } from 'zod'

// 汎用検索パラメータ
export const PaginationSchema = z.object({
  page: z.number().int().min(1).default(1),
  perPage: z.number().int().min(1).max(100).default(20),
})

export const SortSchema = z.object({
  sortBy: z.string().default('createdAt'),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
})

// エンティティ固有の検索スキーマ例
export const PostSearchSchema = PaginationSchema.merge(SortSchema).merge(
  z.object({
    keyword: z.string().optional(),
    status: z.enum(['draft', 'published', 'archived']).optional(),
    categoryId: z.string().optional(),
    authorId: z.string().optional(),
    dateFrom: z.string().optional(), // ISO date string
    dateTo: z.string().optional(),
  })
)

export type PostSearchInput = z.infer<typeof PostSearchSchema>
export type PaginationInput = z.infer<typeof PaginationSchema>

// ページネーション付きレスポンス型
export type PaginatedResult<T> = {
  items: T[]
  pagination: {
    page: number
    perPage: number
    totalCount: number
    totalPages: number
    hasNext: boolean
    hasPrev: boolean
  }
}
```

---

## Reference: Repository層

### `server/repository/post.ts` に検索メソッド追加

```typescript
import type { Prisma } from '@prisma/client'
import { prisma } from '~/prisma/prismaClient'
import type { PostSearchInput, PaginatedResult } from '~/schema/search'

export const postRepository = {
  // ... 既存メソッド

  async search(params: PostSearchInput) {
    const { page, perPage, sortBy, sortOrder, keyword, status, categoryId, authorId, dateFrom, dateTo } = params

    // WHERE条件を動的構築
    const where: Prisma.PostWhereInput = {
      ...(keyword && {
        OR: [
          { title: { contains: keyword, mode: 'insensitive' } },
          { content: { contains: keyword, mode: 'insensitive' } },
        ],
      }),
      ...(status && { status }),
      ...(categoryId && { categoryId }),
      ...(authorId && { authorId }),
      ...(dateFrom && { createdAt: { gte: new Date(dateFrom) } }),
      ...(dateTo && {
        createdAt: {
          ...(dateFrom ? { gte: new Date(dateFrom) } : {}),
          lte: new Date(dateTo),
        },
      }),
    }

    // 並列でデータ取得とカウント
    const [items, totalCount] = await Promise.all([
      prisma.post.findMany({
        where,
        orderBy: { [sortBy]: sortOrder },
        skip: (page - 1) * perPage,
        take: perPage,
        select: {
          id: true,
          title: true,
          status: true,
          createdAt: true,
          author: { select: { id: true, name: true } },
          category: { select: { id: true, name: true } },
        },
      }),
      prisma.post.count({ where }),
    ])

    const totalPages = Math.ceil(totalCount / perPage)

    return {
      items,
      pagination: {
        page,
        perPage,
        totalCount,
        totalPages,
        hasNext: page < totalPages,
        hasPrev: page > 1,
      },
    } satisfies PaginatedResult<(typeof items)[number]>
  },
}
```

---

## Reference: Router層

### `server/router/post.ts` に検索エンドポイント追加

```typescript
import { PostSearchSchema } from '~/schema/search'

const publicRouter = router({
  search: publicProcedure
    .input(PostSearchSchema)
    .query(async ({ input }) => {
      return postRepository.search(input)
    }),
})
```

---

## Reference: フロントエンド - 検索+フィルター+ページネーション

### `src/app/posts/PostSearchList.tsx`

```tsx
'use client'

import { useState, useCallback, useMemo } from 'react'
import {
  TextInput, Select, Group, Stack, Table, Pagination,
  LoadingOverlay, Text, Badge, Paper,
} from '@mantine/core'
import { useDebouncedValue } from '@mantine/hooks'
import { IconSearch } from '@tabler/icons-react'
import { clientApi } from '~/lib/trpc/client-api'
import dayjs from 'dayjs'

const STATUS_OPTIONS = [
  { value: '', label: 'すべて' },
  { value: 'draft', label: '下書き' },
  { value: 'published', label: '公開' },
  { value: 'archived', label: 'アーカイブ' },
] as const

const SORT_OPTIONS = [
  { value: 'createdAt', label: '作成日' },
  { value: 'title', label: 'タイトル' },
  { value: 'updatedAt', label: '更新日' },
] as const

const PER_PAGE = 20

export const PostSearchList = () => {
  const [keyword, setKeyword] = useState('')
  const [status, setStatus] = useState<string>('')
  const [sortBy, setSortBy] = useState('createdAt')
  const [page, setPage] = useState(1)
  const [debouncedKeyword] = useDebouncedValue(keyword, 300)

  const searchParams = useMemo(
    () => ({
      keyword: debouncedKeyword || undefined,
      status: (status || undefined) as 'draft' | 'published' | 'archived' | undefined,
      sortBy,
      sortOrder: 'desc' as const,
      page,
      perPage: PER_PAGE,
    }),
    [debouncedKeyword, status, sortBy, page]
  )

  const { data, isLoading } = clientApi.post.public.search.useQuery(searchParams)

  const handleKeywordChange = useCallback((value: string) => {
    setKeyword(value)
    setPage(1) // 検索条件変更でページリセット
  }, [])

  return (
    <Stack>
      {/* 検索・フィルター */}
      <Paper p="md" withBorder>
        <Group>
          <TextInput
            flex={1}
            placeholder="キーワードで検索..."
            leftSection={<IconSearch size={16} />}
            value={keyword}
            onChange={(e) => handleKeywordChange(e.currentTarget.value)}
          />
          <Select
            w={150}
            data={STATUS_OPTIONS}
            value={status}
            onChange={(v) => { setStatus(v ?? ''); setPage(1) }}
            placeholder="ステータス"
          />
          <Select
            w={150}
            data={SORT_OPTIONS}
            value={sortBy}
            onChange={(v) => { setSortBy(v ?? 'createdAt'); setPage(1) }}
          />
        </Group>
      </Paper>

      {/* 結果 */}
      <div style={{ position: 'relative' }}>
        <LoadingOverlay visible={isLoading} />

        {data && data.pagination.totalCount > 0 ? (
          <>
            <Text size="sm" c="dimmed" mb="xs">
              {data.pagination.totalCount}件中{' '}
              {(page - 1) * PER_PAGE + 1}-
              {Math.min(page * PER_PAGE, data.pagination.totalCount)}件
            </Text>

            <Table>
              <Table.Thead>
                <Table.Tr>
                  <Table.Th>タイトル</Table.Th>
                  <Table.Th>ステータス</Table.Th>
                  <Table.Th>著者</Table.Th>
                  <Table.Th>作成日</Table.Th>
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {data.items.map((post) => (
                  <Table.Tr key={post.id}>
                    <Table.Td>{post.title}</Table.Td>
                    <Table.Td>
                      <Badge size="sm">{post.status}</Badge>
                    </Table.Td>
                    <Table.Td>{post.author.name}</Table.Td>
                    <Table.Td>
                      {dayjs(post.createdAt).format('YYYY/MM/DD')}
                    </Table.Td>
                  </Table.Tr>
                ))}
              </Table.Tbody>
            </Table>

            {/* ページネーション */}
            <Group justify="center" mt="md">
              <Pagination
                total={data.pagination.totalPages}
                value={page}
                onChange={setPage}
              />
            </Group>
          </>
        ) : (
          !isLoading && (
            <Text ta="center" c="dimmed" py="xl">
              データが見つかりません
            </Text>
          )
        )}
      </div>
    </Stack>
  )
}
```

---

## Reference: PostgreSQL全文検索（大規模データ向け）

### マイグレーションSQL

```sql
-- 日本語全文検索用インデックス
-- pgroongaを使用する場合
CREATE EXTENSION IF NOT EXISTS pgroonga;

CREATE INDEX idx_post_title_pgroonga ON "Post" USING pgroonga (title);
CREATE INDEX idx_post_content_pgroonga ON "Post" USING pgroonga (content);

-- PostgreSQL標準のtsvector（英語向け、日本語は非対応）
-- ALTER TABLE "Post" ADD COLUMN search_vector tsvector;
-- CREATE INDEX idx_post_search ON "Post" USING gin(search_vector);
```

### Repository（Raw SQL使用）

```typescript
async fullTextSearch(keyword: string, limit = 20, offset = 0) {
  // pgroonga使用時
  return prisma.$queryRaw`
    SELECT id, title, content, "createdAt"
    FROM "Post"
    WHERE title &@~ ${keyword} OR content &@~ ${keyword}
    ORDER BY pgroonga_score(tableoid, ctid) DESC
    LIMIT ${limit} OFFSET ${offset}
  `
},
```

---

## Reference: インデックス設計

```sql
-- 頻繁に検索されるカラムにインデックスを追加
CREATE INDEX idx_post_status ON "Post" (status);
CREATE INDEX idx_post_category_id ON "Post" ("categoryId");
CREATE INDEX idx_post_author_id ON "Post" ("authorId");
CREATE INDEX idx_post_created_at ON "Post" ("createdAt" DESC);

-- 複合インデックス（よく使う検索条件の組み合わせ）
CREATE INDEX idx_post_status_created ON "Post" (status, "createdAt" DESC);
```

---

## 実装チェックリスト

- [ ] 検索スキーマ定義（`schema/search.ts`）
- [ ] Repository層に検索メソッド追加
- [ ] Router層に検索エンドポイント追加・`index.ts`登録
- [ ] 検索UIコンポーネント作成
- [ ] ページネーション実装
- [ ] 必要なDBインデックス追加
- [ ] 型チェック・リンター通過
- [ ] 大量データでのパフォーマンス確認
- [ ] 空検索・特殊文字での動作確認
