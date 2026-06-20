---
name: dev-feature-pdf
description: PDF生成・プレビュー機能を実装します。「PDFを生成したい」「帳票を出力したい」「レポートをPDF化したい」「請求書PDFを作りたい」「PDF出力機能を追加したい」といったPDF機能開発に最適です。
---

# PDF生成機能開発スキル

このスキルは、ReactベースのPDF生成・プレビュー機能を、このテンプレートのアーキテクチャに沿って実装します。

## いつ使用するか

- 「PDFを生成したい」
- 「帳票を出力したい」
- 「レポートをPDF化したい」
- 「請求書PDFを作りたい」
- 「PDF出力機能を追加したい」

## サブエージェント体制

| フェーズ | 担当 | 役割 |
|---------|------|------|
| 設計 | planner | PDFレイアウト・データ設計 |
| 実装 | implementer | テンプレート・API・ダウンロードUI |
| 品質チェック | checker | 型チェック・リンター |

---

## アーキテクチャ

### 方式選択

| 方式 | ライブラリ | 用途 | 推奨度 |
|------|-----------|------|--------|
| React PDF | `@react-pdf/renderer` | Reactコンポーネントでレイアウト | **推奨** |
| Puppeteer | `puppeteer` | HTML→PDF変換 | 複雑レイアウト向け |
| jsPDF | `jspdf` | 軽量、クライアントサイド生成 | 簡易向け |

---

## Reference: 必要なライブラリ

```bash
# React PDF（推奨）
bun add @react-pdf/renderer

# フォント（日本語対応）
# Noto Sans JP をpublicディレクトリに配置
```

---

## Reference: フォント設定

### `server/lib/pdf-fonts.ts`

```typescript
import { Font } from '@react-pdf/renderer'

// サーバーサイドでフォント登録
Font.register({
  family: 'NotoSansJP',
  fonts: [
    {
      src: 'https://cdn.jsdelivr.net/npm/@fontsource/noto-sans-jp@5.0.1/files/noto-sans-jp-japanese-400-normal.woff',
      fontWeight: 400,
    },
    {
      src: 'https://cdn.jsdelivr.net/npm/@fontsource/noto-sans-jp@5.0.1/files/noto-sans-jp-japanese-700-normal.woff',
      fontWeight: 700,
    },
  ],
})
```

---

## Reference: PDFテンプレート

### `server/pdf/templates/InvoicePdf.tsx`

```tsx
import {
  Document, Page, View, Text, StyleSheet,
} from '@react-pdf/renderer'
import dayjs from 'dayjs'
import '~/server/lib/pdf-fonts'

const styles = StyleSheet.create({
  page: {
    padding: 40,
    fontFamily: 'NotoSansJP',
    fontSize: 10,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 30,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  table: {
    marginTop: 20,
  },
  tableRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
    paddingVertical: 6,
  },
  tableHeader: {
    flexDirection: 'row',
    borderBottomWidth: 2,
    borderBottomColor: '#333',
    paddingBottom: 6,
    fontWeight: 'bold',
  },
  col1: { width: '40%' },
  col2: { width: '15%', textAlign: 'right' },
  col3: { width: '20%', textAlign: 'right' },
  col4: { width: '25%', textAlign: 'right' },
  totalRow: {
    flexDirection: 'row',
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 2,
    borderTopColor: '#333',
  },
  totalLabel: { width: '75%', textAlign: 'right', fontWeight: 'bold', fontSize: 12 },
  totalValue: { width: '25%', textAlign: 'right', fontWeight: 'bold', fontSize: 12 },
  footer: {
    position: 'absolute',
    bottom: 40,
    left: 40,
    right: 40,
    textAlign: 'center',
    fontSize: 8,
    color: '#999',
  },
})

type InvoiceItem = {
  name: string
  quantity: number
  unitPrice: number
  amount: number
}

type InvoiceData = {
  invoiceNumber: string
  date: string
  dueDate: string
  companyName: string
  customerName: string
  items: InvoiceItem[]
  totalAmount: number
  taxAmount: number
  grandTotal: number
}

export const InvoicePdf = ({ data }: { data: InvoiceData }) => (
  <Document>
    <Page size="A4" style={styles.page}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>請求書</Text>
          <Text>請求番号: {data.invoiceNumber}</Text>
          <Text>発行日: {dayjs(data.date).format('YYYY年MM月DD日')}</Text>
          <Text>支払期限: {dayjs(data.dueDate).format('YYYY年MM月DD日')}</Text>
        </View>
        <View>
          <Text style={{ fontWeight: 'bold' }}>{data.companyName}</Text>
        </View>
      </View>

      {/* Customer */}
      <View style={{ marginBottom: 20 }}>
        <Text style={{ fontSize: 14, fontWeight: 'bold' }}>
          {data.customerName} 御中
        </Text>
      </View>

      {/* Table Header */}
      <View style={styles.tableHeader}>
        <Text style={styles.col1}>品目</Text>
        <Text style={styles.col2}>数量</Text>
        <Text style={styles.col3}>単価</Text>
        <Text style={styles.col4}>金額</Text>
      </View>

      {/* Table Body */}
      {data.items.map((item, i) => (
        <View key={i} style={styles.tableRow}>
          <Text style={styles.col1}>{item.name}</Text>
          <Text style={styles.col2}>{item.quantity}</Text>
          <Text style={styles.col3}>¥{item.unitPrice.toLocaleString()}</Text>
          <Text style={styles.col4}>¥{item.amount.toLocaleString()}</Text>
        </View>
      ))}

      {/* Total */}
      <View style={styles.totalRow}>
        <Text style={styles.totalLabel}>小計:</Text>
        <Text style={styles.totalValue}>¥{data.totalAmount.toLocaleString()}</Text>
      </View>
      <View style={{ flexDirection: 'row', marginTop: 4 }}>
        <Text style={styles.totalLabel}>消費税:</Text>
        <Text style={styles.totalValue}>¥{data.taxAmount.toLocaleString()}</Text>
      </View>
      <View style={{ flexDirection: 'row', marginTop: 4 }}>
        <Text style={{ ...styles.totalLabel, fontSize: 14 }}>合計:</Text>
        <Text style={{ ...styles.totalValue, fontSize: 14 }}>
          ¥{data.grandTotal.toLocaleString()}
        </Text>
      </View>

      {/* Footer */}
      <Text style={styles.footer}>
        このPDFは自動生成されました
      </Text>
    </Page>
  </Document>
)
```

