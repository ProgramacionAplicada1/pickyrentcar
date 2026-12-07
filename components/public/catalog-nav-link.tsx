"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"

import { cn } from "@/lib/utils"

/** "Vehículos" del encabezado: se marca como activo dentro del catálogo. */
export function CatalogNavLink({ className }: { className?: string }) {
  const pathname = usePathname()
  const active = pathname === "/catalogo" || pathname.startsWith("/catalogo/")

  return (
    <Link
      href="/catalogo"
      aria-current={active ? "page" : undefined}
      className={cn(
        "transition-colors hover:text-primary",
        active ? "font-semibold text-tone-sky" : "text-muted-foreground",
        className,
      )}
    >
      Vehículos
    </Link>
  )
}
