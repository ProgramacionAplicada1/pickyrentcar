/**
 * Llamadas desde componentes del navegador. Pasan por /api/backend, que añade
 * el JWT de la cookie httpOnly (ver app/api/backend/[...path]/route.ts).
 */
export async function backendFetch<T>(
  path: string,
  init: { method: "POST" | "DELETE"; body?: BodyInit | object },
): Promise<T> {
  const isJson = init.body !== undefined && !(init.body instanceof FormData)
  let response: Response
  try {
    response = await fetch(`/api/backend/${path}`, {
      method: init.method,
      headers: isJson ? { "Content-Type": "application/json" } : undefined,
      body: isJson ? JSON.stringify(init.body) : (init.body as BodyInit | undefined),
    })
  } catch {
    throw new Error("No se pudo conectar con el servidor.")
  }
  const data = await response.json().catch(() => null)
  if (!response.ok) {
    throw Object.assign(new Error(data?.error ?? "Ocurrió un error. Inténtalo de nuevo."), {
      status: response.status,
    })
  }
  return data as T
}
