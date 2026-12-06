import { redirect } from "next/navigation"

import { BankDetailsForm } from "@/components/bank-details-form"
import { ChangePasswordForm } from "@/components/change-password-form"
import { ClientProfileForm } from "@/components/client-profile-form"
import { PageContainer, PageHeader } from "@/components/page-header"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { getCurrentUser } from "@/services/auth"
import { getClientProfile } from "@/services/profile"

export const metadata = { title: "Configuración · PickyRentCar" }

export default async function ConfiguracionPage() {
  const user = await getCurrentUser()
  if (!user) redirect("/login")

  const profile = await getClientProfile(user.id)

  return (
    <PageContainer className="mx-auto w-full max-w-4xl">
      <PageHeader
        title="Configuración"
        description="Tu perfil, datos bancarios y credenciales de acceso."
      />

      <Card>
        <CardHeader>
          <CardTitle>Perfil</CardTitle>
          <CardDescription>
            Tu foto y tu nombre se muestran en el panel.
          </CardDescription>
        </CardHeader>
        <CardContent className="max-w-xl">
          {/* Mismo formulario que el perfil del cliente (foto, nombre, teléfono). */}
          <ClientProfileForm
            userId={user.id}
            initialFullName={profile?.fullName ?? user.displayName}
            initialPhone={profile?.phone ?? ""}
            initialAvatarUrl={profile?.avatarUrl ?? null}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Datos bancarios</CardTitle>
          <CardDescription>
            Cuenta donde tus clientes transfieren el pago de sus reservas.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <BankDetailsForm />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Seguridad de la cuenta</CardTitle>
          <CardDescription>
            Asegúrate de usar una contraseña larga y segura.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ChangePasswordForm />
        </CardContent>
      </Card>
    </PageContainer>
  )
}
