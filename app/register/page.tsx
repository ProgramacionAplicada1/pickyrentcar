import type { Metadata } from "next"
import Image from "next/image"
import { redirect } from "next/navigation"

import { Card, CardContent } from "@/components/ui/card"
import { ClientRegisterForm } from "@/components/client-register-form"
import { BackButton } from "@/components/ui/back-button"
import { getCurrentUser } from "@/services/auth"

export const metadata: Metadata = {
  title: "Crear cuenta · PickyRentCar",
  description:
    "Crea tu cuenta y solicita publicar tu flota de vehículos en PickyRentCar.",
}

export default async function RegisterPage() {
  // Con sesión, la solicitud se envía directamente (o el admin va a su panel).
  const user = await getCurrentUser()
  if (user) redirect(user.role === "cliente" ? "/solicitar-admin" : "/dashboard")

  return (
    <div className="flex min-h-full flex-1 flex-col items-center justify-center bg-zinc-50 px-4 py-4 sm:py-6">
      <BackButton
        fallbackHref="/"
        label="Volver al inicio"
        size="sm"
        className="absolute top-4 left-4 z-10 rounded-full bg-card/80 px-3 py-1.5 font-medium text-muted-foreground shadow-sm backdrop-blur transition-colors hover:bg-card hover:text-foreground"
      />

      <div className="flex w-full max-w-md flex-col gap-3">
        <header className="flex flex-col items-center gap-2 text-center">
          <div className="inline-flex items-center gap-3.5">
            <Image
              src="/peaky-app.svg"
              alt="PickyRentCar"
              width={80}
              height={80}
              priority
              className="size-20"
            />
            <h1 className="text-3xl font-bold tracking-tight">PickyRentCar</h1>
          </div>
          <p className="max-w-sm text-[13px] leading-snug text-muted-foreground">
            Publica tu flota de vehículos y gestiona tus reservas desde un
            solo lugar.
          </p>
        </header>

        <Card className="gap-3 rounded-2xl p-4 shadow-sm">
          <CardContent className="flex flex-col gap-1 p-0">
            <h2 className="text-base font-semibold text-foreground">
              Publica tu flota
            </h2>
            <p className="text-sm leading-relaxed text-muted-foreground">
              Primero crea tu cuenta. Después envías una solicitud con los
              datos de tu negocio y, cuando se apruebe, tendrás el panel de
              administración.
            </p>
          </CardContent>
          <CardContent className="p-0">
            <ClientRegisterForm next="/solicitar-admin" />
          </CardContent>
        </Card>
      </div>
    </div>
  )
}