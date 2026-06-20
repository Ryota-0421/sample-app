import { z } from 'zod'
import { router } from '~/lib/trpc/trpc'
import { devProcedure } from '../../middleware'
import {
  uploadImage,
  listImages,
  deleteImage,
  getPolicySQL
} from '~/lib/supabase/storage'
import { trpcInternalError } from '../../lib/trpcInternalError'

const uploadInput = z.object({
  base64: z.string(),
  filename: z.string(),
  mimetype: z.string()
})

const deleteInput = z.object({
  path: z.string().optional(),
  filename: z.string().optional()
})

export const imageRouter = router({
  upload: devProcedure.input(uploadInput).mutation(async ({ input }) => {
    try {
      return await uploadImage(input)
    } catch (error) {
      throw trpcInternalError(error, '画像のアップロードに失敗しました')
    }
  }),

  list: devProcedure.query(async () => {
    try {
      return await listImages()
    } catch (error) {
      throw trpcInternalError(error, '画像一覧の取得に失敗しました')
    }
  }),

  delete: devProcedure.input(deleteInput).mutation(async ({ input }) => {
    try {
      return await deleteImage(input.path, input.filename)
    } catch (error) {
      throw trpcInternalError(error, '画像の削除に失敗しました')
    }
  }),

  getPolicySQL: devProcedure.query(() => getPolicySQL())
})
