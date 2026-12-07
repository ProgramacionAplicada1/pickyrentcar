import { cache } from "react"

import { apiOrNull, getSessionToken } from "@/lib/api/server"

export type AuthRole = "admin" | "cliente" | "superadmin"

export type AuthUser = {
  id: string
  email: string
  role: AuthRole
  displayName: string
  avatarUrl: string | null
  phone: string | null
  /** false si la cuenta solo entra con Google (aún no creó contraseña). */
  hasPassword: boolean
}

type SessionResponse = {
  usuario: {
    id: string
    nombre: string
    email: string
    rol: AuthRole
    telefono: string | null
    avatarUrl: string | null
    tienePassword: boolean
  }
}

/** Usuario de la sesión actual (cookie con el JWT) o null. Cacheado por request. */
export const getCurrentUser = cache(async function getCurrentUser(): Promise<AuthUser | null> {
  if (!(await getSessionToken())) return null

  const data = await apiOrNull<SessionResponse>("/auth/session")
  const u = data?.usuario
  if (!u || !["admin", "cliente", "superadmin"].includes(u.rol)) return null

  return {
    id: u.id,
    email: u.email,
    role: u.rol,
    displayName: u.nombre || u.email.split("@")[0] || "Usuario",
    avatarUrl: u.avatarUrl ?? null,
    phone: u.telefono ?? null,
    hasPassword: Boolean(u.tienePassword),
  }
})

/** Página de inicio de cada rol. */
export function homeForRole(role: AuthRole): string {
  if (role === "admin") return "/dashboard"
  if (role === "superadmin") return "/superadmin"
  return "/catalogo"
}
