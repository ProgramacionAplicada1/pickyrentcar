"use client"

import * as React from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"

import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"
import { Separator } from "@/components/ui/separator"
import { SidebarTrigger } from "@/components/ui/sidebar"

const SECTION_TITLES: Record<string, string> = {
  vehicles: "Vehículos",
  reservas: "Reservas",
  pagos: "Pagos",
  clientes: "Clientes",
  reportes: "Reportes",
  configuracion: "Configuración",
  usuarios: "Usuarios",
  perfil: "Mi perfil",
}

/** Primera miga de cada panel: /dashboard o /superadmin. */
const ROOTS: Record<string, { label: string; href: string }> = {
  dashboard: { label: "Dashboard", href: "/dashboard" },
  superadmin: { label: "Solicitudes", href: "/superadmin" },
}

const SUBPAGE_TITLES: Record<string, string> = {
  new: "Crear",
  edit: "Editar",
}

/** Migas: Dashboard › Sección › (Detalle | Crear | Editar). */
function useBreadcrumbs(pathname: string) {
  const [rootKey, ...parts] = pathname.split("/").filter(Boolean)
  const root = ROOTS[rootKey] ?? ROOTS.dashboard
  const crumbs: { label: string; href: string }[] = [root]

  const [section, sub, extra] = parts
  if (section) {
    crumbs.push({
      label: SECTION_TITLES[section] ?? section,
      href: `${root.href}/${section}`,
    })
  }
  if (sub) {
    crumbs.push({
      label: SUBPAGE_TITLES[sub] ?? "Detalle",
      href: `${root.href}/${section}/${sub}`,
    })
  }
  if (extra) {
    crumbs.push({
      label: SUBPAGE_TITLES[extra] ?? extra,
      href: pathname,
    })
  }
  return crumbs
}

export function SiteHeader() {
  const pathname = usePathname()
  const crumbs = useBreadcrumbs(pathname)

  return (
    <header className="print-hide flex h-14 shrink-0 items-center gap-2 border-b bg-background px-4">
      <SidebarTrigger className="-ml-1" />
      <Separator orientation="vertical" className="mr-2 data-[orientation=vertical]:h-4" />
      <Breadcrumb>
        <BreadcrumbList>
          {crumbs.map((crumb, index) => {
            const isLast = index === crumbs.length - 1
            return (
              <React.Fragment key={crumb.href}>
                <BreadcrumbItem className={isLast ? undefined : "hidden md:inline-flex"}>
                  {isLast ? (
                    <BreadcrumbPage>{crumb.label}</BreadcrumbPage>
                  ) : (
                    <BreadcrumbLink render={<Link href={crumb.href} />}>
                      {crumb.label}
                    </BreadcrumbLink>
                  )}
                </BreadcrumbItem>
                {isLast ? null : <BreadcrumbSeparator className="hidden md:block" />}
              </React.Fragment>
            )
          })}
        </BreadcrumbList>
      </Breadcrumb>
    </header>
  )
}
