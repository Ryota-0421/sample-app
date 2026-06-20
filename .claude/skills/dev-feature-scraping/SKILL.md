---
name: dev-feature-scraping
description: Playwright + Bun + node-cronを使ったWebスクレイピング・データ収集機能を実装します。独立したBunプロジェクト（scrape/）としてRailwayにDockerデプロイします。「スクレイピングを実装したい」「Webページからデータを取得したい」「定期的にデータを収集したい」「外部サイトの情報を取り込みたい」「クローラーを作りたい」といったスクレイピング機能開発に最適です。
---

# Webスクレイピング機能開発スキル

このスキルは、Playwright + Bun + node-cronを使ったWebスクレイピング機能を、`scrape/`ディレクトリの独立Bunプロジェクトとして実装します。RailwayにDockerでデプロイします。

`scrape/`ディレクトリが存在しない場合は、本スキルのReference通りに全ファイルを再構築してください。

## いつ使用するか

- 「スクレイピングを実装したい」
- 「Webページからデータを取得したい」
- 「外部サイトの情報を取り込みたい」
- 「定期的にデータを収集したい」
- 「クローラーを作りたい」
- 「新しいスクレイピング対象を追加したい」

## 事前読み込みファイル

- `scrape/src/index.ts` - メインエントリーポイント（cronスケジューラー）
- `scrape/src/scraper.ts` - スクレイピングロジック
- `scrape/package.json` - 依存パッケージ
- `scrape/Dockerfile` - Docker設定

## サブエージェント体制

| フェーズ | 担当 | 役割 |
|---------|------|------|
| 設計 | planner | 対象サイト分析・セレクタ戦略設計 |
| 実装 | implementer | スクレイパー実装 |
| 品質チェック | checker | 型チェック・リンター |

---

## アーキテクチャ

### パターンA: 独立cron（デフォルト）

```
scrape/                    # 独立したBunプロジェクト（Next.jsとは別）
├── src/
│   ├── index.ts           # エントリーポイント（node-cronスケジューラー）
│   └── scraper.ts         # スクレイピングロジック（Playwright）
├── .gitignore
├── Dockerfile             # Railway用Docker設定
├── package.json
├── tsconfig.json
└── README.md
```

```
[Railway]
  └─ Docker Container (oven/bun:1)
       └─ node-cron スケジューラー（常駐）
            └─ Playwright (headless Chromium)
                 └─ ページ操作・データ抽出
                      └─ コンソールログ出力 / 外部API連携
```

### パターンB: Vercel Cron → Railway API（推奨）

```
[Vercel Cron] → HTTP POST → [Railway Hono API] → Playwright実行
  スケジュール一元管理           スクレイピング実行
                                    ↓
                              結果をメインDBに保存 or ログ出力
```

メリット:
- スケジュール管理がVercel側に集約（他のCronジョブと統一管理）
- Railway側はAPIサーバー化（リクエスト時のみ実行も可能）
- メインアプリの管理画面から手動トリガーしやすい

### 実行モード

| モード | コマンド | 動作 |
|--------|---------|------|
| 開発 | `bun run dev` | 即座に1回実行して終了 |
| 単発 | `bun run scrape` | scraper.tsを直接実行 |
| 本番 | `bun start` | node-cronでスケジュール実行（常駐） |

---

## セットアップ手順（scrape/が存在しない場合）

```bash
# 1. ディレクトリ作成
mkdir -p scrape/src

# 2. 以下のReferenceセクションの各ファイルを作成
#    - scrape/package.json
#    - scrape/tsconfig.json
#    - scrape/.gitignore
#    - scrape/Dockerfile
#    - scrape/src/index.ts
#    - scrape/src/scraper.ts

# 3. 依存関係インストール
cd scrape
bun install
bun run install:playwright

# 4. 動作確認
bun run dev
```

---

## Reference: package.json

### `scrape/package.json`

```json
{
  "name": "scrape",
  "version": "1.0.0",
  "private": true,
  "type": "module",
  "scripts": {
    "start": "bun src/index.ts",
    "dev": "NODE_ENV=development bun src/index.ts",
    "scrape": "bun src/scraper.ts",
    "install:playwright": "bunx playwright install chromium"
  },
  "dependencies": {
    "node-cron": "^3.0.3",
    "playwright": "^1.51.1"
  },
  "devDependencies": {
    "@types/bun": "^1.2.8",
    "@types/node-cron": "^3.0.11"
  }
}
```

