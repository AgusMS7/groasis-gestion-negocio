'use client';

/**
 * Groasis — Menú desplegable (port de `pages/navigation/menu.html` de
 * showcase-port, demo 704-simple).
 *
 * Piel del port intacta (`menu-popover` > `menu-paper` > `menu-item`,
 * en `port.css` con tokens Groasis); la accesibilidad la da la primitiva
 * `@base-ui/react` Menu (foco, flechas, Escape, cierre afuera, portal).
 * El resaltado de teclado usa `[data-highlighted]` de la primitiva
 * (equivalente al `menu-item--keyboard-focus` del asset).
 *
 * Sin uso en M2 (el desplegable de perfil usa el Popover del asset 714):
 * se mantiene como primitiva de reserva para Fase 1 (el dashboard va a
 * necesitar menús). Decisión review 2026-10-10, opción (b): documentado,
 * no borrado — re-exportarlo después costaría más que conservarlo.
 */

import { Menu as BaseMenu } from '@base-ui/react';
import { cn } from '@/lib/utils';

export interface MenuAction {
  label: string;
  disabled?: boolean;
  onSelect: () => void;
}

interface MenuProps {
  /** Contenido del trigger (avatar, botón). */
  trigger: React.ReactNode;
  /** Nombre accesible del botón que abre el menú. */
  triggerLabel: string;
  items: MenuAction[];
  id?: string;
}

export function Menu({ trigger, triggerLabel, items, id = 'menu' }: MenuProps): React.JSX.Element {
  return (
    <BaseMenu.Root>
      <BaseMenu.Trigger className="menu-trigger button-base" aria-label={triggerLabel}>
        {trigger}
      </BaseMenu.Trigger>
      <BaseMenu.Portal>
        {/* `align="end"`: el popover alinea su borde derecho con el del
            trigger. El trigger del header vive en la esquina derecha, así que
            alinear a la izquierda (el default) lo saca de la ventana. */}
        <BaseMenu.Positioner className="menu-popover" sideOffset={8} align="end">
          <BaseMenu.Popup className="menu-paper" id={id}>
            {items.map((item) => (
              <BaseMenu.Item
                key={item.label}
                className={cn('menu-item', 'button-base')}
                disabled={item.disabled}
                onClick={item.onSelect}
              >
                {item.label}
              </BaseMenu.Item>
            ))}
          </BaseMenu.Popup>
        </BaseMenu.Positioner>
      </BaseMenu.Portal>
    </BaseMenu.Root>
  );
}
