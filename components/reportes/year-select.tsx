"use client"

import { usePathname, useRouter, useSearchParams } from "next/navigation"

import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"

/** Cambia el año del reporte (?anio=). */
export function YearSelect({ years, value }: { years: number[]; value: number }) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const items = years.map((year) => ({ value: String(year), label: String(year) }))

  return (
    <Select
      items={items}
      value={String(value)}
      onValueChange={(next) => {
        const params = new URLSearchParams(searchParams.toString())
        params.set("anio", String(next))
        router.push(`${pathname}?${params.toString()}`)
      }}
    >
      <SelectTrigger aria-label="Año del reporte" className="w-28">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectGroup>
          {items.map((item) => (
            <SelectItem key={item.value} value={item.value}>
              {item.label}
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  )
}
