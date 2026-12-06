import { HugeiconsIcon } from "@hugeicons/react"

import {
  Card,
  CardAction,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { cn } from "@/lib/utils"

export type StatTone =
  | "blue"
  | "emerald"
  | "amber"
  | "red"
  | "cyan"
  | "orange"
  | "violet"
  | "teal"
  | "sky"

// Clases literales para que Tailwind las genere (tokens tone-* en globals.css).
const TONE_CLASSES: Record<StatTone, { card: string; icon: string }> = {
  blue: { card: "border-tone-blue/30", icon: "bg-tone-blue/10 text-tone-blue" },
  emerald: { card: "border-tone-emerald/30", icon: "bg-tone-emerald/10 text-tone-emerald" },
  amber: { card: "border-tone-amber/30", icon: "bg-tone-amber/10 text-tone-amber" },
  red: { card: "border-tone-red/30", icon: "bg-tone-red/10 text-tone-red" },
  cyan: { card: "border-tone-cyan/30", icon: "bg-tone-cyan/10 text-tone-cyan" },
  orange: { card: "border-tone-orange/30", icon: "bg-tone-orange/10 text-tone-orange" },
  violet: { card: "border-tone-violet/30", icon: "bg-tone-violet/10 text-tone-violet" },
  teal: { card: "border-tone-teal/30", icon: "bg-tone-teal/10 text-tone-teal" },
  sky: { card: "border-tone-sky/30", icon: "bg-tone-sky/10 text-tone-sky" },
}

/** Tarjeta de métrica estándar del panel. */
export function StatCard({
  label,
  value,
  icon,
  hint,
  tone,
}: {
  label: string
  value: React.ReactNode
  icon?: React.ComponentProps<typeof HugeiconsIcon>["icon"]
  hint?: React.ReactNode
  tone?: StatTone
}) {
  const toneClasses = tone ? TONE_CLASSES[tone] : null

  return (
    <Card className={cn("gap-2 border transition-shadow hover:shadow-md", toneClasses?.card)}>
      <CardHeader>
        <CardDescription>{label}</CardDescription>
        <CardTitle className="text-2xl font-semibold tabular-nums">
          {value}
        </CardTitle>
        {icon ? (
          <CardAction>
            <span
              className={cn(
                "flex size-9 items-center justify-center rounded-lg",
                toneClasses?.icon ?? "bg-muted text-muted-foreground",
              )}
            >
              <HugeiconsIcon icon={icon} strokeWidth={2} />
            </span>
          </CardAction>
        ) : null}
      </CardHeader>
      {hint ? (
        <CardFooter className="text-xs text-muted-foreground">{hint}</CardFooter>
      ) : null}
    </Card>
  )
}

/** Rejilla estándar para StatCard. */
export function StatGrid({ children }: { children: React.ReactNode }) {
  return <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{children}</div>
}
