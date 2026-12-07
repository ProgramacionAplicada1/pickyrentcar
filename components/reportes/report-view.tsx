import { HugeiconsIcon } from "@hugeicons/react";
import {
  ArrowDownRight01Icon,
  ArrowUpRight01Icon,
  BarChartIcon,
  Calendar01Icon,
  Car01Icon,
  UserGroupIcon,
} from "@hugeicons/core-free-icons";

import { PageContainer, PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { formatCurrency } from "@/lib/utils/formatCurrency";
import {
  RESERVATION_STATUS_LABELS,
  type ReservationStatus,
} from "@/lib/vehicles/reservation-status";
import { getAnnualReport, type AnnualReport } from "@/services/reports";

import { GraficoIngresos } from "./grafico-ingresos";
import { PrintButton } from "./print-button";
import { YearSelect } from "./year-select";

// Mismos colores que las insignias de estado de Reservas.
const STATUS_TONE: Record<ReservationStatus, { bar: string; dot: string }> = {
  pendiente: { bar: "bg-tone-amber", dot: "bg-tone-amber" },
  pendiente_pago: { bar: "bg-tone-orange", dot: "bg-tone-orange" },
  confirmada: { bar: "bg-tone-teal", dot: "bg-tone-teal" },
  activa: { bar: "bg-tone-emerald", dot: "bg-tone-emerald" },
  finalizada: { bar: "bg-tone-blue", dot: "bg-tone-blue" },
  cancelada: { bar: "bg-tone-red", dot: "bg-tone-red" },
};

const numero = new Intl.NumberFormat("es-DO");

export async function ReportesVista({ year }: { year?: number }) {
  const report = await getAnnualReport(year);

  return (
    <PageContainer>
      <PageHeader
        title="Reportes"
        description="Ingresos, reservas y rendimiento de tu flota en el año."
        actions={
          <div className="print-hide flex items-center gap-2">
            <YearSelect years={report.years} value={report.year} />
            <PrintButton fileName={`Reporte PickyRentCar ${report.year}`} />
          </div>
        }
      />

      {/* Solo en la hoja impresa: de quién es el reporte y cuándo se generó. */}
      <p className="print-only text-sm text-muted-foreground">
        PickyRentCar · Reporte anual {report.year} · Generado el{" "}
        {new Intl.DateTimeFormat("es-DO", {
          dateStyle: "long",
          timeStyle: "short",
          timeZone: "America/Santo_Domingo",
        }).format(new Date())}
      </p>

      <KeyFigures report={report} />

      <div className="grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <IncomeCard report={report} />
        <StatusCard report={report} />
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <VehiclesCard report={report} />
        <ClientsCard report={report} />
      </div>
    </PageContainer>
  );
}

/** Cifras clave del año en una sola banda (no cuatro tarjetas sueltas). */
function KeyFigures({ report }: { report: AnnualReport }) {
  const { ingresos, ingresosAnterior, year } = report;
  const cambio = ingresosAnterior > 0 ? (ingresos - ingresosAnterior) / ingresosAnterior : null;

  return (
    <Card className="overflow-hidden py-0">
      {/* gap-px sobre el color del borde: divisores finos en cualquier columna. */}
      <dl className="grid gap-px bg-border sm:grid-cols-2 lg:grid-cols-4">
        <Figure label={`Ingresos ${year}`} value={formatCurrency(ingresos)}>
          {cambio === null ? (
            <span>Sin ingresos en {year - 1} para comparar</span>
          ) : (
            <span className="flex items-center gap-1.5">
              <Badge variant={cambio >= 0 ? "emerald" : "red"}>
                <HugeiconsIcon
                  icon={cambio >= 0 ? ArrowUpRight01Icon : ArrowDownRight01Icon}
                  strokeWidth={2}
                  data-icon="inline-start"
                />
                {Math.abs(Math.round(cambio * 100))}%
              </Badge>
              frente a {year - 1}
            </span>
          )}
        </Figure>
        <Figure label="Reservas" value={numero.format(report.reservas)}>
          {report.canceladas > 0
            ? `${numero.format(report.canceladas)} canceladas aparte`
            : "Sin cancelaciones"}
        </Figure>
        <Figure label="Días rentados" value={numero.format(report.diasRentados)}>
          Confirmadas, en curso y finalizadas
        </Figure>
        <Figure label="Ticket promedio" value={formatCurrency(report.ticketPromedio)}>
          {report.pagosCompletados === 1
            ? "Sobre 1 pago completado"
            : `Sobre ${numero.format(report.pagosCompletados)} pagos completados`}
        </Figure>
      </dl>
    </Card>
  );
}

function Figure({
  label,
  value,
  children,
}: {
  label: string;
  value: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1 bg-card px-5 py-4">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="text-2xl font-semibold tracking-tight tabular-nums">{value}</dd>
      <dd className="text-xs text-muted-foreground">{children}</dd>
    </div>
  );
}

function IncomeCard({ report }: { report: AnnualReport }) {
  const hasIncome = report.ingresos > 0;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Ingresos por mes</CardTitle>
        <CardDescription>Pagos completados en {report.year}, por fecha de pago.</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {hasIncome ? (
          <>
            <dl className="flex flex-wrap gap-x-8 gap-y-2 text-sm">
              <div className="flex flex-col">
                <dt className="text-muted-foreground">Mejor mes</dt>
                <dd className="font-medium tabular-nums">
                  {report.mejorMes
                    ? `${report.mejorMes.mes} · ${formatCurrency(report.mejorMes.ingresos)}`
                    : "—"}
                </dd>
              </div>
              <div className="flex flex-col">
                <dt className="text-muted-foreground">Promedio mensual</dt>
                <dd className="font-medium tabular-nums">
                  {formatCurrency(report.promedioMensual)}
                </dd>
              </div>
            </dl>
            <GraficoIngresos data={report.meses} />
          </>
        ) : (
          <ReportEmpty
            icon={BarChartIcon}
            title={`Sin ingresos en ${report.year}`}
            description="Cuando confirmes pagos de tus clientes, aparecerán aquí mes a mes."
          />
        )}
      </CardContent>
    </Card>
  );
}

