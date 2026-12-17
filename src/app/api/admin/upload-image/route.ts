import type { NextRequest } from 'next/server'
import { authorizeAdminRequest } from '@/lib/admin/server'
import { getAdminClient } from '@/lib/supabase/admin'
import sharp from 'sharp'

export const runtime = 'nodejs'

const maxFileSize = 10 * 1024 * 1024
const supportedFormats = new Map([
    ['image/jpeg', 'jpeg'], ['image/jpg', 'jpeg'], ['image/png', 'png'],
    ['image/webp', 'webp'], ['image/gif', 'gif'],
])

export async function POST(req: NextRequest) {
    const access = await authorizeAdminRequest(req, true)
    if ('denied' in access) return access.denied
    const { actor, respond } = access
    const site = req.headers.get('sec-fetch-site')
    if (site && site !== 'same-origin') return respond({ error: 'Forbidden' }, 403)
    if (Number(req.headers.get('content-length')) > maxFileSize + 64 * 1024) {
        return respond({ error: 'Image too large' }, 413)
    }

    let formData: FormData
    try {
        formData = await req.formData()
    } catch {
        return respond({ error: 'Invalid form data' }, 400)
    }
    const bucket = formData.get('bucket') ?? 'product-images'
    if (bucket !== 'post-images' && bucket !== 'product-images') {
        return respond({ error: 'Invalid bucket' }, 400)
    }
    // Existing article editors send an own-folder path. Never use client paths as object keys.
    const path = formData.get('path')
    if (path !== null) {
        if (typeof path !== 'string' || !/^[a-zA-Z0-9_-]+\/[a-zA-Z0-9][a-zA-Z0-9_-]{0,120}\.webp$/.test(path)) {
            return respond({ error: 'Invalid upload path' }, 400)
        }
        if (!path.startsWith(actor.id + '/')) return respond({ error: 'Forbidden' }, 403)
    }
    const expectedId = formData.get('expectedActorId')
    const expectedRole = formData.get('expectedRole')
    // The legacy admin bulk uploader has no expected identity fields.
    if (expectedId !== null || expectedRole !== null || (bucket === 'product-images' && actor.role === 'author')) {
        if (expectedId !== actor.id || expectedRole !== actor.role) return respond({ error: 'Forbidden' }, 403)
    }
    if (!/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(actor.id)) return respond({ error: 'Forbidden' }, 403)
    if (['file', 'bucket', 'path', 'expectedActorId', 'expectedRole'].some(key => formData.getAll(key).length > 1)) {
        return respond({ error: 'Duplicate upload field' }, 400)
    }
    const file = formData.get('file')
    if (!file || typeof file === 'string' || !file.size) return respond({ error: 'No image provided' }, 400)
    if (file.size > maxFileSize) return respond({ error: 'Image too large' }, 413)
    const format = supportedFormats.get(file.type)
    if (!format) return respond({ error: 'Unsupported image format' }, 415)

    let processedBuffer: Buffer
    try {
        const image = sharp(Buffer.from(await file.arrayBuffer()), { limitInputPixels: 40_000_000 })
        if ((await image.metadata()).format !== format) return respond({ error: 'Invalid image format' }, 415)
        processedBuffer = await image.rotate()
            .resize(1920, 1920, { fit: 'inside', withoutEnlargement: true })
            .webp({ quality: 80 })
            .toBuffer()
    } catch {
        return respond({ error: 'Invalid image' }, 400)
    }

    try {
        // Recheck the authenticated role after decoding, before using privileged Storage.
        const { data: profile, error: roleError } = await access.client.from('profiles')
            .select('role').eq('id', actor.id).maybeSingle()
        if (roleError) return respond({ error: 'Unable to verify account' }, 503)
        if (profile?.role !== actor.role) return respond({ error: 'Forbidden' }, 403)

        // Service uploads may have no owner_id. The prefix does not grant edit or delete rights.
        const fileName = `${actor.id}/${crypto.randomUUID()}.webp`
        const storage = getAdminClient().storage.from(bucket)
        const { data, error } = await storage.upload(fileName, processedBuffer, {
            contentType: 'image/webp',
            cacheControl: '31536000',
            upsert: false,
        })
        if (error || data?.path !== fileName) return respond({ error: 'Image upload failed' }, 500)
        const { data: { publicUrl } } = storage.getPublicUrl(fileName)
        if (!publicUrl) return respond({ error: 'Unable to confirm image URL' }, 500)
        return respond({ url: publicUrl, fileName })
    } catch {
        return respond({ error: 'Image upload failed' }, 500)
    }
}
