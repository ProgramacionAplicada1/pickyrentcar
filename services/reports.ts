import { apiOrNull } from "@/lib/api/server"
import type { ApiReservation, ApiVehicle } from "@/lib/api/types"
import {
  RESERVATION_STATUSES,
  type ReservationStatus,
} from "@/lib/vehicles/reservation-status"

/**
 * Reporte anual del dueño de flota. Todo sale de dos llamadas al API
 * (`/reservas`, que trae los pagos, y `/vehiculos`) y se calcula aquí.
 * - Ingresos: pagos completados, por fecha del pago (hora de RD).
 * - Reservas, días y estados: reservas cuya recogida cae en el año.
 */

const TZ = "America/Santo_Domingo"
const MESES = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"]
/** Rentas que sí ocurren (o ya ocurrieron): cuentan para días y clientes. */
const RENTADAS: ReservationStatus[] = ["confirmada", "activa", "finalizada"]

export type MonthIncome = { mes: string; ingresos: number; actual: boolean }

export type VehiclePerformance = {
  id: string
  nombre: string
  detalle: string
  reservas: number
  dias: number
  ingresos: number
}

export type ClientPerformance = {
  key: string
  nombre: string
  email: string | null
  reservas: number
  pagado: number
}

export type AnnualReport = {
  year: number
  years: number[]
  ingresos: number
  ingresosAnterior: number
  pagosCompletados: number
  ticketPromedio: number
  reservas: number
  canceladas: number
  diasRentados: number
  meses: MonthIncome[]
  mejorMes: MonthIncome | null
  promedioMensual: number
  estados: { status: ReservationStatus; cantidad: number }[]
  vehiculos: VehiclePerformance[]
  totalVehiculos: number
  clientes: ClientPerformance[]
}

/** Año y mes (0-11) de una fecha ISO en la hora de República Dominicana. */
function localYearMonth(iso: string): [number, number] {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: TZ,
    year: "numeric",
    month: "numeric",
  }).formatToParts(new Date(iso))
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value)
  return [get("year"), get("month") - 1]
}

/** Año de una columna date ("2027-05-10T00:00:00.000Z"). */
function dateYear(iso: string): number {
  return Number(iso.slice(0, 4))
}

