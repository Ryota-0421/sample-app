---
name: dev-feature-csv
description: CSV/Excelのインポート・エクスポート機能を実装します。「CSVエクスポートを実装したい」「Excelインポートを追加したい」「データを一括登録したい」「CSVダウンロード機能がほしい」「一覧をCSV出力したい」といったCSV/Excel機能開発に最適です。
---

# CSV/Excel機能開発スキル

このスキルは、CSV/Excelのインポート・エクスポート機能を、このテンプレートのアーキテクチャに沿って実装します。

## いつ使用するか

- 「CSVエクスポートを実装したい」
- 「Excelファイルをインポートしたい」
- 「一覧データをCSVダウンロードしたい」
- 「データの一括登録を実装したい」
- 「Excel出力を追加したい」

## 事前読み込みファイル

- `prisma/schema.prisma`
- `server/router/index.ts`
- 対象エンティティのRepository

## サブエージェント体制

| フェーズ | 担当 | 役割 |
|---------|------|------|
| 設計 | planner | カラム定義・バリデーション設計 |
| 実装 | implementer | エクスポート/インポートAPI・UI実装 |
| 品質チェック | checker | 型チェック・リンター |

---

## アーキテクチャ

```
[エクスポート]
フロントエンド → tRPC Router → Repository → CSV生成 → ダウンロード

[インポート]
フロントエンド → ファイル選択 → パース → バリデーション → tRPC Router → Repository → DB
```

---

## Reference: 必要なライブラリ

```bash
# CSV操作
bun add papaparse
bun add -d @types/papaparse

# Excel操作（必要な場合）
bun add xlsx
```

---

## Reference: CSV定義

### `server/lib/csv-columns.ts`

```typescript
// CSVカラム定義を型安全に管理
type CsvColumnDef<T> = {
  header: string        // CSVヘッダー名（日本語）
  key: keyof T          // データのキー
  format?: (value: unknown) => string  // 出力フォーマッター
  parse?: (value: string) => unknown   // 入力パーサー
  required?: boolean    // インポート時の必須チェック
}

// 例: ユーザーCSV定義
type UserCsvRow = {
  name: string
  email: string
  role: string
  createdAt: string
}

export const USER_CSV_COLUMNS = [
  { header: '名前', key: 'name', required: true },
  { header: 'メールアドレス', key: 'email', required: true },
  { header: '権限', key: 'role', required: true },
  {
    header: '登録日',
    key: 'createdAt',
    format: (v) => dayjs(v as string).format('YYYY/MM/DD'),
  },
] as const satisfies readonly CsvColumnDef<UserCsvRow>[]
```

---

## Reference: CSVエクスポートユーティリティ

### `server/lib/csv-export.ts`

```typescript
import Papa from 'papaparse'
import type { CsvColumnDef } from './csv-columns'

export const generateCsv = <T extends Record<string, unknown>>(
  data: T[],
  columns: readonly CsvColumnDef<T>[],
): string => {
  const headers = columns.map((col) => col.header)
  const rows = data.map((row) =>
    columns.map((col) => {
      const value = row[col.key]
      return col.format ? col.format(value) : String(value ?? '')
    })
  )

  // BOM付きUTF-8（Excel対応）
  return (
    '\uFEFF' +
    Papa.unparse({
      fields: headers,
      data: rows,
    })
  )
}
```

---

## Reference: CSVインポートユーティリティ

### `server/lib/csv-import.ts`

