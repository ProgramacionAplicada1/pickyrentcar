"use client"

import { backendFetch } from "@/lib/api/client"

/** Lado mayor de la foto guardada: de sobra para un círculo de 96 px. */
const MAX_SIDE = 512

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

/** Sube la foto al API (avatars/{userId}/… en Neon Object Storage) y devuelve su URL pública. */
export async function uploadAvatar(_userId: string, file: File): Promise<string> {
  const form = new FormData()
  form.append("archivo", file)
  const data = await backendFetch<{ url: string }>("archivos/avatar", { method: "POST", body: form })
  return data.url
}

/**
 * Borra una foto anterior a partir de su URL pública. El API solo borra fotos
 * de la carpeta del usuario y nunca la actual; los fallos se ignoran (un
 * archivo huérfano no debe impedir guardar el perfil).
 */
export async function removeAvatarByUrl(_userId: string, url: string | null) {
  if (!url) return
  await backendFetch("archivos/avatar", { method: "DELETE", body: { url } }).catch(() => {})
}

/**
 * Aplica el cambio de foto elegido en un formulario y devuelve el valor para
 * la foto de la cuenta: la URL nueva, null si se quitó, o undefined si no cambió.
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