function StatusCard({ report }: { report: AnnualReport }) {
  const total = report.estados.reduce((acc, e) => acc + e.cantidad, 0);
  const visibles = report.estados.filter((e) => e.cantidad > 0);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Reservas por estado</CardTitle>
        <CardDescription>
          {total === 1 ? "1 reserva" : `${numero.format(total)} reservas`} con recogida en{" "}
          {report.year}.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-5">
        {total > 0 ? (
          <>
            <div
              className="flex h-3 w-full gap-0.5 overflow-hidden rounded-full bg-muted"
              role="img"
              aria-label={visibles
                .map((e) => `${RESERVATION_STATUS_LABELS[e.status]}: ${e.cantidad}`)
                .join(", ")}
            >
              {visibles.map((e) => (
                <span
                  key={e.status}
                  className={cn("h-full", STATUS_TONE[e.status].bar)}
                  style={{ width: `${(e.cantidad / total) * 100}%` }}
                />
              ))}
            </div>
            <ul className="flex flex-col gap-2.5 text-sm">
              {report.estados.map((e) => (
                <li
                  key={e.status}
                  className={cn(
                    "flex items-center gap-2.5",
                    e.cantidad === 0 && "text-muted-foreground",
                  )}
                >
                  <span
                    className={cn(
                      "size-2.5 shrink-0 rounded-full",
                      e.cantidad > 0 ? STATUS_TONE[e.status].dot : "bg-muted",
                    )}
                  />
                  <span className="flex-1 truncate">{RESERVATION_STATUS_LABELS[e.status]}</span>
                  <span className="font-medium tabular-nums">{numero.format(e.cantidad)}</span>
                  <span className="w-10 text-right text-xs text-muted-foreground tabular-nums">
                    {Math.round((e.cantidad / total) * 100)}%
                  </span>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <ReportEmpty
            icon={Calendar01Icon}
            title={`Sin reservas en ${report.year}`}
            description="Aquí verás cuántas reservas están pendientes, pagadas, en curso o canceladas."
          />
        )}
      </CardContent>
    </Card>
  );
}

function VehiclesCard({ report }: { report: AnnualReport }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Rendimiento por vehículo</CardTitle>
        <CardDescription>
          Los 5 que más ingresan en {report.year}, de {numero.format(report.totalVehiculos)} en tu
          flota.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {report.vehiculos.length > 0 ? (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Vehículo</TableHead>
                <TableHead className="text-right">Reservas</TableHead>
                <TableHead className="text-right">Días</TableHead>
                <TableHead className="text-right">Ingresos</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {report.vehiculos.map((v) => (
                <TableRow key={v.id}>
                  <TableCell className="max-w-56">
                    <div className="truncate font-medium">{v.nombre}</div>
                    <div className="truncate text-xs text-muted-foreground">{v.detalle}</div>
                  </TableCell>
                  <TableCell className="text-right tabular-nums">{numero.format(v.reservas)}</TableCell>
                  <TableCell className="text-right tabular-nums">{numero.format(v.dias)}</TableCell>
                  <TableCell className="text-right font-medium tabular-nums">
                    {formatCurrency(v.ingresos)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        ) : (
          <ReportEmpty
            icon={Car01Icon}
            title={`Sin reservas en ${report.year}`}
            description="Cuando tus vehículos se reserven, verás cuáles rinden más."
          />
        )}
      </CardContent>
    </Card>
  );
}

function ClientsCard({ report }: { report: AnnualReport }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Mejores clientes</CardTitle>
        <CardDescription>
          Clientes con reservas en {report.year}, ordenados por lo que han pagado.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {report.clientes.length > 0 ? (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Cliente</TableHead>
                <TableHead className="text-right">Reservas</TableHead>
                <TableHead className="text-right">Pagado</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {report.clientes.map((c) => (
                <TableRow key={c.key}>
                  <TableCell className="max-w-64">
                    <div className="truncate font-medium">{c.nombre}</div>
                    {c.email ? (
                      <div className="truncate text-xs text-muted-foreground">{c.email}</div>
                    ) : null}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">{numero.format(c.reservas)}</TableCell>
                  <TableCell className="text-right tabular-nums">
                    {c.pagado > 0 ? (
                      <span className="font-medium">{formatCurrency(c.pagado)}</span>
                    ) : (
                      <span className="text-muted-foreground">Sin pagar</span>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        ) : (
          <ReportEmpty
            icon={UserGroupIcon}
            title={`Sin clientes en ${report.year}`}
            description="Aquí aparecerán los clientes que más reservan y pagan."
          />
        )}
      </CardContent>
    </Card>
  );
}

function ReportEmpty({
  icon,
  title,
  description,
}: {
  icon: React.ComponentProps<typeof HugeiconsIcon>["icon"];
  title: string;
  description: string;
}) {
  return (
    <Empty className="min-h-56 border border-dashed">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <HugeiconsIcon icon={icon} strokeWidth={2} />
        </EmptyMedia>
        <EmptyTitle>{title}</EmptyTitle>
        <EmptyDescription>{description}</EmptyDescription>
      </EmptyHeader>
    </Empty>
  );
}

export default ReportesVista;
