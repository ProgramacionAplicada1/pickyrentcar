"use client"

import * as React from "react"
import Link from "next/link"
import { HugeiconsIcon } from "@hugeicons/react"
import { CheckmarkCircle02Icon, Mail01Icon } from "@hugeicons/core-free-icons"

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

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/
const RESEND_SECONDS = 60

/**
 * Recuperar la contraseña en dos pasos en la misma pantalla:
 * 1) el correo recibe un código de 6 dígitos, 2) código + contraseña nueva.
 */
export function ForgotPasswordForm() {
  const [step, setStep] = React.useState<"email" | "code" | "done">("email")
  const [email, setEmail] = React.useState("")
  const [code, setCode] = React.useState("")
  const [password, setPassword] = React.useState("")
  const [confirm, setConfirm] = React.useState("")
  const [errors, setErrors] = React.useState<{ email?: string; code?: string; password?: string; form?: string }>({})
  const [isPending, setIsPending] = React.useState(false)
  const [wait, setWait] = React.useState(0)

  React.useEffect(() => {
    if (wait <= 0) return
    const timer = setTimeout(() => setWait((s) => s - 1), 1000)
    return () => clearTimeout(timer)
  }, [wait])

  async function sendCode() {
    if (!EMAIL_REGEX.test(email.trim())) {
      setErrors({ email: "Introduce un correo electrónico válido." })
      return false
    }
    setErrors({})
    setIsPending(true)
    const result = await requestPasswordResetAction(email)
    setIsPending(false)
    if (!result.ok) {
      setErrors({ email: result.error })
      return false
    }
    setWait(RESEND_SECONDS)
    return true
  }

  async function handleEmail(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (await sendCode()) setStep("code")
  }

  async function handleReset(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const next: typeof errors = {}
    if (!/^\d{6}$/.test(code)) next.code = "Escribe los 6 números del código."
    if (!PASSWORD_REGEX.test(password)) {
      next.password = "Usa al menos 8 caracteres, con mayúscula, minúscula y un número."
    } else if (password !== confirm) {
      next.password = "Las contraseñas no coinciden."
    }
    setErrors(next)
    if (Object.keys(next).length) return

    setIsPending(true)
    const result = await resetPasswordAction({ email, codigo: code, nueva: password })
    setIsPending(false)
    if (!result.ok) {
      // Los errores del API son sobre el código (incorrecto, vencido, sin intentos).
      setErrors({ code: result.error })
      return
    }
    setStep("done")
  }

  if (step === "done") {
    return (
      <div className="flex flex-col gap-4">
        <Alert>
          <HugeiconsIcon icon={CheckmarkCircle02Icon} strokeWidth={2} />
          <AlertTitle>Contraseña actualizada</AlertTitle>
          <AlertDescription>Ya puedes iniciar sesión con tu contraseña nueva.</AlertDescription>
        </Alert>
        <Button nativeButton={false} render={<Link href="/login" />}>
          Iniciar sesión
        </Button>
      </div>
    )
  }

  if (step === "code") {
    return (
      <form onSubmit={handleReset} noValidate className="flex flex-col gap-5">
        <Alert>
          <HugeiconsIcon icon={Mail01Icon} strokeWidth={2} />
          <AlertTitle>Revisa tu correo</AlertTitle>
          <AlertDescription>
            Si {email.trim()} tiene una cuenta, te enviamos un código. Vence en 15 minutos; si no
            lo ves, busca en spam.
          </AlertDescription>
        </Alert>

        <FieldGroup>
          <Field data-invalid={!!errors.code}>
            <FieldLabel htmlFor="reset-code">Código</FieldLabel>
            <Input
              id="reset-code"
              value={code}
              onChange={(e) => setCode(e.currentTarget.value.replace(/\D/g, "").slice(0, 6))}
              inputMode="numeric"
              autoComplete="one-time-code"
              placeholder="000000"
              maxLength={6}
              className="h-12 text-center font-mono text-2xl tracking-[0.5em] tabular-nums"
              disabled={isPending}
              aria-invalid={!!errors.code}
              autoFocus
            />
            {errors.code ? <FieldError>{errors.code}</FieldError> : null}
          </Field>
          <Field data-invalid={!!errors.password}>
            <FieldLabel htmlFor="new-password">Contraseña nueva</FieldLabel>
            <Input
              id="new-password"
              type="password"
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.currentTarget.value)}
              disabled={isPending}
              aria-invalid={!!errors.password}
            />
            <FieldDescription>Mínimo 8 caracteres, con mayúscula, minúscula y un número.</FieldDescription>
          </Field>
          <Field data-invalid={!!errors.password}>
            <FieldLabel htmlFor="confirm-password">Confirmar contraseña</FieldLabel>
            <Input
              id="confirm-password"
              type="password"
              autoComplete="new-password"
              value={confirm}
              onChange={(e) => setConfirm(e.currentTarget.value)}
              disabled={isPending}
              aria-invalid={!!errors.password}
            />
            {errors.password ? <FieldError>{errors.password}</FieldError> : null}
          </Field>
          <Button type="submit" disabled={isPending}>
            {isPending && <Spinner data-icon="inline-start" />}
            Guardar contraseña
          </Button>
        </FieldGroup>

        <div className="flex items-center justify-between gap-3 text-sm">
          <Button
            type="button"
            variant="link"
            className="h-auto p-0"
            onClick={() => {
              setStep("email")
              setCode("")
              setErrors({})
            }}
            disabled={isPending}
          >
            Cambiar correo
          </Button>
          <Button
            type="button"
            variant="link"
            className="h-auto p-0"
            onClick={sendCode}
            disabled={isPending || wait > 0}
          >
            {wait > 0 ? `Reenviar código en ${wait} s` : "Reenviar código"}
          </Button>
        </div>
      </form>
    )
  }

  return (
    <form onSubmit={handleEmail} noValidate>
      <FieldGroup>
        <Field data-invalid={!!errors.email}>
          <FieldLabel htmlFor="email">Correo electrónico</FieldLabel>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.currentTarget.value)}
            placeholder="nombre@correo.com"
            disabled={isPending}
            aria-invalid={!!errors.email}
          />
          {errors.email && <FieldError>{errors.email}</FieldError>}
        </Field>
        <Button type="submit" disabled={isPending}>
          {isPending && <Spinner data-icon="inline-start" />}
          Enviar código
        </Button>
      </FieldGroup>
    </form>
  )
}
