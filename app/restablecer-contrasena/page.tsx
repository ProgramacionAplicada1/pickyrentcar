import type { Metadata } from "next"
import Link from "next/link"

import { AuthShell } from "@/components/auth-shell"
import { ResetPasswordForm } from "@/components/password-reset-forms"
import { Button } from "@/components/ui/button"

export const metadata: Metadata = { title: "Nueva contraseña · PickyRentCar" }

type Props = { searchParams: Promise<{ token?: string }> }

/** Destino del enlace que envía el API: FRONTEND_URL/restablecer-contrasena?token=… */
export default async function ResetPasswordPage({ searchParams }: Props) {
  const { token } = await searchParams

  return (
    <AuthShell
      title="Crea tu contraseña nueva"
      description={token ? "Elige una contraseña que no uses en otros sitios." : "Este enlace no es válido."}
    >
      {token ? (
        <ResetPasswordForm token={token} />
      ) : (
        <Button variant="outline" nativeButton={false} render={<Link href="/forgot-password" />}>
          Pedir otro enlace
        </Button>
      )}
    </AuthShell>
  )
}