---

## Reference: tsconfig.json

### `scrape/tsconfig.json`

```json
{
  "compilerOptions": {
    "target": "ESNext",
    "module": "ESNext",
    "moduleResolution": "bundler",
    "lib": ["ESNext", "DOM"],
    "types": ["bun-types"],
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "resolveJsonModule": true,
    "isolatedModules": true,
    "allowSyntheticDefaultImports": true,
    "outDir": "./dist",
    "rootDir": "./src"
  },
  "include": ["src/**/*"],
  "exclude": ["node_modules", "dist"]
}
```

---

## Reference: .gitignore

### `scrape/.gitignore`

```
# Dependencies
node_modules/
bun.lockb

# Build output
dist/

# Logs
*.log

# Environment
.env
.env.local

# IDE
.vscode/
.idea/

# OS
.DS_Store
Thumbs.db

# Playwright
test-results/
playwright-report/
playwright/.cache/
```

---

## Reference: Dockerfile

### `scrape/Dockerfile`

```dockerfile
FROM oven/bun:1

WORKDIR /app

# Playwrightの依存関係をインストール
RUN apt-get update && apt-get install -y \
    libnss3 \
    libnspr4 \
    libatk1.0-0 \
    libatk-bridge2.0-0 \
    libcups2 \
    libdrm2 \
    libdbus-1-3 \
    libxkbcommon0 \
    libxcomposite1 \
    libxdamage1 \
    libxfixes3 \
    libxrandr2 \
    libgbm1 \
    libpango-1.0-0 \
    libcairo2 \
    libasound2 \
    libatspi2.0-0 \
    fonts-noto-cjk \
    fonts-noto-color-emoji \
    && rm -rf /var/lib/apt/lists/*

# パッケージファイルをコピー
COPY scrape/package.json scrape/tsconfig.json ./

# 依存関係をインストール
RUN bun install

# Playwrightのブラウザをインストール
RUN bunx playwright install chromium

# ソースコードをコピー
COPY scrape/src ./src

# アプリケーションを起動
CMD ["bun", "src/index.ts"]
```

---

## Reference: エントリーポイント（パターンA: 独立cron）

### `scrape/src/index.ts`

```typescript
import cron from 'node-cron'
import { scrapeGoogleSearch } from './scraper'

// cron形式: 秒 分 時 日 月 曜日
const CRON_EXPRESSION = '0 0 0 * * *' // 毎日0時（JST）
const isDevelopment = process.env.NODE_ENV === 'development'

const runScraping = async () => {
  try {
    await scrapeGoogleSearch()
    console.log('[SUCCESS] Scraping task completed')
  } catch (error) {
    console.error('[ERROR] Scraping task failed:', error)
  }
}

const startScheduler = () => {
  console.log('=================================')
  console.log('Scraping Scheduler Started')
  console.log('Schedule: Every day at 00:00 (JST)')
  console.log('=================================\n')

  cron.schedule(
    CRON_EXPRESSION,
    async () => {
      console.log(
        `\n[${new Date().toISOString()}] Scheduled task triggered`,
      )
      await runScraping()
    },
    {
      scheduled: true,
      timezone: 'Asia/Tokyo',
    },
  )

  console.log('Scheduler is running... Press Ctrl+C to stop.\n')

  // 起動時にも1回実行
  runScraping()
}

// 開発モードでは即座に実行して終了
if (isDevelopment) {
  console.log('[Development Mode] Running scraping immediately...\n')
  runScraping().then(() => {
    console.log('\n[Development Mode] Task completed. Exiting...')
    process.exit(0)
  })
} else {
  // 本番モードではスケジューラー起動（常駐）
  startScheduler()
}
```

### cron式チートシート

```
* * * * * *
| | | | | └─ 曜日 (0-7: 日曜日=0または7)
| | | | └─── 月 (1-12)
| | | └───── 日 (1-31)
| | └─────── 時 (0-23)
| └───────── 分 (0-59)
└─────────── 秒 (0-59)

毎日0時:      0 0 0 * * *
6時間ごと:    0 0 */6 * * *
平日9時30分:  0 30 9 * * 1-5
```

---

## Reference: スクレイピングロジック（Playwright）

### `scrape/src/scraper.ts`

