"use client"

import * as React from "react"
import Image from "next/image"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  BarChartIcon,
  Calendar01Icon,
  Car01Icon,
  DashboardSquare01Icon,
  Home01Icon,
  Logout01Icon,
  MoneyBag01Icon,
  MoreVerticalIcon,
  Settings01Icon,
  UserAccountIcon,
  UserCheck01Icon,
  UserGroupIcon,
} from "@hugeicons/core-free-icons"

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
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  useSidebar,
} from "@/components/ui/sidebar"
import { Spinner } from "@/components/ui/spinner"
import { logoutAction } from "@/app/actions/auth"

type NavItem = {
  title: string
  href: string
  icon: React.ComponentProps<typeof HugeiconsIcon>["icon"]
  exact?: boolean
}

export type PanelVariant = "admin" | "superadmin"

/** Lo que cambia entre el panel del administrador y el del superadmin. */
const PANELS: Record<
  PanelVariant,
  {
    home: string
    subtitle: string
    roleLabel: string
    settings: { href: string; label: string }
    items: NavItem[]
  }
> = {
  admin: {
    home: "/dashboard",
    subtitle: "Panel administrativo",
    roleLabel: "Administrador",
    settings: { href: "/dashboard/configuracion", label: "Configuración" },
    items: [
      { title: "Dashboard", href: "/dashboard", icon: DashboardSquare01Icon, exact: true },
      { title: "Vehículos", href: "/dashboard/vehicles", icon: Car01Icon },
      { title: "Reservas", href: "/dashboard/reservas", icon: Calendar01Icon },
      { title: "Pagos", href: "/dashboard/pagos", icon: MoneyBag01Icon },
      { title: "Clientes", href: "/dashboard/clientes", icon: UserGroupIcon },
      { title: "Reportes", href: "/dashboard/reportes", icon: BarChartIcon },
    ],
  },
  superadmin: {
    home: "/superadmin",
    subtitle: "Super administrador",
    roleLabel: "Super administrador",
    settings: { href: "/superadmin/perfil", label: "Mi perfil" },
    items: [
      { title: "Solicitudes", href: "/superadmin", icon: UserCheck01Icon, exact: true },
      { title: "Usuarios", href: "/superadmin/usuarios", icon: UserGroupIcon },
      { title: "Mi perfil", href: "/superadmin/perfil", icon: UserAccountIcon },
    ],
  },
}

export type SidebarUser = {
  name: string
  email: string
  avatarUrl: string | null
}

function initialsOf(name: string) {
  return (
    name
      .split(" ")
      .map((part) => part[0] ?? "")
      .join("")
      .slice(0, 2)
      .toUpperCase() || "AD"
  )
}

