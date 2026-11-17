'use client';

/**
 * Groasis — Menú desplegable (port de `pages/navigation/menu.html` de
 * showcase-port, demos 704-simple y 705-selected).
 *
 * Piel del port intacta (`menu-popover` > `menu-paper` > `menu-item`,
 * en `port.css` con tokens Groasis); la accesibilidad la da la primitiva
 * `@base-ui/react` Menu (foco, flechas, Escape, cierre afuera, portal).
 * El resaltado de teclado usa `[data-highlighted]` de la primitiva
 * (equivalente al `menu-item--keyboard-focus` del asset).
 *
 * **Dos modos, y son dos assets distintos del port:**
 *  - `Menu` (704-simple): un menú de **acciones** (`role=menuitem`).
 *    Sin uso en M2 (el desplegable de perfil usa el Popover del asset 714):
 *    se mantiene como primitiva de reserva para Fase 1 (el dashboard va a
 *    necesitar menús). Decisión review 2026-10-10, opción (b): documentado,
 *    no borrado — re-exportarlo después costaría más que conservarlo.
 *  - `MenuSelect` (705-selected): un menú de **elección única** — el
 *    trigger muestra el valor actual y la lista marca el elegido. Es el
 *    asset 705 del port: un `list-item-button` (primario + secundario) que
 *    abre la lista, con la opción elegida encima.
 *
 * La elección única la hace `Menu.RadioGroup`/`Menu.RadioItem` de
 * `@base-ui/react`: `role="menuitemradio"` + `aria-checked`, que es la
 * forma correcta para un control de un solo valor (el `role=menuitem` del
 * port no puede llevar `aria-checked`). El atributo `data-checked` es el
 * que la piel usa para marcar el elegido (`.menu-item[data-checked]`).
 */

import { useEffect, useRef, useState } from 'react';
import { Menu as BaseMenu } from '@base-ui/react';
import { cn } from '@/lib/utils';

export interface MenuAction {
  label: string;
  disabled?: boolean;
  onSelect: () => void;
}

/** Una opción de un menú de elección única. */
export interface MenuOption<TValue extends string = string> {
  label: string;
  value: TValue;
  disabled?: boolean;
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

export interface MenuSelectProps<TValue extends string = string> {
  /** Contenido del trigger: el valor actual y su indicador. */
  trigger: React.ReactNode;
  /** Nombre accesible del botón que abre el menú (con el valor actual). */
  triggerLabel: string;
  /** La piel del trigger la pone el caller (`.menu-trigger` es el del avatar). */
  triggerClassName?: string;
  options: ReadonlyArray<MenuOption<TValue>>;
  /** El valor elegido. */
  value: TValue;
  onChange: (value: TValue) => void;
  id?: string;
}

/**
 * El menú de elección única (asset 705 del port). El trigger lo compone el
 * caller: el port pone el valor en el secundario de una fila; acá el valor
 * va **dentro** del botón, que es lo que hace un control de orden.
 */
export function MenuSelect<TValue extends string = string>({
  trigger,
  triggerLabel,
  triggerClassName,
  options,
  value,
  onChange,
  id = 'menu-select',
}: MenuSelectProps<TValue>): React.JSX.Element {
  /**
   * El menú se **cierra al elegir**. `Menu.RadioItem` no cierra solo: la
   * primitiva lo tiene en `closeOnClick: false` porque piensa en un grupo de
   * opciones donde se cambia el valor varias veces seguidas. Un control de
   * orden es un select: elegir cierra, para que se vea la lista reordenada
   * y el foco vuelva al trigger.
   */
  const [abierto, setAbierto] = useState(false);
  const popupRef = useRef<HTMLDivElement | null>(null);

  /**
   * El foco arranca en el item **ELEGIDO**, no en el primero: es lo que
   * hace el port (`autoFocusItem (selectedMenu)`) y evita el pie de la regla
   * —abrir con el teclado y tocar Enter elegía el primero y pisaba el
   * orden vigente. La primitiva no lo hace (no tiene la opción), así que se
   * enfoca a mano al abrir.
   */
  useEffect(() => {
    if (!abierto) return;
    const id = window.requestAnimationFrame(() => {
      const elegido = popupRef.current?.querySelector<HTMLElement>('[data-checked]');
      elegido?.focus();
    });
    return () => window.cancelAnimationFrame(id);
  }, [abierto]);

  return (
    <BaseMenu.Root open={abierto} onOpenChange={setAbierto}>
      {/* Sin `.menu-trigger`: esa clase es el trigger redondo del avatar
          (radio 50%, sin padding). El de un control de orden lo pone el
          caller. */}
      <BaseMenu.Trigger
        className={cn('button-base', triggerClassName)}
        aria-label={triggerLabel}
      >
        {trigger}
      </BaseMenu.Trigger>
      <BaseMenu.Portal>
        <BaseMenu.Positioner className="menu-popover" sideOffset={8} align="end">
          <BaseMenu.Popup className="menu-paper menu-paper--opciones" id={id} ref={popupRef}>
            <BaseMenu.RadioGroup
              value={value}
              onValueChange={(nuevo: TValue) => {
                onChange(nuevo);
                setAbierto(false);
              }}
            >
              {options.map((option) => (
                <BaseMenu.RadioItem
                  key={option.value}
                  value={option.value}
                  label={option.label}
                  disabled={option.disabled}
                  // Cierra también cuando se elige la opción que ya estaba
                  // elegida (ahí el valor no cambia y no hay `onValueChange`).
                  onClick={() => setAbierto(false)}
                  /* Las filas son las del SELECT del port (315), no las del
                     menú (704): son más chicas (14px, 34px de alto, radio 6px)
                     y llevan su piel. El desplegable de un control de un solo
                     valor en el port es un select, no un menú de acciones. */
                  className="text-field__menu-item"
                >
                  {option.label}
                </BaseMenu.RadioItem>
              ))}
            </BaseMenu.RadioGroup>
          </BaseMenu.Popup>
        </BaseMenu.Positioner>
      </BaseMenu.Portal>
    </BaseMenu.Root>
  );
}
