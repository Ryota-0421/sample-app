# 仕様書インデックス

`docs/requirement/` の要件定義書と Prisma スキーマ、tRPC ルーター実装を基に整備する仕様書群。

- 機能仕様書: `docs/spec/feature/{機能名}.md`
- 画面仕様書: `docs/spec/screen/{画面名}.md`
- テストケース: `docs/spec/test/{機能名}.md`

設計画像（PC/モバイル）は `docs/design/ui/` 配下に配置。本リポジトリでは未配置のため、画面仕様書中の画像参照は TBD としている。

---

## 機能 → 画面 マッピング

### Web アプリケーション

| 機能ID | 機能名 | 関連画面 | URL | 権限 |
|---|---|---|---|---|
| FEAT-001 | サインイン | サインイン画面 | `/signin` | PUBLIC |
| FEAT-002 | サインアップ | サインアップ画面 | `/signup` | PUBLIC |
| FEAT-003 | ログアウト | （マイページ等のメニュー） | - | USER |
| FEAT-004 | パスワードリセット | パスワードリセット画面 | `/reset-password` | PUBLIC |
| FEAT-005 | 管理者サインアップ | 管理者サインアップ画面 | `/signup-admin-7f8a9b3c4e2d1a6f` | PUBLIC |
| FEAT-006 | マイページ表示 | マイページ | `/my-page` | USER |
| FEAT-007 | プロフィール編集 | マイページ | `/my-page` | USER |
| FEAT-008 | メールアドレス変更 | メールアドレス変更画面 | `/my-page/email` | USER |
| FEAT-009 | パスワード変更 | パスワード変更画面 | `/my-page/password` | USER |
| FEAT-010 | アカウント削除 | アカウント削除画面 | `/my-page/delete-account` | USER |
| FEAT-011 | ユーザー一覧（管理者） | ユーザー一覧画面 | `/admin/users` | ADMIN |
| FEAT-012 | ユーザー削除（管理者） | ユーザー一覧画面 | `/admin/users` | ADMIN |
| FEAT-013 | 公開投稿フィード | 公開投稿フィード | `/feed` | PUBLIC |
| FEAT-014 | 公開投稿詳細 | 公開投稿詳細 | `/feed/[id]` | PUBLIC |
| FEAT-015 | 自分の投稿一覧 | 自分の投稿一覧 | `/posts` | USER |
| FEAT-016 | 投稿作成 | 投稿作成画面 | `/posts/create` | USER |
| FEAT-017 | 投稿編集 | 投稿編集画面 | `/posts/[id]/edit` | USER |
| FEAT-018 | 投稿削除 | 投稿一覧／詳細（モーダル） | - | USER |
| FEAT-019 | 公開/非公開切り替え | 投稿一覧／詳細 | - | USER |
| FEAT-020 | 投稿一覧（管理者） | 投稿一覧画面（管理者） | `/admin/posts` | ADMIN |
| FEAT-021 | タグ一覧 | タグ一覧画面（管理者） | `/admin/tags` | ADMIN |
| FEAT-022 | タグ詳細 | タグ詳細（モーダル） | - | ADMIN |
| FEAT-023 | 投稿のタグ取得 | 公開投稿詳細・投稿編集 | - | PUBLIC |
| FEAT-024 | タグ作成 | タグ作成（モーダル） | - | ADMIN |
| FEAT-025 | タグ更新 | タグ編集（モーダル） | - | ADMIN |
| FEAT-026 | タグ削除 | タグ一覧画面（管理者） | - | ADMIN |
| FEAT-027 | ランキング表示 | 著者ランキング画面 | `/authors/ranking` | PUBLIC |
| FEAT-028 | 著者詳細 | 著者詳細画面 | `/authors/[id]` | PUBLIC |
| FEAT-029 | 自分の著者情報 | マイページ | `/my-page` | USER |
| FEAT-030 | スコア計算 | （バックエンド処理） | - | システム |
| FEAT-031 | レベル・バッジ | （バックエンド処理） | - | システム |
| FEAT-044 | メンテナンスモード | メンテナンス画面 | `/maintenance` | PUBLIC |

### Native アプリケーション

| 機能ID | 機能名 | 関連画面 | パス | 権限 |
|---|---|---|---|---|
| FEAT-001 | サインイン | サインイン画面 | `/signin` | PUBLIC |
| FEAT-002 | サインアップ | サインアップ画面 | `/signup` | PUBLIC |
| FEAT-004 | パスワードリセット | パスワードリセット画面 | `/reset-password` | PUBLIC |
| FEAT-013 | 公開投稿フィード | フィード画面 | `/(tabs)/feed` | USER |
| FEAT-016 | 投稿作成 | 投稿作成画面 | `/(tabs)/feed/create-post` | USER |
| FEAT-027 | ランキング表示 | 著者ランキング画面 | `/(tabs)/ranking` | USER |
| FEAT-032〜037 | 位置情報 | 位置情報画面 | `/(tabs)/location` | USER |
| FEAT-050 | プッシュ通知 | 通知画面 | `/(tabs)/notifications` | USER |
| FEAT-051 | 投稿検索 | 検索画面 | `/(tabs)/search` | USER |
| FEAT-006/007 | プロフィール | プロフィール画面 | `/(tabs)/profile` | USER |