export function AppSidebar({
  user,
  variant = "admin",
  ...props
}: Omit<React.ComponentProps<typeof Sidebar>, "variant"> & {
  user: SidebarUser
  variant?: PanelVariant
}) {
  const panel = PANELS[variant]
  const pathname = usePathname()
  const { isMobile, setOpenMobile } = useSidebar()

  function isActive(item: NavItem) {
    return item.exact
      ? pathname === item.href
      : pathname === item.href || pathname.startsWith(`${item.href}/`)
  }

  return (
    <Sidebar collapsible="icon" {...props}>
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              size="lg"
              render={<Link href={panel.home} />}
              tooltip="PickyRentCar"
            >
              {/* Logo sin recuadro; se reduce al plegar el sidebar a íconos. */}
              <Image
                src="/peaky-app.svg"
                alt=""
                width={48}
                height={48}
                className="size-12 shrink-0 brightness-0 invert group-data-[collapsible=icon]:size-8"
                priority
              />
              <div className="grid flex-1 text-left text-sm leading-tight">
                <span className="truncate text-base font-semibold">PickyRentCar</span>
                <span className="truncate text-xs text-sidebar-foreground/60">
                  {panel.subtitle}
                </span>
              </div>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel className="tracking-widest text-sidebar-foreground/50 uppercase">
            Navegación
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {panel.items.map((item) => (
                <SidebarMenuItem key={item.href}>
                  <SidebarMenuButton
                    isActive={isActive(item)}
                    tooltip={item.title}
                    className="data-active:bg-sidebar-primary data-active:text-sidebar-primary-foreground data-active:shadow-md data-active:shadow-sidebar-primary/25"
                    render={
                      <Link
                        href={item.href}
                        onClick={() => {
                          if (isMobile) setOpenMobile(false)
                        }}
                      />
                    }
                  >
                    <HugeiconsIcon icon={item.icon} strokeWidth={2} />
                    <span>{item.title}</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        {/* Salida al sitio público (landing), abajo y separada de las secciones del panel. */}
        <SidebarGroup className="mt-auto">
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton
                  tooltip="Página principal"
                  render={
                    <Link
                      href="/"
                      onClick={() => {
                        if (isMobile) setOpenMobile(false)
                      }}
                    />
                  }
                >
                  <HugeiconsIcon icon={Home01Icon} strokeWidth={2} />
                  <span>Página principal</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter>
        <NavUser user={user} roleLabel={panel.roleLabel} settings={panel.settings} />
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  )
}

function NavUser({
  user,
  roleLabel,
  settings,
}: {
  user: SidebarUser
  roleLabel: string
  settings: { href: string; label: string }
}) {
  const router = useRouter()
  const { isMobile } = useSidebar()
  const [logoutOpen, setLogoutOpen] = React.useState(false)
  const [loggingOut, setLoggingOut] = React.useState(false)
  const initials = initialsOf(user.name)

  async function handleLogout() {
    setLoggingOut(true)
    await logoutAction()
    setLoggingOut(false)
    setLogoutOpen(false)
    router.replace("/")
    router.refresh()
  }

  return (
    <>
      <SidebarMenu>
        <SidebarMenuItem>
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <SidebarMenuButton
                  size="lg"
                  className="data-popup-open:bg-sidebar-accent data-popup-open:text-sidebar-accent-foreground"
                />
              }
            >
              <Avatar className="size-8 rounded-lg">
                {user.avatarUrl ? (
                  <AvatarImage src={user.avatarUrl} alt="" className="rounded-lg" />
                ) : null}
                <AvatarFallback className="rounded-lg bg-sidebar-primary font-semibold text-sidebar-primary-foreground">
                  {initials}
                </AvatarFallback>
              </Avatar>
              <div className="grid flex-1 text-left text-sm leading-tight">
                <span className="truncate font-medium">{user.name}</span>
                <span className="truncate text-xs text-sidebar-foreground/60">
                  {user.email}
                </span>
              </div>
              <HugeiconsIcon icon={MoreVerticalIcon} strokeWidth={2} className="ml-auto" />
            </DropdownMenuTrigger>
            <DropdownMenuContent
              className="min-w-56"
              side={isMobile ? "bottom" : "right"}
              align="end"
            >
              <DropdownMenuGroup>
                <DropdownMenuLabel>
                  <div className="grid text-left text-sm leading-tight">
                    <span className="truncate font-medium text-foreground">
                      {user.name}
                    </span>
                    <span className="truncate text-xs">{roleLabel}</span>
                  </div>
                </DropdownMenuLabel>
              </DropdownMenuGroup>
              <DropdownMenuSeparator />
              <DropdownMenuGroup>
                <DropdownMenuItem render={<Link href={settings.href} />}>
                  <HugeiconsIcon icon={Settings01Icon} strokeWidth={2} />
                  {settings.label}
                </DropdownMenuItem>
              </DropdownMenuGroup>
              <DropdownMenuSeparator />
              <DropdownMenuGroup>
                <DropdownMenuItem
                  variant="destructive"
                  onClick={() => setLogoutOpen(true)}
                >
                  <HugeiconsIcon icon={Logout01Icon} strokeWidth={2} />
                  Cerrar sesión
                </DropdownMenuItem>
              </DropdownMenuGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        </SidebarMenuItem>
      </SidebarMenu>

      <AlertDialog open={logoutOpen} onOpenChange={setLogoutOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Cerrar sesión</AlertDialogTitle>
            <AlertDialogDescription>
              ¿Seguro que deseas cerrar tu sesión? Tendrás que volver a iniciar
              sesión para acceder al panel.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={loggingOut}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={handleLogout}
              disabled={loggingOut}
            >
              {loggingOut ? <Spinner data-icon="inline-start" /> : null}
              Cerrar sesión
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
