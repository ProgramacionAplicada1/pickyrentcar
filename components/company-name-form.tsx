"use client"

import * as React from "react"
import { toast } from "sonner"

import { saveCompanyNameAction } from "@/app/actions/account"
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

/** Nombre de la empresa del admin: se muestra en el catálogo con sus vehículos. */
export function CompanyNameForm({ initial = "" }: { initial?: string }) {
  const [nombre, setNombre] = React.useState(initial)
  const [guardado, setGuardado] = React.useState(initial)
  const [error, setError] = React.useState("")
  const [saving, setSaving] = React.useState(false)
  const sinCambios = nombre.trim() === guardado.trim()

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError("")
    setSaving(true)
    const result = await saveCompanyNameAction(nombre)
    setSaving(false)
    if (!result.ok) {
      setError(result.error)
      return
    }
    setGuardado(nombre.trim())
    setNombre(nombre.trim())
    toast.success(nombre.trim() ? "Nombre de la empresa guardado." : "Se quitó el nombre de la empresa.")
  }

  return (
    <form onSubmit={handleSubmit} className="max-w-md">
      <FieldGroup>
        <Field data-invalid={error ? true : undefined}>
          <FieldLabel htmlFor="company-name">Nombre de la empresa</FieldLabel>
          <Input
            id="company-name"
            value={nombre}
            onChange={(event) => {
              setNombre(event.currentTarget.value)
              if (error) setError("")
            }}
            placeholder="Ej. Rent a Car Macorís"
            maxLength={100}
            disabled={saving}
            aria-invalid={error ? true : undefined}
          />
          {error ? (
            <FieldError>{error}</FieldError>
          ) : (
            <FieldDescription>
              Los clientes verán &ldquo;Ofrecido por&rdquo; este nombre. Déjalo vacío para no mostrarlo.
            </FieldDescription>
          )}
        </Field>
        <Field orientation="horizontal">
          <Button type="submit" disabled={saving || sinCambios}>
            {saving ? <Spinner data-icon="inline-start" /> : null}
            {saving ? "Guardando..." : "Guardar empresa"}
          </Button>
        </Field>
      </FieldGroup>
    </form>
  )
}
