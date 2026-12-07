"use client"

import * as React from "react"
import Image from "next/image"
import Link from "next/link"
import Autoplay from "embla-carousel-autoplay"
import { FiChevronRight } from "react-icons/fi"

import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@/components/ui/carousel"
import { formatCurrency } from "@/lib/utils/formatCurrency"

export type FeaturedVehicle = {
  id: string
  brand: string
  model: string
  category: string
  year: number
  daily_price: number
  cover: string | null
}

/**
 * Vehículos del landing: se muestran de a 3 y cada 5 s pasan los 3
 * siguientes (en bucle) para mostrar variedad. Se pausan al pasar el ratón y se pueden mover con las flechas.
 */
export function FeaturedVehiclesCarousel({ vehicles }: { vehicles: FeaturedVehicle[] }) {
  // Se crea una sola vez (useState con inicializador), no en cada render.
  const [autoplay] = React.useState(() =>
    Autoplay({ delay: 5000, stopOnInteraction: false, stopOnMouseEnter: true }),
  )

  return (
    <Carousel
      // "auto": avanza todas las tarjetas visibles a la vez (3 en escritorio).
      opts={{ align: "start", loop: vehicles.length > 3, slidesToScroll: "auto" }}
      plugins={[autoplay]}
      className="mt-10"
    >
      <CarouselContent className="-ml-6">
        {vehicles.map((vehicle) => (
          <CarouselItem key={vehicle.id} className="pl-6 md:basis-1/2 lg:basis-1/3">
            <Link
              href={`/catalogo/${vehicle.id}`}
              className="group block h-full overflow-hidden rounded-3xl border bg-card shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-xl"
            >
              <div className="relative aspect-[4/3] overflow-hidden bg-muted">
                <Image
                  src={vehicle.cover ?? "/corolla.png"}
                  alt={`${vehicle.brand} ${vehicle.model}`}
                  fill
                  sizes="(min-width: 1024px) 33vw, (min-width: 768px) 50vw, 100vw"
                  className="object-cover transition duration-500 group-hover:scale-105"
                />
                <span className="absolute left-4 top-4 rounded-full bg-white/95 px-3 py-1.5 text-xs font-bold text-emerald-700 shadow-sm">
                  Disponible
                </span>
              </div>
              <div className="p-5">
                <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  {vehicle.category} · {vehicle.year}
                </p>
                <h3 className="mt-2 text-xl font-bold">
                  {vehicle.brand} {vehicle.model}
                </h3>
                <div className="mt-5 flex items-end justify-between border-t pt-4">
                  <div>
                    <span className="text-xs text-muted-foreground">Desde</span>
                    <p className="text-xl font-bold">
                      {formatCurrency(vehicle.daily_price)}
                      <span className="text-xs font-normal text-muted-foreground"> / día</span>
                    </p>
                  </div>
                  <span className="flex size-10 items-center justify-center rounded-full bg-slate-950 text-white transition group-hover:translate-x-1">
                    <FiChevronRight />
                  </span>
                </div>
              </div>
            </Link>
          </CarouselItem>
        ))}
      </CarouselContent>
      {vehicles.length > 3 && (
        <div className="mt-6 flex justify-end gap-2">
          <CarouselPrevious className="static translate-y-0" />
          <CarouselNext className="static translate-y-0" />
        </div>
      )}
    </Carousel>
  )
}
