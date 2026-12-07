"use server"

import { revalidatePath } from "next/cache"

import { api, errorMessage } from "@/lib/api/server"

type Result = { ok: true } | { ok: false; error: string }

/** Nombre, teléfono y foto de la cuenta con sesión (cualquier rol). */
export async function updateAccountAction(input: {
  nombre: string
  telefono: string | null
  avatarUrl?: string | null
}): Promise<Result> {
  try {
    await api("/cuenta", { method: "PUT", body: input })
  } catch (error) {
    return { ok: false, error: errorMessage(error, "No se pudieron guardar los cambios.") }
  }
  // El nombre y la foto se muestran en los encabezados de todas las páginas.
  revalidatePath("/", "layout")
  return { ok: true }
}

/** Datos bancarios del dueño de flota (los ven sus clientes al pagar). */
/** El admin pone o quita el nombre de su empresa (vacío lo quita). */
export async function saveCompanyNameAction(nombre: string): Promise<Result> {
  const limpio = nombre.trim()
  if (limpio && limpio.length < 2) {
    return { ok: false, error: "El nombre debe tener al menos 2 caracteres." }
  }
  try {
    await api("/cuenta/banco", { method: "PUT", body: { nombreEmpresa: limpio || null } })
  } catch (error) {
    return { ok: false, error: errorMessage(error, "No pudimos guardar el nombre de la empresa.") }
  }
  revalidatePath("/catalogo", "layout")
  return { ok: true }
}

export async function saveBankDetailsAction(input: {
  banco: string
  tipo_cuenta: string
  numero_cuenta: string
  titular_cuenta: string
}): Promise<Result> {
  try {
    await api("/cuenta/banco", {
      method: "PUT",
      body: {
        banco: input.banco.trim() || null,
        tipoCuenta: input.tipo_cuenta || null,
        numeroCuenta: input.numero_cuenta.trim() || null,
        titularCuenta: input.titular_cuenta.trim() || null,
      },
    })
  } catch (error) {
    return { ok: false, error: errorMessage(error, "No pudimos guardar los datos bancarios.") }
  }
  return { ok: true }
}
