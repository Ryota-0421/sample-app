# 検索実装リファレンス

## Repository層

### `server/repository/documentChunk.ts`

```typescript
import { prisma } from '~/prisma/prismaClient'
import { createClient } from '~/lib/supabase/server'
import type { PrismaTransactionClient } from '../lib/transaction'

export const documentChunkRepository = {
  async create(
    data: {
      content: string
      sourceId: string
      sourceType: string
      chunkIndex: number
    },
    tx: PrismaTransactionClient = prisma
  ) {
    return tx.documentChunk.create({ data })
  },

  async deleteBySource(
    sourceId: string,
    sourceType: string,
    tx: PrismaTransactionClient = prisma
  ) {
    return tx.documentChunk.deleteMany({
      where: { sourceId, sourceType },
    })
  },

  // Embedding保存（Supabase RPC経由）
  async saveEmbedding(chunkId: string, embedding: number[]) {
    const supabase = await createClient()
    const { error } = await supabase.from('document_embeddings').upsert({
      id: chunkId,
      chunk_id: chunkId,
      embedding: JSON.stringify(embedding),
    })
    if (error) throw new Error(`Embedding save failed: ${error.message}`)
  },

  // 類似検索
  async searchSimilar(queryEmbedding: number[], matchCount = 5, threshold = 0.7) {
    const supabase = await createClient()
    const { data, error } = await supabase.rpc('search_documents', {
      query_embedding: JSON.stringify(queryEmbedding),
      match_count: matchCount,
      match_threshold: threshold,
    })
    if (error) throw new Error(`Search failed: ${error.message}`)
    return data as {
      chunk_id: string
      content: string
      source_id: string
      source_type: string
      similarity: number
    }[]
  },
}
```

---

## RAGサービス

### `server/service/rag.ts`

```typescript
import { generateEmbedding } from '~/lib/ai/embedding'
import { createDocumentChunks } from '../lib/chunker'
import { documentChunkRepository } from '../repository/documentChunk'
import { prisma } from '~/prisma/prismaClient'

export const ragService = {
  // ドキュメントをインデックス化
  async indexDocument(
    content: string,
    sourceId: string,
    sourceType: string,
    title?: string
  ) {
    // 1. 既存チャンクを削除
    await documentChunkRepository.deleteBySource(sourceId, sourceType)

    // 2. チャンク分割
    const chunks = createDocumentChunks(content, {
      sourceId,
      sourceType,
      title,
    })

    // 3. チャンク保存 + Embedding生成・保存
    for (const chunk of chunks) {
      const dbChunk = await documentChunkRepository.create({
        content: chunk.content,
        sourceId: chunk.sourceId,
        sourceType: chunk.sourceType,
        chunkIndex: chunk.chunkIndex,
      })

      const embedding = await generateEmbedding(chunk.content)
      await documentChunkRepository.saveEmbedding(dbChunk.id, embedding)
    }

    return { chunksCreated: chunks.length }
  },

  // セマンティック検索
  async search(query: string, matchCount = 5) {
    const queryEmbedding = await generateEmbedding(query)
    return documentChunkRepository.searchSimilar(
      queryEmbedding,
      matchCount
    )
  },

  // RAG応答生成（AI Chat skillと組み合わせて使用）
  async getContextForQuery(query: string, matchCount = 3) {
    const results = await this.search(query, matchCount)
    return results
      .map((r) => r.content)
      .join('\n\n---\n\n')
  },
}
```

---

## Router層

### `server/router/rag.ts`

```typescript
import { z } from 'zod'
import { router } from '~/lib/trpc/trpc'
import { userProcedure, adminProcedure } from '../middleware'
import { ragService } from '../service/rag'

const userRouter = router({
  search: userProcedure
    .input(z.object({
      query: z.string().min(1).max(500),
      limit: z.number().min(1).max(20).default(5),
    }))
    .query(async ({ input }) => {
      return ragService.search(input.query, input.limit)
    }),
})

const adminRouter = router({
  index: adminProcedure
    .input(z.object({
      content: z.string().min(1),
      sourceId: z.string(),
      sourceType: z.string(),
      title: z.string().optional(),
    }))
    .mutation(async ({ input }) => {
      return ragService.indexDocument(
        input.content,
        input.sourceId,
        input.sourceType,
        input.title
      )
    }),
})

export const ragRouter = router({ user: userRouter, admin: adminRouter })
```

---

## フロントエンド - セマンティック検索UI

### `src/components/SemanticSearch.tsx`

```tsx
'use client'

import { useState, useCallback } from 'react'
import { TextInput, Stack, Paper, Text, Group, Badge, Loader } from '@mantine/core'
import { useDebouncedValue } from '@mantine/hooks'
import { IconSearch } from '@tabler/icons-react'
import { clientApi } from '~/lib/trpc/client-api'

export const SemanticSearch = () => {
  const [query, setQuery] = useState('')
  const [debouncedQuery] = useDebouncedValue(query, 500)

  const { data: results, isLoading } = clientApi.rag.user.search.useQuery(
    { query: debouncedQuery, limit: 5 },
    { enabled: debouncedQuery.length > 2 }
  )

  return (
    <Stack>
      <TextInput
        placeholder="検索キーワードを入力..."
        leftSection={<IconSearch size={16} />}
        rightSection={isLoading ? <Loader size="xs" /> : undefined}
        value={query}
        onChange={(e) => setQuery(e.currentTarget.value)}
      />

      {results && results.length > 0 && (
        <Stack gap="xs">
          {results.map((result) => (
            <Paper key={result.chunk_id} p="sm" withBorder>
              <Group justify="space-between" mb="xs">
                <Badge size="xs" variant="light">
                  {result.source_type}
                </Badge>
                <Text size="xs" c="dimmed">
                  類似度: {(result.similarity * 100).toFixed(1)}%
                </Text>
              </Group>
              <Text size="sm" lineClamp={3}>
                {result.content}
              </Text>
            </Paper>
          ))}
        </Stack>
      )}
    </Stack>
  )
}
```

---

## コンテンツ自動インデックス化

### Router層でのインデックストリガー例

```typescript
// server/router/post.ts 内
import { ragService } from '../service/rag'

create: userProcedure
  .input(PostCreateSchema)
  .mutation(async ({ input, ctx: { userId } }) => {
    const post = await postRepository.create({ ...input, authorId: userId })

    // 非同期でインデックス化
    ragService
      .indexDocument(
        `${post.title}\n\n${post.content}`,
        post.id,
        'post',
        post.title
      )
      .catch(console.error)

    return post
  }),
```
