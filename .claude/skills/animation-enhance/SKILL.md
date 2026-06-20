---
name: animation-enhance
description: 現在のデザインにナチュラルなアニメーションを追加します。やりすぎず、手抜きを感じさせないMotion(framer-motion)ベースの上品なアニメーション実装を行います。「アニメーションをつけたい」「動きを追加したい」「UIにモーションを入れたい」といったアニメーション実装に最適です。
---

# アニメーション実装スキル

現在のUIにナチュラルで上品なアニメーションを追加します。
Motion (framer-motion) を使用し、「やりすぎない」「でも手抜きに見えない」絶妙なバランスのアニメーションを実装します。

**必ず「分析→レポート提案→ユーザー承認→実装」の順で進行してください。**

## いつ使用するか

- 「アニメーションをつけたい」
- 「動きを追加したい」
- 「UIにモーションを入れたい」
- 「画面遷移をスムーズにしたい」
- 「ページに動きがほしい」

## ライブラリ

**Motion (framer-motion)**: `bun add motion`

## 事前読み込みファイル

実行前に以下を確認してください：
- `src/app/` のディレクトリ構造と既存ページ
- `src/components/` 共通コンポーネント
- `package.json` で `motion` がインストール済みか確認
- `.claude/rules/3-react.md` React のルール
- `git status` の現在の状態

---

## 実行フロー（必ずこの順序で進行）

```
Step 1: 分析
  └→ 全ページの構造・操作要素を調査

Step 2: レポート提案
  └→ docs/plan/animation-plan-YYYYMMDD.md に提案書を作成
  └→ ユーザーに提示

Step 3: ユーザー承認
  └→ 承認を得るまで実装に進まない

Step 4: セットアップ
  └→ motion インストール
  └→ 共通アニメーションコンポーネント作成

Step 5: 実装
  └→ 承認されたレポートに基づいて各ページに適用

Step 6: 品質チェック
  └→ 型チェック・リンター・視覚確認
```

---

## Step 1: 分析

### 1-1. 全ページの構造調査

Explore エージェントを使い、以下を調査：

- 各ページファイルがサーバーコンポーネント(SC)かクライアントコンポーネント(CC)か
- 使用している Mantine コンポーネント
- ボタン、カード、リスト、テーブル、フォームなどの操作要素
- 既存のアニメーション/トランジション

### 1-2. アニメーション適用箇所の分類

各ページについて以下のカテゴリで分類：

| カテゴリ | 適用箇所例 | 優先度 |
|---------|-----------|--------|
| 操作リアクション | ボタンタップ、いいね/お気に入り、送信成功 | **最高** |
| ページ表示 | ヒーローセクション、メインコンテンツ | 高 |
| リスト表示 | カード一覧、テーブル行 | 高 |
| 状態切替 | タブ切替、フィルター変更、リスト追加/削除 | 高 |
| インタラクション | ボタンホバー、カードホバー | 中 |
| 状態変化 | ローディング→表示 | 中 |
| ナビゲーション | ドロワー開閉、モーダル表示 | 低（Mantine内蔵あり） |

---

## Step 2: レポート提案

### 2-1. 提案レポートの作成

`docs/plan/animation-plan-YYYYMMDD.md` に以下の形式で作成：

```markdown
# アニメーション実装計画

## 概要
対象ページ数、使用ライブラリ、設計方針

## 作成するアニメーションコンポーネント一覧
| コンポーネント名 | 用途 | 使用箇所 |
|---|---|---|

## ページ別適用計画

### [ページ名]
- **ファイル**: `src/app/xxx/page.tsx`
- **種別**: SC / CC
- **適用するアニメーション**:
  - [ ] FadeIn: ヒーローセクション
  - [ ] TapReaction: CTAボタン
  - [ ] ScrollReveal: 特徴カード
- **変更内容の概要**: （具体的に何をラップするか）

### ...（全ページ分）

## 適用しないページ・理由
- [ページ名]: [理由]

## 注意事項
- 既存機能への影響
- パフォーマンス懸念
```

### 2-2. ユーザーへの提示

レポートを作成したら、ユーザーに以下を確認：
- 提案内容に問題がないか
- 追加/除外したいページはあるか
- アニメーションの方向性（もっと控えめ/もっと派手）

**ユーザーの承認を得るまで Step 4 に進まないこと。**

---

## Step 3: ユーザー承認

