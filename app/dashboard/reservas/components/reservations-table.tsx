"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  Calendar01Icon,
  Cancel01Icon,
  CheckmarkCircle02Icon,
  Flag01Icon,
  Key01Icon,
  MoneyBag01Icon,
  MoreHorizontalIcon,
  Search01Icon,
  ViewIcon,
} from "@hugeicons/core-free-icons";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group";
import { Separator } from "@/components/ui/separator";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { formatCurrency } from "@/lib/utils/formatCurrency";
import {
  advanceReservationStatus,
  cancelReservation,
} from "@/app/dashboard/reservas/actions";

import type {
  AdaptedReservationStatus,
  PaymentStatus,
  Reservation,
} from "../data/mockReservations";

// ============================================================================
// Estados
// ============================================================================

type BadgeVariant = NonNullable<React.ComponentProps<typeof Badge>["variant"]>;

const STATUS_VARIANT: Record<AdaptedReservationStatus, BadgeVariant> = {
  Pendiente: "amber",
  "Por pagar": "orange",
  "Pago en revisión": "violet",
  Confirmada: "teal",
  "En curso": "emerald",
  Finalizada: "blue",
  Cancelada: "red",
};

const PAYMENT_VARIANT: Record<PaymentStatus, BadgeVariant> = {
  Pagado: "emerald",
  "En revisión": "amber",
  Pendiente: "orange",
  Rechazado: "red",
};

const TABS: { value: string; label: string; match: (r: Reservation) => boolean }[] = [
  { value: "todas", label: "Todas", match: () => true },
  { value: "pendientes", label: "Pendientes", match: (r) => r.estado === "Pendiente" },
  {
    value: "por-pagar",
    label: "Por pagar",
    match: (r) => r.estado === "Por pagar" || r.estado === "Pago en revisión",
  },
  { value: "confirmadas", label: "Confirmadas", match: (r) => r.estado === "Confirmada" },
  { value: "en-curso", label: "En curso", match: (r) => r.estado === "En curso" },
  { value: "finalizadas", label: "Finalizadas", match: (r) => r.estado === "Finalizada" },
  { value: "canceladas", label: "Canceladas", match: (r) => r.estado === "Cancelada" },
];

const ADVANCE_ACTION: Partial<
  Record<AdaptedReservationStatus, { label: string; icon: typeof Key01Icon }>
> = {
  Pendiente: { label: "Aceptar reserva", icon: CheckmarkCircle02Icon },
  Confirmada: { label: "Entregar vehículo", icon: Key01Icon },
  "En curso": { label: "Finalizar renta", icon: Flag01Icon },
};

const CANCELLABLE: AdaptedReservationStatus[] = [
  "Pendiente",
  "Por pagar",
  "Pago en revisión",
  "Confirmada",
];

function matchesQuery(reservation: Reservation, query: string): boolean {
  const q = query.toLowerCase().trim();
  if (!q) return true;
  return [
    reservation.cliente,
    reservation.correo,
    reservation.vehiculo,
    reservation.placa,
    reservation.numeroReserva,
  ].some((value) => value.toLowerCase().includes(q));
}

function formatDate(iso: string) {
  const [y, m, d] = iso.split("-").map(Number);
  if (!y || !m || !d) return iso;
  return new Date(y, m - 1, d).toLocaleDateString("es-DO", {
    day: "numeric",
    month: "short",
  });
}

// ============================================================================
// Componente
// ============================================================================

