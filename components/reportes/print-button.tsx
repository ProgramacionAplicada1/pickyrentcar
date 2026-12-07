"use client"

import { HugeiconsIcon } from "@hugeicons/react"
import { PrinterIcon } from "@hugeicons/core-free-icons"

import { Button } from "@/components/ui/button"

/**
 * Abre el diálogo de impresión del navegador, donde se elige "Guardar como
 * PDF". Antes oculta el menú lateral (html[data-printing]) y espera dos
 * fotogramas para que los gráficos se ajusten al ancho de la hoja.
 */
export function PrintButton({ fileName }: { fileName: string }) {
  function handlePrint() {
    const root = document.documentElement
    const previousTitle = document.title
    root.dataset.printing = "true"
    // El título es el nombre sugerido del PDF.
    document.title = fileName

    const restore = () => {
      delete root.dataset.printing
      document.title = previousTitle
      window.removeEventListener("afterprint", restore)
    }
    window.addEventListener("afterprint", restore)

    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        window.print()
      }),
    )
  }

  return (
    <Button variant="outline" onClick={handlePrint} className="print-hide">
      <HugeiconsIcon icon={PrinterIcon} strokeWidth={2} data-icon="inline-start" />
      Imprimir / PDF
    </Button>
  )
}
