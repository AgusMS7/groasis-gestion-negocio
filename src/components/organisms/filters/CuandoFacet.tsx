'use client';

/**
 * Groasis — Faceta CUÁNDO del panel de filtros (extraída de `FilterPanel.tsx`).
 *
 * `Día` (presets + campos + cinta de días; el calendario cuelga de acá, a
 * todo el ancho entre las facetas y el footer, plegable) + `Hora` (presets +
 * renglón). El estado del calendario flotante vive acá porque lo abre la
 * cinta de días, no un chevron.
 * Comportamiento intacto: solo cambió el hogar.
 */

import { useState } from 'react';
import {
  DAY_PRESETS,
  HORA_MAX,
  HORA_MIN,
  MAX_RANGO_DIAS,
  PASO_DIA,
  PASO_HORA_BARRA_H,
  PASO_HORA_MIN,
  SLOT_PRESETS,
  addDaysISO,
  diffDays,
  formatHoraCampo,
  MESES_CORTOS,
  hhmmAMin,
  matchDiaPreset,
  matchSlotPreset,
  todayStr,
  type DayPreset,
  type HeroFilters,
  type SlotPreset,
} from '@/lib/hero-params';
import type { HeroFilterOps } from '@/hooks/use-hero-filters';
import { resumenDia, resumenHora } from '@/lib/filter-summaries';
import { ButtonGroup } from '@/components/ui/ButtonGroup';
import { FilterSection } from './FilterSection';
import { INFINITO } from './range-model';
import { RangeControl } from './RangeControl';
import { Spinbox } from './Spinbox';
import { DayStrip } from './DayStrip';
import { DayCalendar, FILTER_DAY_CALENDAR_ID } from './DayCalendar';
import {
  DIAS_SEGUIR,
  formatDiaNumero,
  makeParseDia,
  offsetDia,
  parseHora,
  parseMinutos,
  parseOffsetDia,
  toHHMM,
} from './filter-helpers';

interface CuandoFacetProps {
  draft: HeroFilters;
  /** Ops de escritura sobre el borrador (misma familia que las del Hero). */
  ops: HeroFilterOps;
}

