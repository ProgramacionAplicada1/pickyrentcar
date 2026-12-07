import { type NextRequest, NextResponse } from "next/server"

import { API_URL, getSessionToken } from "@/lib/api/server"

/**
 * Puente para los componentes del navegador (favoritos y subida de archivos):
 * reenvía la petición al API con el JWT de la cookie httpOnly, que el
 * navegador no puede leer. Solo las rutas que esos componentes necesitan.
 */
const ALLOWED = [/^favoritos\/[0-9a-f-]{36}$/i, /^archivos\/(vehiculos|avatar|comprobantes)$/]

async function forward(
  request: NextRequest,
  ctx: { params: Promise<{ path: string[] }> },
) {
  const { path } = await ctx.params
  const target = path.join("/")
  if (!ALLOWED.some((pattern) => pattern.test(target))) {
    return NextResponse.json({ error: "Ruta no permitida" }, { status: 404 })
  }

  const token = await getSessionToken()
  if (!token) {
    return NextResponse.json({ error: "Inicia sesión para continuar" }, { status: 401 })
  }

  const headers: Record<string, string> = { Authorization: `Bearer ${token}` }
  const contentType = request.headers.get("content-type")
  if (contentType) headers["Content-Type"] = contentType

  const hasBody = request.method !== "GET" && request.method !== "HEAD"
  try {
    const response = await fetch(`${API_URL}/${target}`, {
      method: request.method,
      headers,
      body: hasBody ? request.body : undefined,
      // Necesario para reenviar el cuerpo como stream (archivos).
      ...(hasBody && { duplex: "half" }),
      cache: "no-store",
    } as RequestInit)
    const data = await response.text()
    return new NextResponse(data, {
      status: response.status,
      headers: { "Content-Type": response.headers.get("content-type") ?? "application/json" },
    })
  } catch {
    return NextResponse.json({ error: "No se pudo conectar con el servidor." }, { status: 503 })
  }
}

export const POST = forward
export const DELETE = forward
