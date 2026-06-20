# Core Business Logic

コアビジネスロジック層は、アプリケーションの中核となるビジネスルールや計算処理を実装する層です。

ビジネスルールを純粋関数として実装することで、テスタブルで再利用可能なコードを実現します。

## 設計方針

### Core層の特徴

- **ピュアな関数**: 副作用のない純粋な関数として実装
- **フレームワーク非依存**: 特定のフレームワークやライブラリに依存しない
- **テスタブル**: 単体テストが容易
- **再利用可能**: フロントエンド・バックエンド問わず利用可能

### Core層の責務

コアロジックが担当する処理：
- スコア計算や評価アルゴリズム
- ビジネスルールの判定
- データの変換・整形
- バリデーションルール（ビジネス観点）
- 状態遷移の判定

### Core層で行わないこと

- データベースアクセス
- 外部APIの呼び出し
- ファイルI/O
- セッション管理
- 認証・認可処理
- UI処理
など

汎用的なビジネスロジック（アプリケーションロジック）は
- router（バリデーション、認可、I/O）
- service（処理の集約、共通化、外部APIやライブラリ呼び出し）
- repository（ユニーク制約、外部キー制約、トランザクションなどデータ整合性）
に書きましょう。

## 使用場所
Core層のロジックは以下の場所から呼び出されます：
- Service層
- Router層
- フロントエンド

## 実装例

### author.ts - 著者関連のコアロジック

```typescript
// 著者スコアの計算（純粋関数）
export const calculateAuthorScore = (stats: AuthorStats): number => {
  let score = 0
  
  // ビジネスルールに基づくスコア計算
  score += stats.postCount * 10
  score += stats.publishedPostCount * 15
  score += stats.totalViews * 0.1
  score += stats.totalLikes * 5
  
  return Math.round(score)
}

// レベル判定（純粋関数）
export const getAuthorLevel = (score: number): LevelInfo => {
  const levels = [
    { min: 0, level: 1, title: '初心者' },
    { min: 100, level: 2, title: '投稿者' },
    // ...
  ]
  
  // ビジネスルールに基づくレベル判定
  return determineLevel(score, levels)
}
```

## ディレクトリ構成

```
server/core/
  ├── author.ts       # 著者関連のコアロジック（サンプル）
  ├── author.spec.ts  # 著者ロジックのテスト（サンプル）
  └── README.md       # このファイル
```

## コアロジックの種類

### 1. 計算ロジック
- スコア計算
- 統計値の算出
- 成長率の計算

### 2. 判定ロジック
- レベル判定
- バッジ獲得条件
- 権限チェック

### 3. 変換ロジック
- データフォーマット変換
- 単位変換
- 集約データの生成

### 4. ソート・フィルタリング
- ランキング生成
- 条件に基づくフィルタリング
- 優先度付け

## テスト方針

### ユニットテストの重要性

Core層は純粋関数で構成されるため、ユニットテストが容易です：

```typescript
describe('calculateAuthorScore', () => {
  it('新規著者のスコアを正しく計算する', () => {
    const stats = createMockStats({ postCount: 0 })
    expect(calculateAuthorScore(stats)).toBe(0)
  })
  
  it('境界値のテスト', () => {
    // エッジケースのテスト
  })
})
```

### テストカバレッジ

Core層は以下の観点でテストを作成：
- 正常系の動作確認
- 境界値テスト
- 異常系のハンドリング
- ビジネスルールの検証

## 新規コアロジック作成時のチェックリスト

- [ ] 純粋関数として実装されている
- [ ] 外部依存がない（DB、API、ファイル等）
- [ ] 入力と出力の型が明確に定義されている
- [ ] ビジネスルールがコード内でドキュメント化されている
- [ ] ユニットテストが作成されている
- [ ] エッジケースが考慮されている

## 命名規則

### 関数名
- **計算系**: `calculate〜` (例: `calculateAuthorScore`)
- **判定系**: `is〜`, `has〜`, `can〜` (例: `canPublishPost`)
- **取得系**: `get〜` (例: `getAuthorLevel`)
- **変換系**: `convert〜`, `format〜` (例: `formatDate`)
- **ソート系**: `sort〜` (例: `sortAuthorRanking`)