---

## 画面遷移マップ（Web）

```mermaid
flowchart TD
  TOP[トップページ /] --> SIGNIN[サインイン /signin]
  TOP --> SIGNUP[サインアップ /signup]
  TOP --> FEED[公開投稿フィード /feed]
  SIGNIN -->|認証成功| MYPAGE[マイページ /my-page]
  SIGNIN -->|パスワード忘れ| RESET[パスワードリセット /reset-password]
  SIGNIN -->|新規登録| SIGNUP
  SIGNUP -->|登録成功| MYPAGE
  RESET -->|送信完了| SIGNIN

  FEED -->|投稿選択| FEED_DETAIL[公開投稿詳細 /feed/:id]
  FEED_DETAIL -->|タグ選択| FEED

  MYPAGE -->|メール変更| EMAIL_EDIT[メール変更 /my-page/email]
  MYPAGE -->|パスワード変更| PASSWORD_EDIT[パスワード変更 /my-page/password]
  MYPAGE -->|アカウント削除| DELETE[アカウント削除 /my-page/delete-account]
  MYPAGE -->|投稿管理| POSTS[自分の投稿一覧 /posts]
  POSTS -->|新規作成| POST_CREATE[投稿作成 /posts/create]
  POSTS -->|編集| POST_EDIT[投稿編集 /posts/:id/edit]
  POSTS -->|削除| POST_DEL_MODAL{{削除確認モーダル}}

  FEED --> RANKING[著者ランキング /authors/ranking]
  RANKING --> AUTHOR_DETAIL[著者詳細 /authors/:id]

  ADMIN[管理者ダッシュボード /admin] --> ADMIN_USERS[ユーザー一覧 /admin/users]
  ADMIN --> ADMIN_POSTS[投稿一覧 /admin/posts]
  ADMIN --> ADMIN_TAGS[タグ一覧 /admin/tags]
  ADMIN_TAGS --> TAG_MODAL{{タグ作成・編集モーダル}}
```

## 画面遷移マップ（Native）

```mermaid
flowchart TD
  N_SIGNIN[サインイン] -->|認証成功| TABS[タブナビゲーション]
  N_SIGNUP[サインアップ] -->|登録成功| TABS
  N_RESET[パスワードリセット] --> N_SIGNIN

  TABS --> N_FEED[フィード /feed]
  TABS --> N_SEARCH[検索 /search]
  TABS --> N_RANKING[ランキング /ranking]
  TABS --> N_LOCATION[位置情報 /location]
  TABS --> N_NOTIFICATIONS[通知 /notifications]
  TABS --> N_PROFILE[プロフィール /profile]

  N_FEED -->|新規作成| N_CREATE[投稿作成 /feed/create-post]
  N_PROFILE -->|ログアウト| N_SIGNIN
```

---

## 仕様書インデックス

### 機能仕様書

- [認証](feature/認証.md)
- [ユーザー管理](feature/ユーザー管理.md)
- [投稿管理](feature/投稿管理.md)
- [タグ管理](feature/タグ管理.md)
- [著者ランキング](feature/著者ランキング.md)
- [位置情報](feature/位置情報.md)
- [システム](feature/システム.md)

### 画面仕様書（主要画面）

- 認証: [サインイン画面](screen/サインイン画面.md) / [サインアップ画面](screen/サインアップ画面.md) / [パスワードリセット画面](screen/パスワードリセット画面.md)
- コンテンツ: [公開投稿フィード](screen/公開投稿フィード.md) / [公開投稿詳細](screen/公開投稿詳細.md) / [自分の投稿一覧](screen/自分の投稿一覧.md) / [投稿作成画面](screen/投稿作成画面.md)
- ユーザー: [マイページ](screen/マイページ.md) / [メールアドレス変更画面](screen/メールアドレス変更画面.md) / [パスワード変更画面](screen/パスワード変更画面.md) / [アカウント削除画面](screen/アカウント削除画面.md)
- ランキング: [著者ランキング画面](screen/著者ランキング画面.md)
- 管理: [管理者ダッシュボード](screen/管理者ダッシュボード.md) / [ユーザー一覧画面](screen/ユーザー一覧画面.md) / [投稿一覧画面（管理者）](screen/投稿一覧画面（管理者）.md) / [タグ一覧画面（管理者）](screen/タグ一覧画面（管理者）.md)
- システム: [メンテナンス画面](screen/メンテナンス画面.md)
- Native: [Native フィード画面](screen/Native_フィード画面.md) / [Native 投稿作成画面](screen/Native_投稿作成画面.md) / [Native 位置情報画面](screen/Native_位置情報画面.md) / [Native プロフィール画面](screen/Native_プロフィール画面.md) / [Native 検索画面](screen/Native_検索画面.md)

### テストケース

- [認証](test/認証.md)
- [投稿管理](test/投稿管理.md)
- [タグ管理](test/タグ管理.md)
- [ユーザー管理](test/ユーザー管理.md)

---

## 変更履歴

- 2026-05-07: 初版作成（要件定義書を基に主要機能・主要画面の仕様書を整備）
