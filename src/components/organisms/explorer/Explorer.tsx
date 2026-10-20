'use client';

/**
 * Groasis — Zona Explorer (M3): la lista de cards.
 *
 * Datos: el mock de búsqueda (`runMockSearch`), que es el **mismo contrato**
 * que traerá la query real de Fase 2 (regla 1:1: se cambia la fuente, no la
 * UI). Los filtros salen de la URL (la page los lee en el servidor y los
 * pasa como props, igual que el hero) → el HTML inicial ya trae las cards
 * (SSR, sin bailout).
 *
 * La lista es **una sola columna con divisores** (no cuatro bloques con
 * título): los tres niveles de encaje se leen en la fila del divisor
 * (`Coincidencia total` · `Coincidencia parcial` · `Seguir explorando`).
 * La Recomendada NO es un tramo propio: es la primera card de su bloque,
 * distinguida por el halo, el badge y el borde ámbar — si fuera un tramo
 * arriba, una parcial quedaría por encima de las completas y se rompería la
 * regla `fit > priorizar`.
 */

import { useMemo, useState } from 'react';
import { runMockSearch, type MockSearchInput } from '@/lib/mock';
import { DEFAULT_PRIORITY_ORDER } from '@/lib/types/search';
import { diffDays, todayStr, type HeroFilters } from '@/lib/hero-params';
import { SEARCH_PAGE_SIZE } from '@/lib/validators/search';
import { Button } from '@/components/ui/button';
import { FitDivider } from './FitDivider';
import { TenantCard } from './TenantCard';
import { bloquesDeLista } from './explorer-model';

interface ExplorerProps {
  id?: string;
  /** Filtros leídos por la page (server) desde los `searchParams`. */
  initialFilters: HeroFilters;
  /** La búsqueda real (Fase 2) es asíncrona: mientras tanto, el esqueleto. */
  cargando?: boolean;
}

/** Traduce los filtros de la URL a la entrada del mock de búsqueda. */
function aEntradaMock(filtros: HeroFilters): MockSearchInput {
  const hoy = todayStr();
  const desde = filtros.desde !== undefined ? diffDays(hoy, filtros.desde) : undefined;
  const hasta = filtros.hasta !== undefined ? diffDays(hoy, filtros.hasta) : undefined;
  const dayRange =
    desde !== undefined
      ? { fromOffset: Math.max(0, desde), toOffset: hasta !== undefined ? Math.max(0, hasta) : null }
      : undefined;
  const timeRange =
    filtros.horaDesde !== undefined || filtros.horaHasta !== undefined
      ? { from: filtros.horaDesde ?? null, to: filtros.horaHasta ?? null }
      : undefined;
  return {
    serviceIds: filtros.servicios,
    priorizarPor: [...DEFAULT_PRIORITY_ORDER],
    soloFavoritas: false,
    favorites: new Set<number>(),
    userLocation:
      filtros.lat !== undefined && filtros.lng !== undefined
        ? { lat: filtros.lat, lng: filtros.lng }
        : undefined,
    dayRange,
    timeRange,
    hastaKm: filtros.distanciaKm,
    hastaPrecio: filtros.precioMax,
    desdePrecio: filtros.precioMin,
  };
}

export default function Explorer({
  id = 'explorer',
  initialFilters,
  cargando = false,
}: ExplorerProps): React.JSX.Element {
  const [mostradas, setMostradas] = useState(SEARCH_PAGE_SIZE);

  const respuesta = useMemo(() => runMockSearch(aEntradaMock(initialFilters)), [initialFilters]);
  const bloques = useMemo(() => bloquesDeLista(respuesta), [respuesta]);
  const destacadaId = respuesta.recomendada?.tenantId;

  // El corte es client-side (lo hace la query real con un cursor): se muestran
  // los primeros `SEARCH_PAGE_SIZE` y "Mostrar más" agrega la misma tanda.
  const visibles = bloques.map((b) => ({ ...b, cards: b.cards.slice(0, mostradas) }));
  const quedan = respuesta.total - visibles.reduce((n, b) => n + b.cards.length, 0);
  const hayMas = quedan > 0;

  return (
    <section id={id} aria-label="Resultados" data-testid="zone-explorer" className="explorer">
      <div className="explorer__lista">
        {cargando ? (
          <div className="explorer__carga" aria-busy="true">
            <span className="sr-only" role="status">
              Cargando locales
            </span>
            {[0, 1, 2].map((i) => (
              <div className="tenant-card tenant-card--esqueleto" key={i} aria-hidden="true">
                <div className="tenant-card__foto tenant-card__foto--esqueleto" />
                <div className="tenant-card__cuerpo">
                  <div className="tenant-card__linea tenant-card__linea--titulo" />
                  <div className="tenant-card__linea tenant-card__linea--corta" />
                  <div className="tenant-card__linea tenant-card__linea--media" />
                </div>
              </div>
            ))}
          </div>
        ) : respuesta.total === 0 ? (
          <div className="explorer__vacio">
            <p className="explorer__vacio-titulo">No encontramos locales con esos filtros</p>
            <p className="explorer__vacio-ayuda">Ampliá el rango o quitá algún filtro</p>
            <Button variant="soft" color="primary" size="medium">
              Limpiar filtros
            </Button>
          </div>
        ) : (
          visibles.map((bloque) => (
            <section className="explorer__bloque" key={bloque.clave} aria-label={bloque.titulo}>
              <FitDivider titulo={bloque.titulo} total={bloque.cards.length} />
              <div className="explorer__cards">
                {bloque.cards.map((card) => (
                  <TenantCard
                    key={card.tenantId}
                    card={card}
                    destacada={card.tenantId === destacadaId}
                    serviciosElegidos={initialFilters.servicios}
                  />
                ))}
              </div>
            </section>
          ))
        )}
      </div>

      {!cargando && respuesta.total > 0 && (
        <div className="explorer__mas">
          <Button
            variant="text"
            color="primary"
            size="medium"
            disabled={!hayMas}
            aria-disabled={!hayMas}
            aria-live="polite"
            onClick={() => setMostradas((n) => n + SEARCH_PAGE_SIZE)}
          >
            {hayMas ? 'Mostrar más' : 'No hay más locales'}
          </Button>
        </div>
      )}
    </section>
  );
}
