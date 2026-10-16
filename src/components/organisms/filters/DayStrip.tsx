'use client';

/**
 * Groasis — Cinta de días del panel de filtros (M2, sección Día).
 *
 * Sustituye al slider en el renglón del día, pero **es un control**: es lo que
 * abre el calendario y lo que se desliza para acomodar el rango (decisiones del
 * usuario 2026-10-07). La elección de días sigue siendo de los campos `Desde` /
 * `Hasta`, los presets y el calendario; la cinta muestra el resultado y es la
 * puerta al calendario.
 *
 * **Una sola banda, no círculos.** Antes cada fecha iba en su celda con fondo
 * propio y los extremos en círculo lleno, y el conjunto se leía como once
 * fichas sueltas. Ahora hay un rectángulo redondeado (el mismo radio de los
 * controles laterales) y el rango se lee como **una banda continua** que
 * atraviesa las celdas: los días en rango son un bloque y los dos extremos se
 * destacan con el relleno macizo sobre ese bloque. Es la piel del calendario
 * (`.rdp-range_middle` + extremos), aplicada a la cinta.
 *
 * Ventana fija, slide con rebote y `prefers-reduced-motion` como salto seco:
 * ver `day-strip-model.ts`. La cinta es un `div` con `role="button"` y
 * `tabIndex` (un `<button>` real no puede contener al contenedor que scrollea
 * sin que el click y el arrastre peleen por el mismo gesto).
 */

import { useCallback, useEffect, useMemo, useRef } from 'react';
import { useIsomorphicLayoutEffect } from '@/hooks/use-isomorphic-layout-effect';
import { addDaysISO, diffDays, isoToDate, monthOf, todayStr } from '@/lib/hero-params';

import {
  AIRE_IZQUIERDO,
  CELDA_W,
  clasesCelda,
  DIAS,
  DIAS_ANTES,
  DIAS_DESPUES,
  DURACION_SLIDE,
  FILTER_DAY_TAPE_ID,
  INDICE_HOY,
  MESES_CORTOS,
  MESES_LARGOS,
  PASO_TECLADO,
  curvaRueda,
  type Celda,
  type DayStripProps,
} from './day-strip-model';

