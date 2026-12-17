import type { AdminActor } from './access'
import { getAdminActor } from './actor'
import { compressImage, COMPRESSION_PRESETS } from '@/utils/imageCompression'

const imageTypes = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'])
const uploadLimit = 900 * 1024
const changed = 'Your permissions have changed. Please sign in again.'

export async function uploadProductImages(files: File[], expected: AdminActor | null): Promise<string[]> {
  if (!expected) throw new Error(changed)
  for (const file of files) {
    if (!file.size || !imageTypes.has(file.type)) throw new Error('请选择有效的 JPG、PNG、GIF 或 WebP 图片')
    if (file.size > 10 * 1024 * 1024) throw new Error('文件过大，最大 10MB')
  }

  const uploaded: string[] = []
  for (const file of files) {
    let image = file
    if (file.size > uploadLimit) {
      image = (await compressImage(file, COMPRESSION_PRESETS.webp)).file
      if (image.size > uploadLimit) throw new Error('图片压缩后仍过大，请换更小的图片')
    }
    const actor = await getAdminActor()
    if (actor?.id !== expected.id || actor.role !== expected.role) throw new Error(changed)
    const body = new FormData()
    body.append('bucket', 'product-images')
    body.append('file', image, 'image')
    body.append('expectedActorId', expected.id)
    body.append('expectedRole', expected.role)
    const response = await fetch('/api/admin/upload-image', {
      method: 'POST',
      credentials: 'same-origin',
      redirect: 'error',
      body,
    })
    if (response.status === 401 || response.status === 403) throw new Error(changed)
    if (response.status === 413) throw new Error('上传失败，图片过大')
    if (!response.ok) throw new Error('图片上传失败，请重试')

    const data = await response.json().catch(() => null)
    if (typeof data?.url !== 'string' || typeof data.fileName !== 'string' ||
        !data.fileName.startsWith(expected.id + '/') ||
        !/^[a-f0-9-]{36}\.webp$/.test(data.fileName.slice(expected.id.length + 1)) ||
        !data.url.startsWith('https://') ||
        !data.url.endsWith('/product-images/' + data.fileName)) {
      throw new Error('未能确认图片上传结果，请重试')
    }
    uploaded.push(data.url)
  }
  const current = await getAdminActor()
  if (current?.id !== expected.id || current.role !== expected.role) throw new Error(changed)
  return uploaded
}
