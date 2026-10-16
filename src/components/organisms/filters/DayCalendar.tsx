'use client';

/**
 * Groasis — Calendario del panel de filtros: superficie flotante (M2, sección Día).
 *
 * **No agranda el panel** (decisión del usuario 2026-10-07). Antes era una banda
 * dentro de la caja scrolleable del panel: abrir el calendario corría el footer
 * sticky y había que scrollear el panel para que la banda no quedara debajo.
 * Ahora es un popover anclado a la cinta de días, por encima del panel, que se
 * cierra con click afuera o `Esc` y devuelve el foco a la cinta.
 *
 * El anclaje es a la **cinta**, no a la sección: la cinta es lo que abre, así
 * que el popover sale de abajo de lo que el usuario acaba de apretar. Como el
 * calendario es más ancho que la cinta (2 meses ≈ 540px), se lo centra sobre
 * ella y se lo recorta contra el borde de la ventana con 16px de margen; si no
 * entra abajo, sube (mismo criterio de "el lado con más lugar" del popper).
 *
 * Se monta en un portal al `body` y **sólo mientras `open`**: `createPortal`
 * necesita `document`, así que en el servidor no se puede pintar, y montar el
 * nodo en el primer render del cliente rompe la hidratación (mismo motivo y mismo
 * patrón que en `Autocomplete` y en el desplegable del panel).
 *
 * `react-day-picker` en modo rango con la piel del port (los tokens del paquete
 * son su API de theming) y las reglas de M2: sin fechas pasadas, tope de 60 días,
 * `resetOnSelect` (tocar un día con el rango cerrado arranca uno nuevo) y preview
 * del intervalo mientras se pasa el mouse, antes del segundo click.
 */

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { DayPicker, type DateRange, type DayButtonProps } from 'react-day-picker';
import { es } from 'react-day-picker/locale';
import {
  MAX_RANGO_DIAS,
  addDaysISO,
  diffDays,
  isoToDate,
  toISODate,
  todayStr,
} from '@/lib/hero-params';
import { useRipple } from '@/components/ui/Ripple';
import { FILTER_DAY_TAPE_ID } from './day-strip-model';

/** id del popover: lo referencian la cinta (`aria-controls`) y el CSS. */
export const FILTER_DAY_CALENDAR_ID = 'filter-day-calendar';

/** Aire entre el ancla y el popover. */
const GAP = 8;

/** Margen contra el borde de la ventana. */
const MARGEN = 16;

/** Día del calendario con ripple (replica el foco del DayButton del port). */
function RippleDayButton(props: DayButtonProps): React.JSX.Element {
  const { modifiers, ...buttonProps } = props;
  // `day` es dato del calendario, no atributo DOM (RDP lo consume aparte).
  delete (buttonProps as Partial<Pick<DayButtonProps, 'day'>>).day;
  const ref = useRef<HTMLButtonElement | null>(null);
  useRipple(ref);
  useEffect(() => {
    if (modifiers.focused) ref.current?.focus();
  }, [modifiers.focused]);
  return <button {...buttonProps} ref={ref} />;
}

export interface DayCalendarProps {
  /** ¿Visible? (Lo abre la cinta de días.) */
  open: boolean;
  desde: string | undefined;
  hasta: string | undefined;
  /** Rango elegido (`desde` sin `hasta` = día puntual; vacío = sin filtro). */
  onSelect: (next: readonly [string | undefined, string | undefined]) => void;
  /** Cierra el popover (click afuera, `Esc`). */
  onClose: () => void;
}

