'use client';

/**
 * Groasis — Campo Dónde de la Hero (extraído de `Hero.tsx`).
 *
 * TextField base (asset 299 del port) + botón GPS (solar:gps-linear, misma
 * librería Solar del port — el gps no existe en el port) + chevron +
 * desplegable de localidades (hardcode interino: el Autocomplete de Google
 * va diferido por costo — ver decisiones).
 *
 * Selección única en chip con el mismo patrón que Qué/Cuándo
 * (`autocomplete__tag > __chip > __chip-icon + __chip-label + __chip-delete`,
 * patrón del chip 525). El filtro vive en el chip; el input solo edita.
 * Comportamiento intacto: solo cambió el hogar.
 */

import { useState } from 'react';
import type { LocationStatus } from '@/hooks/use-hero-filters';
import type { FiltroActivo } from '@/hooks/use-filtros-activos';
import { useDondeField } from '@/hooks/use-donde-field';
import { FilterChip } from './FilterChip';
import { DondeAdornments } from './DondeAdornments';
import { DondePopper } from './DondePopper';
import { LabelPinIcon, MapWaveIcon } from './hero-icons';
import { cn } from '@/lib/utils';

interface DondeFieldProps {
  /** Texto del filtro aplicado (vive en la URL). */
  donde: string;
  /** Hay coordenada GPS activa (el chip puede rotular "Tu ubicación"). */
  isLocated: boolean;
  locationStatus: LocationStatus;
  /** Chip de ubicación de la lista compartida (mismo texto que el header). */
  activo: FiltroActivo | undefined;
  setDonde: (donde: string) => void;
  requestLocation: () => void;
  clearLocation: () => void;
}

export function DondeField({
  donde,
  isLocated,
  locationStatus,
  activo,
  setDonde,
  requestLocation,
  clearLocation,
}: DondeFieldProps): React.JSX.Element {
  const {
    dondeInputText,
    dondeOpen,
    dondeVisible,
    dondeHighlight,
    localityOptions,
    dondeInputRef,
    dondeRootRef,
    dondePopperRef,
    setDondeDraft,
    setDondeHighlight,
    openDonde,
    closeDonde,
    commitDondeDraft,
    selectLocality,
    resetSkipOpen,
    locationHint,
  } = useDondeField({ donde, locationStatus, setDonde });
  const [dondeFocused, setDondeFocused] = useState(false);

  const hasDonde = donde !== '';

  return (
    <div className="hero-field min-w-0 px-6 py-5">
      <div
        ref={dondeRootRef}
        className={cn('autocomplete', 'autocomplete--full-width', dondeOpen && 'is-open')}
      >
        {/* Estructura del campo como Cuándo (text-field manual del port):
            el chip vive dentro del control, igual que Qué/Cuándo. */}
        <div
          className={cn(
            'text-field',
            'text-field--outlined',
            'text-field--full-width',
            (dondeFocused || dondeInputText !== '' || hasDonde) && 'is-shrink is-filled',
          )}
        >
          <div
            className="text-field__control"
            onPointerDown={(e) => {
              // Tap en el campo (no en botones): abre directo y lleva
              // el foco al input. Abrir explícito (no solo foco) para
              // que el tap reabra aunque el input ya tenga foco
              // (igual que Qué/Cuándo).
              if (e.pointerType === 'mouse' && e.button !== 0) return;
              const target = e.target as HTMLElement;
              if (typeof target.closest === 'function' && target.closest('button') !== null) return;
              // Sin esto el click en el padding del campo **roba el foco**:
              // el input dispara `blur` y el desplegable se cierra 195ms
              // después de haberse abierto. Mismo arreglo que en
              // `Autocomplete` y en el panel (el claim era "también pasa
              // en la hero"), y va después del guard de los botones.
              if (e.pointerType === 'mouse') e.preventDefault();
              openDonde();
              dondeInputRef.current?.focus();
            }}
          >
            {activo === undefined ? null : (
              <FilterChip
                icon={<MapWaveIcon />}
                label={activo.label}
                quitar="Quitar ubicación seleccionada"
                onClear={activo.clear}
                inputRef={dondeInputRef}
              />
            )}
            <input
              ref={dondeInputRef}
              id="hero-donde"
              className={cn('text-field__input', 'autocomplete__input', 'is-visible')}
              type="text"
              autoComplete="off"
              role="combobox"
              aria-label="Dónde: barrio o dirección"
              aria-expanded={dondeOpen}
              aria-controls={dondeOpen ? 'hero-donde-listbox' : undefined}
              aria-activedescendant={
                dondeOpen && dondeHighlight >= 0 ? `hero-donde-option-${dondeHighlight}` : undefined
              }
              value={dondeInputText}
              onChange={(e) => {
                setDondeDraft(e.target.value);
                openDonde();
              }}
              onFocus={() => {
                setDondeFocused(true);
                openDonde();
              }}
              onBlur={(e) => {
                resetSkipOpen();
                setDondeFocused(false);
                // Unificado con Qué/Cuándo: moverse entre botones propios
                // (chip-delete, GPS, chevron) no cierra; salir del campo sí.
                const next = e.relatedTarget;
                const root = dondeRootRef.current;
                if (next !== null && root !== null && root.contains(next)) return;
                commitDondeDraft();
                closeDonde();
              }}
              onKeyDown={(e) => {
                const key = e.key;
                if (key === 'ArrowDown' || key === 'ArrowUp') {
                  e.preventDefault();
                  if (!dondeOpen) {
                    openDonde();
                  } else if (localityOptions.length > 0) {
                    setDondeHighlight((current) => {
                      if (key === 'ArrowDown') return current >= localityOptions.length - 1 ? -1 : current + 1;
                      return current <= 0 ? localityOptions.length - 1 : current - 1;
                    });
                  }
                } else if (key === 'Enter') {
                  const option = dondeHighlight >= 0 ? localityOptions[dondeHighlight] : undefined;
                  if (option !== undefined) {
                    e.preventDefault();
                    selectLocality(option);
                  } else {
                    e.currentTarget.blur();
                  }
                } else if (key === 'Escape') {
                  if (dondeOpen) {
                    e.preventDefault();
                    closeDonde();
                  }
                }
              }}
            />
            <DondeAdornments
              isLocated={isLocated}
              locating={locationStatus === 'locating'}
              dondeOpen={dondeOpen}
              dondeVisible={dondeVisible}
              onGps={() => {
                closeDonde();
                if (isLocated) clearLocation();
                else requestLocation();
              }}
              onChevron={() => {
                if (dondeOpen) closeDonde();
                else {
                  openDonde();
                  dondeInputRef.current?.focus();
                }
              }}
            />
            <fieldset className="text-field__fieldset" aria-hidden="true">
              <legend className="text-field__legend">
                <span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    <LabelPinIcon />
                    Dónde
                  </span>
                </span>
              </legend>
            </fieldset>
          </div>
          <label className="text-field__label" htmlFor="hero-donde">
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <LabelPinIcon />
              Dónde
            </span>
          </label>
        </div>
        <DondePopper
          open={dondeOpen}
          visible={dondeVisible}
          highlight={dondeHighlight}
          options={localityOptions}
          popperRef={dondePopperRef}
          onHighlight={setDondeHighlight}
          onSelect={selectLocality}
        />
      </div>
      <p aria-live="polite" className="sr-only">
        {locationHint ?? ''}
      </p>
    </div>
  );
}
