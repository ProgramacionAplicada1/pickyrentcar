import type { Metadata } from "next"
import { redirect } from "next/navigation"
import { HugeiconsIcon } from "@hugeicons/react"
import { Clock01Icon, InformationCircleIcon } from "@hugeicons/core-free-icons"

import { AdminRequestForm } from "@/components/admin-request-form"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { getMyAdminRequest } from "@/services/admin-requests"
import { getCurrentUser, homeForRole } from "@/services/auth"

export const metadata: Metadata = {
  title: "Publica tu flota · PickyRentCar",
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("es-DO", { dateStyle: "long" }).format(new Date(value))
}

export default async function SolicitarAdminPage() {
  const user = await getCurrentUser()
  if (!user) redirect("/register")
  // Si ya la aprobaron, el rol cambia al instante: va directo a su panel.
  if (user.role !== "cliente") redirect(homeForRole(user.role))

  const solicitud = await getMyAdminRequest()
  const pendiente = solicitud?.estado === "pendiente"

  return (
    <section className="flex-1 bg-muted/20 py-8 sm:py-12">
      <div className="mx-auto flex w-full max-w-2xl flex-col gap-6 px-4 sm:px-6">
        <div className="flex flex-col gap-2">
          <p className="text-sm font-medium text-primary">Dueños de flota</p>
          <h1 className="text-3xl font-bold tracking-tight">Publica tu flota</h1>
          <p className="text-sm text-muted-foreground sm:text-base">
            Envía tu solicitud. Cuando un administrador de PickyRentCar la
            apruebe, tendrás el panel para publicar vehículos y gestionar tus
            reservas.
          </p>
        </div>

        {pendiente && (
          <Alert>
            <HugeiconsIcon icon={Clock01Icon} strokeWidth={2} />
            <AlertTitle>Solicitud en revisión</AlertTitle>
            <AlertDescription>
              Enviaste la solicitud de «{solicitud.nombreNegocio}» el{" "}
              {formatDate(solicitud.createdAt)}. Cuando la aprueben, entra de
              nuevo a esta página y verás tu panel.
            </AlertDescription>
          </Alert>
        )}

        {solicitud?.estado === "rechazada" && (
          <Alert variant="destructive">
            <HugeiconsIcon icon={InformationCircleIcon} strokeWidth={2} />
            <AlertTitle>Tu solicitud anterior fue rechazada</AlertTitle>
            <AlertDescription>
              Motivo: {solicitud.motivoRechazo ?? "sin motivo"}. Puedes enviar
              una nueva con los datos corregidos.
            </AlertDescription>
          </Alert>
        )}

        {!pendiente && (
          <Card>
            <CardHeader>
              <CardTitle>Datos de tu negocio</CardTitle>
              <CardDescription>
                Solo los ve el equipo que revisa las solicitudes.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <AdminRequestForm defaultPhone={user.phone} />
            </CardContent>
          </Card>
        )}
      </div>
    </section>
  )
}
