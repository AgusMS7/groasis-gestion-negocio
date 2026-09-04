import { Button as ButtonPrimitive } from "@base-ui/react/button"
import type { VariantProps } from "class-variance-authority"
import { cva } from "class-variance-authority"

import { cn } from "@/lib/utils"

/**
 * Botón del System Design de Groasis ("Ateliers de Autor & Cuidado Botánico").
 * Especificación: docs/design.md §6.6.
 *
 * Reglas obligatorias del system design aplicadas aquí:
 *  - `rounded-none` (esquinas rectas; cero `rounded-full`/`rounded-lg` en todo el sistema).
 *  - `font-mono-tech`, `uppercase`, tracking amplio (patrón de datos de sistema).
 *  - Layout `justify-between` con precio a la derecha (botón principal).
 *  - `cursor-pointer` explícito.
 *  - Todos los colores vía `var(--token)` — nunca hex ni clases de color Tailwind estándar.
 *  - Transición unificada `.2s cubic-bezier(0.16,1,0.3,1)` (§8 micro-interacciones).
 *
 * Construido sobre la primitiva accesible de @base-ui/react (permitida en §12),
 * pero los estilos son 100% del system design propio (no shadcn).
 */
const buttonVariants = cva(
  "group/button inline-flex shrink-0 select-none items-center justify-between" +
    " rounded-none font-mono-tech uppercase font-bold tracking-[0.16em]" +
    " transition-colors duration-200 outline-none cursor-pointer" +
    " focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2" +
    " focus-visible:ring-offset-[var(--bg-main)]" +
    " disabled:opacity-45 disabled:pointer-events-none" +
    " [&_svg]:pointer-events-none [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        // Botón primario (CTA principal) — ver design.md §6.6
        primary:
          "bg-[var(--primary)] text-[var(--on-primary)] shadow-lg hover:bg-[var(--primary-hover)]",
        // Secundario — acción alternativa (p.ej. WhatsApp), esqueleto/outline
        secondary:
          "bg-[var(--bg-sunken)] text-[var(--text-main)] hover:bg-[var(--bg-hover-surface)]",
      },
      size: {
        default: "h-11 sm:h-12 px-4 gap-3",
        sm: "h-9 px-3 gap-2 text-[0.8rem]",
        lg: "h-12 px-5 gap-3 text-base",
        icon: "h-11 w-11 justify-center px-0 gap-0",
      },
      // Ícono con micro-animación en hover (§6.6: translate-x-0.5 -translate-y-0.5)
      withIcon: { true: "" },
    },
    compoundVariants: [
      {
        withIcon: true,
        className:
          "[&_svg]:transition-transform [&_svg]:duration-200 [&_svg]:ease-[cubic-bezier(0.16,1,0.3,1)] hover:[&_svg]:-translate-y-0.5 hover:[&_svg]:translate-x-0.5",
      },
    ],
    defaultVariants: {
      variant: "primary",
      size: "default",
      withIcon: false,
    },
  },
)

function Button({
  className,
  variant,
  size,
  ...props
}: ButtonPrimitive.Props &
  VariantProps<typeof buttonVariants> & { withIcon?: boolean }) {
  return (
    <ButtonPrimitive
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }