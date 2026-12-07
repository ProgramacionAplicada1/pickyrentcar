import type { Metadata } from "next"
import { HugeiconsIcon } from "@hugeicons/react"
import { UserMultipleIcon } from "@hugeicons/core-free-icons"

import { PageContainer, PageHeader } from "@/components/page-header"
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

export const metadata: Metadata = { title: "Solicitudes" }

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

// El acceso (solo superadmin) lo controla app/superadmin/layout.tsx.
export default async function SuperadminPage() {
  const lists = await Promise.all(TABS.map((t) => listAdminRequests(t.value)))

  return (
    <PageContainer>
      <PageHeader
        title="Solicitudes para publicar flota"
        description="Aprueba a los clientes que quieren ser administradores o rechaza la solicitud con un motivo."
      />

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
    </PageContainer>
  )
}
