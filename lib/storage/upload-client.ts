"use client"

/**
 * Sube una foto de vehículo al API (Neon Object Storage) con progreso.
 * Pasa por /api/backend, que añade el JWT de la cookie de sesión.
 */

export type UploadResult = {
  publicUrl: string
  /** Identifica la foto para borrarla si se descarta (es la misma URL pública). */
  path: string
}

export type UploadError = {
  code: "auth" | "network" | "http" | "unknown"
  message: string
  status?: number
}

export async function uploadVehicleImage(
  file: File,
  _slot: number,
  onProgress?: (percent: number) => void,
): Promise<UploadResult> {
  const form = new FormData()
  form.append("archivo", file)

  const result = await xhrUpload({ url: "/api/backend/archivos/vehiculos", form, onProgress })

  if (result.status === 401) {
    throw {
      code: "auth",
      message: "Tu sesión ha expirado. Inicia sesión de nuevo.",
      status: 401,
    } satisfies UploadError
  }
  if (!result.ok || !result.data?.url) {
    throw {
      code: result.status ? "http" : "network",
      message: result.status
        ? (result.data?.error ?? `Error ${result.status} al subir la imagen.`)
        : "No se pudo subir la imagen. Verifica tu conexión.",
      status: result.status,
    } satisfies UploadError
  }

  return { publicUrl: result.data.url, path: result.data.url }
}

function xhrUpload({
  url,
  form,
  onProgress,
}: {
  url: string
  form: FormData
  onProgress?: (percent: number) => void
}): Promise<{ ok: boolean; status?: number; data?: { url?: string; error?: string } }> {
  return new Promise((resolve) => {
    const xhr = new XMLHttpRequest()
    xhr.open("POST", url)

    if (onProgress) {
      xhr.upload.onprogress = (e) => {
        if (e.lengthComputable && e.total > 0) {
          onProgress(Math.round((e.loaded / e.total) * 100))
        }
      }
    }

    xhr.onload = () => {
      let data: { url?: string; error?: string } | undefined
      try {
        data = JSON.parse(xhr.responseText)
      } catch {
        data = undefined
      }
      resolve({ ok: xhr.status >= 200 && xhr.status < 300, status: xhr.status, data })
    }
    xhr.onerror = () => resolve({ ok: false })
    xhr.onabort = () => resolve({ ok: false })

    try {
      xhr.send(form)
    } catch {
      resolve({ ok: false })
    }
  })
}
