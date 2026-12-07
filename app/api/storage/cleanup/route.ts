import { NextResponse } from "next/server"

import { ApiError, api } from "@/lib/api/server"

/**
 * Borra fotos de vehículos subidas y luego descartadas (al abandonar el
 * formulario, vía navigator.sendBeacon). Recibe { paths } con las URLs
 * públicas; el API solo borra las de la carpeta del propio admin.
 */
const MAX_PATHS_PER_REQUEST = 20

export async function POST(request: Request) {
  let body: { paths?: unknown }
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ ok: false, error: "invalid_json" }, { status: 400 })
  }

  const urls = (Array.isArray(body.paths) ? body.paths : [])
    .filter((u): u is string => typeof u === "string" && /^https?:\/\//.test(u))
    .slice(0, MAX_PATHS_PER_REQUEST)
  if (urls.length === 0) return NextResponse.json({ ok: true, removed: 0 })

  try {
    const data = await api<{ borradas: number }>("/archivos/vehiculos", {
      method: "DELETE",
      body: { urls },
    })
    return NextResponse.json({ ok: true, removed: data.borradas })
  } catch (error) {
    const status = error instanceof ApiError ? error.status : 500
    return NextResponse.json({ ok: false }, { status })
  }
}
