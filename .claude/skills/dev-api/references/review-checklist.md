# レビュー観点チェックリスト

## Schema層
- zodを使用したバリデーション
- `satisfies z.ZodType<Prisma.XxxUncheckedCreateInput>` でDB型と一致を保証
- 命名規則: `{model}CreateSchema`, `{model}UpdateSchema`, `{model}DeleteSchema`
- PrismaのEnumは `z.nativeEnum()` を使用
- フロント用の返り値の型をexport

## Router層
- 権限は基本的にプロシージャーで分岐する。足りなければ追加する。
- inputではschema/からimport（zodを直接定義しない）
- `inferProcedureOutput` でqueryの型をexport
- procedureで認可条件分岐しない — procedureを分けてユーザー用・admin用のメソッドを用意
- prismaを直接叩いている場合はrepositoryに隠蔽する
- where条件を直接書いている場合はrepositoryに隠蔽する
- ファットコントローラーにならないようにservice/repositoryに隠蔽

## Repository層
- トランザクション対応: `tx: PrismaTransactionClient = prisma` デフォルト引数パターン
- `withNotFoundHandler` を使用してP2025エラーをNotFoundErrorに変換（update/delete）
- 返り値の型は無理に定義しなくてOK
- 命名規則: `{model}Repository`、メソッド名はPrisma踏襲
- シンプル化のためできるだけselectではなくincludeを使う。

## Service層
- Service層でPrisma直接使用は責務違反
- トランザクション管理はService層の責務
- 薄いサービス層は冗長なのでrouterに統合する
- 楽観的ロック推奨（存在確認だけのトランザクションは避ける）

## 特記事項
- routerで冗長な同じ処理をprocedureで隠蔽できないか検討する
- フロントからの呼び出しパス: `clientApi.{model}.{public|user|admin}.{method}`
