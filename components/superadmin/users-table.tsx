"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { HugeiconsIcon } from "@hugeicons/react"
import { Search01Icon, UserGroupIcon } from "@hugeicons/core-free-icons"
import { toast } from "sonner"

import { changeUserRoleAction } from "@/app/actions/admin-requests"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Spinner } from "@/components/ui/spinner"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { getInitials } from "@/lib/utils/initials"
import type { SystemUser, SystemUserRole } from "@/services/admin-requests"

const ROLE_LABEL: Record<SystemUserRole, string> = {
  cliente: "Cliente",
  admin: "Administrador",
  superadmin: "Super admin",
}

const ROLE_BADGE: Record<SystemUserRole, React.ComponentProps<typeof Badge>["variant"]> = {
  cliente: "secondary",
  admin: "sky",
  superadmin: "violet",
}

const normalize = (value: string) =>
  value.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim()

const formatDate = (value: string) =>
  new Intl.DateTimeFormat("es-DO", { dateStyle: "medium" }).format(new Date(value))

type Pending = { user: SystemUser; rol: "admin" | "cliente" }

/** Todos los usuarios del sistema, con búsqueda, filtro por rol y cambio de rol. */
export function UsersTable({
  users,
  currentUserId,
}: {
  users: SystemUser[]
  currentUserId: string
}) {
  const router = useRouter()
  const [search, setSearch] = React.useState("")
  const [rol, setRol] = React.useState<"todos" | SystemUserRole>("todos")
  const [pending, setPending] = React.useState<Pending | null>(null)
  const [saving, setSaving] = React.useState(false)

  const count = (r: SystemUserRole) => users.filter((u) => u.rol === r).length
  const roleOptions = [
    { value: "todos", label: `Todos los roles (${users.length})` },
    { value: "cliente", label: `Clientes (${count("cliente")})` },
    { value: "admin", label: `Administradores (${count("admin")})` },
    { value: "superadmin", label: `Super admins (${count("superadmin")})` },
  ]

  const query = normalize(search)
  const filtered = users.filter((u) => {
    if (rol !== "todos" && u.rol !== rol) return false
    if (!query) return true
    return [u.nombre, u.email, u.telefono ?? ""].some((v) => normalize(v).includes(query))
  })

  async function confirmChange() {
    if (!pending) return
    setSaving(true)
    const result = await changeUserRoleAction(pending.user.id, pending.rol)
    setSaving(false)
    if (!result.ok) {
      toast.error("No se pudo cambiar el rol.", { description: result.error })
      return
    }
    const name = pending.user.nombre
    if (pending.rol === "admin") {
      toast.success(`${name} ya es administrador.`)
    } else {
      const n = result.vehiculosEnMantenimiento
      toast.success(`${name} ahora es cliente.`, {
        description:
          n > 0 ? `${n} ${n === 1 ? "vehículo salió" : "vehículos salieron"} del catálogo.` : undefined,
      })
    }
    setPending(null)
    router.refresh()
  }

  return (
    <>
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <InputGroup className="md:max-w-sm">
          <InputGroupAddon>
            <HugeiconsIcon icon={Search01Icon} strokeWidth={2} />
          </InputGroupAddon>
          <InputGroupInput
            value={search}
            onChange={(event) => setSearch(event.currentTarget.value)}
            placeholder="Buscar por nombre, correo o teléfono"
            aria-label="Buscar usuarios"
          />
        </InputGroup>

        <Select
          items={roleOptions}
          value={rol}
          onValueChange={(value) => setRol((value ?? "todos") as typeof rol)}
        >
          <SelectTrigger className="w-56" aria-label="Filtrar por rol">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              {roleOptions.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectGroup>
          </SelectContent>
        </Select>
      </div>

      {filtered.length === 0 ? (
        <Empty className="border border-dashed">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <HugeiconsIcon icon={UserGroupIcon} strokeWidth={2} />
            </EmptyMedia>
            <EmptyTitle>{users.length === 0 ? "Aún no hay usuarios" : "Sin resultados"}</EmptyTitle>
            <EmptyDescription>
              {users.length === 0
                ? "Cuando alguien cree una cuenta aparecerá aquí."
                : "Prueba con otra búsqueda o cambia el filtro de rol."}
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <Card className="py-0">
          <CardContent className="px-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="pl-4">Usuario</TableHead>
                  <TableHead>Teléfono</TableHead>
                  <TableHead>Rol</TableHead>
                  <TableHead className="text-right">Vehículos</TableHead>
                  <TableHead>Registro</TableHead>
                  <TableHead className="pr-4 text-right">
                    <span className="sr-only">Acciones</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((u) => {
                  const isSelf = u.id === currentUserId
                  return (
                    <TableRow key={u.id}>
                      <TableCell className="pl-4">
                        <div className="flex items-center gap-3">
                          <Avatar className="size-8">
                            <AvatarFallback className="text-xs font-semibold">
                              {getInitials(u.nombre || u.email)}
                            </AvatarFallback>
                          </Avatar>
                          <div className="min-w-0">
                            <p className="truncate font-medium">
                              {u.nombre || "Sin nombre"}
                              {isSelf ? (
                                <span className="ml-1.5 text-xs font-normal text-muted-foreground">(tú)</span>
                              ) : null}
                            </p>
                            <p className="truncate text-xs text-muted-foreground">{u.email}</p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="text-muted-foreground tabular-nums">
                        {u.telefono || "—"}
                      </TableCell>
                      <TableCell>
                        <Badge variant={ROLE_BADGE[u.rol]}>{ROLE_LABEL[u.rol]}</Badge>
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {u.rol === "cliente" ? "—" : u._count.vehiculos}
                      </TableCell>
                      <TableCell className="text-muted-foreground">{formatDate(u.createdAt)}</TableCell>
                      <TableCell className="pr-4 text-right">
                        {u.rol === "cliente" ? (
                          <Button size="sm" variant="outline" onClick={() => setPending({ user: u, rol: "admin" })}>
                            Hacer administrador
                          </Button>
                        ) : u.rol === "admin" ? (
                          <Button
                            size="sm"
                            variant="ghost"
                            className="text-destructive hover:text-destructive"
                            onClick={() => setPending({ user: u, rol: "cliente" })}
                          >
                            Quitar administrador
                          </Button>
                        ) : null}
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      <p className="text-xs text-muted-foreground">
        Se muestran hasta 100 usuarios, los más recientes primero.
      </p>

      <AlertDialog open={pending !== null} onOpenChange={(open) => !open && !saving && setPending(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {pending?.rol === "admin" ? "Hacer administrador" : "Quitar administrador"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {pending?.rol === "admin"
                ? `${pending.user.nombre} podrá publicar vehículos y gestionar sus reservas y pagos. Si tenía una solicitud pendiente, queda aprobada.`
                : `${pending?.user.nombre ?? ""} volverá a ser cliente. Sus vehículos disponibles pasan a mantenimiento y salen del catálogo; sus reservas no cambian.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={saving}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              variant={pending?.rol === "cliente" ? "destructive" : "default"}
              onClick={confirmChange}
              disabled={saving}
            >
              {saving ? <Spinner data-icon="inline-start" /> : null}
              {pending?.rol === "admin" ? "Hacer administrador" : "Quitar administrador"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
