"use client";

import * as React from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  Calendar01Icon,
  MoreHorizontalIcon,
  Search01Icon,
  UserAccountIcon,
  UserCheck01Icon,
  UserGroupIcon,
  UserIcon,
  ViewIcon,
} from "@hugeicons/core-free-icons";
import { toast } from "sonner";

import { PageContainer, PageHeader } from "@/components/page-header";
import { StatCard, StatGrid } from "@/components/stat-card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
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
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { RESERVATION_STATUS_LABELS, isReservationStatus } from "@/lib/vehicles/reservation-status";
import { formatCurrency } from "@/lib/utils/formatCurrency";
import { getClientDetailsAction } from "@/app/dashboard/clientes/actions";
import type { CLIENTE, EstadoCliente, TipoCliente } from "@/services/clients";

type BadgeVariant = NonNullable<React.ComponentProps<typeof Badge>["variant"]>;

const ESTADO: Record<EstadoCliente, { label: string; variant: BadgeVariant }> = {
  activo: { label: "Reserva vigente", variant: "emerald" },
  finalizado: { label: "Finalizado", variant: "blue" },
  pendiente_pago: { label: "Pendiente", variant: "amber" },
};

const TIPO: Record<TipoCliente, { label: string; variant: BadgeVariant }> = {
  registrado: { label: "Registrado", variant: "emerald" },
  invitado: { label: "Invitado", variant: "outline" },
};

const RESERVATION_VARIANT: Record<string, BadgeVariant> = {
  pendiente: "amber",
  pendiente_pago: "orange",
  confirmada: "teal",
  activa: "emerald",
  finalizada: "blue",
  cancelada: "red",
};

type ClientDetail = NonNullable<Awaited<ReturnType<typeof getClientDetailsAction>>>;

const TIPO_OPTIONS = [
  { value: "todos", label: "Todos los tipos" },
  { value: "registrado", label: "Registrados" },
  { value: "invitado", label: "Invitados" },
];

const ESTADO_OPTIONS = [
  { value: "todos", label: "Todos los estados" },
  { value: "activo", label: "Reserva vigente" },
  { value: "pendiente_pago", label: "Pendiente" },
  { value: "finalizado", label: "Finalizado" },
];

