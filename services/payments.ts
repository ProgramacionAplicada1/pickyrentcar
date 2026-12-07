import { revalidatePath } from "next/cache"

import { ApiError, api, apiOrNull } from "@/lib/api/server"
import { mapPago, type ApiPago } from "@/lib/api/types"
import { listReservationPayments } from "@/services/reservations"

// ============================================================================
// Types
// ============================================================================

export const PAGO_ESTADOS = [
  "pendiente",
  "completado",
  "fallido",
  "reembolsado",
] as const

export type PagoEstado = (typeof PAGO_ESTADOS)[number]

export const PAGO_METODOS = ["Efectivo", "Transferencia"] as const
export type PagoMetodo = (typeof PAGO_METODOS)[number]

export type PagoRow = {
  id: string
  reservation_id: string
  monto: number
  metodo_pago: PagoMetodo
  estado: PagoEstado
  referencia: string | null
  notas: string | null
  comprobante_path: string | null
  motivo_rechazo: string | null
  created_by: string | null
  created_at: string
  updated_at: string
}

export type PagoRowWithReservation = PagoRow & {
  reservation: {
    numero: string
    client_name: string
    total_price: number
    status: string
  } | null
}

export type CreatePagoInput = {
  reservation_id: string
  monto: number
  metodo_pago: PagoMetodo
  estado?: PagoEstado
  referencia?: string | null
  notas?: string | null
  comprobante_path?: string | null
}

export type PagoMutationResult = { ok: true } | { ok: false; error: string }

export type PaymentDetails = {
  banco: string | null
  tipo_cuenta: string | null
  numero_cuenta: string | null
  titular_cuenta: string | null
}

type ApiPagoWithReservation = ApiPago & {
  reservationId: string
  reserva: {
    numero: string
    clientName: string
    totalPrice: string | number
    status: string
  } | null
}

function revalidatePaymentPaths(reservationId?: string) {
  revalidatePath("/dashboard")
  revalidatePath("/dashboard/reservas")
  revalidatePath("/dashboard/pagos")
  revalidatePath("/dashboard/clientes")
  revalidatePath("/mis-reservas")
  if (reservationId) {
    revalidatePath(`/dashboard/reservas/${reservationId}`)
    revalidatePath(`/mis-reservas/${reservationId}`)
  }
}

function failure(error: unknown, fallback: string): { ok: false; error: string } {
  return {
    ok: false,
    error: error instanceof ApiError && error.status < 500 ? error.message : fallback,
  }
}

// ============================================================================
// Queries
// ============================================================================

/** Pagos de las reservas de los vehículos del admin (el más reciente primero). */
export async function listPagos(): Promise<PagoRowWithReservation[]> {
  const data = await apiOrNull<ApiPagoWithReservation[]>("/pagos")
  return (data ?? []).map((row) => ({
    ...mapPago(row),
    reservation: row.reserva
      ? {
          numero: row.reserva.numero,
          client_name: row.reserva.clientName,
          total_price: Number(row.reserva.totalPrice),
          status: row.reserva.status,
        }
      : null,
  }))
}

export async function listPagosByReservation(
  reservationId: string,
): Promise<PagoRow[]> {
  return listReservationPayments(reservationId)
}

/** Datos bancarios del dueño del vehículo de una reserva propia por pagar. */
export async function getPaymentDetails(
  reservationId: string,
): Promise<PaymentDetails | null> {
  const data = await apiOrNull<{
    banco: string | null
    tipoCuenta: string | null
    numeroCuenta: string | null
    titularCuenta: string | null
  }>(`/reservas/mis-reservas/${encodeURIComponent(reservationId)}/datos-pago`)
  if (!data) return null
  return {
    banco: data.banco,
    tipo_cuenta: data.tipoCuenta,
    numero_cuenta: data.numeroCuenta,
    titular_cuenta: data.titularCuenta,
  }
}

/** URL temporal (10 min) para ver un comprobante privado. */
export async function getComprobanteUrl(
  path: string | null,
): Promise<string | null> {
  if (!path) return null
  const data = await apiOrNull<{ url: string }>(
    `/archivos/comprobantes/url?path=${encodeURIComponent(path)}`,
  )
  return data?.url ?? null
}