```typescript
import { chromium } from 'playwright'

type SearchResult = {
  title: string
  url: string
}

export const scrapeGoogleSearch = async (
  query = 'ねこの生態',
): Promise<SearchResult[]> => {
  console.log(`[${new Date().toISOString()}] Starting scrape...`)
  console.log(`Search query: "${query}"`)

  const browser = await chromium.launch({
    headless: true,
  })

  try {
    const context = await browser.newContext()
    const page = await context.newPage()

    // Yahoo検索ページに移動
    await page.goto(
      `https://search.yahoo.co.jp/search?p=${encodeURIComponent(query)}`,
      {
        waitUntil: 'domcontentloaded',
      },
    )

    // ページが完全に読み込まれるまで少し待機
    await page.waitForTimeout(2000)

    // 検索結果のタイトルを取得（最大10件）
    const results = await page.evaluate(() => {
      type SearchResult = {
        title: string
        url: string
      }

      const searchResults: SearchResult[] = []

      // Yahoo検索の検索結果セレクタ（複数試す）
      const selectors = [
        'div.sw-CardBase',
        'div.Algorithm',
        'div#contents div.sw-Card',
        'ol.sw-CardList li',
      ]

      let usedSelector = ''
      for (const selector of selectors) {
        const resultItems = document.querySelectorAll(selector)

        if (resultItems.length > 0) {
          usedSelector = selector

          for (const item of Array.from(resultItems)) {
            if (searchResults.length >= 10) break

            // タイトルとリンクを取得（Yahooは最初のaタグがメインリンク）
            const linkElement =
              item.querySelector('a') as HTMLAnchorElement
            const titleElement =
              item.querySelector('h3') as HTMLElement

            const title = titleElement?.innerText?.trim()
            const url = linkElement?.href

            // Yahoo内部リンクや広告を除外
            if (
              title &&
              url &&
              url.startsWith('http') &&
              !url.includes('yahoo.co.jp')
            ) {
              searchResults.push({ title, url })
            }
          }

          if (searchResults.length > 0) break
        }
      }

      return { results: searchResults, selector: usedSelector }
    })

    console.log(
      `Found ${results.results.length} results using selector: "${results.selector}"`,
    )

    // 結果をログ出力
    console.log('\n=== Search Results ===')
    for (const [index, result] of results.results.entries()) {
      console.log(`\n[${index + 1}] ${result.title}`)
      console.log(`    URL: ${result.url}`)
    }
    console.log('\n======================\n')

    await context.close()

    return results.results
  } catch (error) {
    console.error('Scraping error:', error)
    throw error
  } finally {
    await browser.close()
  }
}

