import { router } from '~/lib/trpc/trpc'
import { devProcedure } from '../../middleware'
import {
  chatMessageSchema,
  chatMessageListInputSchema,
  chatMessageLatestInputSchema
} from '~/schema/chatMessage'
import { chatMessageRepository } from '../../repository/chatMessage'

export const chatRouter = router({
  // メッセージ一覧を取得
  list: devProcedure
    .input(chatMessageListInputSchema)
    .query(async ({ input }) => {
      return await chatMessageRepository.findMany(input)
    }),

  // メッセージを送信
  send: devProcedure.input(chatMessageSchema).mutation(async ({ input }) => {
    return await chatMessageRepository.create(input)
  }),

  // 最新のメッセージを取得（ポーリング用）
  getLatest: devProcedure
    .input(chatMessageLatestInputSchema)
    .query(async ({ input }) => {
      return await chatMessageRepository.findLatest(input)
    })
})