export function CuandoFacet({ draft, ops }: CuandoFacetProps): React.JSX.Element {
  /** Calendario flotante abierto (lo abre la cinta de días, no un chevron). */
  const [calendarioOpen, setCalendarioOpen] = useState(false);

  /**
   * Alta del rango de días, desde los campos o desde el calendario.
   *
   * `setRangoDias` escribe literal, así que un par invertido (tipear `05` en
   * "hasta" cuando "desde" es el 28 del mismo mes) llegaría así a la URL. Se
   * resuelve acá con la misma regla de los otros tres rangos ‐**gana lo
   * tipeado**: el extremo que difiere del borrador arrastra al otro‐, y después
   * el tope de 60 días.
   */
  const handleDiaRange = (next: readonly [string | undefined, string | undefined]): void => {
    let [desde, hasta] = next;
    if (desde !== undefined && hasta !== undefined && desde > hasta) {
      if (desde !== draft.desde) hasta = desde;
      else desde = hasta;
    }
    ops.setRangoDias(
      desde,
      desde !== undefined && hasta !== undefined && diffDays(desde, hasta) > MAX_RANGO_DIAS - 1
        ? addDaysISO(desde, MAX_RANGO_DIAS - 1)
        : hasta,
    );
  };
  const clearDia = (): void => ops.setRangoDias(undefined, undefined);

  /** El día de la fila de rótulo: el rango corto o el espejo (`∞`). */
  const diaResumen = resumenDia(draft.desde, draft.hasta);

  /**
   * La franja, tal cual llega. Antes `00:00 – 23:00` se limpiaba solo por ser la
   * ventana completa, y eso hacía que **el extremo derecho de la barra fuera
   * `∞`**: el máximo real (23:00) no se podía alcanzar, que es justo lo que se
   * pidió (decisión del usuario 2026-10-08: "llegar al máximo y un paso más para
   * el infinito"). Ahora el tope es un valor real y el `∞` se llega pasándose
   * del extremo con el arrastre, o con `+` en el extremo de fin.
   *
   * Consecuencia a revisar: elegir la ventana completa **sí** deja un filtro
   * visible (aunque no cambie el resultado). Si se quiere que siga limpiándose,
   * es una línea acá.
   */
  const handleHoraRange = (next: readonly [string | undefined, string | undefined]): void => {
    ops.setRangoHoras(next[0], next[1]);
  };
  const clearHora = (): void => ops.setRangoHoras(undefined, undefined);

  /** La franja, en una línea para la fila de rótulo (texto compartido con el chip). */
  const horaResumen = resumenHora(draft.horaDesde, draft.horaHasta);

  return (
    <>
      <div className="filter-panel__facet">
        <FilterSection
          controlId="filter-dia-desde"
          label="Día"
          value={diaResumen}
          hasValue={draft.desde !== undefined}
          onClear={clearDia}
        >
          <ButtonGroup<DayPreset>
            options={DAY_PRESETS.map(({ value, label }) => ({ value, label }))}
            value={matchDiaPreset(draft.desde, draft.hasta)}
            onChange={(next) => ops.setDia(next)}
            ariaLabel="Elegir día"
            size="small"
          />
          <div className="day-range">
            {/*
              Los dos extremos del día (decisión del usuario 2026-10-08):

              · el de **inicio** arranca en `∞` (su estado base) y su primer
                `+` da **hoy**: hoy es el primer día real del calendario, así
                que "un paso" desde "cualquier día" es hoy, no mañana. Bajar
                desde hoy lo devuelve a `∞`.
              · el de **fin es espejo del de inicio**: muestra lo mismo que el
                inicio mientras no se toque, así que el filtro es siempre un
                día puntual hasta que se lo extiende. Por eso su `−` está
                apagada siempre (nunca puede ser anterior al de inicio) y no
                se puede tocar antes que él: con el inicio en `∞` los dos
                extremos están en `∞` y el filtro es "cualquier día".

              El espejo es **de pantalla**: `hasta` sigue siendo `undefined`
              (= "el mismo día que `desde`"), así que la URL y el conteo del
              CTA no cambian.
            */}
            <Spinbox<string>
              id="filter-dia-desde"
              ariaLabel="Día desde"
              hint="Desde"
              side={0}
              ancho
              estadoBaseInfinito
              stepLabels={{ plus: 'Un día después', minus: 'Un día antes' }}
              /* Base = hoy: el filtro no puede empezar antes, y es el día que
                 da el primer `+`. El eje son los días desde hoy, así que el
                 tope es el que permite el calendario. */
              text={draft.desde === undefined ? '' : formatDiaNumero(draft.desde)}
              baseHint="cualquier día"
              current={offsetDia(draft.desde)}
              parse={makeParseDia(draft.hasta ?? draft.desde ?? todayStr())}
              /* El eje son días desde hoy, así que el número de las flechas se
                 resuelve como offset y no como día del mes (ver
                 `SpinboxProps.parseStep`). */
              parseStep={parseOffsetDia}
              /* Volver a `∞` limpia los dos: el de fin es su espejo. */
              onValue={(v) => (v === undefined ? clearDia() : handleDiaRange([v, draft.hasta]))}
              step={PASO_DIA}
              base={0}
              min={0}
              max={DIAS_SEGUIR}
              inputMode="numeric"
              suffix={MESES_CORTOS[Number((draft.desde ?? todayStr()).slice(5, 7)) - 1]}
            />
            <DayStrip
              desde={draft.desde}
              hasta={draft.hasta}
              abierto={calendarioOpen}
              onToggle={() => setCalendarioOpen((v) => !v)}
              calendarId={FILTER_DAY_CALENDAR_ID}
            />
            <Spinbox<string>
              id="filter-dia-hasta"
              ariaLabel="Día hasta"
              hint="Hasta"
              side={1}
              ancho
              finEspejo
              stepLabels={{ plus: 'Un día después', minus: 'Un día antes' }}
              /* Espejo del de inicio: sin tocar, muestra su mismo día. La `−`
                 **no** está apagada siempre: se apaga sólo cuando el extremo
                 llega a su mínimo —que es el día de inicio— y se activa en
                 cuanto se aleja (decisión del usuario 2026-10-08), que es lo
                 mismo que hace el `−` del `desde` en su piso. El `∞` queda en el
                 lugar del número (lo dibuja el spinbox) y la unidad (`oct`)
                 queda siempre. */
              text={formatDiaNumero(draft.hasta ?? draft.desde)}
              baseHint="cualquier día"
              /* El `current` es el del espejo, así que `+` arranca en el día
                 del inicio y de ahí sigue; con `hasta` sin tocar, `parse`
                 recibe el contexto del inicio y resuelve igual. */
              current={offsetDia(draft.hasta ?? draft.desde)}
              parse={makeParseDia(draft.hasta ?? draft.desde ?? todayStr())}
              parseStep={parseOffsetDia}
              onValue={(v) => handleDiaRange([draft.desde, v ?? undefined])}
              step={PASO_DIA}
              base={0}
              min={offsetDia(draft.desde) ?? 0}
              max={DIAS_SEGUIR}
              inputMode="numeric"
              suffix={MESES_CORTOS[Number((draft.hasta ?? draft.desde ?? todayStr()).slice(5, 7)) - 1]}
            />
          </div>
        </FilterSection>

        <FilterSection
          controlId="filter-hora-desde"
          label="Hora"
          value={horaResumen}
          hasValue={draft.horaDesde !== undefined || draft.horaHasta !== undefined}
          onClear={clearHora}
        >
          <ButtonGroup<SlotPreset>
            options={SLOT_PRESETS.map(({ value, label }) => ({ value, label }))}
            value={matchSlotPreset(draft.horaDesde, draft.horaHasta)}
            onChange={(next) => ops.setFranja(next)}
            ariaLabel="Elegir franja horaria"
            size="small"
          />
          <RangeControl<string>
            idBase="filter-hora"
            ariaLabel="Hora"
            hints={{ desde: 'Desde', hasta: 'Hasta' }}
            stepLabels={{
              desde: { plus: 'Quince minutos más tarde', minus: 'Quince minutos más temprano' },
              hasta: { plus: 'Quince minutos más tarde', minus: 'Quince minutos más temprano' },
            }}
            value={[draft.horaDesde, draft.horaHasta]}
            /* El spinbox cuenta en **minutos** (paso de 15) y la barra en
               **horas** (paso de 1): son dos controles distintos y por eso
               sus pasos no coinciden. La barra acepta posiciones entre horas
               —un `14:15` del spinbox deja el thumb en el medio de la hora,
               sin redondear—; sólo lo que el usuario arrastra se ajusta a la
               hora. */
            baseText={[toHHMM(HORA_MIN), '']}
            baseHints={['desde las 00:00', 'sin tope']}
            numeric={[hhmmAMin(draft.horaDesde), hhmmAMin(draft.horaHasta)]}
            format={formatHoraCampo}
            parse={parseHora}
            parseStep={parseMinutos}
            onRange={handleHoraRange}
            inputMode="numeric"
            step={PASO_HORA_MIN}
            base={HORA_MIN * 60}
            min={HORA_MIN * 60}
            max={HORA_MAX * 60 + 60 - PASO_HORA_MIN}
            suffix="hs"
            bar={{
              min: HORA_MIN,
              max: HORA_MAX,
              step: PASO_HORA_BARRA_H,
              ariaLabel: 'Hora',
              format: (h) => `${h}h`,
              sinLimite: [INFINITO, INFINITO] as const,
              fromBar: (_side, h) => toHHMM(h),
              // **La barra va en HORAS** (0 a 23), como su paso. Antes el estado
              // sin límite devolvía `HORA_MAX * 60 + 45` —minutos— en una barra
              // cuya unidad es la hora: el thumb quedaba en 1425 contra un
              // máximo de 23 y el riel se salía de la caja (medido), y al
              // arrastrarlo escribía `hasta=1425:00` en el borrador, que
              // `hhmmAMin` no parsea → los dos extremos del día pasaban a
              // mostrar `NaN:NaN` (captura del usuario).
              toBar: (side, hhmm) =>
                hhmmAMin(hhmm) === undefined
                  ? side === 0
                    ? HORA_MIN
                    : HORA_MAX
                  : (hhmmAMin(hhmm) ?? 0) / 60,
              onMasAlla: (side) => {
                if (side === 1) ops.setRangoHoras(draft.horaDesde, undefined);
                else ops.setRangoHoras(undefined, draft.horaHasta);
              },
            }}
          />
        </FilterSection>
      </div>

      <DayCalendar
        open={calendarioOpen}
        desde={draft.desde}
        hasta={draft.hasta}
        onSelect={handleDiaRange}
        onClose={() => setCalendarioOpen(false)}
      />
    </>
  );
}