export function DayStrip({
  desde,
  hasta,
  abierto,
  onToggle,
  calendarId,
}: DayStripProps): React.JSX.Element {
  const today = todayStr();
  const cintaRef = useRef<HTMLDivElement | null>(null);
  /** rAF del slide en curso (o `null`): lo cancela el gesto del usuario. */
  const frameRef = useRef<number | null>(null);

  /**
   * Las celdas van de `hoy - 60` a `hoy + 60` y **no dependen de la selección**
   * (ver la nota del módulo). Con eso el scrolleo tiene recorrido real.
   */
  const celdas = useMemo(() => {
    const out: Celda[] = [];
    let mesPrevio = monthOf(today);
    for (let i = -DIAS_ANTES; i <= DIAS_DESPUES; i++) {
      const iso = addDaysISO(today, i);
      const mes = monthOf(iso);
      out.push({
        iso,
        dia: iso.slice(8, 10),
        weekday: DIAS[(isoToDate(iso).getDay() + 6) % 7] ?? 'LU',
        esHoy: iso === today,
        mesNuevo: mes === mesPrevio ? undefined : MESES_CORTOS[Number(mes.slice(5, 7)) - 1],
        /**
         * En rango… salvo que sea un **día puntual**: con `hasta` ausente el
         * filtro es un solo día, y si se dejara `iso <= hasta` con `hasta`
         * indefinido daría "verdadero" para todo lo que sigue y la banda se
         * pintaría hasta el final de la cinta.
         */
        enRango:
          desde !== undefined &&
          (hasta === undefined ? iso === desde : iso >= desde && iso <= hasta),
        esInicio: desde !== undefined && desde === iso,
        esFin: desde !== undefined && hasta !== undefined && hasta === iso,
      });
      mesPrevio = mes;
    }
    return out;
  }, [desde, hasta, today]);

  /** Índice de un ISO dentro de la ventana (que arranca `DIAS_ANTES` antes de hoy). */
  const indiceDe = useCallback(
    (iso: string | undefined): number =>
      iso === undefined ? -1 : DIAS_ANTES + diffDays(today, iso),
    [today],
  );

  /**
   * Desplaza la cinta para que el inicio del rango quede a `AIRE_IZQUIERDO`
   * celdas del borde izquierdo. `suave` corre la curva de la rueda; sin ella es
   * un salto seco (montaje y `prefers-reduced-motion`).
   */
  const desplazarA = useCallback(
    (indice: number, suave: boolean): void => {
      const nodo = cintaRef.current;
      if (nodo === null || indice < 0) return;
      const celda = nodo.children[indice] as HTMLElement | undefined;
      if (celda === undefined) return;
      const destino = celda.offsetLeft - nodo.clientLeft - AIRE_IZQUIERDO * CELDA_W;
      const desde0 = nodo.scrollLeft;
      const delta = destino - desde0;
      if (delta === 0) return;

      if (frameRef.current !== null) {
        window.cancelAnimationFrame(frameRef.current);
        frameRef.current = null;
      }
      /**
       * `typeof x.y()` se parsea como `typeof (x.y())`: con el paréntesis puesto
       * alrededor de `.matches` la expresión devolvía la cadena `"boolean"`, que
       * es *truthy*, así que la rama del salto seco se tomaba siempre y el slide
       * no se animaba nunca (medido: de 1534 a 286 en un solo frame).
       */
      const sinAnimacion =
        typeof window.matchMedia === 'function' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (!suave || sinAnimacion) {
        nodo.scrollLeft = destino;
        return;
      }

      const t0 = performance.now();
      const paso = (ahora: number): void => {
        // El timestamp del rAF es el **inicio del frame**, que puede ser anterior
        // al `performance.now()` que se tomó al agendarlo: sin el `max(0, …)` el
        // primer tick salía con `p` negativo y la cinta arrancaba dando un tirón
        // hacia atrás (medido: 1534 → 1575 antes de empezar a bajar).
        const p = Math.min(1, Math.max(0, (ahora - t0) / DURACION_SLIDE));
        nodo.scrollLeft = desde0 + delta * curvaRueda(p);
        if (p < 1) {
          frameRef.current = window.requestAnimationFrame(paso);
        } else {
          // El destino exacto al final: el rebote lo dejó un poco antes y el
          // round del scroll podría dejar 1px sueltos.
          nodo.scrollLeft = destino;
          frameRef.current = null;
        }
      };
      frameRef.current = window.requestAnimationFrame(paso);
    },
    [],
  );

  /**
   * Un **solo** efecto posiciona la cinta, y decide él si el scrolleo va suave o
   * de un tajo.
   *
   * El motivo de que sea uno y no dos: con un efecto de layout para el montaje y
   * otro de efecto normal para el resto, el de layout corría primero en **cada**
   * cambio de rango, dejaba el scrolleo ya en el destino y el animado tenía
   * `delta === 0` — no había slide (medido: de 1534 a 286 en un solo frame).
   *
   * Con uno sólo, el primero (el del montaje) es instantáneo —antes del primer
   * pintado no hay nada desde dónde animarse, así que la cinta aparece ya en su
   * sitio— y todos los siguientes animan.
   */
  const posicionado = useRef(false);
  useIsomorphicLayoutEffect(() => {
    const primeraVez = posicionado.current === false;
    posicionado.current = true;
    desplazarA(desde === undefined ? INDICE_HOY : indiceDe(desde), !primeraVez);
  });

  // Al desmontar, el rAF pendiente se corta (si no, escribe en un nodo muerto).
  useEffect(
    () => () => {
      if (frameRef.current !== null) window.cancelAnimationFrame(frameRef.current);
    },
    [],
  );

  /**
   * Arrastre con mouse: **eliminado** (decisión del usuario 2026-10-08). La cinta
   * es un botón —su función es abrir y cerrar el calendario— y arrastrarla
   * competía con ese click: un gesto de 4px era "no hacer nada" y cualquier
   * desvío mayor se comía el click. Queda el scrolleo nativo (rueda y dedo), que
   * no necesita código, y el click que **alterna** el calendario.
   *
   * Antes: el movimiento horizontal se traducía a `scrollLeft` con un umbral de
   * 4px, y el click que cerraba el arrastre se descartaba con `suprimirClick`.
   */

  /** Texto que anuncia el lector: fechas, no "celda 4". */
  const rangoTexto = useMemo(() => {
    const fmt = (iso: string): string => {
      const d = isoToDate(iso);
      return `${Number(iso.slice(8, 10))} de ${MESES_LARGOS[d.getMonth()]}`.trim();
    };
    if (desde === undefined) return 'Sin filtro de día';
    if (hasta === undefined || hasta === desde) return fmt(desde);
    return `${fmt(desde)} a ${fmt(hasta)}, ${diffDays(desde, hasta) + 1} días`;
  }, [desde, hasta]);

  /**
   * El control es la cinta entera: un `div` con `role="button"` y `tabIndex` en
   * lugar de un `<button>` que envuelva al scroller. Un botón real no puede
   * contener al contenedor que scrollea sin que el click y el arrastre peleen
   * por el mismo gesto, y el `role="button"` + teclado explícito da el mismo
   * contrato al lector de pantalla (`Enter`/`Espacio` abren, `aria-expanded`
   * expone el estado) sin esa pelea.
   */
  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>): void => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onToggle();
      return;
    }
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      cintaRef.current?.scrollBy({ left: PASO_TECLADO * CELDA_W, behavior: 'smooth' });
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      cintaRef.current?.scrollBy({ left: -PASO_TECLADO * CELDA_W, behavior: 'smooth' });
    } else if (e.key === 'Home') {
      // `Home` vuelve al inicio del rango; sin selección, a hoy.
      e.preventDefault();
      desplazarA(desde === undefined ? INDICE_HOY : indiceDe(desde), true);
    }
  };

  return (
    <div
      id={FILTER_DAY_TAPE_ID}
      className="day-tape"
      role="button"
      tabIndex={0}
      aria-label={`${rangoTexto}. Elegir días`}
      aria-expanded={abierto}
      aria-controls={calendarId}
      /* Un click **alterna** el calendario: lo abre y lo cierra (decisión del
         usuario 2026-10-08). Antes un arrastre se comía el click. */
      onClick={() => onToggle()}
      onKeyDown={onKeyDown}
      /* El gesto cancela el slide en curso (si había una animación, el click
         manda): sin arrastre no hace falta más estado que `arrastrando`. */
      onPointerDown={() => {
        if (frameRef.current !== null) {
          window.cancelAnimationFrame(frameRef.current);
          frameRef.current = null;
        }
      }}
    >
      <div className="day-tape__track" ref={cintaRef}>
        {celdas.map((c) => (
          <span
            key={c.iso}
            className={clasesCelda(c)}
            data-mes={c.mesNuevo !== undefined ? c.mesNuevo : undefined}
            aria-hidden="true"
          >
            <span className="day-tape__top">{c.mesNuevo ?? c.weekday}</span>
            <span className="day-tape__day">{c.dia}</span>
          </span>
        ))}
      </div>
    </div>
  );
}
