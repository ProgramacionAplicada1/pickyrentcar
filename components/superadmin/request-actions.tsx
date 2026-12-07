"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"

import {
  approveAdminRequestAction,
  rejectAdminRequestAction,
} from "@/app/actions/admin-requests"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Spinner } from "@/components/ui/spinner"
import { Textarea } from "@/components/ui/textarea"

/** Aprobar (con confirmación) o rechazar (con motivo) una solicitud de admin. */
export function RequestActions({ id, userName }: { id: string; userName: string }) {
  const router = useRouter()
  const [pending, setPending] = React.useState<"approve" | "reject" | null>(null)
  const [rejectOpen, setRejectOpen] = React.useState(false)
  const [motivo, setMotivo] = React.useState("")
  const [motivoError, setMotivoError] = React.useState("")

  async function approve() {
    setPending("approve")
    const result = await approveAdminRequestAction(id)
    setPending(null)
    if (!result.ok) {
      toast.error("No se pudo aprobar.", { description: result.error })
      return
    }
    toast.success(`${userName} ya es administrador.`)
    router.refresh()
  }

  async function reject(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (motivo.trim().length < 3) {
      setMotivoError("Escribe el motivo (mínimo 3 caracteres).")
      return
    }
    setMotivoError("")
    setPending("reject")
    const result = await rejectAdminRequestAction(id, motivo)
    setPending(null)
    if (!result.ok) {
      toast.error("No se pudo rechazar.", { description: result.error })
      return
    }
    setRejectOpen(false)
    toast.success("Solicitud rechazada.")
    router.refresh()
  }

  return (
    <div className="flex justify-end gap-2">
      <Dialog open={rejectOpen} onOpenChange={setRejectOpen}>
        <DialogTrigger render={<Button variant="outline" size="sm" disabled={!!pending} />}>
          Rechazar
        </DialogTrigger>
        <DialogContent>
          <form onSubmit={reject} className="flex flex-col gap-4">
            <DialogHeader>
              <DialogTitle>Rechazar solicitud</DialogTitle>
              <DialogDescription>
                {userName} verá el motivo y podrá enviar otra solicitud.
              </DialogDescription>
            </DialogHeader>
            <FieldGroup>
              <Field data-invalid={!!motivoError}>
                <FieldLabel htmlFor={`motivo-${id}`}>Motivo</FieldLabel>
                <Textarea
                  id={`motivo-${id}`}
                  value={motivo}
                  onChange={(e) => setMotivo(e.currentTarget.value)}
                  maxLength={500}
                  rows={3}
                  aria-invalid={!!motivoError}
                  disabled={pending === "reject"}
                />
                {motivoError && <FieldError>{motivoError}</FieldError>}
              </Field>
            </FieldGroup>
            <DialogFooter>
              <DialogClose render={<Button type="button" variant="outline" />}>
                Cancelar
              </DialogClose>
              <Button type="submit" variant="destructive" disabled={pending === "reject"}>
                {pending === "reject" && <Spinner data-icon="inline-start" />}
                Rechazar
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog>
        <AlertDialogTrigger render={<Button size="sm" disabled={!!pending} />}>
          {pending === "approve" && <Spinner data-icon="inline-start" />}
          Aprobar
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Aprobar a {userName}?</AlertDialogTitle>
            <AlertDialogDescription>
              Pasará a ser administrador: podrá publicar vehículos y gestionar
              sus reservas desde el panel.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={approve}>Aprobar</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
