import { createClient } from './client'
import { randomUUID } from 'node:crypto'
import path from 'node:path'

const STORAGE_BUCKET = 'images'

export type UploadImageParams = {
  base64: string
  filename: string
  mimetype: string
}

export type ImageFile = {
  filename: string
  url: string
  size: number
  createdAt: string
  path: string
}

/**
 * 画像をSupabaseストレージにアップロード
 */
export async function uploadImage({
  base64,
  filename,
  mimetype
}: UploadImageParams) {
  const supabase = await createClient()

  // Base64データをBufferに変換
  const base64Data = base64.replace(/^data:image\/\w+;base64,/, '')
  const buffer = Buffer.from(base64Data, 'base64')

  // ユニークなファイル名を生成
  const fileExtension = path.extname(filename) || '.jpg'
  const uniqueFilename = `${randomUUID()}${fileExtension}`
  const filePath = `public/${uniqueFilename}` // publicフォルダに保存（認証不要）

  // Supabaseストレージにアップロード
  const { data, error } = await supabase.storage
    .from(STORAGE_BUCKET)
    .upload(filePath, buffer, {
      contentType: mimetype,
      upsert: false,
      cacheControl: '3600'
    })

  if (error) {
    console.error('Upload error:', error)
    throw new Error(`画像のアップロードに失敗しました: ${error.message}`)
  }

  // 公開URLを取得
  const { data: publicUrlData } = supabase.storage
    .from(STORAGE_BUCKET)
    .getPublicUrl(data.path)

  return {
    success: true,
    url: publicUrlData.publicUrl,
    path: data.path,
    filename: uniqueFilename
  }
}

/**
 * 画像一覧を取得
 */
export async function listImages(): Promise<ImageFile[]> {
  const supabase = await createClient()

  // ストレージから画像一覧を取得（publicフォルダから）
  const { data: files, error } = await supabase.storage
    .from(STORAGE_BUCKET)
    .list('public', {
      limit: 100,
      sortBy: { column: 'created_at', order: 'desc' }
    })

  if (error) {
    console.error('List error:', error)
    throw new Error(`画像一覧の取得に失敗しました: ${error.message}`)
  }

  // 各ファイルの公開URLを生成
  const images = (files || []).map((file) => {
    const { data: publicUrlData } = supabase.storage
      .from(STORAGE_BUCKET)
      .getPublicUrl(`public/${file.name}`)

    return {
      filename: file.name,
      url: publicUrlData.publicUrl,
      size: file.metadata?.size ?? 0,
      createdAt: file.created_at ?? '',
      path: `public/${file.name}`
    }
  })

  return images
}

/**
 * 画像を削除
 */
export async function deleteImage(path?: string, filename?: string) {
  const supabase = await createClient()

  // pathが指定されていない場合はfilenameから生成
  const filePath = path || `public/${filename}`

  console.log('Deleting file:', filePath) // デバッグ用

  // Supabaseストレージから削除
  const { data, error } = await supabase.storage
    .from(STORAGE_BUCKET)
    .remove([filePath])

  if (error) {
    console.error('Delete error:', error)
    throw new Error(`画像の削除に失敗しました: ${error.message}`)
  }

  console.log('Delete result:', data) // デバッグ用

  return { success: true }
}

/**
 * RLSポリシー設定用のSQL
 */
export function getPolicySQL() {
  return {
    message:
      'Supabaseダッシュボードで以下のSQLを実行してください: https://supabase.com/dashboard/project/_/storage/buckets',
    sql: `
-- ストレージのRLSポリシーを設定
-- Supabaseストレージドキュメント: https://supabase.com/docs/guides/storage

-- 1. まずはバケットのRLSを無効化（開発環境用）
UPDATE storage.buckets 
SET public = true 
WHERE name = 'images';

-- 2. 既存のポリシーを削除（必要に応じて）
DROP POLICY IF EXISTS "公開画像の読み取り" ON storage.objects;
DROP POLICY IF EXISTS "画像のアップロード" ON storage.objects;
DROP POLICY IF EXISTS "画像の削除" ON storage.objects;

-- 3. ポリシーを追加（本番環境用）
-- 全員に読み取り権限を付与
CREATE POLICY "公開画像の読み取り" ON storage.objects
FOR SELECT TO public
USING (bucket_id = 'images' AND (storage.foldername(name))[1] = 'public');

-- 全員にアップロード権限を付与（開発環境用）
CREATE POLICY "画像のアップロード" ON storage.objects
FOR INSERT TO public
WITH CHECK (bucket_id = 'images' AND (storage.foldername(name))[1] = 'public');

-- 全員に削除権限を付与（開発環境用）
CREATE POLICY "画像の削除" ON storage.objects
FOR DELETE TO public
USING (bucket_id = 'images' AND (storage.foldername(name))[1] = 'public');
    `.trim()
  }
}
