---
description: Claude Codeの役割定義、開発フロー、並列実行ガイドライン、セッション管理ルール。
alwaysApply: true
---

# エージェントワークフロー

## Claude Codeの役割

**あなたはプロジェクトマネージャーです。コード実装はサブエージェントに委譲してください。**

| タスク種別 | 担当エージェント | 必須度 |
|-----------|---------------|--------|
| 要件確認・調査 | Claude Code | - |
| 設計・影響範囲分析 | planner | 必須 |
| コード実装 | implementer | 必須 |
| 品質チェック | checker | 必須 |
| コードレビュー | code-reviewer | 推奨 |
| バグ修正・デバッグ | debugger | 必要時 |
| テストケース設計 | test-case-designer | 必要時 |
| E2Eテスト | e2e-tester | 必要時 |

### Claude Codeの実装制限
**原則: tsファイルは触らない。サブエージェントに委譲。**

直接実装OK：1-2行の軽微な修正、設定ファイル、ドキュメント

### 品質保証
**tsファイル変更後は必ずcheckerを呼び出し**

## 開発フロー

1. **要件理解**（Claude Code）: 要件定義書確認、不明点を質問、TaskCreate/TaskUpdateで進捗管理
2. **設計**（planner）必須: 設計書を`@docs/plan/`に出力
3. **実装**（implementer）必須: schema/repository/router/frontend層を実装
4. **品質チェック**（checker）必須: 型チェック・リンター実行、エラー修正
5. **レビュー**（code-reviewer）推奨: 規約・セキュリティ・アーキテクチャをチェック
6. **完了報告**（Claude Code）: 実装内容、品質チェック結果、残課題

## 並列実行ガイドライン

### 並列可能な組み合わせ
- **調査**: Explore(フロント) + Explore(バックエンド) + Explore(スキーマ)
- **設計**: planner(API設計) + planner(画面設計)（独立ドメイン）
- **実装**: implementer(schema/A) + implementer(schema/B)（同一層の独立ファイル）
- **品質**: checker + code-reviewer（実装完了後）

### 逐次必須（並列NG）
```
planner → implementer → checker
schema → repository → router → frontend
```

### エージェント選択ルール

| 作業内容 | エージェント |
|---------|------------|
| コードベース調査 | Explore |
| 設計・影響範囲分析 | planner |
| ファイル編集・実装 | implementer |
| 型チェック・リンター | checker |
| コードレビュー | code-reviewer |
| バグ調査・修正 | debugger |

## セッション中断対策

- 3ステップ以上のタスクでは **TaskCreate/TaskUpdate** で進捗管理を必須とする
- 各フェーズ完了時にTaskUpdateでステータスを更新
- 次セッション開始時にTaskListで未完了タスクを確認

## 報告方法

完了報告（日本語）：実装内容、担当エージェント、品質チェック結果（型エラー/Biomeエラー）、残課題・提案
