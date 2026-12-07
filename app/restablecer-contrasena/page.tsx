import { redirect } from "next/navigation"

/**
 * Antes el correo traía un enlace a esta página. Ahora llega un código de 6
 * dígitos que se escribe en /forgot-password; los enlaces viejos van ahí.
 */
export default function ResetPasswordPage() {
  redirect("/forgot-password")
}
