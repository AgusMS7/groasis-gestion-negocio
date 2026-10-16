'use client';

/**
 * Groasis — Hero (M1 sobre componentes del port, rediseñado).
 *
 * Zona 1 de `screens.md`: H1 + UNA sola box de búsqueda con los 3 filtros
 * rápidos (Qué | Dónde | Cuándo) + CTA Descubrir como 4° segmento ámbar,
 * lado a lado en desktop y apilados en mobile. Los campos viven en `hero/`
 * (`QueField`, `DondeField`, `CuandoField` + `FilterChip` e `hero-icons`);
 * acá solo quedan el estado compartido, el H1, la box y el CTA:
 *  - Sin escoba en la hero (decisión usuario): cada filtro se quita por su
  *    chip (tacho) o retocando la opción; el asset vive en `ui/icons`
  *    (BroomIcon, lo usa el panel). Sin botón Limpiar global.
 *  - CTA Descubrir (4° segmento ámbar, única acción, un solo tono: sin
 *    cambio de fondo en hover): texto + flecha en V del asset de 2 barras
 *    con barrido blanco; en hover el texto se vuelve transparente y la
 *    flecha crece al centro (sigue en el DOM + aria-label). Ripple al
 *    tono (ámbar profundo, no neutro oscuro).
 *
 * Estado: la URL es la única fuente de verdad (`useHeroFilters`, sembrado con
 * los `initialFilters` que la page leyó en el servidor). Vacío = sin filtro.
 * El explorer (M3) y la barra específica (M2) leen estos params.
 * Los chips de los campos salen de la **misma lista** que los de la barra
 * rápida (`useFiltrosActivos`, con **esta** instancia del hook —no una
 * nueva— para que chip y campos lean siempre del mismo estado).
 * Regla visual: mínimo texto — sin línea de resumen.
 */

import { useRef } from 'react';
import type { HeroFilters } from '@/lib/hero-params';
import { useHeroFilters } from '@/hooks/use-hero-filters';
import { useFiltrosActivos } from '@/hooks/use-filtros-activos';
import { useScrollSettle } from '@/hooks/use-scroll-settle';
import { useRipple } from '@/components/ui/Ripple';
import { QueField } from './hero/QueField';
import { DondeField } from './hero/DondeField';
import { CuandoField } from './hero/CuandoField';

interface HeroProps {
  id?: string;
  /** Filtros leídos por la page (server) desde los `searchParams`: el Hero sale en el HTML inicial. */
  initialFilters: HeroFilters;
}

export default function Hero({ id = 'hero', initialFilters }: HeroProps): React.JSX.Element {
  const hero = useHeroFilters(initialFilters);
  const {
    filters,
    locationStatus,
    setServicios,
    setDonde,
    setDia,
    setFranja,
    requestLocation,
    clearLocation,
  } = hero;
  // Reposo hero↔explorer: solo acomoda si se suelta en la zona del header.
  useScrollSettle();
  const ctaRef = useRef<HTMLAnchorElement | null>(null);
  useRipple(ctaRef);

  const isLocated = filters.lat !== undefined && filters.lng !== undefined;
  const activos = useFiltrosActivos(hero);
  const ubicacionActivo = activos.find((a) => a.seccion === 'ubicacion');
  const diaActivo = activos.find((a) => a.seccion === 'dia');
  const horaActivo = activos.find((a) => a.seccion === 'hora');

  return (
    <section
      id={id}
      aria-label="Hero: buscar turno"
      data-testid="zone-hero"
      className="hero px-6 py-16 md:py-24"
      style={{
        minHeight: '100svh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <div className="mx-auto w-full max-w-7xl text-center">
        <h1
          className="m-0"
          style={{
            fontFamily: 'var(--font-display)',
            fontWeight: 400,
            fontSize: 'clamp(56px, 8vw, 80px)',
            lineHeight: 1,
            letterSpacing: '-0.01em',
            color: 'var(--neutral-0)',
          }}
        >
          Encontrá tu lugar.{' '}
          <span className="hero-mark">
            <span className="hero-mark__text">Tu estilo.</span>
          </span>
        </h1>
        <p
          className="mx-auto mt-4 max-w-xl"
          style={{ color: 'var(--sage-200)', fontSize: 18, lineHeight: 1.6 }}
        >
          Contanos qué, dónde y cuándo. Te presentamos tus mejores opciones.
        </p>

        <form
          role="search"
          aria-label="Filtros rápidos"
          className="mt-8 grid text-left lg:grid-cols-[1fr_1fr_1fr_130px] lg:divide-x divide-y lg:divide-y-0 divide-[var(--neutral-200)]"
          style={{
            backgroundColor: 'var(--neutral-0)',
            border: '1px solid var(--neutral-200)',
            borderRadius: 20,
            boxShadow:
              '0 1px 2px rgba(32, 42, 30, 0.05), 0 16px 40px -16px rgba(32, 42, 30, 0.18)',
          }}
          onSubmit={(e) => e.preventDefault()}
        >
          <QueField value={filters.servicios} onChange={setServicios} />
          <DondeField
            donde={filters.donde}
            isLocated={isLocated}
            locationStatus={locationStatus}
            activo={ubicacionActivo}
            setDonde={setDonde}
            requestLocation={requestLocation}
            clearLocation={clearLocation}
          />
          <CuandoField
            desde={filters.desde}
            hasta={filters.hasta}
            horaDesde={filters.horaDesde}
            horaHasta={filters.horaHasta}
            diaActivo={diaActivo}
            horaActivo={horaActivo}
            setDia={setDia}
            setFranja={setFranja}
          />

          <a
            ref={ctaRef}
            href="#explorer"
            data-testid="hero-cta"
            className="hero-cta button-base"
            aria-label="Descubrir opciones disponibles"
          >
            <span className="hero-cta__text">Descubrir</span>
            <span className="hero-cta__icon" aria-hidden="true">
              <span className="hero-cta__arrow" aria-hidden="true">
                <span className="hero-cta__arrow-top"></span>
                <span className="hero-cta__arrow-bottom"></span>
              </span>
            </span>
          </a>
        </form>
      </div>
    </section>
  );
}
