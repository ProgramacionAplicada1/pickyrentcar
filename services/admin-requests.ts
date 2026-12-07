import { apiOrNull } from "@/lib/api/server"

export type AdminRequestStatus = "pendiente" | "aprobada" | "rechazada"

export type AdminRequest = {
  id: string
  nombreNegocio: string
  telefono: string | null
  mensaje: string | null
  estado: AdminRequestStatus
  motivoRechazo: string | null
  revisadoAt: string | null
  createdAt: string
}

export type AdminRequestWithUser = AdminRequest & {
  usuario: { id: string; nombre: string; email: string; telefono: string | null; rol: string }
  revisadoPor: { id: string; nombre: string } | null
}

/** Última solicitud del cliente con sesión para ser admin (o null). */
export async function getMyAdminRequest(): Promise<AdminRequest | null> {
  return apiOrNull<AdminRequest | null>("/solicitudes-admin/mia")
}

/** Solicitudes por estado (solo superadmin). */
export async function listAdminRequests(
  estado: AdminRequestStatus = "pendiente",
): Promise<AdminRequestWithUser[]> {
  return (await apiOrNull<AdminRequestWithUser[]>(`/superadmin/solicitudes?estado=${estado}`)) ?? []
}

export type SystemUserRole = "cliente" | "admin" | "superadmin"

export type SystemUser = {
  id: string
  nombre: string
  email: string
  telefono: string | null
  rol: SystemUserRole
  createdAt: string
  _count: { vehiculos: number }
}

/** Usuarios del sistema, los más recientes primero (solo superadmin; el API devuelve hasta 100). */
export async function listSystemUsers(): Promise<SystemUser[]> {
  return (await apiOrNull<SystemUser[]>("/superadmin/usuarios")) ?? []
}
