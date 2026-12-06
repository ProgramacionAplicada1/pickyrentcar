"use client"

import { createClient } from "@/lib/supabase/client"

/** Bucket público de fotos de perfil (migración 023). */
export const AVATARS_BUCKET = "avatars"

/** Lado mayor de la foto guardada: de sobra para un círculo de 96 px. */
const MAX_SIDE = 512

const PUBLIC_PREFIX = `/storage/v1/object/public/${AVATARS_BUCKET}/`

/**
 * Reduce la foto elegida en el navegador (lado mayor 512 px, WebP o JPEG)
 * para que una foto de móvil suba rápido y quede bajo el límite del bucket.
 * Devuelve null si el navegador no puede leer la imagen.
 */
export async function shrinkAvatar(file: File): Promise<File | null> {
  try {
    const bitmap = await createImageBitmap(file)
    const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height))
    const width = Math.max(1, Math.round(bitmap.width * scale))
    const height = Math.max(1, Math.round(bitmap.height * scale))
    const canvas = document.createElement("canvas")
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext("2d")
    if (!ctx) return null
    ctx.drawImage(bitmap, 0, 0, width, height)
    bitmap.close()

    const toBlob = (type: string) =>
      new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, 0.85))
    const blob = (await toBlob("image/webp")) ?? (await toBlob("image/jpeg"))
    if (!blob) return null

    const type = blob.type === "image/webp" ? "image/webp" : "image/jpeg"
    return new File([blob], `avatar.${type === "image/webp" ? "webp" : "jpg"}`, { type })
  } catch {
    return null
  }
}

/** Sube la foto a avatars/{userId}/avatar-{timestamp}.{ext} y devuelve su URL pública. */
export async function uploadAvatar(userId: string, file: File): Promise<string> {
  const supabase = createClient()
  const ext = file.type === "image/webp" ? "webp" : file.type === "image/png" ? "png" : "jpg"
  const path = `${userId}/avatar-${Date.now()}.${ext}`

  const { error } = await supabase.storage
    .from(AVATARS_BUCKET)
    .upload(path, file, { contentType: file.type, cacheControl: "3600", upsert: false })
  if (error) throw new Error(error.message)

  return supabase.storage.from(AVATARS_BUCKET).getPublicUrl(path).data.publicUrl
}

/**
 * Borra una foto anterior a partir de su URL pública. Solo actúa si la URL es
 * de nuestro bucket y de la carpeta del usuario; los fallos se ignoran (un
 * archivo huérfano no debe impedir guardar el perfil).
 */
export async function removeAvatarByUrl(userId: string, url: string | null) {
  if (!url) return
  const index = url.indexOf(PUBLIC_PREFIX)
  if (index === -1) return
  const path = decodeURIComponent(url.slice(index + PUBLIC_PREFIX.length).split("?")[0])
  if (!path.startsWith(`${userId}/`)) return
  const supabase = createClient()
  await supabase.storage.from(AVATARS_BUCKET).remove([path])
}

/**
 * Aplica el cambio de foto elegido en un formulario y devuelve el valor para
 * profiles.avatar_url: la URL nueva, null si se quitó, o undefined si no cambió.
 * Sube primero; la foto anterior se borra después de guardar (ver cleanup).
 */
export async function resolveAvatarChange({
  userId,
  pendingFile,
  removed,
}: {
  userId: string
  pendingFile: File | null
  removed: boolean
}): Promise<string | null | undefined> {
  if (pendingFile) return uploadAvatar(userId, pendingFile)
  if (removed) return null
  return undefined
}
