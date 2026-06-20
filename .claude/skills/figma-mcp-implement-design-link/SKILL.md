---
name: figma-mcp-implement-design-link
description: Figmaデザインリンクからデザインを確認し、コードベースに実装します。「Figmaデザインを実装したい」「Figmaリンクからコードを生成したい」「デザインをコードに変換したい」といったFigma実装に最適です。
---

# Figmaデザイン実装スキル

このスキルは、ユーザーから提供されたFigmaデザインリンクを確認し、コードベースに実装します。既に実装されている場合は、レビューを行い改善点がないか確認します。

## いつ使用するか

- 「Figmaデザインを実装したい」
- 「Figmaリンクからコードを生成したい」
- 「デザインをコードに変換したい」
- 「Figmaの通りに実装して」

## 利用可能なFigma MCPツール
- `get_design_context`: レイヤーのデザインコンテキストを取得
- `get_variable_defs`: 変数とスタイルを返す
- `get_code_connect_map`: FigmaノードIDとコードコンポーネントのマッピング取得
- `add_code_connect_map`: マッピングを追加
- `get_screenshot`: スクリーンショットを撮影
- `create_design_system_rules`: ルールファイルを作成
- `get_metadata`: 簡易XML表現を返す

## 必須フロー（スキップ禁止）
1. まず`get_design_context`を実行
2. レスポンスが大きすぎる場合は`get_metadata`でハイレベルマップ取得
3. `get_screenshot`でビジュアル参照取得
4. 両方取得後にのみ実装開始
5. プロジェクトの規約に変換
6. Figmaと照合して1:1を検証

## 実装ルール
- Figmaへの忠実性を優先
- ハードコードされた値を避け、デザイントークンを使用
- アクセシビリティのWCAG要件に従う
- Mantineのテーマカラー・ユーティリティを使用
- インラインスタイルは避ける
- 新しいアイコンパッケージをインポートしない
