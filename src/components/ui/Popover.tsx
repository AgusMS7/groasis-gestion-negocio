'use client';

/**
 * Groasis — Popover (port de `pages/surfaces/popover.html` de showcase-port,
 * demo **714-custom-topbottom**, con la variante "icon" del toggle del demo).
 *
 * Estructura del port intacta: `popover-root` (positioner) > `popover-paper` >
 * `popover-arrow` + `popover-content` > `popover-content__title` /
 * `popover-content__text`. Piel Groasis en `port.css`.
 *
 * **Se ancla a un elemento externo (`anchor`) en vez de usar un `Trigger` propio.**
 * El caso de uso real es el saludo de sesión, y el ancla —el avatar del header— ya
 * es el trigger de otro overlay (el `Menu` de perfil). Encadenar dos triggers en el
 * mismo botón obliga a decidir quién gana el click; anclar por referencia lo evita y
 * deja el comportamiento del avatar intacto.
 *
 * La flecha y las 12 posiciones son del port (`popover.js`, `ARROW_SIZE = 14`,
 * `ARROW_OFFSET = [8, 10]`); acá se usa `side`/`align` de la primitiva, que es el
 * equivalente directo del `anchorOrigin`/`transformOrigin` del port.
 */

import { Popover as BasePopover } from '@base-ui/react/popover';

interface PopoverProps {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  /**
   * Trigger propio. Renderiza un `BasePopover.Trigger`, así el popover maneja
   * apertura por click, teclado y foco.
   *
   * **Se prefiere esto sobre `anchor`.** Anclar por referencia tiene sentido cuando
   * el ancla ya es el trigger de otro overlay y no puede ser Trigger de dos cosas
   * (el caso del saludo); para un desplegable normal, un trigger propio es lo
   * correcto y no obliga a resolving quién gana el click.
   */
  trigger?: React.ReactNode;
  /** `aria-label` del trigger cuando el contenido es sólo icono (avatar). */
  triggerLabel?: string;
  /** Alternativa a `trigger`: se posiciona contra este elemento. */
  anchor?: React.RefObject<HTMLElement | null>;
  title?: React.ReactNode;
  children: React.ReactNode;
  /** Lado del ancla. El port usa `bottom` para el modo top-*. */
  side?: 'top' | 'bottom' | 'left' | 'right';
  /** Alineación sobre el eje transversal. `end` = pegado al borde del ancla. */
  align?: 'start' | 'center' | 'end';
}

export function Popover({
  open,
  onOpenChange,
  trigger,
  triggerLabel,
  anchor,
  title,
  children,
  side = 'bottom',
  align = 'end',
}: PopoverProps): React.JSX.Element {
  return (
    <BasePopover.Root open={open} onOpenChange={onOpenChange}>
      {trigger !== undefined ? (
        <BasePopover.Trigger className="popover-trigger" aria-label={triggerLabel}>
          {trigger}
        </BasePopover.Trigger>
      ) : null}
      <BasePopover.Portal>
        {/* El backdrop es transparente: no oscurece, sólo cierra al hacer click
            afuera. Es el comportamiento del asset, no una decisión de piel. */}
        <BasePopover.Backdrop className="popover-backdrop" />
        <BasePopover.Positioner
          className="popover-root"
          anchor={anchor}
          side={side}
          align={align}
          sideOffset={8}
          collisionPadding={8}
        >
          <BasePopover.Popup className="popover-paper">
            <BasePopover.Arrow className="popover-arrow" />
            <div className="popover-content">
              {title !== undefined ? (
                <BasePopover.Title className="popover-content__title">{title}</BasePopover.Title>
              ) : null}
              <div className="popover-content__body">{children}</div>
            </div>
          </BasePopover.Popup>
        </BasePopover.Positioner>
      </BasePopover.Portal>
    </BasePopover.Root>
  );
}