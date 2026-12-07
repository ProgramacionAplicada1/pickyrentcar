import type { Metadata } from "next"

import { AuthShell } from "@/components/auth-shell"
import { ForgotPasswordForm } from "@/components/password-reset-forms"

export const metadata: Metadata = { title: "Recuperar contraseña · PickyRentCar" }

export default function ForgotPasswordPage() {
  return (
    <AuthShell
      title="Recuperar contraseña"
      description="Escribe el correo de tu cuenta y te enviaremos un enlace para crear una contraseña nueva."
    >
      <ForgotPasswordForm />
    </AuthShell>
  )
}
