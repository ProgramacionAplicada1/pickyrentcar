import { apiOrNull } from "@/lib/api/server"

export type ClientProfile = {
  id: string
  fullName: string
  phone: string
  avatarUrl: string | null
  role: "admin" | "cliente" | "superadmin"
  createdAt: string
  updatedAt: string | null
}

type CuentaResponse = {
  usuario: {
    id: string
    nombre: string
    telefono: string | null
    avatarUrl: string | null
    rol: ClientProfile["role"]
    createdAt: string
  }
}

/** Perfil de la cuenta con sesión (cualquier rol). */
export async function getClientProfile(
  userId: string,
): Promise<ClientProfile | null> {
  const data = await apiOrNull<CuentaResponse>("/cuenta")
  const u = data?.usuario
  if (!u || u.id !== userId) return null

  return {
    id: u.id,
    fullName: u.nombre ?? "",
    phone: u.telefono ?? "",
    avatarUrl: u.avatarUrl ?? null,
    role: u.rol,
    createdAt: u.createdAt,
    updatedAt: null,
  }
}

export type BankDetailsValues = {
  banco: string
  tipo_cuenta: string
  numero_cuenta: string
  titular_cuenta: string
  /** Nombre de la empresa del admin (sale en el catálogo). */
  nombre_empresa: string
}

/** Datos del negocio del admin con sesión: empresa y cuenta (vacíos si no tiene). */
export async function getBankDetails(): Promise<BankDetailsValues> {
  const data = await apiOrNull<{
    banco: string | null
    tipoCuenta: string | null
    numeroCuenta: string | null
    titularCuenta: string | null
    nombreEmpresa?: string | null
  }>("/cuenta/banco")
  return {
    banco: data?.banco ?? "",
    tipo_cuenta: data?.tipoCuenta ?? "",
    numero_cuenta: data?.numeroCuenta ?? "",
    titular_cuenta: data?.titularCuenta ?? "",
    nombre_empresa: data?.nombreEmpresa ?? "",
  }
}
