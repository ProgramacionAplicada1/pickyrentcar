import type { Metadata } from "next"
import { redirect } from "next/navigation"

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

export const metadata: Metadata = { title: "Mi perfil" }

// El acceso (solo superadmin) lo controla app/superadmin/layout.tsx.
export default async function SuperadminProfilePage() {
  const user = await getCurrentUser()
  if (!user) redirect("/login")
  const profile = await getClientProfile(user.id)
  if (!profile) redirect("/superadmin")

  return (
    <PageContainer className="max-w-3xl">
      <PageHeader title="Mi perfil" description={user.email} />

      <Card>
        <CardHeader>
          <CardTitle>Información personal</CardTitle>
          <CardDescription>Tu foto, nombre y teléfono de contacto.</CardDescription>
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
          <CardDescription>Cambia la contraseña que usas para iniciar sesión.</CardDescription>
        </CardHeader>
        <CardContent>
          <ChangePasswordForm hasPassword={user.hasPassword} />
        </CardContent>
      </Card>
    </PageContainer>
  )
}
