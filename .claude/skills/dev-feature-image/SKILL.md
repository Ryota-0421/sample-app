---
name: dev-feature-image
description: Supabase Storageを使った画像アップロード・表示・リサイズ機能を実装します。「画像アップロードを実装したい」「画像機能を追加したい」「Supabase Storageの使い方は？」「画像プレビューを実装したい」「アバター画像を設定したい」といった画像機能開発に最適です。
---

# 画像機能開発スキル

このスキルは、Supabase Storageを使った画像アップロード・表示・リサイズ機能を、このテンプレートのアーキテクチャに沿って実装します。

## いつ使用するか

- 「画像アップロードを実装したい」
- 「プロフィール画像を設定したい」
- 「画像プレビュー機能を追加したい」
- 「Supabase Storageの使い方は？」
- 「サムネイル生成を実装したい」
- 「ファイルアップロード機能を追加したい」

## 事前読み込みファイル

- `prisma/schema.prisma`
- `lib/supabase/server.ts`
- `lib/supabase/client.ts`
- `server/router/index.ts`

## サブエージェント体制

| フェーズ | 担当 | 役割 |
|---------|------|------|
| 設計 | planner | ストレージ構成・バケット設計 |
| 実装 | implementer | アップロードAPI・UIコンポーネント |
| 品質チェック | checker | 型チェック・リンター |

---

## アーキテクチャ

```
[フロントエンド] → [tRPC Router] → [Supabase Storage]
     ↓                  ↓
  プレビュー表示    署名付きURL生成 / メタデータDB保存
```

### ストレージ構成

```
Supabase Storage
├── avatars/          # プロフィール画像（公開）
│   └── {userId}.webp
├── uploads/          # 汎用アップロード（認証必要）
│   └── {userId}/{uuid}.webp
└── public/           # 公開画像
    └── {category}/{filename}.webp
```

---

## Reference: 必要なライブラリ

```bash
# 画像リサイズ（サーバーサイド）
bun add sharp

# 型定義
bun add -d @types/sharp
```

---

## Reference: Supabase Storage ヘルパー

### `lib/supabase/storage.ts`

```typescript
import { createClient } from './server'

const BUCKET_NAME = 'uploads'
const MAX_FILE_SIZE = 5 * 1024 * 1024 // 5MB
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const

type UploadOptions = {
  bucket?: string
  path: string
  file: File | Buffer
  contentType?: string
}

export const storageHelper = {
  async upload({ bucket = BUCKET_NAME, path, file, contentType }: UploadOptions) {
    const supabase = await createClient()
    const { data, error } = await supabase.storage
      .from(bucket)
      .upload(path, file, {
        contentType,
        upsert: true,
      })
    if (error) throw new Error(`Upload failed: ${error.message}`)
    return data
  },

  async getPublicUrl(bucket: string, path: string) {
    const supabase = await createClient()
    const { data } = supabase.storage.from(bucket).getPublicUrl(path)
    return data.publicUrl
  },

  async getSignedUrl(bucket: string, path: string, expiresIn = 3600) {
    const supabase = await createClient()
    const { data, error } = await supabase.storage
      .from(bucket)
      .createSignedUrl(path, expiresIn)
    if (error) throw new Error(`SignedUrl failed: ${error.message}`)
    return data.signedUrl
  },

  async delete(bucket: string, paths: string[]) {
    const supabase = await createClient()
    const { error } = await supabase.storage.from(bucket).remove(paths)
    if (error) throw new Error(`Delete failed: ${error.message}`)
  },

  validateFile(file: File) {
    if (file.size > MAX_FILE_SIZE) {
      throw new Error('ファイルサイズは5MB以下にしてください')
    }
    if (!ALLOWED_TYPES.includes(file.type as (typeof ALLOWED_TYPES)[number])) {
      throw new Error('JPEG、PNG、WebP形式のみアップロードできます')
    }
  },
}
```

---

## Reference: 画像リサイズユーティリティ

### `server/lib/image.ts`

