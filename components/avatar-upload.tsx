"use client"

import * as React from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import { Delete02Icon, ImageUploadIcon } from "@hugeicons/core-free-icons"

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field"
import { shrinkAvatar } from "@/lib/storage/avatar-client"

type AvatarUploadProps = {
  /** Foto guardada actualmente (o null). */
  currentUrl: string | null
  /** Foto elegida pero aún no guardada: se sube con el botón Guardar del formulario. */
  pendingFile: File | null
  /** true si el usuario pidió quitar la foto (se aplica al guardar). */
  removed: boolean
  onPick: (file: File) => void
  onRemove: () => void
  /** Iniciales que se muestran si no hay foto. */
  initials: string
  disabled?: boolean
}

/**
 * Foto de perfil dentro de un formulario: vista previa, "Elegir foto" y
 * "Quitar". No sube nada por sí sola: se guarda con el botón "Guardar
 * cambios" del formulario. Es el único lugar de la página que muestra la foto.
 * Basado en el patrón de ProyectoTPL (components/portal/AvatarUpload.tsx).
 */
export function AvatarUpload({
  currentUrl,
  pendingFile,
  removed,
  onPick,
  onRemove,
  initials,
  disabled,
}: AvatarUploadProps) {
  const inputRef = React.useRef<HTMLInputElement | null>(null)
  const inputId = React.useId()
  const [error, setError] = React.useState<string | null>(null)
  const [reading, setReading] = React.useState(false)

  const localPreview = React.useMemo(
    () => (pendingFile ? URL.createObjectURL(pendingFile) : null),
    [pendingFile],
  )
  React.useEffect(
    () => () => {
      if (localPreview) URL.revokeObjectURL(localPreview)
    },
    [localPreview],
  )

  const previewSrc = localPreview ?? (removed ? null : currentUrl)

  async function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0]
    event.currentTarget.value = ""
    if (!file) return

    if (!file.type.startsWith("image/")) {
      setError("Elige una imagen (JPG, PNG o WEBP).")
      return
    }
    if (file.size > 15 * 1024 * 1024) {
      setError("La imagen es demasiado grande (máximo 15 MB).")
      return
    }

    setError(null)
    setReading(true)
    const small = await shrinkAvatar(file)
    setReading(false)

    if (!small) {
      setError("No pudimos leer esa imagen. Prueba con otra.")
      return
    }
    onPick(small)
  }

  const busy = disabled || reading

  return (
    <Field data-invalid={error ? true : undefined}>
      <FieldLabel htmlFor={inputId}>Foto de perfil</FieldLabel>
      <div className="flex flex-wrap items-center gap-4">
        <Avatar className="size-20">
          {previewSrc ? <AvatarImage src={previewSrc} alt="Foto de perfil" /> : null}
          <AvatarFallback className="text-2xl font-bold">{initials}</AvatarFallback>
        </Avatar>
        <div className="flex flex-col items-start gap-2">
          <input
            ref={inputRef}
            id={inputId}
            type="file"
            accept="image/*"
            className="sr-only"
            onChange={handleFileChange}
            disabled={busy}
          />
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => inputRef.current?.click()}
              disabled={busy}
            >
              <HugeiconsIcon icon={ImageUploadIcon} strokeWidth={2} data-icon="inline-start" />
              {reading ? "Procesando…" : previewSrc ? "Cambiar foto" : "Elegir foto"}
            </Button>
            {previewSrc ? (
              <Button type="button" variant="ghost" size="sm" onClick={onRemove} disabled={busy}>
                <HugeiconsIcon icon={Delete02Icon} strokeWidth={2} data-icon="inline-start" />
                Quitar
              </Button>
            ) : null}
          </div>
          <FieldDescription>
            {pendingFile || removed
              ? "Pulsa “Guardar cambios” para aplicar la foto."
              : "JPG, PNG o WEBP. La ajustamos automáticamente."}
          </FieldDescription>
        </div>
      </div>
      {error ? <FieldError>{error}</FieldError> : null}
    </Field>
  )
}