function normalize(text?: string | null) {
  return (text ?? "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .trim();
}

function initials(name: string) {
  return name
    .split(" ")
    .slice(0, 2)
    .map((word) => word[0] ?? "")
    .join("")
    .toUpperCase();
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("es-DO", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(value));
}

export function ClientsPageClient({ clientes }: { clientes: CLIENTE[] }) {
  const [search, setSearch] = React.useState("");
  const [tipo, setTipo] = React.useState("todos");
  const [estado, setEstado] = React.useState("todos");
  const [detail, setDetail] = React.useState<ClientDetail | null>(null);
  const [loadingId, setLoadingId] = React.useState<string | null>(null);
  const [sheetOpen, setSheetOpen] = React.useState(false);

  const query = normalize(search);
  const filtered = clientes.filter((client) => {
    if (tipo !== "todos" && client.tipo !== tipo) return false;
    if (estado !== "todos" && client.estado !== estado) return false;
    if (!query) return true;
    return (
      normalize(client.nombre).includes(query) ||
      normalize(client.email).includes(query) ||
      (client.telefono ?? "").includes(query)
    );
  });

  const registrados = clientes.filter((c) => c.tipo === "registrado").length;
  const invitados = clientes.filter((c) => c.tipo === "invitado").length;
  const vigentes = clientes.filter((c) => c.estado === "activo").length;

  async function openDetail(clientId: string | null) {
    if (!clientId) return;
    setLoadingId(clientId);
    setDetail(null);
    setSheetOpen(true);
    const result = await getClientDetailsAction(clientId);
    setLoadingId(null);
    if (!result) {
      setSheetOpen(false);
      toast.error("No se pudo cargar el detalle del cliente.");
      return;
    }
    setDetail(result);
  }

  return (
    <PageContainer>
      <PageHeader
        title="Clientes"
        description="Personas que han reservado tus vehículos."
      />

      <StatGrid>
        <StatCard label="Clientes" value={clientes.length} icon={UserGroupIcon} hint="Con al menos una reserva" tone="blue" />
        <StatCard label="Registrados" value={registrados} icon={UserAccountIcon} hint="Tienen cuenta en la plataforma" tone="emerald" />
        <StatCard label="Invitados" value={invitados} icon={UserIcon} hint="Reservaron sin cuenta" tone="amber" />
        <StatCard label="Con reserva vigente" value={vigentes} icon={UserCheck01Icon} hint="Confirmada o en curso" tone="cyan" />
      </StatGrid>

      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <InputGroup className="md:max-w-sm">
          <InputGroupAddon>
            <HugeiconsIcon icon={Search01Icon} strokeWidth={2} />
          </InputGroupAddon>
          <InputGroupInput
            value={search}
            onChange={(event) => setSearch(event.currentTarget.value)}
            placeholder="Buscar por nombre, correo o teléfono"
            aria-label="Buscar clientes"
          />
        </InputGroup>

        <div className="flex gap-2">
          <Select
            items={TIPO_OPTIONS}
            value={tipo}
            onValueChange={(value) => setTipo(String(value ?? "todos"))}
          >
            <SelectTrigger className="w-40" aria-label="Filtrar por tipo">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {TIPO_OPTIONS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
          <Select
            items={ESTADO_OPTIONS}
            value={estado}
            onValueChange={(value) => setEstado(String(value ?? "todos"))}
          >
            <SelectTrigger className="w-44" aria-label="Filtrar por estado">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {ESTADO_OPTIONS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        </div>
      </div>

      {filtered.length === 0 ? (
        <Empty className="border border-dashed">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <HugeiconsIcon icon={UserGroupIcon} strokeWidth={2} />
            </EmptyMedia>
            <EmptyTitle>
              {clientes.length === 0 ? "Aún no tienes clientes" : "Sin resultados"}
            </EmptyTitle>
            <EmptyDescription>
              {clientes.length === 0
                ? "Cuando alguien reserve uno de tus vehículos aparecerá aquí."
                : "Prueba con otra búsqueda o cambia los filtros."}
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <Card className="py-0">
          <CardContent className="px-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="px-4">Cliente</TableHead>
                  <TableHead>Tipo</TableHead>
                  <TableHead>Estado</TableHead>
                  <TableHead className="text-right">Reservas</TableHead>
                  <TableHead className="text-right">Total pagado</TableHead>
                  <TableHead>Última reserva</TableHead>
                  <TableHead className="px-4">
                    <span className="sr-only">Acciones</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((client) => (
                  <TableRow key={client.id ?? client.email ?? client.telefono}>
                    <TableCell className="px-4">
                      <div className="flex items-center gap-3">
                        <Avatar className="size-9">
                          <AvatarFallback>{initials(client.nombre)}</AvatarFallback>
                        </Avatar>
                        <div className="flex min-w-0 flex-col">
                          <span className="truncate font-medium">{client.nombre}</span>
                          <span className="truncate text-xs text-muted-foreground">
                            {client.email || client.telefono}
                          </span>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant={TIPO[client.tipo].variant}>{TIPO[client.tipo].label}</Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant={ESTADO[client.estado].variant}>{ESTADO[client.estado].label}</Badge>
                    </TableCell>
                    <TableCell className="text-right tabular-nums">{client.reservas}</TableCell>
                    <TableCell className="text-right tabular-nums">
                      {formatCurrency(client.totalPagado)}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {formatDate(client.ultimaReserva)}
                    </TableCell>
                    <TableCell className="px-4 text-right">
                      {client.id ? (
                        <DropdownMenu>
                          <DropdownMenuTrigger
                            render={<Button variant="ghost" size="icon-sm" aria-label="Acciones del cliente" />}
                          >
                            <HugeiconsIcon icon={MoreHorizontalIcon} strokeWidth={2} />
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuGroup>
                              <DropdownMenuItem onClick={() => openDetail(client.id)}>
                                <HugeiconsIcon icon={ViewIcon} strokeWidth={2} />
                                Ver detalle
                              </DropdownMenuItem>
                            </DropdownMenuGroup>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      ) : null}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetContent className="w-full overflow-y-auto sm:max-w-md">
          <SheetHeader>
            <SheetTitle>{detail?.client.nombre ?? "Cliente"}</SheetTitle>
            <SheetDescription>
              {detail ? detail.client.email || detail.client.telefono : "Cargando…"}
            </SheetDescription>
          </SheetHeader>
          <div className="flex flex-col gap-6 px-4 pb-6">
            {loadingId || !detail ? (
              <div className="flex flex-col gap-3">
                <Skeleton className="h-16 w-full" />
                <Skeleton className="h-12 w-full" />
                <Skeleton className="h-12 w-full" />
              </div>
            ) : (
              <>
                <div className="grid grid-cols-2 gap-3">
                  <Card size="sm">
                    <CardContent className="flex flex-col gap-1">
                      <span className="text-xs text-muted-foreground">Reservas</span>
                      <span className="text-xl font-semibold tabular-nums">{detail.client.reservas}</span>
                    </CardContent>
                  </Card>
                  <Card size="sm">
                    <CardContent className="flex flex-col gap-1">
                      <span className="text-xs text-muted-foreground">Total pagado</span>
                      <span className="text-xl font-semibold tabular-nums">
                        {formatCurrency(detail.client.totalPagado)}
                      </span>
                    </CardContent>
                  </Card>
                </div>
                <div className="flex flex-col gap-1 text-sm">
                  <span className="text-muted-foreground">Teléfono</span>
                  <span className="font-medium">{detail.client.telefono || "—"}</span>
                </div>
                <Separator />
                <section className="flex flex-col gap-3">
                  <h3 className="flex items-center gap-2 text-xs font-medium tracking-wide text-muted-foreground uppercase">
                    <HugeiconsIcon icon={Calendar01Icon} strokeWidth={2} className="size-3.5" />
                    Historial de reservas
                  </h3>
                  {detail.reservations.map((reservation) => {
                    const vehicle = Array.isArray(reservation.vehicle)
                      ? reservation.vehicle[0]
                      : reservation.vehicle;
                    return (
                      <div key={reservation.id} className="flex items-center justify-between gap-3 text-sm">
                        <div className="flex min-w-0 flex-col">
                          <span className="font-mono text-xs">{reservation.numero}</span>
                          <span className="truncate text-muted-foreground">
                            {vehicle ? `${vehicle.brand} ${vehicle.model}` : "Vehículo"} ·{" "}
                            {formatCurrency(Number(reservation.total_price))}
                          </span>
                        </div>
                        <Badge variant={RESERVATION_VARIANT[reservation.status] ?? "outline"}>
                          {isReservationStatus(reservation.status)
                            ? RESERVATION_STATUS_LABELS[reservation.status]
                            : reservation.status}
                        </Badge>
                      </div>
                    );
                  })}
                </section>
              </>
            )}
          </div>
        </SheetContent>
      </Sheet>
    </PageContainer>
  );
}