---

## Reference: PDF生成 Route Handler

### `src/app/api/pdf/[type]/route.ts`

```typescript
import { renderToBuffer } from '@react-pdf/renderer'
import { createClient } from '~/lib/supabase/server'
import { NextRequest, NextResponse } from 'next/server'
import { InvoicePdf } from '~/server/pdf/templates/InvoicePdf'

export const runtime = 'nodejs'

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ type: string }> }
) {
  // Auth
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { type } = await params
  const { searchParams } = req.nextUrl
  const id = searchParams.get('id')

  switch (type) {
    case 'invoice': {
      if (!id) return NextResponse.json({ error: 'ID required' }, { status: 400 })

      // データ取得（Repositoryから）
      // const invoice = await invoiceRepository.findUnique(id)
      const invoiceData = { /* ... */ } // Repository から取得

      const buffer = await renderToBuffer(
        InvoicePdf({ data: invoiceData })
      )

      return new NextResponse(buffer, {
        headers: {
          'Content-Type': 'application/pdf',
          'Content-Disposition': `attachment; filename="invoice-${id}.pdf"`,
        },
      })
    }
    default:
      return NextResponse.json({ error: 'Unknown type' }, { status: 400 })
  }
}
```

---

## Reference: フロントエンド - PDFダウンロードボタン

### `src/components/PdfDownloadButton.tsx`

```tsx
'use client'

import { useState, useCallback } from 'react'
import { Button } from '@mantine/core'
import { notifications } from '@mantine/notifications'
import { IconFileTypePdf } from '@tabler/icons-react'

type PdfDownloadButtonProps = {
  type: string
  id: string
  label?: string
  fileName?: string
}

export const PdfDownloadButton = ({
  type,
  id,
  label = 'PDF出力',
  fileName,
}: PdfDownloadButtonProps) => {
  const [isLoading, setIsLoading] = useState(false)

  const handleDownload = useCallback(async () => {
    setIsLoading(true)
    try {
      const response = await fetch(`/api/pdf/${type}?id=${id}`)
      if (!response.ok) throw new Error('PDF generation failed')

      const blob = await response.blob()
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = fileName ?? `${type}-${id}.pdf`
      a.click()
      URL.revokeObjectURL(url)
    } catch {
      notifications.show({ message: 'PDF出力に失敗しました', color: 'red' })
    } finally {
      setIsLoading(false)
    }
  }, [type, id, fileName])

  return (
    <Button
      onClick={handleDownload}
      loading={isLoading}
      leftSection={<IconFileTypePdf size={16} />}
      variant="outline"
    >
      {label}
    </Button>
  )
}
```

---

## 実装チェックリスト

- [ ] ライブラリインストール（@react-pdf/renderer）
- [ ] 日本語フォント設定（`server/lib/pdf-fonts.ts`）
- [ ] PDFテンプレート作成（`server/pdf/templates/`）
- [ ] Route Handler作成（`src/app/api/pdf/[type]/route.ts`）
- [ ] PdfDownloadButtonコンポーネント作成
- [ ] 型チェック・リンター通過
- [ ] 日本語表示の確認
- [ ] A4サイズでのレイアウト確認