```typescript
import Papa from 'papaparse'
import type { CsvColumnDef } from './csv-columns'

type ImportResult<T> = {
  valid: T[]
  errors: { row: number; message: string }[]
}

export const parseCsv = <T extends Record<string, unknown>>(
  csvString: string,
  columns: readonly CsvColumnDef<T>[],
): ImportResult<T> => {
  const { data: rawRows, errors: parseErrors } = Papa.parse<string[]>(csvString, {
    skipEmptyLines: true,
  })

  if (parseErrors.length > 0) {
    return {
      valid: [],
      errors: parseErrors.map((e) => ({ row: e.row, message: e.message })),
    }
  }

  // Skip header row
  const dataRows = rawRows.slice(1)
  const valid: T[] = []
  const errors: { row: number; message: string }[] = []

  for (let i = 0; i < dataRows.length; i++) {
    const row = dataRows[i]
    const rowNum = i + 2 // 1-indexed + header

    // Required check
    const missingCols = columns.filter(
      (col, idx) => col.required && (!row[idx] || row[idx].trim() === '')
    )
    if (missingCols.length > 0) {
      errors.push({
        row: rowNum,
        message: `必須項目が空です: ${missingCols.map((c) => c.header).join(', ')}`,
      })
      continue
    }

    // Parse row
    const parsed = {} as Record<string, unknown>
    for (let j = 0; j < columns.length; j++) {
      const col = columns[j]
      const value = row[j]?.trim() ?? ''
      parsed[col.key as string] = col.parse ? col.parse(value) : value
    }
    valid.push(parsed as T)
  }

  return { valid, errors }
}
```

---

## Reference: Schema層

### `schema/csv.ts`

```typescript
import { z } from 'zod'

export const CsvExportSchema = z.object({
  entityType: z.string(), // "user", "post" etc.
  filters: z.record(z.string()).optional(),
})

export const CsvImportSchema = z.object({
  entityType: z.string(),
  csvData: z.string().min(1), // base64 encoded
})

export type CsvExportInput = z.infer<typeof CsvExportSchema>
export type CsvImportInput = z.infer<typeof CsvImportSchema>
```

---

## Reference: Router層

### `server/router/csv.ts`

```typescript
import { router } from '~/lib/trpc/trpc'
import { adminProcedure } from '../middleware'
import { CsvExportSchema, CsvImportSchema } from '~/schema/csv'
import { generateCsv } from '../lib/csv-export'
import { parseCsv } from '../lib/csv-import'
import { USER_CSV_COLUMNS } from '../lib/csv-columns'
import { userRepository } from '../repository/user'

const adminRouter = router({
  export: adminProcedure
    .input(CsvExportSchema)
    .mutation(async ({ input }) => {
      switch (input.entityType) {
        case 'user': {
          const users = await userRepository.findMany()
          const csv = generateCsv(users, USER_CSV_COLUMNS)
          return { csv, fileName: `users_${Date.now()}.csv` }
        }
        default:
          throw new Error(`Unknown entity type: ${input.entityType}`)
      }
    }),

  import: adminProcedure
    .input(CsvImportSchema)
    .mutation(async ({ input }) => {
      const csvString = Buffer.from(input.csvData, 'base64').toString('utf-8')

      switch (input.entityType) {
        case 'user': {
          const { valid, errors } = parseCsv(csvString, USER_CSV_COLUMNS)
          if (errors.length > 0) {
            return { success: false, imported: 0, errors }
          }
          // Bulk create
          const count = await userRepository.createMany(valid)
          return { success: true, imported: count, errors: [] }
        }
        default:
          throw new Error(`Unknown entity type: ${input.entityType}`)
      }
    }),
})

export const csvRouter = router({ admin: adminRouter })
```

---

## Reference: フロントエンド - エクスポートボタン

### `src/components/CsvExportButton.tsx`

```tsx
'use client'

import { useCallback, useState } from 'react'
import { Button } from '@mantine/core'
import { notifications } from '@mantine/notifications'
import { IconDownload } from '@tabler/icons-react'
import { clientApi } from '~/lib/trpc/client-api'

type CsvExportButtonProps = {
  entityType: string
  label?: string
}

export const CsvExportButton = ({
  entityType,
  label = 'CSVエクスポート',
}: CsvExportButtonProps) => {
  const [isLoading, setIsLoading] = useState(false)
  const exportMutation = clientApi.csv.admin.export.useMutation()

  const handleExport = useCallback(async () => {
    setIsLoading(true)
    try {
      const { csv, fileName } = await exportMutation.mutateAsync({ entityType })

      // Download
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = fileName
      a.click()
      URL.revokeObjectURL(url)

      notifications.show({ message: 'エクスポートしました' })
    } catch {
      notifications.show({ message: 'エクスポートに失敗しました', color: 'red' })
    } finally {
      setIsLoading(false)
    }
  }, [exportMutation, entityType])

  return (
    <Button
      onClick={handleExport}
      loading={isLoading}
      leftSection={<IconDownload size={16} />}
      variant="outline"
    >
      {label}
    </Button>
  )
}
```

