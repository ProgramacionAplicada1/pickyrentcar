import type { Metadata } from "next"

import { AuthShell } from "@/components/auth-shell"
import { ForgotPasswordForm } from "@/components/password-reset-forms"

export const metadata: Metadata = { title: "Recuperar contraseña" }

export default function ForgotPasswordPage() {
  return (
    <AuthShell
      title="Recuperar contraseña"
      description="Te enviaremos un código de 6 dígitos al correo de tu cuenta para que crees una contraseña nueva."
    >
      <ForgotPasswordForm />
    </AuthShell>
  )
}
