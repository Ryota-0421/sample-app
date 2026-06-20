---
name: analyze-claude-usage
description: >-
  Claude Code の利用ログ (~/.claude/projects/*/*.jsonl) を全プロジェクト横断で集計し、ツール使用傾向・スキル/スラッシュコマンドの明示／暗黙起動回数・依頼パターン分類・躓きフィードバックを分析した上で「使うべき skill が使えているか」のアドバイスを Markdown レポート化する。「Claude Code の使い方を分析したい」「自分の使い方を見直したい」「使ってない skill ある？」「使うべき skill 教えて」「利用傾向を出して」「直近 30 日の使い方を可視化」といった自己診断・改善依頼で起動。
---

# Claude Code 利用分析スキル (analyze-claude-usage)

このスキルは、ユーザー（itoufumiya）が Claude Code をどう使っているかを
`~/.claude/projects/<project-slug>/*.jsonl` を全 PJ 横断で集計し、Markdown レポート化する。

主目的は **「使うべきものを使えているか」の自己診断**。

## 4 つの分析軸

1. **ツール使用傾向** — `Bash` / `Read` / `Edit` / `Write` / `Agent` / `Skill` / `TaskCreate` などの組み込みツールの使用回数
2. **スキル/スラッシュコマンドの起動回数**
   - **明示的**: ユーザーが `/foo` と入力したケース（JSONL では `<command-name>/foo</command-name>` でラップされる）
   - **暗黙的**: assistant が `Skill` ツール経由で自動起動したケース（`tool_use.input.skill`）
3. **依頼パターン分類** — 各セッションの最初のユーザー発話を意図分類（実装/調査/レビュー/デバッグ/設計/質問/その他）
4. **躓き・修正フィードバック** — 短文の修正系発話（「違う」「やり直し」「戻して」等）と直前のツール列を抽出

## いつ使用するか

| ユーザー発話例 | 想定モード |
|---|---|
| 「Claude Code の使い方を分析して」「自分の使い方見て」 | フルレポート |
| 「直近 7 日の使い方は？」 | 期間指定 |
| 「使ってない skill ある？」「使うべき skill 教えて」 | アドバイス重視 |
| 「躓きパターンだけ知りたい」 | フィードバック抽出のみ |

## デフォルト挙動

- **集計対象**: 全プロジェクト横断 (`~/.claude/projects/*/`)
- **期間**: 直近 30 日（変更例: `--days 7` / `--days 90`）
- **出力先**: `docs/review/usage/claude-usage-{user}-YYYY-MM-DD.md`
- **生 JSON**: `/tmp/claude-usage-YYYY-MM-DD.json`

## 実行フロー

### Phase 0: 事前確認

- 出力先 `docs/review/usage/` がなければ `mkdir -p` で作成
- **識別子の決定**: aggregate.ts が出力する `identity` (git user.email / user.name / system user / hostname) を使って、レポートの「誰の分析か」セクションと**ファイル名のユーザー識別子**を決める。識別子はメール local-part を kebab-case 化したもの（例: `humiyan02@gmail.com` → `humiyan02`）。git config がなければ system user 名にフォールバック

### Phase 1: データ集計（bun スクリプト）

```bash
DATE=$(date +%Y-%m-%d)
bun run .claude/skills/analyze-claude-usage/scripts/aggregate.ts \
  --days 30 \
  --plan max20 \
  --out /tmp/claude-usage-${DATE}.json
```

**CLI フラグ**:

| フラグ | 既定値 | 説明 |
|---|---|---|
| `--days <N>` | 30 | 集計対象期間（日数） |
| `--plan <pro\|max5\|max20>` | max20 | プラン種別。プラン代を $20/$100/$200 として回収率計算 |
| `--plan-cost <USD>` | 200 | プラン月額の直接指定（`--plan` より優先される側を採用） |
| `--out <path>` | `/tmp/claude-usage-YYYY-MM-DD.json` | 集計 JSON の出力先 |

`aggregate.ts` が出力する JSON 構造:

```jsonc
{
  "generatedAt": "...",
  "days": 30,
  "cwd": "/Users/itoufumiya/if/template_nextjs-reactnative",
  "scannedFiles": 203,
  "summary": {
    "totalSessions": 203,
    "totalUserMessages": 2454,
    "totalProjects": 26,
    "totalToolUses": 14968,
    "totalImplicitSkillCalls": 48,
    "totalExplicitSlashCommands": 44,
    "totalStumbles": 7
  },
  "toolCounts":                   { "Bash": 6072, "Read": 2182, ... },
  "skillCountsImplicit":          { "create-pr": 16, ... },   // Skill tool_use 経由
  "slashCommandCountsExplicit":   { "clear": 16, "loop": 9, ... }, // ユーザー入力 /xxx
  "projects":                     { "<slug>": { cwd, sessions, userMessages, toolUses } },
  "availableSkills":              ["analyze-claude-usage", "animation-enhance", ...],
  "firstUserMessagesSample":      [{ project, sessionId, content, timestamp }],
  "stumblesSample":               [{ project, content, timestamp, precedingTools }]
}
```

### Phase 2: 依頼パターン分類（Agent 委譲）

`firstUserMessagesSample` を `Agent` (subagent_type: `general-purpose`) に渡し、
意図分類カテゴリと件数を返してもらう。

カテゴリ:

- **実装** — 新機能追加、ファイル作成、機能改修
- **調査** — コードベース理解、仕様確認、検索
- **レビュー** — コード/PR レビュー、リファクタ提案
- **デバッグ** — エラー対応、バグ再現
- **設計** — 要件定義、画面/API 設計、アーキテクチャ
- **運用** — デプロイ、PR作成、コミット、依存更新
- **質問** — 使い方、概念質問
- **その他**

Agent への指示テンプレート:

```
以下は Claude Code のセッション開始時のユーザー発話サンプル (JSON) です。
各発話を上記カテゴリ 1 つに分類し、{category: count, examples: [3件まで]}
の形でカウント集計してください。
```

### Phase 3: 躓き・修正フィードバック分析

`stumblesSample` を Agent に渡し、頻出パターンを 3〜5 個に要約。
各パターンに **直前のツール列** を添えて「何のあとに修正されがちか」を可視化する。

例:
- 「`Edit` 連発のあとに「違う」→ 既存パターン調査不足」
- 「`Bash` でコマンド実行後に「戻して」→ destructive 操作の事前確認漏れ」

### Phase 4: スコアリング + カテゴリ別アドバイス（最重要）

aggregate.ts が **7 カテゴリの S〜D 評価 + 総合グレード** を JSON の `scores` フィールドに出力する。
レポートでは **カテゴリごとに「評価 → アドバイス」をワンセット** で並べる。

#### 7 カテゴリの定義

| Key | カテゴリ | 計算式 | しきい値 |
|---|---|---|---|
| `implicitSkillActivation` | 暗黙skill発動 | 暗黙skill発動 (Skillツール経由) / sessions | S≥1.5 / A≥0.7 / B≥0.3 / C≥0.1 / D<0.1 (回/session) |
| `explicitSlashUsage` | 明示slash command起動 | 明示slash (`/skill` 入力) / sessions | S≥1.5 / A≥0.7 / B≥0.3 / C≥0.1 / D<0.1 (回/session) |
| `manualWork` | 手作業密度（逆指標） | (Bash + Edit + Write) / 全ツール ※低いほど良い | S≤50% / A≤60% / B≤70% / C≤85% / D>85% |
| `agentDelegation` | エージェント委譲 | Agent / sessions | S≥5 / A≥2 / B≥0.7 / C≥0.2 / D<0.2 (回/session) |
| `taskHygiene` | タスク管理 | (TaskCreate + TaskUpdate) / sessions | S≥6 / A≥3 / B≥1 / C≥0.3 / D<0.3 (回/session) |
| `stumbleRate` | 躓き率（逆指標） | 修正系発話 / 全発話 ※低いほど良い | S≤0.3% / A≤0.7% / B≤1.5% / C≤3% / D>3% |
| `costEfficiency` | コスト効率（プラン回収率） | API等価コスト / プラン代（期間按分） | S≥10x / A≥5x / B≥2x / C≥1x（損益分岐）/ D<1x |

##### コスト計算の前提（重要）

- **トークン単価**（Q1 2026 標準ティア、≤200K input、USD/1M tokens）
  - Opus 4.x: in $15 / out $75 / cache_read $1.50 / cache_write_5m $18.75 / cache_write_1h $30
  - Sonnet 4.x: in $3 / out $15 / cache_read $0.30 / cache_write_5m $3.75 / cache_write_1h $6
  - Haiku 4.x: in $1 / out $5 / cache_read $0.10 / cache_write_5m $1.25 / cache_write_1h $2
- **プラン代の既定値**: Claude Max 20x = $200/month
  - 期間按分: `$200 × days/30`（30日なら $200、7日なら $46.67）
- **コマンドライン上書き**:
  - `--plan pro` → $20/month / `--plan max5` → $100 / `--plan max20` → $200 (default)
  - `--plan-cost <USD>` で任意の月額指定
- **過小評価の余地**: 1M context (>200K input) ティアの価格差 (×2) は未反映。Opus 多用 + 長コンテキスト時は実コストが本値の最大 +30% 程度上振れる可能性あり

総合グレード = 各 numericScore (S=5, A=4, B=3, C=2, D=1) の平均を
S≥4.5 / A≥3.5 / B≥2.5 / C≥1.5 / D<1.5 で再度グレード化（aggregate.ts の `overallGrade()` 参照）。

#### カテゴリ別アドバイスのテンプレート

各カテゴリのアドバイスは **「現在のグレード → 次のグレードに上がるアクション」** を必ず含める。
グレードごとの定型アドバイスは下表をベースに、**実データから固有名詞（具体的な skill 名・PJ 名）を埋め込む**。

##### 4-1. 暗黙skill発動

「Claude が自然言語の発話から skill を自動起動できているか」の指標。
低い場合は **発話に skill のトリガーキーワードが入っていない** か、
**そもそも該当 skill が無い**ことを示す。

| 現グレード | 具体アクション（次のグレードへ） |
|---|---|
| **S** | 維持。Claude の意図検出が完全に効いている。新規 skill を試して幅を広げる |
| **A** | あと +0.8/session で S。skillCountsImplicit 上位 3 つを「期待通り」として明示、未使用 skill から 1 つを次の対象に |
| **B** | 上位の暗黙発動 skill を確認。**未使用で本PJに直結する skill を 2 つ**、トリガーキーワードと共に提示 |
| **C** | 発話パターン改善: 「コードを書いて」→「dev-page でフォーム実装」のように **domain用語 / skill名** を含める例文を 3 つ提示 |
| **D** | 暗黙発動がほぼ無い → skill が未登録 or 発話が抽象的すぎ。`/architecture-guide` 起動して skill 一覧を確認するルーチンを提案 |

例（実データを埋め込む）:
> 現在 **C (0.23 回/session)**。Claude が自動で skill を引き当てる頻度が低い。本PJで関連skillが存在するのに暗黙発動 0 回だったもの:
> - `dev-page`（画面実装） — 発話に「画面」「フォーム」「ページ作って」を含めると発動しやすい
> - `migration-safety-check` — 「マイグレーション」「schema変更」を含めると発動
> - `check-code` — 「レビュー」「ルール違反」を含めると発動

##### 4-2. 明示slash command起動

「ユーザーが意図的に `/skill` を入力して起動した数」の指標。
高いほど **skill を覚えて主体的に使えている** ことを意味する。

| 現グレード | 具体アクション（次のグレードへ） |
|---|---|
| **S** | 維持。skill 名と用途を覚えて使い分けられている |
| **A** | あと +0.8/session で S。直近で頻発する作業を skill 名で起動できないか確認 |
| **B** | 上位 3 件の明示起動を見て、**普段の手作業の中で skill 化できるルーチン** を 1 つ追加（例: PR 作成は毎回 `/github-pr`） |
| **C** | 明示起動の習慣化が弱い。**本PJで頻出する 3 routine** を `/skill` 起動に統一する提案（例: `/commit-in-japanese`, `/github-pr`, `/migration-safety-check`） |
| **D** | skill 名がそもそも頭に入っていない。`.claude/skills/` の一覧と用途を1ページにまとめた cheat sheet 化を提案 |

例:
> 現在 **C (0.21 回/session)**。本PJで覚えて損のない 3 つ:
> - `/commit-in-japanese` — 「コミットして」を毎回これに置き換え
> - `/github-pr` — PR作成は手打ち禁止、必ずこれ経由
> - `/migration-safety-check` — schema変更時に必須

##### 4-3. 手作業密度（最も重要なシグナル）

| 現グレード | 具体アクション |
|---|---|
| **S** | 維持。Agent / Skill へのオフロードが上手い |
| **A** | あと −7pt で S。下表の「手作業代用パターン」のうち最頻 1 件を skill 化 |
| **B〜D** | 下表で **未起動 skill とのギャップが最大のパターン** を最大 3 件指摘、置き換え案を提示 |

**手作業代用パターン検出表**（Bash / Edit / Write の使用パターンと未使用 skill の組み合わせから検出）:

| 兆候パターン | 置き換え推奨 skill | 検出シグナル |
|---|---|---|
| `Edit` 多用 + `dev-page` 未起動 | `dev-page` | Edit > 1000 かつ skillCountsImplicit.dev-page == 0 |
| `Bash(prisma migrate)` + `migration-safety-check` 未起動 | `migration-safety-check` | Bash で `prisma migrate` 含む（コマンド本文の調査は別途） |
| `Bash(gh pr create)` + `github-pr` 未起動 | `github-pr` | `github-pr` 起動 == 0 かつ explicit `create-pr` 含む |
| `Bash(bun outdated/audit)` + `deps-update` 未起動 | `deps-update` | `deps-update` 起動 == 0 |
| `Bash(vercel logs)` `Bash(sentry issue)` + `incident-triage` 未起動 | `incident-triage` | 障害対応中ぽい発話 + 起動なし |
| 大量 `Edit` 直後に checker (Agent) 未呼び出し | checker サブエージェント | Edit セッション後 Agent 呼び出しなし |
| 設計書を書かずに `Edit` 開始 | `planner` サブエージェント / `design-screen-spec` | 最初の発話が「実装して」系なのに planner 経由なし |

##### 4-4. エージェント委譲

| 現グレード | 具体アクション |
|---|---|
| **S** | 維持。`.claude/rules/agent-workflow.md` の方針通り |
| **A** | あと +2/session で S。planner/implementer/checker の3点セットを使うフローを定型化 |
| **B** | `checker` / `code-reviewer` だけでも実装後に毎回呼ぶ運用に |
| **C/D** | プロジェクト規約違反の可能性大。`agent-workflow.md` の再読を案内 |

##### 4-5. タスク管理

| 現グレード | 具体アクション |
|---|---|
| **S** | 維持 |
| **A** | あと +3/session で S |
| **B〜D** | 3 ステップ以上のタスクで TaskCreate 必須化。中断対策として明示 |

##### 4-6. 躓き率（逆指標）

| 現グレード | 具体アクション |
|---|---|
| **S** | 維持 |
| **A〜B** | `stumblesSample` を Phase 3 で要約した頻出パターンを再確認 |
| **C/D** | 「修正系発話が出る直前のツール列」を分析。多くが `Edit` 連発の後ならば、**実装前に planner を挟むルーチン**を提案 |

##### 4-7. コスト効率（プラン回収率）

`summary.totalEstimatedUsd` と `paybackRatio` を必ず明示する（実数: $X.XX / Yx）。
モデル別内訳 (`modelUsage`) も Top 3 を表で出す。

| 現グレード | 具体アクション |
|---|---|
| **S (≥10x)** | プランは元を取れているどころか圧倒的に得。維持。**ただし無駄遣いの兆候**があれば指摘（例: 同一クエリの Bash 再実行が多い、深いコンテキストでの一行修正多発） |
| **A (5〜10x)** | 健全。維持 |
| **B (2〜5x)** | 元は取れているが余裕あり。`/loop` での自動化や、より大きなタスクに使う余地あり |
| **C (1〜2x)** | ぎりぎり。Opus を Sonnet に切り替えるべきタスクがないか、軽量タスクで Haiku を使えないかを助言 |
| **D (<1x)** | プランがペイしていない。下位プラン (`--plan max5` / `--plan pro`) への変更を検討、または **使う頻度を上げる** ような業務統合（Notion/Slack 連携、定期 routine 化）を助言 |

**コスト最適化アドバイス（Bプラン以下のとき）**:

- **Sonnet で十分なタスクの Opus 使用** — 単純な Bash・調査・要約は Sonnet で十分。Opus は設計・複雑実装・長文 thinking で使うべき
- **キャッシュ Read 比率** — 全 input のうち cache_read 比率が低い (<70%) と非効率。連続セッションで `/clear` を多用していないか確認
- **同一セッションの長尺化** — 1セッションで $5 超は、本来分けるべき作業が混ざっている可能性

#### 4-8. 期待通り使えているもの

上位 3 skill / Agent / コマンドを「期待通り使えているもの」として列挙し、
**強化アイデア**（高度な使い方・組み合わせ）を 1 つ添える。

#### 4-9. 今週やるべき 3 つのアクション

最終アウトプット。**スコアが C 以下** のカテゴリと **手作業代用パターン**から、
影響度の高い順に 3 つだけ抜粋。形式:

```
1. 【高】<カテゴリ名 X → Y へ> <具体的なアクション 1 行>
   例: 次に schema.prisma を触ったら必ず `/migration-safety-check` を叩く
2. 【中】...
3. 【低】...
```

数字（現在値 → 目標値）を必ず含める。

---

### Phase 5: Markdown レポート出力

出力先: `docs/review/usage/claude-usage-{user}-YYYY-MM-DD.md`

レポート構造はカテゴリ単位で **「現状の数字 → グレード → アドバイス」** を縦に並べる。
冒頭サマリーで全体像を見せ、本編は 6 カテゴリ × (評価ブロック + アドバイスブロック)。

```markdown
# Claude Code 利用分析レポート — YYYY-MM-DD

> **対象ユーザー**: {identity.gitUserName} <{identity.gitUserEmail}>
> **マシン**: {identity.systemUser}@{identity.hostname}
> **集計起点 cwd**: {cwd}
> 生成: {generatedAt} / 期間: 直近 N 日 / PJ 横断 ({totalProjects} PJ) / セッション {totalSessions} 件 / 発話 {totalUserMessages} 件 / ツール呼び出し {totalToolUses} 件

> 📌 **注意**: 集計対象は `~/.claude/projects/*/*.jsonl` 全 PJ なので、複数の git アカウントで作業している場合もこのマシン (`{identity.hostname}`) 上のすべての Claude Code 利用が含まれる。ファイル名・冒頭の識別子は **このレポートが置かれた PJ の git config** に従う。

## 総合グレード: {overall.grade} ({overall.averageNumeric}/5.00)

| カテゴリ | 現在値 | グレード |
|---|---:|:---:|
| 暗黙skill発動 | 0.23 回/session | **C** |
| 明示slash command起動 | 0.21 回/session | **C** |
| 手作業密度（逆指標） | 57.92% | **A** |
| エージェント委譲 | 6.21 回/session | **S** |
| タスク管理 | 7.08 回/session | **S** |
| 躓き率（逆指標） | 0.28% | **S** |
| コスト効率（プラン回収率） | 90.11x | **S** |

### 💰 コストサマリー

- API 等価コスト: **${totalEstimatedUsd}** (期間: 直近 {days} 日)
- プラン: **{planName}** (期間按分 ${planCostUsdForWindow})
- 回収率: **{paybackRatio}x** （1.0 で損益分岐）
- 総リクエスト: {totalRequests} / 総出力トークン: {totalOutputTokens}
- モデル別内訳 (Top 3):

| Model | リクエスト | $ | input | output | cache_read |
|---|---:|---:|---:|---:|---:|
| claude-opus-4-7 | ... | ... | ... | ... | ... |

---

## 1. 暗黙skill発動 — {grade}

**現状**: {value} 回/session（暗黙skill起動 {implicit} 回 / {sessions} セッション）
**しきい値**: S≥1.5 / A≥0.7 / B≥0.3 / C≥0.1 / D<0.1

### 評価
- Top 5 暗黙発動 skill: `create-pr` 16, `skill-review` 4, ...
- 本PJで関連skillが存在するのに 0 回だったもの: `dev-page` `migration-safety-check` `check-code` ...
- 利用可能 skill {availableSkillsCount} 個中、過去 {days} 日に暗黙発動したのは **{distinctImplicitCount} 個**

### 🎯 アドバイス（{grade} → {nextGrade} へ）

- 数値目標: **{value} → {nextThreshold} 回/session**
- 発話に **trigger キーワード** を含める（例: 「画面」「フォーム」→ `dev-page`、「マイグレーション」→ `migration-safety-check`）
- 本PJ直結で未発動の skill (Top 3):
  1. `{skill}` — 推奨 trigger「...」
  2. `{skill}` — ...
  3. `{skill}` — ...

---

## 2. 明示slash command起動 — {grade}

**現状**: {value} 回/session（明示起動 {explicit} 回 / {sessions} セッション）
**しきい値**: S≥1.5 / A≥0.7 / B≥0.3 / C≥0.1 / D<0.1

### 評価
- Top 5 明示 slash: `/clear` 16, `/loop` 9, ...
- ルーチン化候補（**手作業で何度もやっているもの**）: PR作成、コミット、schema変更チェック ...

### 🎯 アドバイス（{grade} → {nextGrade} へ）

- 数値目標: **{value} → {nextThreshold} 回/session**
- 今日から **`/skill` を必ず叩く** ルーチン 3 つを指定:
  1. PR 作成は `/github-pr` 強制
  2. schema 変更前に `/migration-safety-check` 強制
  3. コミットは `/commit-in-japanese` 強制

## 3. 手作業密度 — {grade}
（評価ブロックに「手作業代用パターン検出表」を必ず含める）

## 4. エージェント委譲 — {grade}

## 5. タスク管理 — {grade}

## 6. 躓き率 — {grade}
（評価ブロックに Phase 3 で要約した頻出パターン Top 3 + 直前ツール列を含める）

## 7. コスト効率（プラン回収率） — {grade}

**現状**: ${totalEstimatedUsd} (API 等価) ÷ ${planCostUsdForWindow} (プラン期間按分) = **{paybackRatio}x**
**プラン**: {planName}

### 評価
- モデル別 USD 内訳・cache_read 比率・1セッション平均コストを含める
- Opus / Sonnet / Haiku の使用比率

### 🎯 アドバイス
- グレードに応じた「上のグレードへ」または「無駄遣いシグナル」を 4-7 から引用

---

## 8. 期待通り使えているもの（強み）

- `{topSkill}` × {count} 回 — 強化アイデア: 「...」
- `{topAgent}` × {count} 回 — ...

## 9. 依頼パターン分布（Phase 2 の意図分類結果）

| カテゴリ | 件数 | 代表例 |
|---|---:|---|

## 10. 🎯 今週やるべき 3 つのアクション

> 上記カテゴリ評価のうち最低スコアおよび手作業代用パターンから、影響度順に 3 件のみ。

1. 【高】**スキル活用度 C → B**: 次に schema.prisma を触ったら必ず `/migration-safety-check` を叩く（現 0 回 → 月 2 回）
2. 【中】**手作業密度 A → S**: PR 作成は `gh pr create` 手打ちをやめて `/github-pr` 経由に統一
3. 【低】...

## 11. 付録

- 集計対象期間: {startDate} 〜 {endDate}（{days} 日）
- 集計対象 PJ 数: {totalProjects}
- 生 JSON: `/tmp/claude-usage-YYYY-MM-DD.json`
- 集計ツール呼び出し総計: {totalToolUses}
- プロジェクト別 Top 10: <details>...</details>
- プラン上書き例: `bun ... aggregate.ts --plan pro` / `--plan-cost 50`
```

完成したら **レポートの最終パス** をユーザーに告げる。

## 期間・範囲のカスタマイズ

ユーザーが「直近 7 日で」「直近 90 日で」と言ったら `--days` を変更。
「このプロジェクトだけ」と言ったら Phase 1 でスキャン対象を `cwd` 一致の PJ slug のみに絞る（aggregate.ts の改修不要 — レポート Phase で JSON の `projects` を絞り込めば OK）。

## やってはいけないこと

- **ユーザー発話の生テキストを大量に書き込まない**
  - レポートには **サマリーとカウント中心**。生発話の引用は 1 セクション 3 件まで・各 80 文字以内
- **transcript ファイルを書き換えない**（読み取り専用）
- **全期間スキャン** (`--days` 指定なしで巨大化) を勝手にしない。デフォルト 30 日を超える場合はユーザーに確認
- **アドバイスを過剰に出さない** — 7-1, 7-2 はそれぞれ最大 5 件まで
- **`Bun.write` のような非標準 API は使わない** — `node:fs/promises` を使用済み（移植性確保）

## 参考: 既存スキルとの関係

- `react-doctor` `check-code` `check-security` `check-auth` などの **自己診断系** と並ぶ位置づけ
- 出力先 `docs/review/` は既存の `react-doctor` レポートと同居
- 定期実行したい場合は `/loop 1w /analyze-claude-usage` を案内（週次レポート）

## ファイル構成

```
.claude/skills/analyze-claude-usage/
├── SKILL.md                    — このファイル
└── scripts/
    └── aggregate.ts            — JSONL 集計スクリプト (bun)
```