```typescript
import sharp from 'sharp'

type ResizeOptions = {
  width?: number
  height?: number
  quality?: number
  format?: 'webp' | 'jpeg' | 'png'
}

export const resizeImage = async (
  input: Buffer,
  options: ResizeOptions = {}
) => {
  const { width = 800, height, quality = 80, format = 'webp' } = options

  return sharp(input)
    .resize(width, height, { fit: 'inside', withoutEnlargement: true })
    .toFormat(format, { quality })
    .toBuffer()
}

export const createThumbnail = async (input: Buffer, size = 200) => {
  return sharp(input)
    .resize(size, size, { fit: 'cover' })
    .toFormat('webp', { quality: 70 })
    .toBuffer()
}
```

---

## Reference: Schema層

### `schema/image.ts`

```typescript
import { z } from 'zod'

export const ImageUploadSchema = z.object({
  fileName: z.string().min(1),
  contentType: z.string().refine(
    (v) => ['image/jpeg', 'image/png', 'image/webp'].includes(v),
    'JPEG、PNG、WebP形式のみ対応'
  ),
  // base64エンコードされた画像データ
  data: z.string().min(1),
})

export const ImageDeleteSchema = z.object({
  path: z.string().min(1),
})

export type ImageUploadInput = z.infer<typeof ImageUploadSchema>
```

---

## Reference: Repository層

### `server/repository/image.ts`

```typescript
import type { Prisma } from '@prisma/client'
import { prisma } from '~/prisma/prismaClient'
import type { PrismaTransactionClient } from '../lib/transaction'

export const imageRepository = {
  async create(
    data: Prisma.ImageCreateInput,
    tx: PrismaTransactionClient = prisma
  ) {
    return tx.image.create({ data })
  },

  async findByEntityId(
    entityId: string,
    entityType: string,
    tx: PrismaTransactionClient = prisma
  ) {
    return tx.image.findMany({
      where: { entityId, entityType },
      orderBy: { createdAt: 'desc' },
    })
  },

  async delete(id: string, tx: PrismaTransactionClient = prisma) {
    return tx.image.delete({ where: { id } })
  },
}
```

---

## Reference: Router層

### `server/router/image.ts`

```typescript
import { router } from '~/lib/trpc/trpc'
import { userProcedure } from '../middleware'
import { ImageUploadSchema, ImageDeleteSchema } from '~/schema/image'
import { imageRepository } from '../repository/image'
import { storageHelper } from '~/lib/supabase/storage'
import { resizeImage, createThumbnail } from '../lib/image'
import { v4 as uuid } from 'uuid'

const userRouter = router({
  upload: userProcedure
    .input(ImageUploadSchema)
    .mutation(async ({ input, ctx: { userId } }) => {
      const buffer = Buffer.from(input.data, 'base64')

      // Resize
      const resized = await resizeImage(buffer)
      const thumbnail = await createThumbnail(buffer)

      const id = uuid()
      const basePath = `${userId}/${id}`

      // Upload original + thumbnail
      await Promise.all([
        storageHelper.upload({
          path: `${basePath}.webp`,
          file: resized,
          contentType: 'image/webp',
        }),
        storageHelper.upload({
          path: `${basePath}_thumb.webp`,
          file: thumbnail,
          contentType: 'image/webp',
        }),
      ])

      const url = await storageHelper.getPublicUrl('uploads', `${basePath}.webp`)
      const thumbnailUrl = await storageHelper.getPublicUrl('uploads', `${basePath}_thumb.webp`)

      return imageRepository.create({
        id,
        url,
        thumbnailUrl,
        fileName: input.fileName,
        contentType: 'image/webp',
        userId,
      })
    }),

  delete: userProcedure
    .input(ImageDeleteSchema)
    .mutation(async ({ input }) => {
      await storageHelper.delete('uploads', [input.path, `${input.path}_thumb`])
      return imageRepository.delete(input.path)
    }),
})

export const imageRouter = router({ user: userRouter })
```

---

## Reference: フロントエンド - 画像アップロードコンポーネント

### `src/components/ImageUploader.tsx`