// 単独実行用
if (import.meta.main) {
  scrapeGoogleSearch()
    .then(() => {
      console.log('Scraping completed successfully')
      process.exit(0)
    })
    .catch((error) => {
      console.error('Scraping failed:', error)
      process.exit(1)
    })
}
```

---

## Reference: README.md

### `scrape/README.md`

````markdown
# Google Search Scraper

Railway上でPlaywrightを使ってGoogle検索結果をスクレイピングするBunプロジェクトです。

## 機能

- 毎日0時（JST）に自動実行
- Google検索結果のタイトル10件を取得
- コンソールにログ出力

## ローカル開発

### セットアップ

```bash
cd scrape
bun install
bun run install:playwright
```

### 実行方法

```bash
# 開発モード（即座に実行）
bun run dev
# スクレイピング単発実行
bun run scrape
# 本番モード（cronスケジュール起動）
bun start
```

### Dockerで実行

本番環境と同じDocker環境でローカル実行することもできます：

```bash
# ビルド
cd scrape
docker build -t scraper .
# 実行
# 開発モード（即座に実行して終了）
docker run --rm -e NODE_ENV=development scraper
# 本番モード（cronスケジューラー起動）
docker run --rm scraper
# ログ確認
docker logs -f scraper
# 停止
docker stop scraper
docker rm scraper
```

## Railwayへのデプロイ

### 自動デプロイ（推奨）
以下の手順だけでデプロイできます：

1. [Railway](https://railway.app/)にログイン
2. **New Project** > **Deploy from GitHub repo** > このリポジトリを選択
3. **Settings** で BuilderをDockerfileに設定
4. **Dockerfile Path** を `/scrape/Dockerfile` に設定して手動デプロイ
5. **Environment Variables** 設定
6. NetworkでDomain生成

### 環境変数（オプション）

**Variables** タブで設定:

- `NODE_ENV`: `production`（デフォルト）
- `TZ`: `Asia/Tokyo`（タイムゾーン）

## ファイル構成

```
scrape/
├── src/
│   ├── index.ts       # メインエントリーポイント（cronスケジューラー）
│   └── scraper.ts     # スクレイピングロジック
├── Dockerfile         # コンテナ設定
├── railway.toml       # Railway設定
├── package.json       # パッケージ管理
├── tsconfig.json      # TypeScript設定
└── .gitignore         # Git除外設定
```

## スケジュール設定

`src/index.ts`のcron設定を変更することで実行スケジュールを調整できます：

```typescript
// 毎日0時に実行
cron.schedule('0 0 0 * * *', async () => {
  await runScraping()
}, {
  timezone: 'Asia/Tokyo'
})
```

### cron形式

```
* * * * * *
| | | | | |
| | | | | └─ 曜日 (0-7: 日曜日=0または7)
| | | | └─── 月 (1-12)
| | | └───── 日 (1-31)
| | └─────── 時 (0-23)
| └───────── 分 (0-59)
└─────────── 秒 (0-59)
```

例：
- `0 0 0 * * *` - 毎日0時
- `0 0 */6 * * *` - 6時間ごと
- `0 30 9 * * 1-5` - 平日9時30分

## トラブルシューティング

### Playwrightが動作しない
Dockerfileで必要な依存関係がインストールされていることを確認してください。

### タイムゾーンが正しくない
Railway の環境変数で `TZ=Asia/Tokyo` を設定してください。

### ログを確認したい
Railwayのダッシュボードから "View Logs" でコンソール出力を確認できます。
````

---

## Reference: エントリーポイント（パターンB: Vercel Cron連携 APIサーバー）

パターンBでは、Railway側をHono APIサーバー化し、Vercel Cronからトリガーします。

### 追加ライブラリ

```bash
cd scrape
bun add hono
```

### `scrape/package.json`（パターンB用）

```json
{
  "name": "scrape",
  "version": "1.0.0",
  "private": true,
  "type": "module",
  "scripts": {
    "start": "bun src/server.ts",
    "dev": "NODE_ENV=development bun src/index.ts",
    "scrape": "bun src/scraper.ts",
    "install:playwright": "bunx playwright install chromium"
  },
  "dependencies": {
    "hono": "^4.0.0",
    "node-cron": "^3.0.3",
    "playwright": "^1.51.1"
  },
  "devDependencies": {
    "@types/bun": "^1.2.8",
    "@types/node-cron": "^3.0.11"
  }
}
```

### `scrape/src/server.ts`（パターンB用）

```typescript
import { Hono } from 'hono'
import { bearerAuth } from 'hono/bearer-auth'
import { scrapeGoogleSearch } from './scraper'

const app = new Hono()
const SCRAPE_SECRET = process.env.SCRAPE_SECRET ?? ''
const PORT = Number(process.env.PORT ?? '3001')

// Health check
app.get('/health', (c) => c.json({ status: 'ok' }))

// スクレイピング実行エンドポイント（認証付き）
app.post(
  '/api/scrape',
  bearerAuth({ token: SCRAPE_SECRET }),
  async (c) => {
    const body = await c.req.json().catch(() => ({}))
    const query = (body as Record<string, unknown>).query as
      | string
      | undefined

    console.log(
      `[${new Date().toISOString()}] API triggered scraping`,
    )

    try {
      const results = await scrapeGoogleSearch(query)
      return c.json({
        success: true,
        count: results.length,
        results,
        scrapedAt: new Date().toISOString(),
      })
    } catch (error) {
      console.error('Scraping failed:', error)
      return c.json(
        {
          success: false,
          error: (error as Error).message,
        },
        500,
      )
    }
  },
)

console.log(`Scrape API server running on port ${PORT}`)
export default {
  port: PORT,
  fetch: app.fetch,
}
```

### メインアプリ側: Vercel Cron Route Handler

#### `src/app/api/cron/scrape/route.ts`

```typescript
import { NextRequest, NextResponse } from 'next/server'
import { verifyCronAuth } from '~/server/lib/cron-auth'

