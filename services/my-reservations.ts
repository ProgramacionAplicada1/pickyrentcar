import { apiOrNull } from "@/lib/api/server"
import {
  mapReservationBase,
  mapVehicle,
  type ApiReservation,
} from "@/lib/api/types"

export type MyReservationVehicle = {
  id: string
  nombre: string | null
  brand: string
  model: string
  year: number
  plate: string
  category: string
  transmission: string
  fuel_type: string
  image_urls: string[]
}

export type MyReservation = {
  id: string
  numero: string
  vehicle_id: string
  client_name: string
  client_email: string | null
  client_phone: string | null
  start_date: string
  end_date: string
  days: number
  daily_price: number
  total_price: number
  status: string
  payment_due_at: string | null
  notes: string | null
  location: string | null
  created_at: string
  updated_at: string
  vehicle: MyReservationVehicle | null
  /** Último pago reportado (pendiente, completado o rechazado). */
  latest_payment: MyReservationPayment | null
}

export type MyReservationPayment = {
  id: string
  estado: "pendiente" | "completado" | "fallido" | "reembolsado"
  metodo_pago: string
  referencia: string | null
  motivo_rechazo: string | null
  created_at: string
}

function toMyReservation(r: ApiReservation): MyReservation {
  const base = mapReservationBase(r)
  const v = r.vehiculo ? mapVehicle(r.vehiculo) : null
  const latest = r.pagos?.[0]
  return {
    ...base,
    client_phone: base.client_phone || null,
    vehicle: v && {
      id: v.id,
      nombre: v.nombre,
      brand: v.brand,
      model: v.model,
      year: v.year,
      plate: v.plate,
      category: v.category,
      transmission: v.transmission,
      fuel_type: v.fuel_type,
      image_urls: v.image_urls,
    },
    latest_payment: latest
      ? {
          id: latest.id,
          estado: latest.estado,
          metodo_pago: latest.metodoPago,
          referencia: latest.referencia ?? null,
          motivo_rechazo: latest.motivoRechazo ?? null,
          created_at: latest.createdAt,
        }
      : null,
  }
}

/** Reservas del cliente con sesión (el API vence antes las por pagar caducadas). */
export async function listMyReservations(): Promise<MyReservation[]> {
  const data = await apiOrNull<ApiReservation[]>("/reservas/mis-reservas")
  return (data ?? []).map(toMyReservation)
}

export async function getMyReservationById(
  reservationId: string,
): Promise<MyReservation | null> {
  const data = await apiOrNull<ApiReservation>(
    `/reservas/mis-reservas/${encodeURIComponent(reservationId)}`,
  )
  return data ? toMyReservation(data) : null
}
