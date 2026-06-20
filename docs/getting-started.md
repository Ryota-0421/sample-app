# セットアップガイド

このドキュメントでは、プロジェクトのローカル開発環境を構築する手順を説明します。

**最終更新日**: 2025-12-12

## 目次

- [準備](#準備)
- [初期設定](#初期設定)
- [ローカル環境で開発する](#ローカル環境で開発する)
- [mise の導入](#miseの導入)
- [Figma MCP の設定](#figma-mcpの設定)

## 準備

### 1. リポジトリのクローン

```bash
# リポジトリクローン
git clone ~~~
cd ~~~

# リモートリポジトリ追加して、最新ブランチを取得
git remote add upstream https://github.com/if-tech-system/template-nextjs-native.git
git pull upstream main

# VS codeで開く
code .

# Nativeアプリが不要なら削除
rm -r ./native
```

### 2. Bun のインストール

```bash
# protoをインストール
curl -fsSL https://moonrepo.dev/install/proto.sh | bash
# .prototoolsファイルにpinされているバージョンのbunをインストール
proto install bun --pin
```

### 3. Vercel CLI のインストール

```bash
npm install -g vercel
```

参考：https://vercel.com/docs/cli

## 初期設定

初期設定のためのコマンドを実行する。
main ブランチを pull した場合もこれを実行するとリセットできる。

```bash
# 一気にセットアップする。
bun run setup

# 👆は以下のコマンドの集約
# 既存のnode_modulesがあれば消す
rimraf node_modules;
# Bunを最新にインストールする
bun upgrade
# .envファイルを作成
cp .env.example .env
# データベース作成&マイグレーション
bun run db:up && bun run db:migrate
# データベースに初期データを入れる
bun run db:seed

```

※コマンドは、package.json の scripts にて定義

## ローカル環境で開発する

```bash
bun dev
```

ローカル環境：[http://localhost:3000](http://localhost:3000)

## miseの導入

miseは、プロジェクトごとにNode.jsやツールとして使うJSライブラリのバージョンを管理してくれるツールです。プロジェクトごとにmise useでバージョン定義してあげると、定義したバージョンで動作するようにな ります。miseに独自タスクを設定することもできます（ただし、開発で使用するタスクは原則package.jsonを使用すること）。

### mise導入方法

- https://mise.jdx.dev/getting-started.html
- homebrewやwingetでもインストールはできるが、mise self-updateが出来なくなる

### miseの利用法

1. プロジェクトのフォルダを開く
2. `mise use node@バージョン`でプロジェクト内のNode.jsのバージョンを固定する
3. `mise use 使用ツール@バージョン`でツールとして使用するツールのバージョンを固定する
4. コミットしてリモートリポジトリにプッシュする
5. 各作業者がクローンし、`mise i`を実行してプロジェクトの開発環境を整える

## Figma MCP の設定

### Figma MCP Serverについて

MCP (Model Context Protocol) は、AIと特定の外部サービス（Figma APIなど）とのやり取りを行えるようにする仕組みです。Figma MCP Serverを使用することで、FigmaのデザインデータをCursorから直接取得し、UIコードを自動生成できます。

### Figma MCPの設定手順

#### 1. Figma APIキーの取得

1. Figmaにログインし、`Settings > Account > Security` を選択
2. 「Personal access tokens」セクションで「Generate new token」をクリック
3. トークン名（例: figma-mcp）を入力して「Generate token」をクリック
   - 権限は「File content」の「Read-only」のみで十分です
4. 表示されたAPIキーをコピー ※このキーは一度しか表示されないので必ずメモしてください

#### 2. CursorのMCP設定

Cursor用のMCP設定ファイルを作成します。以下のいずれかの場所に `mcp.json` を作成してください：

- プロジェクト固有の設定: `{プロジェクトルート}/.cursor/mcp.json`
- 全プロジェクト共通の設定: `~/.cursor/mcp.json`

mcp.jsonの内容は、`.cursor/mcp.sample.json`をコピーして、mcp.jsonに変更して、API Keyを設定してください。

### Figma MCPの利用方法

1. Figmaでデザインを表示し、取得したい要素や画面を選択
2. 右クリックまたはメニューから「Copy link to selection」を選択してURLをコピー
3. Cursorの新規チャットで以下のようにFigmaのURLを含めて指示を出します：

```
@https://www.figma.com/design/ファイルキー?node-id=ノードID
上記のFigmaデザインからUIを実装して。
```

### Figma MCP利用のTips

- 画面全体よりも、実装したい特定のコンポーネントや部分を選択してURLをコピーすると、より精度の高い実装が可能です
- 複雑な画面は一度に実装せず、部分ごとに分けて実装すると良いでしょう
- Figmaから画像を取得する場合は、MCPが自動でダウンロードして適切なパスに配置してくれます
- デザインシステムのコンポーネントが使われている場合は、既存のコンポーネントとの対応を指示すると良いでしょう

### トラブルシューティング

- MCPの設定後にFigmaデータが取得できない場合は、Cursorを再起動してみてください
- APIキーが正しく設定されているか確認してください
- Figmaのファイルが自分自身や組織で共有されているか確認してください
- 一度に大量のデータを取得しようとするとエラーが発生する場合があるため、取得範囲を狭めてみてください

## 次のステップ

- [アーキテクチャ](./development/architecture.md) - プロジェクトの構造を理解する
- [開発ルール](./development/rules.md) - ブランチ名やコミットメッセージのルールを確認
- [技術スタック](./development/tech-stack.md) - 使用している技術を理解する
- [バグ報告フォーム セットアップ](./guide/bug-report-form-setup.md) - GASフォーム＋Claude Code routineのセットアップ手順
