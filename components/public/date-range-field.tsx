"use client"

import * as React from "react"
import { addDays, differenceInCalendarDays, format, startOfToday } from "date-fns"
import { es } from "date-fns/locale"
import { HugeiconsIcon } from "@hugeicons/react"
import { Calendar01Icon } from "@hugeicons/core-free-icons"

import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import { Field, FieldLabel } from "@/components/ui/field"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { cn } from "@/lib/utils"

/** Fechas por defecto: recogida mañana y devolución 3 días después. */
const DEFAULT_START_OFFSET = 1
const DEFAULT_NIGHTS = 3

function toIso(date: Date) {
  return format(date, "yyyy-MM-dd")
}

function parseIso(value?: string | null): Date | undefined {
  if (!value) return undefined
  const [y, m, d] = value.split("-").map(Number)
  if (!y || !m || !d) return undefined
  const date = new Date(y, m - 1, d)
  return Number.isNaN(date.getTime()) ? undefined : date
}

// ============================================================================
// Selector de una fecha (Popover + Calendar de shadcn)
// ============================================================================

type DatePickerProps = {
  id: string
  name: string
  value: Date | undefined
  onChange: (date: Date | undefined) => void
  placeholder: string
  /** Días anteriores a esta fecha quedan deshabilitados. */
  minDate: Date
  className?: string
  allowClear?: boolean
}

function DatePicker({
  id,
  name,
  value,
  onChange,
  placeholder,
  minDate,
  className,
  allowClear,
}: DatePickerProps) {
  const [open, setOpen] = React.useState(false)

  return (
    <>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger
          render={
            <Button
              id={id}
              type="button"
              variant="outline"
              className={cn(
                "w-full justify-start font-normal",
                !value && "text-muted-foreground",
                className,
              )}
            />
          }
        >
          <HugeiconsIcon icon={Calendar01Icon} strokeWidth={2} data-icon="inline-start" />
          <span className="truncate" suppressHydrationWarning>
            {value ? format(value, "EEE d 'de' MMM yyyy", { locale: es }) : placeholder}
          </span>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-0" align="start">
          <Calendar
            mode="single"
            locale={es}
            selected={value}
            defaultMonth={value ?? minDate}
            onSelect={(date) => {
              onChange(date)
              if (date) setOpen(false)
            }}
            disabled={{ before: minDate }}
          />
          {allowClear && value ? (
            <div className="flex justify-end border-t p-2">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  onChange(undefined)
                  setOpen(false)
                }}
              >
                Quitar fecha
              </Button>
            </div>
          ) : null}
        </PopoverContent>
      </Popover>
      <input
        type="hidden"
        name={name}
        value={value ? toIso(value) : ""}
        suppressHydrationWarning
      />
    </>
  )
}

// ============================================================================
// Recogida + devolución
// ============================================================================

type DateRangeFieldsProps = {
  /** Valores iniciales (yyyy-MM-dd), p. ej. de la URL. */
  defaultFrom?: string | null
  defaultTo?: string | null
  fromLabel?: string
  toLabel?: string
  /**
   * true (por defecto): si no hay valores, propone mañana → +3 días.
   * false: empiezan vacías y se pueden quitar (filtro opcional del catálogo).
   */
  prefill?: boolean
  /** Prefijo para los id de los campos. */
  idPrefix?: string
  /** Clases para cada Field (ancho, etc.). */
  fieldClassName?: string
  /** Clases para cada botón (alto, etc.). */
  triggerClassName?: string
}

/**
 * Dos selectores de fecha (shadcn) que se envían como `from` y `to`
 * (yyyy-MM-dd) en un formulario GET. La devolución siempre queda después de
 * la recogida: si eliges una recogida posterior, la devolución se ajusta.
 */
export function DateRangeFields({
  defaultFrom,
  defaultTo,
  fromLabel = "Recogida",
  toLabel = "Devolución",
  prefill = true,
  idPrefix = "dates",
  fieldClassName,
  triggerClassName,
}: DateRangeFieldsProps) {
  const today = startOfToday()

  const [from, setFrom] = React.useState<Date | undefined>(() => {
    const parsed = parseIso(defaultFrom)
    if (parsed && parsed >= startOfToday()) return parsed
    return prefill ? addDays(startOfToday(), DEFAULT_START_OFFSET) : undefined
  })
  const [to, setTo] = React.useState<Date | undefined>(() => {
    const parsed = parseIso(defaultTo)
    const start = parseIso(defaultFrom)
    if (parsed && start && parsed > start) return parsed
    return prefill
      ? addDays(startOfToday(), DEFAULT_START_OFFSET + DEFAULT_NIGHTS)
      : undefined
  })

  function handleFromChange(date: Date | undefined) {
    setFrom(date)
    // Mantiene una devolución válida (al menos una noche después).
    if (date && (!to || differenceInCalendarDays(to, date) < 1)) {
      setTo(addDays(date, prefill ? DEFAULT_NIGHTS : 1))
    }
  }

  return (
    <>
      <Field className={fieldClassName}>
        <FieldLabel htmlFor={`${idPrefix}-from`}>{fromLabel}</FieldLabel>
        <DatePicker
          id={`${idPrefix}-from`}
          name="from"
          value={from}
          onChange={handleFromChange}
          placeholder="Cualquier fecha"
          minDate={today}
          className={triggerClassName}
          allowClear={!prefill}
        />
      </Field>
      <Field className={fieldClassName}>
        <FieldLabel htmlFor={`${idPrefix}-to`}>{toLabel}</FieldLabel>
        <DatePicker
          id={`${idPrefix}-to`}
          name="to"
          value={to}
          onChange={setTo}
          placeholder="Cualquier fecha"
          minDate={from ? addDays(from, 1) : addDays(today, 1)}
          className={triggerClassName}
          allowClear={!prefill}
        />
      </Field>
    </>
  )
}
