'use client';

/**
 * Groasis — Estado del campo Dónde de la Hero (extraído de `DondeField.tsx`).
 *
 * Dueño del draft del input, del popper (abierto/visible/highlight con salida
 * de 195ms y revive táctil), de la selección única de localidad y del hint de
 * geolocalización para el lector de pantalla. El dibujo vive en
 * `DondeField` (+ `DondePopper`, `DondeAdornments`).
 * Comportamiento intacto: solo cambió el hogar.
 */

import { useRef, useState, type Dispatch, type RefObject, type SetStateAction } from 'react';
import { LOCALITIES, normalizeLocality } from '@/lib/localities';
import type { LocationStatus } from './use-hero-filters';
import { POPPER_EXIT_MS } from '@/lib/ui-constants';
import { scrollPopperIntoView } from '@/lib/utils';

interface UseDondeFieldArgs {
  /** Texto del filtro aplicado (vive en la URL). */
  donde: string;
  locationStatus: LocationStatus;
  setDonde: (donde: string) => void;
}

export function useDondeField({ donde, locationStatus, setDonde }: UseDondeFieldArgs): {
  /** Texto del input: el filtro vive en el chip, el input solo edita/busca. */
  dondeInputText: string;
  dondeOpen: boolean;
  dondeVisible: boolean;
  dondeHighlight: number;
  localityOptions: string[];
  dondeInputRef: RefObject<HTMLInputElement | null>;
  dondeRootRef: RefObject<HTMLDivElement | null>;
  dondePopperRef: RefObject<HTMLDivElement | null>;
  setDondeDraft: (draft: string) => void;
  setDondeHighlight: Dispatch<SetStateAction<number>>;
  openDonde: () => void;
  closeDonde: () => void;
  commitDondeDraft: () => void;
  selectLocality: (name: string) => void;
  /** Limpia el flag de un solo uso (seguridad, en el `blur` del input). */
  resetSkipOpen: () => void;
  locationHint: string | null;
} {
  const [dondeDraft, setDondeDraft] = useState<string | null>(null);
  const [dondeOpen, setDondeOpen] = useState(false);
  const [dondeVisible, setDondeVisible] = useState(false);
  const [dondeHighlight, setDondeHighlight] = useState(-1);
  const dondeInputRef = useRef<HTMLInputElement | null>(null);
  const dondeRootRef = useRef<HTMLDivElement | null>(null);
  const dondePopperRef = useRef<HTMLDivElement | null>(null);
  const dondeCloseTimer = useRef<number | null>(null);
  /**
   * Un solo uso: tras elegir localidad se devuelve el foco al input y ese
   * foco programático no debe reabrir (solo pasa en touch, donde el tap había
   * desenfocado; en desktop el foco nunca se perdió y no se setea).
   */
  const dondeSkipOpenRef = useRef(false);

  /** Texto del input: el filtro vive en el chip, el input solo edita/busca. */
  const dondeInputText = dondeDraft ?? '';

  const localityQuery = normalizeLocality(dondeInputText);
  const localityOptions =
    localityQuery === ''
      ? [...LOCALITIES]
      : LOCALITIES.filter((name) => normalizeLocality(name).includes(localityQuery));

  const revealDonde = (): void => {
    setDondeOpen(true);
    setDondeHighlight(-1);
    // Grow del port: descubrir → reflow → is-visible (ver Autocomplete).
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        void dondePopperRef.current?.offsetWidth;
        setDondeVisible(true);
        scrollPopperIntoView(dondePopperRef.current);
      });
    });
  };

  const openDonde = (): void => {
    // Foco programático post-selección (ver dondeSkipOpenRef): se consume y
    // no se abre. Se limpia también en onBlur por seguridad.
    if (dondeSkipOpenRef.current) {
      dondeSkipOpenRef.current = false;
      return;
    }
    // Si hay un cierre pendiente (fade-out de 195ms), se cancela y se revive:
    // sin esto, un refoco dentro de la ventana de cierre dejaba el popper
    // cerrado para siempre (el guard corría con el timer todavía vivo).
    if (dondeCloseTimer.current !== null) {
      window.clearTimeout(dondeCloseTimer.current);
      dondeCloseTimer.current = null;
      revealDonde();
      return;
    }
    if (!dondeOpen) revealDonde();
  };

  const closeDonde = (): void => {
    if (!dondeOpen) return;
    setDondeHighlight(-1);
    setDondeVisible(false);
    // Reinicia la salida (igual que Autocomplete): el tap táctil a un botón
    // ya arrancó un fade con el blur; sin cancelar, el timer viejo lo cortaba.
    if (dondeCloseTimer.current !== null) {
      window.clearTimeout(dondeCloseTimer.current);
      dondeCloseTimer.current = null;
    }
    dondeCloseTimer.current = window.setTimeout(() => {
      setDondeOpen(false);
      dondeCloseTimer.current = null;
    }, POPPER_EXIT_MS);
  };

  const commitDondeDraft = (): void => {
    if (dondeDraft !== null && dondeDraft !== donde) setDonde(dondeDraft);
    setDondeDraft(null);
  };

  const selectLocality = (name: string): void => {
    setDondeDraft(null);
    if (name !== donde) setDonde(name);
    closeDonde();
    // Dónde es selección única: cierra. En touch el tap desenfocó el input y
    // se devuelve el foco, pero ese foco no reabre (flag de un solo uso).
    if (dondeInputRef.current !== null && document.activeElement !== dondeInputRef.current) {
      dondeSkipOpenRef.current = true;
    }
    dondeInputRef.current?.focus({ preventScroll: true });
  };

  const resetSkipOpen = (): void => {
    dondeSkipOpenRef.current = false;
  };

  const locationHint =
    locationStatus === 'locating'
      ? 'Buscando tu ubicación…'
      : locationStatus === 'located'
        ? 'Ubicación activada (se usa para distancia en M3).'
        : locationStatus === 'denied'
          ? 'Sin permiso de ubicación: podés usar texto libre igual.'
          : locationStatus === 'unsupported'
            ? 'Tu navegador no soporta geolocalización: usá texto libre.'
            : null;

  return {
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
  };
}