export async function getIncomeByMonth(
  year: number = new Date().getFullYear(),
) {
  const pagos = await listPagos()

  const meses = [
    "Ene", "Feb", "Mar", "Abr", "May", "Jun",
    "Jul", "Ago", "Sep", "Oct", "Nov", "Dic",
  ]

  const ingresos = Array.from({ length: 12 }, (_, index) => ({
    mes: meses[index],
    ingresos: 0,
  }))

  pagos.forEach((pago) => {
    if (pago.estado !== "completado") return
    const fecha = new Date(pago.created_at)
    if (fecha.getFullYear() !== year) return
    ingresos[fecha.getMonth()].ingresos += pago.monto
  })

  return ingresos
}

// ============================================================================
// Mutations
// ============================================================================

/** El cliente informa su pago (Transferencia o Efectivo). El API toma el monto de la reserva. */
export async function createPago(
  input: CreatePagoInput,
): Promise<PagoMutationResult> {
  if (!input.reservation_id) {
    return { ok: false, error: "Selecciona una reserva." }
  }
  if (!PAGO_METODOS.includes(input.metodo_pago)) {
    return { ok: false, error: "Método de pago inválido." }
  }

  try {
    await api("/pagos", {
      method: "POST",
      body: {
        reservationId: input.reservation_id,
        metodoPago: input.metodo_pago,
        referencia: input.referencia ?? undefined,
        notas: input.notas ?? undefined,
        comprobantePath: input.comprobante_path ?? undefined,
      },
    })
  } catch (error) {
    return failure(error, "El pago no pudo ser registrado. Inténtalo de nuevo.")
  }

  revalidatePaymentPaths(input.reservation_id)
  return { ok: true }
}

/**
 * El admin confirma que recibió el pago: pago → completado y
 * reserva pendiente_pago → confirmada (en una transacción del API).
 */
export async function confirmPago(pagoId: string): Promise<PagoMutationResult> {
  try {
    await api(`/pagos/${encodeURIComponent(pagoId)}/confirmar`, { method: "PUT" })
  } catch (error) {
    if (error instanceof ApiError && error.message.includes("no está pendiente de pago")) {
      return { ok: false, error: "La reserva ya no está por pagar (puede haber sido cancelada)." }
    }
    if (error instanceof ApiError && error.message.includes("El pago no está pendiente")) {
      return { ok: false, error: "Este pago ya fue revisado." }
    }
    return failure(error, "No se pudo confirmar el pago.")
  }

  revalidatePaymentPaths()
  return { ok: true }
}

/**
 * El admin rechaza el pago (no llegó, referencia incorrecta…). El cliente ve
 * el motivo y recibe un plazo nuevo de 48 h para volver a pagar.
 */
export async function rejectPago(
  pagoId: string,
  motivo: string,
): Promise<PagoMutationResult> {
  const reason = motivo.trim()
  if (reason.length < 3) {
    return { ok: false, error: "Indica el motivo del rechazo." }
  }

  try {
    await api(`/pagos/${encodeURIComponent(pagoId)}/rechazar`, {
      method: "PUT",
      body: { motivoRechazo: reason.slice(0, 500) },
    })
  } catch (error) {
    if (error instanceof ApiError && error.message.includes("El pago no está pendiente")) {
      return { ok: false, error: "Este pago ya fue revisado." }
    }
    return failure(error, "No se pudo rechazar el pago.")
  }

  revalidatePaymentPaths()
  return { ok: true }
}

/** Compatibilidad: completado → confirmPago, fallido → rejectPago. */
export async function updatePagoEstado(
  pagoId: string,
  estado: PagoEstado,
): Promise<PagoMutationResult> {
  if (estado === "completado") return confirmPago(pagoId)
  if (estado === "fallido") return rejectPago(pagoId, "Pago rechazado por el administrador.")
  return { ok: false, error: "Estado de pago no soportado." }
}