export function DayCalendar({
  open,
  desde,
  hasta,
  onSelect,
  onClose,
}: DayCalendarProps): React.JSX.Element | null {
  const popRef = useRef<HTMLDivElement | null>(null);
  const cintaRef = useRef<HTMLElement | null>(null);
  const [months, setMonths] = useState(2);
  /** Posición en coordenadas de viewport; `null` hasta medir. */
  const [box, setBox] = useState<{ top: number; left: number } | null>(null);
  /** Día sobre el que está el puntero: dibuja el rango antes del 2º click. */
  const [hoveredDay, setHoveredDay] = useState<Date | undefined>(undefined);

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 768px)');
    const apply = (): void => setMonths(mq.matches ? 2 : 1);
    apply();
    mq.addEventListener('change', apply);
    return () => mq.removeEventListener('change', apply);
  }, []);

  /** Ancla + recorte contra la ventana. Corre en cada apertura, scroll y resize. */
  const posicionar = useCallback((): void => {
    const pop = popRef.current;
    const ancla = document.getElementById(FILTER_DAY_TAPE_ID) ?? cintaRef.current;
    if (pop === null || ancla === null) return;
    const r = ancla.getBoundingClientRect();
    const w = pop.offsetWidth;
    const h = pop.offsetHeight;
    // Centrado sobre la cinta y luego recortado contra los bordes: el
    // calendario es más ancho que ella, así que sin el recorte se saldría.
    let left = r.left + r.width / 2 - w / 2;
    left = Math.min(Math.max(left, MARGEN), window.innerWidth - w - MARGEN);
    const abajo = r.bottom + GAP;
    const arriba = r.top - GAP - h;
    const top = abajo + h > window.innerHeight - MARGEN && arriba > abajo ? arriba : abajo;
    setBox({ top, left });
  }, []);

  // Se mide después de montar, en `layoutEffect`: antes del primer paint ya está
  // en su lugar (si no, el popover aparecería un frame en 0,0). Al cerrar, el
  // nodo se desmonta pero `box` conserva la última posición: no hace falta
  // limpiarlo, porque al reabrir lo vuelve a medir este mismo efecto.
  useLayoutEffect(() => {
    if (!open) return;
    posicionar();
    window.addEventListener('scroll', posicionar, true);
    window.addEventListener('resize', posicionar);
    return () => {
      window.removeEventListener('scroll', posicionar, true);
      window.removeEventListener('resize', posicionar);
    };
  }, [open, posicionar, months]);

  useEffect(() => {
    if (!open) return;
    // El foco entra al popover (los días son botones y el lector los anuncia);
    // al cerrar vuelve a la cinta, que es lo que la abrió.
    popRef.current?.focus();
    const onKey = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
        document.getElementById(FILTER_DAY_TAPE_ID)?.focus();
      }
    };
    const onPointerDown = (e: PointerEvent): void => {
      const target = e.target;
      if (!(target instanceof Node)) return;
      // Click afuera cierra **el calendario y sólo el calendario** (decisión del
      // usuario 2026-10-08): lo único que no lo cierra es el propio popover
      // (que vive en un portal al `body`). El panel es otra historia — lo cierra
      // su propio scrim del header — y este `pointerdown` no lo toca: tocar
      // dentro del panel (otra sección, un campo) cierra el calendario y deja
      // el panel abierto.
      //
      // **La cinta tampoco lo cierra**, porque su click **altera** el calendario
      // (decisión del usuario 2026-10-08: un click en la cinta abre y cierra).
      // Si este `pointerdown` la cerrara primero, el `click` de después la
      // volvería a abrir y el segundo click no cerraría nada (medido).
      if (popRef.current?.contains(target) === true) return;
      if (document.getElementById(FILTER_DAY_TAPE_ID)?.contains(target) === true) return;
      onClose();
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onPointerDown);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onPointerDown);
    };
  }, [open, onClose]);

  const today = todayStr();

  /**
   * Tope del rango desde el `desde` ya elegido: los días que quedan fuera se
   * dibujan apagados, igual que los pasados (decisión del usuario 2026-10-07).
   * Así el tope se ve antes de tocar nada, en vez de recortar el clic y dejar
   * un rango que el usuario no eligió.
   */
  const maxDate = desde === undefined ? undefined : addDaysISO(desde, MAX_RANGO_DIAS - 1);

  /**
   * Preview del rango mientras se pasa el mouse, antes del segundo click
   * (funcionalidad del `RangeCalendar` de Gravity, que `react-day-picker` no
   * trae). Va del `desde` real al día bajo el puntero, y no sólo ese día: con
   * `resetOnSelect` el rango se está armando desde el último click, así que
   * `hasta` todavía no existe y previsualizar "un día suelto" no diría nada.
   * Arrancando sólo con `desde` (día puntual) el preview igual propone hasta
   * dónde se cierra. El puntero también puede quedar antes del `desde`: el
   * preview invierte y lo muestra como rango inverso.
   */
  const hover = hoveredDay === undefined ? undefined : toISODate(hoveredDay);
  const previewIni =
    hover === undefined || desde === undefined ? undefined : hover < desde ? hover : desde;
  const previewFin =
    hover === undefined || desde === undefined ? undefined : hover > desde ? hover : desde;
  /** El preview no puede pasar el tope de 60 días: esos días están apagados. */
  const previewHasta =
    previewIni === undefined || previewFin === undefined
      ? undefined
      : maxDate === undefined
        ? previewFin
        : previewFin > maxDate
          ? maxDate
          : previewFin;

  const enPreview = (day: Date): boolean => {
    if (previewIni === undefined || previewHasta === undefined) return false;
    const iso = toISODate(day);
    return iso >= previewIni && iso <= previewHasta;
  };

  const handleSelect = (range: DateRange | undefined): void => {
    if (range?.from === undefined) {
      onSelect([undefined, undefined]);
      return;
    }
    const nuevoDesde = toISODate(range.from);
    const nuevoHasta = range.to === undefined ? undefined : toISODate(range.to);
    onSelect([
      nuevoDesde,
      // Tope de contrato también acá: la URL nunca guarda un tramo más largo.
      nuevoHasta !== undefined && diffDays(nuevoDesde, nuevoHasta) > MAX_RANGO_DIAS - 1
        ? addDaysISO(nuevoDesde, MAX_RANGO_DIAS - 1)
        : nuevoHasta,
    ]);
  };

  if (!open || typeof document === 'undefined') return null;

  return createPortal(
    <div
      ref={popRef}
      id={FILTER_DAY_CALENDAR_ID}
      className="day-pop"
      role="dialog"
      aria-label="Elegir día o rango de días"
      tabIndex={-1}
      /**
       * Invisible hasta medir, pero **no** `hidden`: `display: none` hace que
       * `offsetWidth` dé 0 y la posición se calcularía sin ancho real (medido:
       * en 390 el popover se iba 81px fuera de la ventana). `visibility: hidden`
       * conserva el layout, así que el ancho y el alto se pueden medir.
       */
      style={{
        visibility: box === null ? 'hidden' : 'visible',
        ...(box === null ? {} : { top: `${box.top}px`, left: `${box.left}px` }),
      }}
    >
      <div className="day-cal">
        <DayPicker
          mode="range"
          locale={es}
          numberOfMonths={months}
          components={{ DayButton: RippleDayButton }}
          /* Slide de cambio de mes, el del port: `animate` es una prop de
             `react-day-picker` que ya trae los estados (la grilla entra y sale
             deslizándose, la etiqueta se desvanece) y sólo hay que darle la
             piel con los valores del catálogo (`cubic-bezier(0.35, 0.8, 0.4, 1)`
             y `--transition-duration-complex`, los mismos de `.dp-slide__*`).
             No cambia el funcionamiento de las flechas: sólo cómo se llega al
             mes vecino. */
          animate
          disabled={{
            before: isoToDate(today),
            after: maxDate === undefined ? undefined : isoToDate(maxDate),
          }}
          selected={{
            from: desde === undefined ? undefined : isoToDate(desde),
            to: hasta === undefined ? undefined : isoToDate(hasta),
          }}
          modifiers={{ preview: enPreview }}
          modifiersClassNames={{ preview: 'rdp-preview' }}
          onDayMouseEnter={(day) => setHoveredDay(day)}
          onDayMouseLeave={() => setHoveredDay(undefined)}
          /* Tocar un día con el rango ya cerrado arranca uno nuevo: es el
             comportamiento de Gravity/MUI y evita el "no pasa nada" de
             hacer click sobre lo que ya elegiste. */
          resetOnSelect
          onSelect={handleSelect}
          aria-label="Elegir día o rango de días"
        />
      </div>
    </div>,
    document.body,
  );
}