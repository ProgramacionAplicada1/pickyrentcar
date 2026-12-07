/**
 * Respuestas del API (Prisma: camelCase, Decimal como texto, fechas ISO) y
 * conversión a las formas que ya usa la web (snake_case, como en Supabase).
 */

export type ApiVehicle = {
  id: string
  nombre: string | null
  plate?: string
  brand: string
  model: string
  year: number
  color?: string | null
  seats?: number | null
  status: string
  transmission: string
  fuelType: string
  category: string
  dailyPrice?: string | number
  notes?: string | null
  imageUrls: string[]
  createdAt?: string
  updatedAt?: string
  esFavorito?: boolean
  /** Empresa del dueño (solo en el catálogo público). */
  empresa?: string | null
}

export type ApiPago = {
  id: string
  reservationId?: string
  monto: string | number
  metodoPago: "Efectivo" | "Transferencia"
  estado: "pendiente" | "completado" | "fallido" | "reembolsado"
  referencia: string | null
  notas: string | null
  comprobantePath: string | null
  motivoRechazo: string | null
  createdById?: string | null
  createdAt: string
  updatedAt: string
}

export type ApiReservation = {
  id: string
  numero: string
  vehicleId: string
  clientId: string | null
  clientName: string
  clientEmail: string | null
  clientPhone: string | null
  startDate: string
  endDate: string
  days: number
  dailyPrice: string | number
  totalPrice: string | number
  status: string
  paymentDueAt: string | null
  notes: string | null
  location: string | null
  createdAt: string
  updatedAt: string
  vehiculo: ApiVehicle
  cliente: { id: string; nombre: string; email: string; telefono: string | null } | null
  /** Más reciente primero. */
  pagos: ApiPago[]
}

/** "2027-01-10T00:00:00.000Z" → "2027-01-10" (columnas date). */
export function toDateOnly(value: string): string {
  return value.slice(0, 10)
}

export function mapVehicle(v: ApiVehicle) {
  return {
    id: v.id,
    nombre: v.nombre ?? null,
    plate: v.plate ?? "",
    brand: v.brand,
    model: v.model,
    year: Number(v.year),
    color: v.color ?? null,
    seats: v.seats == null ? null : Number(v.seats),
    status: v.status,
    transmission: v.transmission,
    fuel_type: v.fuelType,
    category: v.category,
    daily_price: Number(v.dailyPrice ?? 0),
    notes: v.notes ?? null,
    image_urls: Array.isArray(v.imageUrls) ? v.imageUrls : [],
    empresa: v.empresa ?? null,
    created_at: v.createdAt ?? "",
    updated_at: v.updatedAt ?? "",
  }
}

export function mapPago(p: ApiPago, reservationId?: string) {
  return {
    id: p.id,
    reservation_id: p.reservationId ?? reservationId ?? "",
    monto: Number(p.monto),
    metodo_pago: p.metodoPago,
    estado: p.estado,
    referencia: p.referencia ?? null,
    notas: p.notas ?? null,
    comprobante_path: p.comprobantePath ?? null,
    motivo_rechazo: p.motivoRechazo ?? null,
    created_by: p.createdById ?? null,
    created_at: p.createdAt,
    updated_at: p.updatedAt,
  }
}

export function mapReservationBase(r: ApiReservation) {
  return {
    id: r.id,
    numero: r.numero,
    vehicle_id: r.vehicleId,
    client_id: r.clientId,
    client_name: r.clientName,
    client_email: r.clientEmail ?? null,
    client_phone: r.clientPhone ?? "",
    start_date: toDateOnly(r.startDate),
    end_date: toDateOnly(r.endDate),
    days: Number(r.days),
    daily_price: Number(r.dailyPrice),
    total_price: Number(r.totalPrice),
    status: r.status,
    payment_due_at: r.paymentDueAt ?? null,
    notes: r.notes ?? null,
    location: r.location ?? null,
    created_at: r.createdAt,
    updated_at: r.updatedAt,
  }
}
