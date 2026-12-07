import type {
  Reservation,
  AdaptedReservationStatus,
  PaymentStatus,
  PaymentMethod,
} from "@/app/dashboard/reservas/data/mockReservations"
import { formatCurrency } from "@/lib/utils/formatCurrency"
import type { ReservationRow, ReservationStats } from "@/services/reservations"

// ============================================================================
// Status mapping (DB lowercase → mock Spanish capitalized)
// ============================================================================

export type ReservationPaymentInfo = {
  estado: "pendiente" | "completado" | "fallido" | "reembolsado"
  metodo_pago: string
}

function adaptStatus(
  dbStatus: string,
  latestPayment: ReservationPaymentInfo | undefined,
): AdaptedReservationStatus {
  switch (dbStatus) {
    case "pendiente":
      return "Pendiente";
    case "pendiente_pago":
      return latestPayment?.estado === "pendiente"
        ? "Pago en revisión"
        : "Por pagar";
    case "confirmada":
      return "Confirmada";
    case "activa":
      return "En curso";
    case "finalizada":
      return "Finalizada";
    case "cancelada":
      return "Cancelada";
    default:
      return "Pendiente";
  }
}

// ============================================================================
// Reservation adapter
// ============================================================================

function adaptPaymentStatus(
  latestPayment: ReservationPaymentInfo | undefined,
): PaymentStatus {
  switch (latestPayment?.estado) {
    case "completado":
      return "Pagado";
    case "pendiente":
      return "En revisión";
    case "fallido":
      return "Rechazado";
    default:
      return "Pendiente";
  }
}

function adaptPaymentMethod(
  latestPayment: ReservationPaymentInfo | undefined,
): PaymentMethod | "—" {
  const method = latestPayment?.metodo_pago;
  return method === "Efectivo" || method === "Transferencia" || method === "Tarjeta"
    ? method
    : "—";
}

export function adaptReservation(
  row: ReservationRow,
  latestPayment?: ReservationPaymentInfo,
): Reservation {
  return {
    id: row.id,
    numeroReserva: row.numero,
    cliente: row.client_name,
    correo: row.client_email ?? "",
    telefono: row.client_phone,
    fotoCliente: undefined,
    vehiculo: `${row.vehicle.brand} ${row.vehicle.model}`,
    tipoVehiculo: row.vehicle.category,
    placa: row.vehicle.plate,
    transmision:
      row.vehicle.transmission === "Manual" ? "Manual" : "Automático",
    combustible: ((): Reservation["combustible"] => {
      const ft = row.vehicle.fuel_type
      if (
        ft === "Gasolina" ||
        ft === "Diésel" ||
        ft === "Híbrido" ||
        ft === "Eléctrico"
      ) {
        return ft
      }
      return "Gasolina"
    })(),
    imagen: row.vehicle.image_urls[0] ?? "",
    fechaInicio: row.start_date,
    fechaFin: row.end_date,
    dias: row.days,
    precio: Number(row.total_price),
    estado: adaptStatus(row.status, latestPayment),
    metodoPago: adaptPaymentMethod(latestPayment),
    estadoPago: adaptPaymentStatus(latestPayment),
    ubicacion: row.location ?? "—",
  }
}

// ============================================================================
// Stats adapter
// ============================================================================

export type StatKey = "total" | "activas" | "hoy" | "facturado"

export type AdaptedReservationStat = {
  key: StatKey
  label: string
  value: string
  hint: string
}

export function adaptStats(stats: ReservationStats): AdaptedReservationStat[] {
  return [
    { key: "total", label: "Reservas totales", value: String(stats.total), hint: "Todas las reservas de tu flota" },
    { key: "activas", label: "Pagadas vigentes", value: String(stats.activas), hint: "Confirmadas y en curso" },
    { key: "hoy", label: "En curso hoy", value: String(stats.hoy), hint: "Rentas que incluyen la fecha de hoy" },
    { key: "facturado", label: "Facturado", value: formatCurrency(stats.facturado), hint: "Pagos completados" },
  ]
}
