import { z } from 'zod'
import { router } from '~/lib/trpc/trpc'
import { devProcedure } from '../../middleware'
import { put, list, del } from '@vercel/blob'
import { trpcInternalError } from '../../lib/trpcInternalError'

const uploadInput = z.object({
  base64: z.string(),
  filename: z.string(),
  mimetype: z.string()
})

export const vercelBlobImageRouter = router({
  upload: devProcedure.input(uploadInput).mutation(async ({ input }) => {
    try {
      const base64Data = input.base64.split(',')[1] || input.base64
      const buffer = Buffer.from(base64Data, 'base64')
      const file = new Blob([buffer], { type: input.mimetype })
      const blob = await put(input.filename, file, {
        access: 'public',
        contentType: input.mimetype
      })
      return {
        url: blob.url,
        downloadUrl: blob.downloadUrl,
        pathname: blob.pathname,
        contentType: blob.contentType,
        contentDisposition: blob.contentDisposition
      }
    } catch (error) {
      throw trpcInternalError(error, '画像のアップロードに失敗しました')
    }
  }),

  list: devProcedure.query(async () => {
    try {
      const { blobs } = await list()
      return blobs.map((blob) => ({
        url: blob.url,
        downloadUrl: blob.downloadUrl,
        pathname: blob.pathname,
        uploadedAt: blob.uploadedAt,
        size: blob.size
      }))
    } catch (error) {
      throw trpcInternalError(error, '画像一覧の取得に失敗しました')
    }
  }),

  delete: devProcedure
    .input(z.object({ url: z.string() }))
    .mutation(async ({ input }) => {
      try {
        await del(input.url)
        return { success: true }
      } catch (error) {
        throw trpcInternalError(error, '画像の削除に失敗しました')
      }
    })
})
