import type { Metadata } from "next"
import Link from "next/link"
import { redirect } from "next/navigation"
import {
  FiBriefcase,
  FiCalendar,
  FiHeart,
  FiMail,
  FiUser,
} from "react-icons/fi"

import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { ClientProfileForm } from "@/components/client-profile-form"
import { ChangePasswordForm } from "@/components/change-password-form"
import { getCurrentUser } from "@/services/auth"
import { getClientProfile } from "@/services/profile"
import { getFavoriteVehicleIds } from "@/services/favorites"
import { getMyAdminRequest, type AdminRequest } from "@/services/admin-requests"

export const metadata: Metadata = {
  title: "Mi perfil",
  description: "Administra los datos de tu cuenta de PickyRentCar.",
}


function formatDate(value: string) {
  return new Intl.DateTimeFormat("es-DO", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date(value))
}

export default async function ProfilePage() {
  const user = await getCurrentUser()

  if (!user) redirect("/login?next=/perfil")
  if (user.role !== "cliente") {
    redirect(user.role === "admin" ? "/dashboard/configuracion" : "/superadmin/perfil")
  }

  const [profile, favoriteIds, adminRequest] = await Promise.all([
    getClientProfile(user.id),
    getFavoriteVehicleIds(),
    getMyAdminRequest(),
  ])
  if (!profile) redirect("/catalogo")

  return (
    <section className="flex-1 bg-muted/20 py-8 sm:py-12">
      <div className="mx-auto w-full max-w-5xl px-4 sm:px-6">
        <div className="mb-8 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="mb-2 text-sm font-medium text-primary">Mi cuenta</p>
            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Mi perfil</h1>
            <p className="mt-2 max-w-2xl text-sm text-muted-foreground sm:text-base">
              Mantén actualizados tus datos personales y la seguridad de tu cuenta.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" nativeButton={false} render={<Link href="/favoritos" />}>
              <FiHeart />
              Favoritos{favoriteIds.length > 0 ? ` (${favoriteIds.length})` : ""}
            </Button>
            <Button variant="outline" nativeButton={false} render={<Link href="/mis-reservas" />}>
              <FiCalendar />
              Ver mis reservas
            </Button>
          </div>
        </div>


        <div className="grid gap-6 lg:grid-cols-[1.35fr_.65fr]">
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Información personal</CardTitle>
                <CardDescription>
                  Tu foto, nombre y teléfono de contacto para tus reservas.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ClientProfileForm
                  userId={user.id}
                  initialFullName={profile.fullName}
                  initialPhone={profile.phone}
                  initialAvatarUrl={profile.avatarUrl}
                />
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Seguridad</CardTitle>
                <CardDescription>
                  Cambia la contraseña que utilizas para iniciar sesión.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ChangePasswordForm hasPassword={user.hasPassword} />
              </CardContent>
            </Card>
          </div>

          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Información de la cuenta</CardTitle>
              </CardHeader>
              <CardContent className="space-y-5">
                <div className="flex gap-3">
                  <div className="mt-0.5 text-muted-foreground"><FiMail /></div>
                  <div className="min-w-0">
                    <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Correo</p>
                    <p className="mt-1 break-all text-sm font-medium">{user.email}</p>
                  </div>
                </div>
                <div className="flex gap-3">
                  <div className="mt-0.5 text-muted-foreground"><FiUser /></div>
                  <div>
                    <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Tipo de cuenta</p>
                    <p className="mt-1 text-sm font-medium">Cliente</p>
                  </div>
                </div>
                <div className="flex gap-3">
                  <div className="mt-0.5 text-muted-foreground"><FiCalendar /></div>
                  <div>
                    <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Registro</p>
                    <p className="mt-1 text-sm font-medium">{formatDate(profile.createdAt)}</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <AffiliateCard request={adminRequest} />
          </div>
        </div>
      </div>
    </section>
  )
}

/** Invitación a publicar vehículos: envía la solicitud para ser administrador. */
function AffiliateCard({ request }: { request: AdminRequest | null }) {
  const estado = request?.estado
  const copy =
    estado === "pendiente"
      ? {
          title: "Solicitud en revisión",
          text: `Recibimos la solicitud de ${request?.nombreNegocio}. Te avisaremos cuando el equipo la revise.`,
          action: "Ver mi solicitud",
        }
      : estado === "rechazada"
        ? {
            title: "Tu solicitud fue rechazada",
            text: request?.motivoRechazo
              ? `Motivo: ${request.motivoRechazo}. Puedes corregirla y enviarla de nuevo.`
              : "Puedes corregirla y enviarla de nuevo.",
            action: "Enviar otra solicitud",
          }
        : {
            title: "¿Tienes vehículos para rentar?",
            text: "Afíliate como administrador para publicar tu flota y recibir reservas en PickyRentCar.",
            action: "Solicitar ser administrador",
          }

  return (
    <Card>
      <CardContent className="p-5">
        <div className="flex items-start gap-3">
          <div className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-full bg-muted text-foreground">
            <FiBriefcase />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold">{copy.title}</p>
            <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{copy.text}</p>
            <Button
              size="sm"
              variant={estado === "pendiente" ? "outline" : "default"}
              className="mt-3"
              nativeButton={false}
              render={<Link href="/solicitar-admin" />}
            >
              {copy.action}
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
