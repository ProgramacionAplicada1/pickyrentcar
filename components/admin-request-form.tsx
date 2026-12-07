"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"

import { createAdminRequestAction } from "@/app/actions/admin-requests"
import { Button } from "@/components/ui/button"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"
import { Textarea } from "@/components/ui/textarea"

/** Solicitud de un cliente para publicar su flota (la revisa el superadmin). */
export function AdminRequestForm({ defaultPhone }: { defaultPhone?: string | null }) {
  const router = useRouter()
  const [nombreNegocio, setNombreNegocio] = React.useState("")
  const [telefono, setTelefono] = React.useState(defaultPhone ?? "")
  const [mensaje, setMensaje] = React.useState("")
  const [nameError, setNameError] = React.useState("")
  const [isPending, setIsPending] = React.useState(false)

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (nombreNegocio.trim().length < 2) {
      setNameError("Escribe el nombre de tu negocio (mínimo 2 caracteres).")
      return
    }
    setNameError("")
    setIsPending(true)
    const result = await createAdminRequestAction({ nombreNegocio, telefono, mensaje })
    setIsPending(false)
    if (!result.ok) {
      toast.error("No se pudo enviar la solicitud.", { description: result.error })
      return
    }
    toast.success("Solicitud enviada", {
      description: "Te avisaremos aquí cuando la revisemos.",
    })
    router.refresh()
  }

  return (
    <form onSubmit={handleSubmit}>
      <FieldGroup>
        <Field data-invalid={!!nameError}>
          <FieldLabel htmlFor="nombreNegocio">Nombre del negocio</FieldLabel>
          <Input
            id="nombreNegocio"
            value={nombreNegocio}
            onChange={(e) => setNombreNegocio(e.currentTarget.value)}
            maxLength={100}
            placeholder="Rent a Car del Este"
            disabled={isPending}
            aria-invalid={!!nameError}
          />
          {nameError && <FieldError>{nameError}</FieldError>}
        </Field>
        <Field>
          <FieldLabel htmlFor="telefono">Teléfono de contacto</FieldLabel>
          <Input
            id="telefono"
            type="tel"
            value={telefono}
            onChange={(e) => setTelefono(e.currentTarget.value)}
            maxLength={30}
            placeholder="(809) 555-1234"
            disabled={isPending}
          />
          <FieldDescription>Opcional. Lo usamos para confirmar tus datos.</FieldDescription>
        </Field>
        <Field>
          <FieldLabel htmlFor="mensaje">Cuéntanos de tu flota</FieldLabel>
          <Textarea
            id="mensaje"
            value={mensaje}
            onChange={(e) => setMensaje(e.currentTarget.value)}
            maxLength={1000}
            rows={4}
            placeholder="Cuántos vehículos tienes, en qué zona trabajas…"
            disabled={isPending}
          />
        </Field>
        <Field orientation="horizontal">
          <Button type="submit" disabled={isPending}>
            {isPending && <Spinner data-icon="inline-start" />}
            Enviar solicitud
          </Button>
        </Field>
      </FieldGroup>
    </form>
  )
}
