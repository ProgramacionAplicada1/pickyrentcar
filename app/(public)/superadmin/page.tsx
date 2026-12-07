import type { Metadata } from "next"
import { redirect } from "next/navigation"
import { HugeiconsIcon } from "@hugeicons/react"
import { UserMultipleIcon } from "@hugeicons/core-free-icons"

import { RequestActions } from "@/components/superadmin/request-actions"
import { Badge } from "@/components/ui/badge"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  listAdminRequests,
  type AdminRequestStatus,
  type AdminRequestWithUser,
} from "@/services/admin-requests"
import { getCurrentUser } from "@/services/auth"

export const metadata: Metadata = { title: "Solicitudes · PickyRentCar" }

const TABS: { value: AdminRequestStatus; label: string }[] = [
  { value: "pendiente", label: "Pendientes" },
  { value: "aprobada", label: "Aprobadas" },
  { value: "rechazada", label: "Rechazadas" },
]

function formatDate(value: string | null) {
  return value
    ? new Intl.DateTimeFormat("es-DO", { dateStyle: "medium" }).format(new Date(value))
    : "—"
}

function RequestsTable({
  requests,
  estado,
}: {
  requests: AdminRequestWithUser[]
  estado: AdminRequestStatus
}) {
  if (requests.length === 0) {
    return (
      <Empty className="border">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <HugeiconsIcon icon={UserMultipleIcon} strokeWidth={2} />
          </EmptyMedia>
          <EmptyTitle>No hay solicitudes</EmptyTitle>
          <EmptyDescription>
            {estado === "pendiente"
              ? "Cuando un cliente pida publicar su flota, aparecerá aquí."
              : "Todavía no hay solicitudes en este estado."}
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    )
  }

  return (
    <div className="rounded-2xl border bg-card">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Negocio</TableHead>
            <TableHead>Solicitante</TableHead>
            <TableHead>Mensaje</TableHead>
            <TableHead>{estado === "pendiente" ? "Enviada" : "Revisada"}</TableHead>
            <TableHead className="text-right">
              {estado === "pendiente" ? "Acciones" : "Estado"}
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {requests.map((r) => (
            <TableRow key={r.id}>
              <TableCell className="font-medium">
                {r.nombreNegocio}
                {r.telefono && (
                  <div className="text-xs text-muted-foreground">{r.telefono}</div>
                )}
              </TableCell>
              <TableCell>
                {r.usuario.nombre}
                <div className="text-xs text-muted-foreground">{r.usuario.email}</div>
              </TableCell>
              <TableCell className="max-w-xs whitespace-normal text-muted-foreground">
                {r.estado === "rechazada" ? `Motivo: ${r.motivoRechazo ?? "—"}` : (r.mensaje ?? "—")}
              </TableCell>
              <TableCell>
                {formatDate(estado === "pendiente" ? r.createdAt : r.revisadoAt)}
              </TableCell>
              <TableCell className="text-right">
                {estado === "pendiente" ? (
                  <RequestActions id={r.id} userName={r.usuario.nombre} />
                ) : (
                  <Badge variant={estado === "aprobada" ? "emerald" : "red"}>
                    {estado === "aprobada" ? "Aprobada" : "Rechazada"}
                  </Badge>
                )}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}

export default async function SuperadminPage() {
  const user = await getCurrentUser()
  if (!user) redirect("/login")
  if (user.role !== "superadmin") redirect(user.role === "admin" ? "/dashboard" : "/catalogo")

  const lists = await Promise.all(TABS.map((t) => listAdminRequests(t.value)))

  return (
    <section className="flex-1 bg-muted/20 py-8 sm:py-12">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 sm:px-6">
        <div className="flex flex-col gap-2">
          <p className="text-sm font-medium text-primary">Super administrador</p>
          <h1 className="text-3xl font-bold tracking-tight">Solicitudes para publicar flota</h1>
          <p className="text-sm text-muted-foreground sm:text-base">
            Aprueba a los clientes que quieren ser administradores o rechaza la
            solicitud con un motivo.
          </p>
        </div>

        <Tabs defaultValue="pendiente">
          <TabsList>
            {TABS.map((t, i) => (
              <TabsTrigger key={t.value} value={t.value}>
                {t.label} ({lists[i].length})
              </TabsTrigger>
            ))}
          </TabsList>
          {TABS.map((t, i) => (
            <TabsContent key={t.value} value={t.value}>
              <RequestsTable requests={lists[i]} estado={t.value} />
            </TabsContent>
          ))}
        </Tabs>
      </div>
    </section>
  )
}