export const runtime = 'nodejs'
export const maxDuration = 300

const SCRAPE_API_URL =
  process.env.SCRAPE_API_URL ?? 'https://scraper.railway.app'
const SCRAPE_SECRET = process.env.SCRAPE_SECRET ?? ''

export async function GET(req: NextRequest) {
  const authError = verifyCronAuth(req)
  if (authError) return authError

  try {
    const response = await fetch(`${SCRAPE_API_URL}/api/scrape`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${SCRAPE_SECRET}`,
      },
      body: JSON.stringify({ query: 'ねこの生態' }),
    })

    const result = await response.json()

    if (!response.ok) {
      return NextResponse.json(
        { error: result.error },
        { status: 500 },
      )
    }

    return NextResponse.json({ success: true, ...result })
  } catch (error) {
    return NextResponse.json(
      { error: (error as Error).message },
      { status: 500 },
    )
  }
}
```

#### `vercel.json` に追加

```json
{
  "crons": [
    {
      "path": "/api/cron/scrape",
      "schedule": "0 0 * * *"
    }
  ]
}
```

#### メインアプリ側の環境変数

```
SCRAPE_API_URL=https://your-scraper.railway.app
SCRAPE_SECRET=your-shared-secret
```

#### Railway側の環境変数

```
SCRAPE_SECRET=your-shared-secret
PORT=3001
TZ=Asia/Tokyo
```

---

## Reference: 新しいスクレイピング対象の追加パターン

新しいスクレイピング対象を追加する場合は、`scrape/src/scrapers/`に新しいスクレイパーファイルを作成します。

### `scrape/src/scrapers/news-scraper.ts`（例）

```typescript
import { chromium } from 'playwright'

type NewsArticle = {
  title: string
  url: string
  summary: string
  publishedAt: string
}

export const scrapeNews = async (): Promise<NewsArticle[]> => {
  console.log(
    `[${new Date().toISOString()}] Starting news scrape...`,
  )

  const browser = await chromium.launch({ headless: true })

  try {
    const context = await browser.newContext()
    const page = await context.newPage()

    await page.goto('https://example.com/news', {
      waitUntil: 'domcontentloaded',
    })

    await page.waitForTimeout(2000)

    const articles = await page.evaluate(() => {
      type NewsArticle = {
        title: string
        url: string
        summary: string
        publishedAt: string
      }

      const results: NewsArticle[] = []

      document
        .querySelectorAll('.article-item')
        .forEach((el) => {
          const title =
            el.querySelector('.title')?.textContent?.trim() ?? ''
          const url =
            (el.querySelector('a') as HTMLAnchorElement)?.href ?? ''
          const summary =
            el.querySelector('.summary')?.textContent?.trim() ?? ''
          const publishedAt =
            el.querySelector('.date')?.textContent?.trim() ?? ''

          if (title && url) {
            results.push({ title, url, summary, publishedAt })
          }
        })

      return results
    })

    console.log(`Found ${articles.length} articles`)
    for (const [i, article] of articles.entries()) {
      console.log(`[${i + 1}] ${article.title}`)
    }

    await context.close()
    return articles
  } catch (error) {
    console.error('News scraping error:', error)
    throw error
  } finally {
    await browser.close()
  }
}

if (import.meta.main) {
  scrapeNews()
    .then(() => process.exit(0))
    .catch(() => process.exit(1))
}
```

### `scrape/src/index.ts` への追加例

```typescript
import cron from 'node-cron'
import { scrapeGoogleSearch } from './scraper'
import { scrapeNews } from './scrapers/news-scraper'

const runScraping = async () => {
  try {
    await scrapeGoogleSearch()
    await scrapeNews()
    console.log('[SUCCESS] All scraping tasks completed')
  } catch (error) {
    console.error('[ERROR] Scraping task failed:', error)
  }
}

// ... rest of the scheduler code
```

---

## Reference: メインアプリとの連携（オプション）

スクレイピング結果をメインのNext.jsアプリのDBに保存したい場合：

### 方法1: メインアプリのAPIを呼び出す

```typescript
// scrape/src/lib/api-client.ts
const API_BASE_URL =
  process.env.API_BASE_URL ?? 'https://your-app.vercel.app'
const API_SECRET = process.env.API_SECRET ?? ''

export const sendToApi = async (
  endpoint: string,
  data: unknown,
) => {
  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${API_SECRET}`,
    },
    body: JSON.stringify(data),
  })

  if (!response.ok) {
    throw new Error(`API error: ${response.status}`)
  }

  return response.json()
}
```

### 方法2: 共通DBに直接接続

```typescript
// scrape/src/lib/db.ts
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()
export { prisma }
```

この場合、`scrape/package.json`に`@prisma/client`を追加し、`.env`にメインアプリと同じ`DATABASE_URL`を設定します。

---

## Reference: 環境変数

### Railway Variables

| 変数 | 説明 | デフォルト |
|------|------|-----------|
| `NODE_ENV` | 実行モード | `production` |
| `TZ` | タイムゾーン | `Asia/Tokyo` |
| `PORT` | APIサーバーポート（パターンB） | `3001` |
| `SCRAPE_SECRET` | API認証キー（パターンB） | - |
| `API_BASE_URL` | メインアプリURL（連携時） | - |
| `API_SECRET` | メインアプリAPI認証キー（連携時） | - |
| `DATABASE_URL` | DB接続（直接連携時） | - |

---

## ローカル開発

```bash
# セットアップ
cd scrape
bun install
bun run install:playwright

