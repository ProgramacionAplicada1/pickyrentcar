import Link from "next/link"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  Add01Icon,
  ArrowRight01Icon,
  Calendar01Icon,
  Car01Icon,
  MoneyBag01Icon,
  Tick02Icon,
  Time01Icon,
  Wrench01Icon,
} from "@hugeicons/core-free-icons"

import { PageContainer, PageHeader } from "@/components/page-header"
import { StatCard, StatGrid } from "@/components/stat-card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { Progress, ProgressLabel, ProgressValue } from "@/components/ui/progress"
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemMedia,
  ItemTitle,
} from "@/components/ui/item"
import { getCurrentUser } from "@/services/auth"
import { listPagos } from "@/services/payments"
import { listReservations } from "@/services/reservations"
import { getVehicleStats } from "@/services/vehicles"

function formatToday() {
  const formatted = new Intl.DateTimeFormat("es-DO", {
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(new Date())
  return formatted.charAt(0).toUpperCase() + formatted.slice(1)
}

function percent(value: number, total: number) {
  return total > 0 ? Math.round((value / total) * 100) : 0
}

export default async function DashboardPage() {
  const [vehicleStats, user, reservations, pagos] = await Promise.all([
    getVehicleStats(),
    getCurrentUser(),
    listReservations(),
    listPagos(),
  ])
  const { total, available, inUse, maintenance } = vehicleStats
  const firstName = user?.displayName?.split(" ")[0] ?? "de nuevo"

  const pendingApproval = reservations.filter((r) => r.status === "pendiente").length
  const paymentsToReview = pagos.filter((p) => p.estado === "pendiente").length
  const toDeliver = reservations.filter((r) => r.status === "confirmada").length

  const tasks = [
    {
      title: "Reservas por aprobar",
      description: "Solicitudes nuevas de clientes.",
      count: pendingApproval,
      href: "/dashboard/reservas",
      icon: Calendar01Icon,
    },
    {
      title: "Pagos por revisar",
      description: "Transferencias o efectivo reportados.",
      count: paymentsToReview,
      href: "/dashboard/pagos",
      icon: MoneyBag01Icon,
    },
    {
      title: "Vehículos por entregar",
      description: "Reservas pagadas y confirmadas.",
      count: toDeliver,
      href: "/dashboard/reservas",
      icon: Car01Icon,
    },
  ]

  return (
    <PageContainer>
      <PageHeader
        title={`Hola, ${firstName}`}
        description={formatToday()}
        actions={
          <Button nativeButton={false} render={<Link href="/dashboard/vehicles/new" />}>
            <HugeiconsIcon icon={Add01Icon} strokeWidth={2} data-icon="inline-start" />
            Crear vehículo
          </Button>
        }
      />

      <StatGrid>
        <StatCard label="Total vehículos" value={total} icon={Car01Icon} hint="Flota registrada" tone="blue" />
        <StatCard
          label="Disponibles"
          value={available}
          icon={Tick02Icon}
          tone="emerald"
          hint={`${percent(available, total)}% de la flota`}
        />
        <StatCard
          label="En uso"
          value={inUse}
          icon={Time01Icon}
          tone="amber"
          hint={`${percent(inUse, total)}% de la flota`}
        />
        <StatCard
          label="Mantenimiento"
          value={maintenance}
          icon={Wrench01Icon}
          tone="red"
          hint={`${percent(maintenance, total)}% de la flota`}
        />
      </StatGrid>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Pendientes</CardTitle>
            <CardDescription>Lo que necesita tu atención hoy.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-2">
            {tasks.map((task) => (
              <Item key={task.title} variant="outline" render={<Link href={task.href} />}>
                <ItemMedia variant="icon">
                  <HugeiconsIcon icon={task.icon} strokeWidth={2} />
                </ItemMedia>
                <ItemContent>
                  <ItemTitle>{task.title}</ItemTitle>
                  <ItemDescription>{task.description}</ItemDescription>
                </ItemContent>
                <ItemActions>
                  <Badge variant={task.count > 0 ? "default" : "secondary"}>{task.count}</Badge>
                  <HugeiconsIcon icon={ArrowRight01Icon} strokeWidth={2} />
                </ItemActions>
              </Item>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Estado de la flota</CardTitle>
            <CardDescription>
              {total > 0
                ? `Distribución de tus ${total} vehículo${total === 1 ? "" : "s"} por estado.`
                : "Aún no tienes vehículos registrados."}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {total > 0 ? (
              <div className="flex flex-col gap-5">
                {[
                  { label: "Disponibles", value: available },
                  { label: "En uso", value: inUse },
                  { label: "Mantenimiento", value: maintenance },
                ].map((row) => (
                  <Progress key={row.label} value={percent(row.value, total)}>
                    <ProgressLabel>
                      {row.label} ({row.value})
                    </ProgressLabel>
                    <ProgressValue className="ml-auto" />
                  </Progress>
                ))}
              </div>
            ) : (
              <Empty className="p-6">
                <EmptyHeader>
                  <EmptyMedia variant="icon">
                    <HugeiconsIcon icon={Car01Icon} strokeWidth={2} />
                  </EmptyMedia>
                  <EmptyTitle>Sin vehículos</EmptyTitle>
                  <EmptyDescription>
                    Crea tu primer vehículo para empezar a recibir reservas.
                  </EmptyDescription>
                </EmptyHeader>
                <EmptyContent>
                  <Button nativeButton={false} render={<Link href="/dashboard/vehicles/new" />}>
                    Crear primer vehículo
                  </Button>
                </EmptyContent>
              </Empty>
            )}
          </CardContent>
        </Card>
      </div>
    </PageContainer>
  )
}