```tsx
'use client'

import { useState, useCallback } from 'react'
import { Dropzone, IMAGE_MIME_TYPE } from '@mantine/dropzone'
import { Image, Group, Text, Stack, ActionIcon } from '@mantine/core'
import { notifications } from '@mantine/notifications'
import { IconUpload, IconX, IconPhoto } from '@tabler/icons-react'
import { clientApi } from '~/lib/trpc/client-api'

type ImageUploaderProps = {
  onUploadComplete?: (url: string) => void
  maxSize?: number // bytes
  previewUrl?: string
}

export const ImageUploader = ({
  onUploadComplete,
  maxSize = 5 * 1024 * 1024,
  previewUrl,
}: ImageUploaderProps) => {
  const [preview, setPreview] = useState<string | undefined>(previewUrl)
  const [isUploading, setIsUploading] = useState(false)
  const uploadMutation = clientApi.image.user.upload.useMutation()

  const handleDrop = useCallback(
    async (files: File[]) => {
      const file = files[0]
      if (!file) return

      // Preview
      const reader = new FileReader()
      reader.onload = () => setPreview(reader.result as string)
      reader.readAsDataURL(file)

      // Upload
      setIsUploading(true)
      try {
        const buffer = await file.arrayBuffer()
        const base64 = Buffer.from(buffer).toString('base64')
        const result = await uploadMutation.mutateAsync({
          fileName: file.name,
          contentType: file.type,
          data: base64,
        })
        onUploadComplete?.(result.url)
        notifications.show({ message: 'アップロードしました' })
      } catch {
        notifications.show({ message: 'アップロードに失敗しました', color: 'red' })
        setPreview(previewUrl)
      } finally {
        setIsUploading(false)
      }
    },
    [uploadMutation, onUploadComplete, previewUrl]
  )

  return (
    <Stack>
      {preview ? (
        <Group>
          <Image src={preview} alt="プレビュー" w={200} h={200} fit="cover" radius="md" />
          <ActionIcon variant="subtle" color="red" onClick={() => setPreview(undefined)}>
            <IconX size={16} />
          </ActionIcon>
        </Group>
      ) : (
        <Dropzone
          onDrop={handleDrop}
          maxSize={maxSize}
          accept={IMAGE_MIME_TYPE}
          loading={isUploading}
        >
          <Group justify="center" gap="xl" style={{ minHeight: 120, pointerEvents: 'none' }}>
            <Dropzone.Accept>
              <IconUpload size={40} stroke={1.5} />
            </Dropzone.Accept>
            <Dropzone.Reject>
              <IconX size={40} stroke={1.5} />
            </Dropzone.Reject>
            <Dropzone.Idle>
              <IconPhoto size={40} stroke={1.5} />
            </Dropzone.Idle>
            <div>
              <Text size="sm">画像をドラッグ&ドロップ、またはクリックして選択</Text>
              <Text size="xs" c="dimmed">JPEG、PNG、WebP（最大5MB）</Text>
            </div>
          </Group>
        </Dropzone>
      )}
    </Stack>
  )
}
```

---

## Reference: Prismaモデル例

```prisma
model Image {
  id           String   @id @default(cuid())
  url          String
  thumbnailUrl String?
  fileName     String
  contentType  String
  userId       String
  user         User     @relation(fields: [userId], references: [id])
  entityId     String?  // 関連エンティティのID
  entityType   String?  // 関連エンティティの種類（"post", "user"等）
  createdAt    DateTime @default(now())
  updatedAt    DateTime @updatedAt

  @@index([entityId, entityType])
  @@index([userId])
}
```

---

## Reference: 追加ライブラリ（Mantine Dropzone）

```bash
bun add @mantine/dropzone
```

---

## 実装チェックリスト

- [ ] Supabase Storageバケット作成（Supabaseダッシュボード）
- [ ] バケットのRLS（Row Level Security）ポリシー設定
- [ ] `lib/supabase/storage.ts` ヘルパー作成
- [ ] `server/lib/image.ts` リサイズユーティリティ作成
- [ ] Prisma Imageモデル追加・マイグレーション
- [ ] Schema層実装
- [ ] Repository層実装
- [ ] Router層実装・`index.ts`登録
- [ ] ImageUploaderコンポーネント作成
- [ ] 型チェック・リンター通過
- [ ] アップロード・表示・削除の動作確認
