import { HugeiconsIcon } from "@hugeicons/react";
import {
  BarChartIcon,
  Calendar01Icon,
  Car01Icon,
  DollarCircleIcon,
  UserGroupIcon,
} from "@hugeicons/core-free-icons";

import { PageContainer, PageHeader } from "@/components/page-header";
import { StatCard, StatGrid } from "@/components/stat-card";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { formatCurrency } from "@/lib/utils/formatCurrency";
import { getClientsByOwner } from "@/services/clients";
import { getIncomeByMonth } from "@/services/payments";
import { getReservationStats } from "@/services/reservations";
import { getMostRentedVehicles, getVehicleStats } from "@/services/vehicles";

import { GraficoIngresos } from "./grafico-ingresos";
import { VehiculosMasRentados } from "./vehiculos-mas-rentados";

export async function ReportesVista() {
  const year = new Date().getFullYear();
  const [ingresosPorMes, clientes, reservaciones, vehiculos, masAlquilados] =
    await Promise.all([
      getIncomeByMonth(year),
      getClientsByOwner(),
      getReservationStats(),
      getVehicleStats(),
      getMostRentedVehicles(),
    ]);

  const hasIncome = ingresosPorMes.some((mes) => mes.ingresos > 0);
  const rented = masAlquilados.filter((vehiculo) => vehiculo.reservas > 0);

  return (
    <PageContainer>
      <PageHeader
        title="Reportes"
        description="Ingresos, reservas y desempeño de tu flota."
      />

      <StatGrid>
        <StatCard label="Reservas" value={reservaciones.total} icon={Calendar01Icon} hint="Registradas en total" tone="blue" />
        <StatCard
          label="Ingresos"
          value={formatCurrency(reservaciones.facturado)}
          icon={DollarCircleIcon}
          tone="emerald"
          hint="Pagos completados"
        />
        <StatCard label="Vehículos" value={vehiculos.total} icon={Car01Icon} hint="En tu flota" tone="amber" />
        <StatCard label="Clientes" value={clientes.length} icon={UserGroupIcon} hint="Con al menos una reserva" tone="cyan" />
      </StatGrid>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Ingresos por mes</CardTitle>
            <CardDescription>Pagos completados en {year}.</CardDescription>
          </CardHeader>
          <CardContent>
            {hasIncome ? (
              <GraficoIngresos data={ingresosPorMes} />
            ) : (
              <ChartEmpty
                title="Sin ingresos todavía"
                description={`Aquí verás los pagos completados de ${year}, mes a mes.`}
              />
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Vehículos más alquilados</CardTitle>
            <CardDescription>Top 5 por número de reservas.</CardDescription>
          </CardHeader>
          <CardContent>
            {rented.length > 0 ? (
              <VehiculosMasRentados data={rented} />
            ) : (
              <ChartEmpty
                title="Sin reservas todavía"
                description="Aquí verás tus vehículos con más reservas."
              />
            )}
          </CardContent>
        </Card>
      </div>
    </PageContainer>
  );
}

function ChartEmpty({ title, description }: { title: string; description: string }) {
  return (
    <Empty className="h-72 border border-dashed">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <HugeiconsIcon icon={BarChartIcon} strokeWidth={2} />
        </EmptyMedia>
        <EmptyTitle>{title}</EmptyTitle>
        <EmptyDescription>{description}</EmptyDescription>
      </EmptyHeader>
    </Empty>
  );
}

export default ReportesVista;