AskUserQuestion ツールで承認を確認：
- 「この提案で実装を進めてよいですか？」
- 修正要望があれば Step 2 に戻ってレポートを更新

---

## Step 4: セットアップ

### 4-1. motion パッケージのインストール

```bash
bun add motion
```

### 4-2. 共通アニメーションコンポーネントの作成

`src/components/animation/` に以下のコンポーネントを作成：

**表示系（5種）:**

| ファイル | コンポーネント | 用途 |
|---------|-------------|------|
| `FadeIn.tsx` | `FadeIn` | フェードイン（方向指定可能） |
| `StaggerContainer.tsx` | `StaggerContainer`, `StaggerItem` | リスト順次表示 |
| `ScaleOnHover.tsx` | `ScaleOnHover` | ホバー時の微細な拡大 |
| `ScrollReveal.tsx` | `ScrollReveal` | スクロール時の出現 |
| `CountUp.tsx` | `CountUp` | 数値カウントアップ |

**操作リアクション系（6種）:**

| ファイル | コンポーネント | 用途 |
|---------|-------------|------|
| `TapReaction.tsx` | `TapReaction` | ボタン/カードの押し込みリアクション |
| `SuccessPop.tsx` | `SuccessPop`, `SuccessCheck` | 操作成功時のポップ＋チェックマーク |
| `ToggleReaction.tsx` | `ToggleReaction` | いいね/お気に入り/ブックマークのトグル |
| `SlideSwitch.tsx` | `SlideSwitch` | タブ/フィルター切替のスライド遷移 |
| `AnimatedBadge.tsx` | `AnimatedBadge` | 通知バッジの出現 |
| `ListItemAction.tsx` | `AnimatedList`, `AnimatedListItem` | リスト項目の追加/削除 |

**index.ts**: 一括エクスポート

各コンポーネントの実装コードは `references/components.md` を参照。

---

## Step 5: 実装

### 5-1. 承認されたレポートに基づいて実装

レポートの各ページのチェックリストに従い、implementer サブエージェントで実装。

**実装の基本ルール:**
- 既存のJSXを変更せず、アニメーションコンポーネントでラップする
- サーバーコンポーネント（page.tsx）は直接変更しない。クライアントコンポーネント側にアニメーションを適用
- `'use client'` のないファイルには直接 motion を使わない

### 5-2. 適用パターン

#### A. 表示系アニメーション

**ヒーローセクション:**
```tsx
<FadeIn>
  <Title>タイトル</Title>
</FadeIn>
<FadeIn delay={0.15}>
  <Text>サブテキスト</Text>
</FadeIn>
<FadeIn delay={0.3}>
  <Group>
    <Button>CTA</Button>
  </Group>
</FadeIn>
```

**カード一覧:**
```tsx
<StaggerContainer>
  {cards.map((card) => (
    <StaggerItem key={card.id}>
      <ScaleOnHover>
        <Card>{/* ... */}</Card>
      </ScaleOnHover>
    </StaggerItem>
  ))}
</StaggerContainer>
```

**スクロールで見える特徴セクション:**
```tsx
<SimpleGrid cols={3}>
  {features.map((feature, i) => (
    <ScrollReveal key={feature.title} delay={i * 0.1}>
      <Card>{/* ... */}</Card>
    </ScrollReveal>
  ))}
</SimpleGrid>
```

#### B. ユーザー操作リアクション（重要）

**ボタンクリック時の押し込みリアクション:**
```tsx
<TapReaction>
  <Button onClick={handleSubmit}>送信</Button>
</TapReaction>
```

**いいね/お気に入りトグル:**
```tsx
<ToggleReaction isActive={isLiked} onToggle={() => setIsLiked(!isLiked)}>
  <IconHeart size={24} fill={isLiked ? 'var(--mantine-color-red-6)' : 'none'} />
</ToggleReaction>
```

**操作成功時のフィードバック:**
```tsx
<SuccessCheck show={showSuccess} />
<SuccessPop isActive={showSuccess}>
  <Badge color="green">保存完了</Badge>
</SuccessPop>
```

**タブ/フィルター切替:**
```tsx
<SlideSwitch switchKey={activeTab}>
  {activeTab === 'all' && <AllPosts />}
</SlideSwitch>
```

