"use client"

import * as React from "react"
import Link from "next/link"
import { HugeiconsIcon } from "@hugeicons/react"
import { CheckmarkCircle02Icon } from "@hugeicons/core-free-icons"

import {
  requestPasswordResetAction,
  resetPasswordAction,
} from "@/app/actions/auth"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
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

const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/

/** Pide el enlace para restablecer la contraseña (llega por correo). */
export function ForgotPasswordForm() {
  const [email, setEmail] = React.useState("")
  const [error, setError] = React.useState("")
  const [sent, setSent] = React.useState<string | null>(null)
  const [isPending, setIsPending] = React.useState(false)

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError("Introduce un correo electrónico válido.")
      return
    }
    setError("")
    setIsPending(true)
    const result = await requestPasswordResetAction(email)
    setIsPending(false)
    if (!result.ok) {
      setError(result.error)
      return
    }
    setSent(result.message)
  }

  if (sent) {
    return (
      <div className="flex flex-col gap-4">
        <Alert>
          <HugeiconsIcon icon={CheckmarkCircle02Icon} strokeWidth={2} />
          <AlertTitle>Revisa tu correo</AlertTitle>
          <AlertDescription>
            {sent} El enlace vence en 30 minutos. Si no lo ves, busca en spam.
          </AlertDescription>
        </Alert>
        <Button variant="outline" nativeButton={false} render={<Link href="/login" />}>
          Volver a iniciar sesión
        </Button>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <FieldGroup>
        <Field data-invalid={!!error}>
          <FieldLabel htmlFor="email">Correo electrónico</FieldLabel>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.currentTarget.value)}
            placeholder="nombre@correo.com"
            disabled={isPending}
            aria-invalid={!!error}
          />
          {error && <FieldError>{error}</FieldError>}
        </Field>
        <Button type="submit" disabled={isPending}>
          {isPending && <Spinner data-icon="inline-start" />}
          Enviar enlace
        </Button>
      </FieldGroup>
    </form>
  )
}

/** Guarda la contraseña nueva con el código del enlace del correo. */
export function ResetPasswordForm({ token }: { token: string }) {
  const [password, setPassword] = React.useState("")
  const [confirm, setConfirm] = React.useState("")
  const [error, setError] = React.useState("")
  const [done, setDone] = React.useState<string | null>(null)
  const [isPending, setIsPending] = React.useState(false)

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!PASSWORD_REGEX.test(password)) {
      setError("Usa al menos 8 caracteres, con mayúscula, minúscula y un número.")
      return
    }
    if (password !== confirm) {
      setError("Las contraseñas no coinciden.")
      return
    }
    setError("")
    setIsPending(true)
    const result = await resetPasswordAction({ token, nueva: password })
    setIsPending(false)
    if (!result.ok) {
      setError(result.error)
      return
    }
    setDone(result.message)
  }

  if (done) {
    return (
      <div className="flex flex-col gap-4">
        <Alert>
          <HugeiconsIcon icon={CheckmarkCircle02Icon} strokeWidth={2} />
          <AlertTitle>Contraseña actualizada</AlertTitle>
          <AlertDescription>{done}</AlertDescription>
        </Alert>
        <Button nativeButton={false} render={<Link href="/login" />}>
          Iniciar sesión
        </Button>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <FieldGroup>
        <Field data-invalid={!!error}>
          <FieldLabel htmlFor="new-password">Contraseña nueva</FieldLabel>
          <Input
            id="new-password"
            type="password"
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.currentTarget.value)}
            disabled={isPending}
            aria-invalid={!!error}
          />
          <FieldDescription>Mínimo 8 caracteres, con mayúscula, minúscula y un número.</FieldDescription>
        </Field>
        <Field data-invalid={!!error}>
          <FieldLabel htmlFor="confirm-password">Confirmar contraseña</FieldLabel>
          <Input
            id="confirm-password"
            type="password"
            autoComplete="new-password"
            value={confirm}
            onChange={(e) => setConfirm(e.currentTarget.value)}
            disabled={isPending}
            aria-invalid={!!error}
          />
          {error && <FieldError>{error}</FieldError>}
        </Field>
        <Button type="submit" disabled={isPending}>
          {isPending && <Spinner data-icon="inline-start" />}
          Guardar contraseña
        </Button>
      </FieldGroup>
    </form>
  )
}
