import {
  Calendar01Icon,
  CheckmarkCircle02Icon,
  Clock01Icon,
  MoneyBag01Icon,
} from "@hugeicons/core-free-icons"

import { PageContainer, PageHeader } from "@/components/page-header"
import { StatCard, StatGrid, type StatTone } from "@/components/stat-card"
import {
  adaptReservation,
  adaptStats,
  type ReservationPaymentInfo,
  type StatKey,
} from "@/app/dashboard/reservas/lib/adapter"
import { ReservationsTable } from "@/app/dashboard/reservas/components/reservations-table"
import { listPagos } from "@/services/payments"
import { getReservationStats, listReservations } from "@/services/reservations"

export const metadata = {
  title: "Reservas · PickyRentCar",
}

const STAT_TONES: Record<StatKey, StatTone> = {
  total: "blue",
  activas: "emerald",
  hoy: "amber",
  facturado: "cyan",
}

const STAT_ICONS: Record<StatKey, typeof Calendar01Icon> = {
  total: Calendar01Icon,
  activas: CheckmarkCircle02Icon,
  hoy: Clock01Icon,
  facturado: MoneyBag01Icon,
}

export default async function ReservationsPage() {
  const [reservations, stats, pagos] = await Promise.all([
    listReservations(),
    getReservationStats(),
    listPagos(),
  ])

  // listPagos viene ordenado del más reciente al más antiguo.
  const latestPaymentByReservation = new Map<string, ReservationPaymentInfo>()
  for (const pago of pagos) {
    if (!latestPaymentByReservation.has(pago.reservation_id)) {
      latestPaymentByReservation.set(pago.reservation_id, pago)
    }
  }

  const adaptedReservations = reservations.map((row) =>
    adaptReservation(row, latestPaymentByReservation.get(row.id)),
  )

  return (
    <PageContainer>
      <PageHeader
        title="Reservas"
        description="Acepta solicitudes, sigue los pagos y gestiona la entrega de tus vehículos."
      />
      <StatGrid>
        {adaptStats(stats).map((stat) => (
          <StatCard
            key={stat.key}
            label={stat.label}
            value={stat.value}
            hint={stat.hint}
            icon={STAT_ICONS[stat.key]}
            tone={STAT_TONES[stat.key]}
          />
        ))}
      </StatGrid>
      <ReservationsTable reservations={adaptedReservations} />
    </PageContainer>
  )
}