**リスト項目の追加/削除:**
```tsx
<AnimatedList>
  {items.map((item) => (
    <AnimatedListItem key={item.id} layoutId={`item-${item.id}`}>
      <Card>{/* ... */}</Card>
    </AnimatedListItem>
  ))}
</AnimatedList>
```

#### C. 操作リアクション適用の優先度ガイド

| 操作 | コンポーネント | 優先度 |
|------|-------------|--------|
| ボタンクリック | `TapReaction` | **最高** |
| いいね/お気に入り | `ToggleReaction` | **最高** |
| フォーム送信成功 | `SuccessPop` / `SuccessCheck` | **高** |
| タブ/フィルター切替 | `SlideSwitch` | **高** |
| リスト追加/削除 | `AnimatedList` | **高** |
| 通知バッジ | `AnimatedBadge` | **中** |
| カードホバー | `ScaleOnHover` | **中** |

---

## Step 6: 品質チェック

- `bun run typecheck` で型チェック
- `bun run lint:check` でリントチェック
- Chrome DevTools MCP でスクリーンショット撮影して視覚的に確認

---

## アニメーション設計原則

### ナチュラルなアニメーションのルール

1. **デュレーション**: 200ms~600ms（500msが基本）
   - 画面外からの移動: 400-600ms
   - ホバー・タップ: 150-250ms
   - フェードイン: 300-500ms

2. **イージング**: `[0.25, 0.1, 0.25, 1]`（cubic-bezier）
   - スプリング: `{ type: 'spring', stiffness: 300, damping: 20 }`
   - バウンスは使わない

3. **移動距離**: 16px~30px

4. **スタッガー間隔**: 60ms~100ms

5. **スケール変化**: 1.01~1.03（1.05以上は「やりすぎ」）

### やりすぎNGリスト

- 回転アニメーション（rotate）
- バウンス（bounce）
- 3Dフリップ
- パーティクルエフェクト
- 複雑なSVGモーフィング
- 同時に3つ以上の要素が動く
- 1秒以上のアニメーション
- ループアニメーション（ローディング以外）
- テキストの1文字ずつ表示

### 使ってOKリスト

**表示系:**
- フェードイン（opacity: 0 → 1）
- スライドアップ（y: 20px → 0）
- スタッガー（順次表示）
- スケールホバー（1.0 → 1.02）
- スクロールリビール
- 数値カウントアップ
- レイアウトアニメーション（`layout` prop）
- 条件付き表示/非表示（AnimatePresence）

**操作リアクション系（特に重要）:**
- タップ押し込み（scale: 1 → 0.96 → 1）
- いいね/お気に入りポップ（scale: 1 → 1.3 → 1）
- 成功チェックマーク表示（scale: 0 → 1 + pathLength描画）
- タブ/フィルター切替スライド（x遷移 + opacity）
- リスト項目の追加/削除（layout animation + opacity）
- 通知バッジ出現（spring scale: 0 → 1）

## パフォーマンス注意事項

1. **`will-change` の乱用を避ける**: Motion が自動管理
2. **リスト項目が50件以上**: スタッガーアニメーションを無効化
3. **モバイルでの `prefers-reduced-motion`**: 自動対応（Motion内蔵）
4. **SSR対応**: コンポーネントに `'use client'` を必ず付与
5. **不要な再レンダリング**: `motion.div` の props を安定させる

## 注意事項

- **Mantine UIのTransitionと競合しないこと**: Mantine内蔵のDrawer/Modal遷移はそのまま使う
- **既存の機能を壊さないこと**: アニメーションはラップするだけで既存JSXを変更しない
- **アクセシビリティ**: `prefers-reduced-motion` に自動対応（Motion内蔵）
- **any型禁止**: Motion の型を正しく使用
- **`'use client'` 必須**: アニメーションコンポーネントは全てクライアントコンポーネント

---

## 実装チェックリスト

- [ ] `motion` パッケージがインストール済み
- [ ] `src/components/animation/` にコンポーネントを配置
- [ ] 各コンポーネントに `'use client'` を記述
- [ ] 型エラーなし（`bun run typecheck`）
- [ ] リントエラーなし（`bun run lint:check`）
- [ ] アニメーションのデュレーションが200ms~600ms
- [ ] スケール変化が1.01~1.03の範囲
- [ ] スクリーンショットで視覚的に確認済み
- [ ] モバイルで確認済み
- [ ] `prefers-reduced-motion` で無効化されること
