import { cookies } from "next/headers"

/**
 * Cliente del API (Express + Prisma + Neon) para Server Components, Server
 * Actions y Route Handlers. El JWT vive en una cookie httpOnly: el navegador
 * nunca lo ve y cada petición al API lo envía como "Authorization: Bearer".
 */

export const SESSION_COOKIE = "prc_session"

/** URL del API. Solo en el servidor (no lleva NEXT_PUBLIC_). */
export const API_URL = (process.env.API_URL ?? "http://localhost:4000").replace(/\/+$/, "")

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message)
    this.name = "ApiError"
  }
}

type ApiOptions = {
  method?: "GET" | "POST" | "PUT" | "DELETE"
  body?: unknown
  /** false = sin token (login, registro, catálogo público sin sesión). */
  auth?: boolean
}

export async function getSessionToken(): Promise<string | null> {
  return (await cookies()).get(SESSION_COOKIE)?.value ?? null
}

export async function api<T>(path: string, options: ApiOptions = {}): Promise<T> {
  const { method = "GET", body, auth = true } = options
  const requestHeaders: Record<string, string> = { Accept: "application/json" }

  const token = auth ? await getSessionToken() : null
  if (token) requestHeaders.Authorization = `Bearer ${token}`

  if (body !== undefined) requestHeaders["Content-Type"] = "application/json"

  let response: Response
  try {
    response = await fetch(`${API_URL}${path}`, {
      method,
      headers: requestHeaders,
      body: body === undefined ? undefined : JSON.stringify(body),
      cache: "no-store",
    })
  } catch {
    throw new ApiError(503, "No se pudo conectar con el servidor. Inténtalo de nuevo.")
  }

  const data = await response.json().catch(() => null)
  if (!response.ok) {
    const message =
      (data && typeof data.error === "string" && data.error) ||
      "Ocurrió un error en el servidor. Inténtalo de nuevo."
    throw new ApiError(response.status, message)
  }
  return data as T
}

/** Igual que api(), pero devuelve null si falla (404, sin sesión…). Para lecturas. */
export async function apiOrNull<T>(path: string, options?: ApiOptions): Promise<T | null> {
  try {
    return await api<T>(path, options)
  } catch (error) {
    if (!(error instanceof ApiError) || error.status >= 500) {
      console.error(`[api] ${options?.method ?? "GET"} ${path}:`, (error as Error).message)
    }
    return null
  }
}

/** Mensaje de error para mostrar al usuario. */
export function errorMessage(error: unknown, fallback: string): string {
  return error instanceof ApiError ? error.message : fallback
}