export function ReservationsTable({ reservations }: { reservations: Reservation[] }) {
  const [tab, setTab] = React.useState("todas");
  const [query, setQuery] = React.useState("");
  const [selected, setSelected] = React.useState<Reservation | null>(null);
  const [toCancel, setToCancel] = React.useState<Reservation | null>(null);

  const counts = React.useMemo(
    () =>
      Object.fromEntries(
        TABS.map((t) => [t.value, reservations.filter(t.match).length]),
      ) as Record<string, number>,
    [reservations],
  );

  const filtered = React.useMemo(() => {
    const active = TABS.find((t) => t.value === tab) ?? TABS[0];
    return reservations.filter((r) => active.match(r) && matchesQuery(r, query));
  }, [reservations, tab, query]);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <Tabs value={tab} onValueChange={(value) => setTab(String(value))}>
          <TabsList className="h-auto flex-wrap">
            {TABS.map((t) => (
              <TabsTrigger key={t.value} value={t.value}>
                {t.label}
                {counts[t.value] ? (
                  <Badge variant="secondary" className="ml-1">
                    {counts[t.value]}
                  </Badge>
                ) : null}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>

        <InputGroup className="lg:max-w-xs">
          <InputGroupAddon>
            <HugeiconsIcon icon={Search01Icon} strokeWidth={2} />
          </InputGroupAddon>
          <InputGroupInput
            value={query}
            onChange={(event) => setQuery(event.currentTarget.value)}
            placeholder="Buscar cliente, vehículo, placa o n.º"
            aria-label="Buscar reservas"
          />
        </InputGroup>
      </div>

      {filtered.length === 0 ? (
        <Empty className="border border-dashed">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <HugeiconsIcon icon={Calendar01Icon} strokeWidth={2} />
            </EmptyMedia>
            <EmptyTitle>No se encontraron reservas</EmptyTitle>
            <EmptyDescription>
              {reservations.length === 0
                ? "Cuando un cliente reserve uno de tus vehículos, aparecerá aquí."
                : "Prueba con otro término de búsqueda o cambia la pestaña."}
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <Card className="py-0">
          <CardContent className="px-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="px-4">Reserva</TableHead>
                  <TableHead>Cliente</TableHead>
                  <TableHead>Vehículo</TableHead>
                  <TableHead>Fechas</TableHead>
                  <TableHead className="text-right">Total</TableHead>
                  <TableHead>Estado</TableHead>
                  <TableHead>Pago</TableHead>
                  <TableHead className="px-4">
                    <span className="sr-only">Acciones</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((reservation) => (
                  <TableRow key={reservation.id}>
                    <TableCell className="px-4 font-mono text-xs">
                      {reservation.numeroReserva}
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col">
                        <span className="font-medium">{reservation.cliente}</span>
                        <span className="text-xs text-muted-foreground">
                          {reservation.telefono}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col">
                        <span>{reservation.vehiculo}</span>
                        <span className="font-mono text-xs text-muted-foreground">
                          {reservation.placa}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col">
                        <span>
                          {formatDate(reservation.fechaInicio)} – {formatDate(reservation.fechaFin)}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {reservation.dias} {reservation.dias === 1 ? "día" : "días"}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell className="text-right font-medium tabular-nums">
                      {formatCurrency(reservation.precio)}
                    </TableCell>
                    <TableCell>
                      <Badge variant={STATUS_VARIANT[reservation.estado]}>
                        {reservation.estado}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant={PAYMENT_VARIANT[reservation.estadoPago]}>
                        {reservation.estadoPago}
                      </Badge>
                    </TableCell>
                    <TableCell className="px-4 text-right">
                      <RowActions
                        reservation={reservation}
                        onView={() => setSelected(reservation)}
                        onCancel={() => setToCancel(reservation)}
                      />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      <ReservationSheet
        reservation={selected}
        reservations={reservations}
        onOpenChange={(open) => {
          if (!open) setSelected(null);
        }}
      />

      <CancelDialog
        reservation={toCancel}
        onOpenChange={(open) => {
          if (!open) setToCancel(null);
        }}
      />
    </div>
  );
}

// ============================================================================
// Acciones por fila
// ============================================================================

function RowActions({
  reservation,
  onView,
  onCancel,
}: {
  reservation: Reservation;
  onView: () => void;
  onCancel: () => void;
}) {
  const router = useRouter();
  const [pending, setPending] = React.useState(false);
  const advance = ADVANCE_ACTION[reservation.estado];
  const awaitingPayment =
    reservation.estado === "Por pagar" || reservation.estado === "Pago en revisión";

  async function handleAdvance() {
    setPending(true);
    const result = await advanceReservationStatus(reservation.id);
    setPending(false);
    if (!result.ok) {
      toast.error(result.error ?? "No se pudo actualizar la reserva.");
      return;
    }
    toast.success(
      reservation.estado === "Pendiente"
        ? "Reserva aceptada. El cliente tiene 48 h para pagar."
        : "Estado actualizado.",
    );
    router.refresh();
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button variant="ghost" size="icon-sm" aria-label="Acciones de la reserva" disabled={pending} />
        }
      >
        <HugeiconsIcon icon={MoreHorizontalIcon} strokeWidth={2} />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-48">
        <DropdownMenuGroup>
          <DropdownMenuItem onClick={onView}>
            <HugeiconsIcon icon={ViewIcon} strokeWidth={2} />
            Vista rápida
          </DropdownMenuItem>
          <DropdownMenuItem render={<Link href={`/dashboard/reservas/${reservation.id}`} />}>
            <HugeiconsIcon icon={Calendar01Icon} strokeWidth={2} />
            Ver detalle
          </DropdownMenuItem>
        </DropdownMenuGroup>
        {advance || awaitingPayment ? (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuGroup>
              {advance ? (
                <DropdownMenuItem onClick={handleAdvance} disabled={pending}>
                  <HugeiconsIcon icon={advance.icon} strokeWidth={2} />
                  {advance.label}
                </DropdownMenuItem>
              ) : null}
              {awaitingPayment ? (
                <DropdownMenuItem render={<Link href="/dashboard/pagos" />}>
                  <HugeiconsIcon icon={MoneyBag01Icon} strokeWidth={2} />
                  {reservation.estado === "Pago en revisión" ? "Revisar pago" : "Ir a pagos"}
                </DropdownMenuItem>
              ) : null}
            </DropdownMenuGroup>
          </>
        ) : null}
        {CANCELLABLE.includes(reservation.estado) ? (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuGroup>
              <DropdownMenuItem variant="destructive" onClick={onCancel}>
                <HugeiconsIcon icon={Cancel01Icon} strokeWidth={2} />
                Cancelar reserva
              </DropdownMenuItem>
            </DropdownMenuGroup>
          </>
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function CancelDialog({
  reservation,
  onOpenChange,
}: {
  reservation: Reservation | null;
  onOpenChange: (open: boolean) => void;
}) {
  const router = useRouter();
  const [pending, setPending] = React.useState(false);

  async function handleCancel() {
    if (!reservation) return;
    setPending(true);
    const result = await cancelReservation(reservation.id);
    setPending(false);
    if (!result.ok) {
      toast.error(result.error ?? "No se pudo cancelar la reserva.");
      return;
    }
    toast.success(`Reserva ${reservation.numeroReserva} cancelada.`);
    onOpenChange(false);
    router.refresh();
  }

  return (
    <AlertDialog open={reservation !== null} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Cancelar reserva</AlertDialogTitle>
          <AlertDialogDescription>
            {reservation?.numeroReserva} de {reservation?.cliente}. Las fechas
            quedarán libres para otros clientes. Esta acción no se puede deshacer.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>Volver</AlertDialogCancel>
          <AlertDialogAction variant="destructive" onClick={handleCancel} disabled={pending}>
            Cancelar reserva
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

// ============================================================================
// Vista rápida (Sheet)
// ============================================================================

function ReservationSheet({
  reservation,
  reservations,
  onOpenChange,
}: {
  reservation: Reservation | null;
  reservations: Reservation[];
  onOpenChange: (open: boolean) => void;
}) {
  const history = reservation
    ? reservations.filter(
        (r) =>
          r.id !== reservation.id &&
          (r.correo ? r.correo === reservation.correo : r.telefono === reservation.telefono),
      )
    : [];

  return (
    <Sheet open={reservation !== null} onOpenChange={onOpenChange}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-md">
        {reservation ? (
          <>
            <SheetHeader>
              <SheetTitle>{reservation.numeroReserva}</SheetTitle>
              <SheetDescription>
                {reservation.vehiculo} · {reservation.placa}
              </SheetDescription>
              <div className="flex flex-wrap gap-2">
                <Badge variant={STATUS_VARIANT[reservation.estado]}>{reservation.estado}</Badge>
                <Badge variant={PAYMENT_VARIANT[reservation.estadoPago]}>
                  Pago: {reservation.estadoPago}
                </Badge>
              </div>
            </SheetHeader>

            <div className="flex flex-col gap-6 px-4 pb-6">
              <SheetSection title="Cliente">
                <DetailRow label="Nombre" value={reservation.cliente} />
                <DetailRow label="Correo" value={reservation.correo || "—"} />
                <DetailRow label="Teléfono" value={reservation.telefono || "—"} />
              </SheetSection>

              <Separator />

              <SheetSection title="Reserva">
                <DetailRow
                  label="Fechas"
                  value={`${formatDate(reservation.fechaInicio)} – ${formatDate(reservation.fechaFin)}`}
                />
                <DetailRow label="Días" value={String(reservation.dias)} />
                <DetailRow label="Total" value={formatCurrency(reservation.precio)} />
                <DetailRow label="Método de pago" value={reservation.metodoPago} />
              </SheetSection>

              <Separator />

              <SheetSection title={`Otras reservas del cliente (${history.length})`}>
                {history.length === 0 ? (
                  <p className="text-sm text-muted-foreground">Es su única reserva.</p>
                ) : (
                  history.map((r) => (
                    <div key={r.id} className="flex items-center justify-between gap-3 text-sm">
                      <div className="flex min-w-0 flex-col">
                        <span className="font-mono text-xs">{r.numeroReserva}</span>
                        <span className="truncate text-muted-foreground">{r.vehiculo}</span>
                      </div>
                      <Badge variant={STATUS_VARIANT[r.estado]}>{r.estado}</Badge>
                    </div>
                  ))
                )}
              </SheetSection>

              <Button nativeButton={false} render={<Link href={`/dashboard/reservas/${reservation.id}`} />}>
                Ver detalle completo
              </Button>
            </div>
          </>
        ) : null}
      </SheetContent>
    </Sheet>
  );
}

function SheetSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <h3 className="text-xs font-medium tracking-wide text-muted-foreground uppercase">{title}</h3>
      {children}
    </section>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-4 text-sm">
      <span className="text-muted-foreground">{label}</span>
      <span className="truncate text-right font-medium">{value}</span>
    </div>
  );
}
