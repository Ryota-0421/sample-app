# Embedding セットアップリファレンス

## 必要なライブラリ

```bash
bun add openai
```

### Supabase pgvector有効化

```sql
-- Supabase SQL Editor で実行
CREATE EXTENSION IF NOT EXISTS vector;
```

---

## 環境変数

### `util/env.ts` に追加

```typescript
export const OPENAI_API_KEY = process.env.OPENAI_API_KEY ?? ''
export const EMBEDDING_MODEL = 'text-embedding-3-small'
export const EMBEDDING_DIMENSIONS = 1536
```

---

## Embeddingクライアント

### `lib/ai/embedding.ts`

```typescript
import OpenAI from 'openai'
import { OPENAI_API_KEY, EMBEDDING_MODEL } from '~/util/env'

const openai = new OpenAI({ apiKey: OPENAI_API_KEY })

export const generateEmbedding = async (text: string): Promise<number[]> => {
  const response = await openai.embeddings.create({
    model: EMBEDDING_MODEL,
    input: text,
  })
  return response.data[0].embedding
}

export const generateEmbeddings = async (texts: string[]): Promise<number[][]> => {
  const response = await openai.embeddings.create({
    model: EMBEDDING_MODEL,
    input: texts,
  })
  return response.data.map((d) => d.embedding)
}
```

---

## チャンク分割ユーティリティ

### `server/lib/chunker.ts`

```typescript
type ChunkOptions = {
  maxChunkSize?: number
  overlap?: number
  separator?: string
}

export const splitIntoChunks = (
  text: string,
  options: ChunkOptions = {}
): string[] => {
  const {
    maxChunkSize = 500,
    overlap = 50,
    separator = '\n\n',
  } = options

  // まず段落で分割
  const paragraphs = text.split(separator).filter((p) => p.trim())

  const chunks: string[] = []
  let currentChunk = ''

  for (const paragraph of paragraphs) {
    if (currentChunk.length + paragraph.length > maxChunkSize && currentChunk) {
      chunks.push(currentChunk.trim())
      // オーバーラップ: 前のチャンクの末尾を次のチャンクの先頭に
      const words = currentChunk.split(' ')
      const overlapText = words.slice(-Math.ceil(overlap / 5)).join(' ')
      currentChunk = overlapText + separator + paragraph
    } else {
      currentChunk += (currentChunk ? separator : '') + paragraph
    }
  }

  if (currentChunk.trim()) {
    chunks.push(currentChunk.trim())
  }

  return chunks
}

// メタデータ付きチャンク
export const createDocumentChunks = (
  content: string,
  metadata: { sourceId: string; sourceType: string; title?: string }
) => {
  const chunks = splitIntoChunks(content)
  return chunks.map((chunk, index) => ({
    content: chunk,
    chunkIndex: index,
    ...metadata,
  }))
}
```

---

## Prismaモデル + SQL

### Prismaモデル（メタデータ管理用）

```prisma
model DocumentChunk {
  id         String   @id @default(cuid())
  content    String
  sourceId   String   // 元ドキュメントのID
  sourceType String   // "post", "document" etc.
  chunkIndex Int
  createdAt  DateTime @default(now())
  updatedAt  DateTime @updatedAt

  @@index([sourceId, sourceType])
}
```

### pgvectorテーブル（SQLで直接作成）

```sql
-- Supabase SQL Editorで実行
-- Prismaがvector型をサポートしないため、SQL直接管理

CREATE TABLE IF NOT EXISTS document_embeddings (
  id TEXT PRIMARY KEY,
  chunk_id TEXT NOT NULL REFERENCES "DocumentChunk"(id) ON DELETE CASCADE,
  embedding vector(1536),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 類似検索用インデックス
CREATE INDEX IF NOT EXISTS document_embeddings_embedding_idx
  ON document_embeddings
  USING ivfflat (embedding vector_cosine_ops)
  WITH (lists = 100);

-- 類似検索関数
CREATE OR REPLACE FUNCTION search_documents(
  query_embedding vector(1536),
  match_count INT DEFAULT 5,
  match_threshold FLOAT DEFAULT 0.7
)
RETURNS TABLE (
  chunk_id TEXT,
  content TEXT,
  source_id TEXT,
  source_type TEXT,
  similarity FLOAT
)
LANGUAGE plpgsql
AS $$
BEGIN
  RETURN QUERY
  SELECT
    dc.id AS chunk_id,
    dc.content,
    dc."sourceId" AS source_id,
    dc."sourceType" AS source_type,
    1 - (de.embedding <=> query_embedding) AS similarity
  FROM document_embeddings de
  JOIN "DocumentChunk" dc ON dc.id = de.chunk_id
  WHERE 1 - (de.embedding <=> query_embedding) > match_threshold
  ORDER BY de.embedding <=> query_embedding
  LIMIT match_count;
END;
$$;
```