# 開発モード（即座に実行）
bun run dev

# スクレイピング単発実行
bun run scrape

# 本番モード（cronスケジュール起動）
bun start
```

### Dockerでローカル実行

```bash
cd scrape
docker build -t scraper .

# 開発モード
docker run --rm -e NODE_ENV=development scraper

# 本番モード
docker run --rm scraper
```

---

## Railwayデプロイ

1. [Railway](https://railway.app/)にログイン
2. **New Project** > **Deploy from GitHub repo** > リポジトリ選択
3. **Settings** で BuilderをDockerfileに設定
4. **Dockerfile Path** を `/scrape/Dockerfile` に設定して手動デプロイ
5. **Environment Variables** 設定（`TZ=Asia/Tokyo`等）
6. NetworkでDomain生成

---

## 注意事項

### 法的・倫理的配慮
- **robots.txt** を必ず確認し、クロール禁止ページにはアクセスしない
- **利用規約** を確認し、スクレイピングが許可されているか確認
- 対象サイトに過負荷をかけないよう**適切な待機時間**を設定
- **User-Agent** を適切に設定
- **個人情報** のスクレイピングには特に注意（プライバシー法令の遵守）

### 技術的注意点
- Playwright は headless Chromium を使用（Docker内で動作）
- `waitForTimeout` でページ読み込み完了を待機
- `page.evaluate` 内はブラウザコンテキスト（Node.js APIは使えない）
- セレクタはサイト構造変更で壊れる可能性がある（複数セレクタをフォールバック）
- Railway のスリープ設定に注意（常駐プロセスが必要）

---

## 実装チェックリスト

### 新規構築（scrape/が存在しない場合）
- [ ] `scrape/` ディレクトリ作成
- [ ] `scrape/package.json` 作成
- [ ] `scrape/tsconfig.json` 作成
- [ ] `scrape/.gitignore` 作成
- [ ] `scrape/Dockerfile` 作成
- [ ] `scrape/README.md` 作成
- [ ] `scrape/src/index.ts` 作成
- [ ] `scrape/src/scraper.ts` 作成
- [ ] `bun install` 実行
- [ ] `bun run install:playwright` 実行

### スクレイピング対象追加
- [ ] robots.txt・利用規約の確認
- [ ] `scrape/src/scraper.ts` にスクレイピングロジック実装（or新ファイル作成）
- [ ] `scrape/src/index.ts` にcronスケジュール設定
- [ ] ローカル開発モードでの動作確認（`bun run dev`）
- [ ] Dockerでの動作確認
- [ ] Railway環境変数設定
- [ ] Railwayデプロイ・ログ確認

### パターンB（Vercel Cron連携）追加
- [ ] `scrape/`に`hono`追加（`bun add hono`）
- [ ] `scrape/src/server.ts` 作成
- [ ] `scrape/package.json` のstartスクリプトを`server.ts`に変更
- [ ] メインアプリに`src/app/api/cron/scrape/route.ts` 作成
- [ ] `vercel.json` にCronスケジュール追加
- [ ] 共通の`SCRAPE_SECRET`を両環境に設定
- [ ] メインアプリとのデータ連携（必要な場合）
