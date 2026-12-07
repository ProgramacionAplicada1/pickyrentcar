"use server"

import { revalidatePath } from "next/cache"

import { api, errorMessage } from "@/lib/api/server"

type Result = { ok: true } | { ok: false; error: string }

/** El cliente pide ser admin (dueño de flota). Una pendiente a la vez. */
export async function createAdminRequestAction(input: {
  nombreNegocio: string
  telefono: string
  mensaje: string
}): Promise<Result> {
  try {
    await api("/solicitudes-admin", {
      method: "POST",
      body: {
        nombreNegocio: input.nombreNegocio.trim(),
        telefono: input.telefono.trim() || undefined,
        mensaje: input.mensaje.trim() || undefined,
      },
    })
  } catch (error) {
    return { ok: false, error: errorMessage(error, "No se pudo enviar la solicitud.") }
  }
  revalidatePath("/solicitar-admin")
  return { ok: true }
}

export async function approveAdminRequestAction(id: string): Promise<Result> {
  try {
    await api(`/superadmin/solicitudes/${encodeURIComponent(id)}/aprobar`, { method: "PUT" })
  } catch (error) {
    return { ok: false, error: errorMessage(error, "No se pudo aprobar la solicitud.") }
  }
  revalidatePath("/superadmin")
  return { ok: true }
}

export async function rejectAdminRequestAction(id: string, motivo: string): Promise<Result> {
  if (motivo.trim().length < 3) return { ok: false, error: "Escribe el motivo del rechazo." }
  try {
    await api(`/superadmin/solicitudes/${encodeURIComponent(id)}/rechazar`, {
      method: "PUT",
      body: { motivo: motivo.trim() },
    })
  } catch (error) {
    return { ok: false, error: errorMessage(error, "No se pudo rechazar la solicitud.") }
  }
  revalidatePath("/superadmin")
  return { ok: true }
}