export async function getAnnualReport(requestedYear?: number): Promise<AnnualReport> {
  const [reservas, vehiculos] = await Promise.all([
    apiOrNull<ApiReservation[]>("/reservas").then((r) => r ?? []),
    apiOrNull<ApiVehicle[]>("/vehiculos").then((v) => v ?? []),
  ])

  const [currentYear, currentMonth] = localYearMonth(new Date().toISOString())

  // Años con actividad (reservas o pagos) + el actual, del más reciente al más antiguo.
  const yearSet = new Set<number>([currentYear])
  for (const r of reservas) {
    yearSet.add(dateYear(r.startDate))
    for (const p of r.pagos ?? []) if (p.estado === "completado") yearSet.add(localYearMonth(p.createdAt)[0])
  }
  const years = [...yearSet].sort((a, b) => b - a)
  const year = requestedYear && yearSet.has(requestedYear) ? requestedYear : currentYear

  // --- Ingresos por mes (pagos completados) ---
  const montos = Array.from({ length: 12 }, () => 0)
  let ingresosAnterior = 0
  let pagosCompletados = 0
  const pagadoPorReserva = new Map<string, number>()

  for (const r of reservas) {
    for (const p of r.pagos ?? []) {
      if (p.estado !== "completado") continue
      const monto = Number(p.monto)
      const [y, m] = localYearMonth(p.createdAt)
      if (y === year) {
        montos[m] += monto
        pagosCompletados++
        pagadoPorReserva.set(r.id, (pagadoPorReserva.get(r.id) ?? 0) + monto)
      } else if (y === year - 1) {
        ingresosAnterior += monto
      }
    }
  }

  const meses: MonthIncome[] = montos.map((ingresos, i) => ({
    mes: MESES[i],
    ingresos,
    actual: year === currentYear && i === currentMonth,
  }))
  const ingresos = montos.reduce((a, b) => a + b, 0)
  const conIngresos = meses.filter((m) => m.ingresos > 0)
  const mejorMes = conIngresos.length
    ? conIngresos.reduce((best, m) => (m.ingresos > best.ingresos ? m : best))
    : null
  // Promedio sobre los meses transcurridos del año (todo el año si ya pasó).
  const mesesTranscurridos = year === currentYear ? currentMonth + 1 : year < currentYear ? 12 : 0
  const promedioMensual = mesesTranscurridos ? ingresos / mesesTranscurridos : 0

  // --- Reservas del año (por fecha de recogida) ---
  const delAno = reservas.filter((r) => dateYear(r.startDate) === year)
  const canceladas = delAno.filter((r) => r.status === "cancelada").length
  const rentadas = delAno.filter((r) => RENTADAS.includes(r.status as ReservationStatus))
  const diasRentados = rentadas.reduce((acc, r) => acc + Number(r.days), 0)

  const estados = RESERVATION_STATUSES.map((status) => ({
    status,
    cantidad: delAno.filter((r) => r.status === status).length,
  }))

  // --- Rendimiento por vehículo ---
  const porVehiculo = new Map<string, VehiclePerformance>()
  for (const v of vehiculos) {
    porVehiculo.set(v.id, {
      id: v.id,
      nombre: v.nombre || `${v.brand} ${v.model}`,
      detalle: `${v.brand} ${v.model} · ${v.year}`,
      reservas: 0,
      dias: 0,
      ingresos: 0,
    })
  }
  for (const r of delAno) {
    if (r.status === "cancelada") continue
    const fila = porVehiculo.get(r.vehicleId)
    if (!fila) continue
    fila.reservas++
    if (RENTADAS.includes(r.status as ReservationStatus)) fila.dias += Number(r.days)
  }
  for (const r of reservas) {
    const fila = porVehiculo.get(r.vehicleId)
    const pagado = pagadoPorReserva.get(r.id)
    if (fila && pagado) fila.ingresos += pagado
  }
  const vehiculosOrdenados = [...porVehiculo.values()]
    .filter((v) => v.reservas > 0 || v.ingresos > 0)
    .sort((a, b) => b.ingresos - a.ingresos || b.reservas - a.reservas)
    .slice(0, 5)

  // --- Mejores clientes (por lo pagado en el año) ---
  const porCliente = new Map<string, ClientPerformance>()
  for (const r of delAno) {
    if (r.status === "cancelada") continue
    const key = r.clientId ?? r.clientEmail?.toLowerCase() ?? r.clientPhone ?? r.id
    const fila = porCliente.get(key) ?? {
      key,
      nombre: r.clientName,
      email: r.clientEmail,
      reservas: 0,
      pagado: 0,
    }
    fila.reservas++
    porCliente.set(key, fila)
  }
  for (const r of reservas) {
    const pagado = pagadoPorReserva.get(r.id)
    if (!pagado) continue
    const key = r.clientId ?? r.clientEmail?.toLowerCase() ?? r.clientPhone ?? r.id
    const fila = porCliente.get(key)
    if (fila) fila.pagado += pagado
  }
  const clientes = [...porCliente.values()]
    .sort((a, b) => b.pagado - a.pagado || b.reservas - a.reservas)
    .slice(0, 5)

  return {
    year,
    years,
    ingresos,
    ingresosAnterior,
    pagosCompletados,
    ticketPromedio: pagosCompletados ? ingresos / pagosCompletados : 0,
    reservas: delAno.length - canceladas,
    canceladas,
    diasRentados,
    meses,
    mejorMes,
    promedioMensual,
    estados,
    vehiculos: vehiculosOrdenados,
    totalVehiculos: vehiculos.length,
    clientes,
  }
}