---

## Reference: フロントエンド - インポートコンポーネント

### `src/components/CsvImportModal.tsx`

```tsx
'use client'

import { useState, useCallback } from 'react'
import { Modal, Button, Group, Text, Stack, Alert, Table } from '@mantine/core'
import { Dropzone } from '@mantine/dropzone'
import { notifications } from '@mantine/notifications'
import { IconUpload, IconAlertCircle } from '@tabler/icons-react'
import { clientApi } from '~/lib/trpc/client-api'

type CsvImportModalProps = {
  opened: boolean
  onClose: () => void
  entityType: string
  onSuccess?: () => void
}

export const CsvImportModal = ({
  opened,
  onClose,
  entityType,
  onSuccess,
}: CsvImportModalProps) => {
  const [file, setFile] = useState<File | undefined>()
  const [isLoading, setIsLoading] = useState(false)
  const [errors, setErrors] = useState<{ row: number; message: string }[]>([])
  const importMutation = clientApi.csv.admin.import.useMutation()

  const handleImport = useCallback(async () => {
    if (!file) return

    setIsLoading(true)
    setErrors([])

    try {
      const buffer = await file.arrayBuffer()
      const csvData = Buffer.from(buffer).toString('base64')

      const result = await importMutation.mutateAsync({
        entityType,
        csvData,
      })

      if (!result.success) {
        setErrors(result.errors)
        return
      }

      notifications.show({
        message: `${result.imported}件インポートしました`,
      })
      onSuccess?.()
      onClose()
    } catch {
      notifications.show({
        message: 'インポートに失敗しました',
        color: 'red',
      })
    } finally {
      setIsLoading(false)
    }
  }, [file, importMutation, entityType, onSuccess, onClose])

  return (
    <Modal opened={opened} onClose={onClose} title="CSVインポート" size="lg">
      <Stack>
        <Dropzone
          onDrop={(files) => {
            setFile(files[0])
            setErrors([])
          }}
          accept={{ 'text/csv': ['.csv'] }}
          maxFiles={1}
        >
          <Group justify="center" style={{ minHeight: 80 }}>
            <IconUpload size={32} stroke={1.5} />
            <Text size="sm">
              {file ? file.name : 'CSVファイルをドロップ、またはクリックして選択'}
            </Text>
          </Group>
        </Dropzone>

        {errors.length > 0 && (
          <Alert icon={<IconAlertCircle size={16} />} color="red" title="エラー">
            <Table>
              <Table.Thead>
                <Table.Tr>
                  <Table.Th>行</Table.Th>
                  <Table.Th>エラー内容</Table.Th>
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {errors.map((err, i) => (
                  <Table.Tr key={i}>
                    <Table.Td>{err.row}</Table.Td>
                    <Table.Td>{err.message}</Table.Td>
                  </Table.Tr>
                ))}
              </Table.Tbody>
            </Table>
          </Alert>
        )}

        <Group justify="flex-end">
          <Button variant="outline" onClick={onClose}>キャンセル</Button>
          <Button onClick={handleImport} loading={isLoading} disabled={!file}>
            インポート
          </Button>
        </Group>
      </Stack>
    </Modal>
  )
}
```

---

## 実装チェックリスト

- [ ] ライブラリインストール（papaparse、xlsx）
- [ ] CSVカラム定義作成（`server/lib/csv-columns.ts`）
- [ ] エクスポートユーティリティ作成（`server/lib/csv-export.ts`）
- [ ] インポートユーティリティ作成（`server/lib/csv-import.ts`）
- [ ] Schema層実装
- [ ] Router層実装・`index.ts`登録
- [ ] CsvExportButtonコンポーネント作成
- [ ] CsvImportModalコンポーネント作成
- [ ] 型チェック・リンター通過
- [ ] BOM付きUTF-8でExcelで文字化けしないことを確認
- [ ] 大量データ（1000件以上）での動作確認
- [ ] エラーバリデーションの動作確認
