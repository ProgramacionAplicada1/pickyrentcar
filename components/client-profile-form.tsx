"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { HugeiconsIcon } from "@hugeicons/react"
import { CallIcon, FloppyDiskIcon, UserIcon } from "@hugeicons/core-free-icons"
import { toast } from "sonner"

import { AvatarUpload } from "@/components/avatar-upload"
import { Button } from "@/components/ui/button"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group"
import { Spinner } from "@/components/ui/spinner"
import { removeAvatarByUrl, resolveAvatarChange } from "@/lib/storage/avatar-client"
import { createClient } from "@/lib/supabase/client"
import { getInitials } from "@/lib/utils/initials"

type Props = {
  userId: string
  initialFullName: string
  initialPhone: string
  initialAvatarUrl: string | null
}

function normalizePhone(value: string) {
  return value.replace(/[^\d+()\-\s]/g, "").slice(0, 24)
}


export function ClientProfileForm({
  userId,
  initialFullName,
  initialPhone,
  initialAvatarUrl,
}: Props) {
  const router = useRouter()
  const [fullName, setFullName] = React.useState(initialFullName)
  const [phone, setPhone] = React.useState(initialPhone)
  const [avatarUrl, setAvatarUrl] = React.useState(initialAvatarUrl)
  const [pendingFile, setPendingFile] = React.useState<File | null>(null)
  const [removed, setRemoved] = React.useState(false)
  const [isPending, setIsPending] = React.useState(false)
  const [nameError, setNameError] = React.useState("")

  const hasChanges =
    fullName.trim() !== initialFullName.trim() ||
    phone.trim() !== initialPhone.trim() ||
    pendingFile !== null ||
    removed

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (fullName.trim().length < 2) {
      setNameError("Introduce un nombre válido de al menos 2 caracteres.")
      return
    }

    setNameError("")
    setIsPending(true)

    let nextAvatar: string | null | undefined
    try {
      nextAvatar = await resolveAvatarChange({ userId, pendingFile, removed })
    } catch {
      setIsPending(false)
      toast.error("No pudimos subir tu foto. Inténtalo de nuevo.")
      return
    }

    const supabase = createClient()
    const { error } = await supabase
      .from("profiles")
      .update({
        full_name: fullName.trim(),
        phone: phone.trim() || null,
        ...(nextAvatar !== undefined ? { avatar_url: nextAvatar } : {}),
      })
      .eq("id", userId)

    if (error) {
      // La foto nueva quedó subida pero no se guardó: la borramos.
      if (nextAvatar) await removeAvatarByUrl(userId, nextAvatar)
      setIsPending(false)
      toast.error("No pudimos guardar tus cambios.", { description: error.message })
      return
    }

    // La foto anterior ya no se usa.
    if (nextAvatar !== undefined) {
      await removeAvatarByUrl(userId, avatarUrl)
      setAvatarUrl(nextAvatar)
    }

    setPendingFile(null)
    setRemoved(false)
    setIsPending(false)
    toast.success("Perfil actualizado", {
      description: "Tus datos personales se guardaron correctamente.",
    })
    router.refresh()
  }

  return (
    <form onSubmit={handleSubmit}>
      <FieldGroup>
        <AvatarUpload
          currentUrl={avatarUrl}
          pendingFile={pendingFile}
          removed={removed}
          onPick={(file) => {
            setPendingFile(file)
            setRemoved(false)
          }}
          onRemove={() => {
            setPendingFile(null)
            setRemoved(true)
          }}
          initials={getInitials(fullName || initialFullName)}
          disabled={isPending}
        />

        <Field data-invalid={nameError ? true : undefined}>
          <FieldLabel htmlFor="profile-full-name">Nombre completo</FieldLabel>
          <InputGroup>
            <InputGroupAddon>
              <HugeiconsIcon icon={UserIcon} strokeWidth={2} />
            </InputGroupAddon>
            <InputGroupInput
              id="profile-full-name"
              value={fullName}
              onChange={(event) => setFullName(event.currentTarget.value)}
              autoComplete="name"
              disabled={isPending}
              aria-invalid={nameError ? true : undefined}
            />
          </InputGroup>
          {nameError ? <FieldError>{nameError}</FieldError> : null}
        </Field>

        <Field>
          <FieldLabel htmlFor="profile-phone">Teléfono</FieldLabel>
          <InputGroup>
            <InputGroupAddon>
              <HugeiconsIcon icon={CallIcon} strokeWidth={2} />
            </InputGroupAddon>
            <InputGroupInput
              id="profile-phone"
              value={phone}
              onChange={(event) => setPhone(normalizePhone(event.currentTarget.value))}
              autoComplete="tel"
              inputMode="tel"
              placeholder="Ej. (809) 555-0123"
              disabled={isPending}
            />
          </InputGroup>
          <FieldDescription>
            Lo utilizaremos como dato de contacto para tus reservas.
          </FieldDescription>
        </Field>

        <Field orientation="horizontal" className="justify-end">
          <Button type="submit" disabled={isPending || !hasChanges}>
            {isPending ? (
              <Spinner data-icon="inline-start" />
            ) : (
              <HugeiconsIcon icon={FloppyDiskIcon} strokeWidth={2} data-icon="inline-start" />
            )}
            {isPending ? "Guardando…" : "Guardar cambios"}
          </Button>
        </Field>
      </FieldGroup>
    </form>
  )
}
