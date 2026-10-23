'use client';

/**
 * Groasis — Zona Explorer (M3): la lista de cards.
 *
 * Datos: la búsqueda la corre la **page** (servidor) y le pasa el resultado
 * (misma forma que `SearchResponseDTO`); la UI no conoce el mock y en Fase 2
 * esa corrida pasa a ser la query real sin tocar este componente (regla 1:1).
 *
 * La lista es **una sola columna con divisores** (no cuatro bloques con
 * título): los tres niveles de encaje se leen en la fila del divisor
 * (`Coincidencia total` · `Coincidencia parcial` · `Seguir explorando`).
 * La Recomendada NO es un tramo propio: es la primera card de su bloque,
 * distinguida con el glifo ámbar y la palabra RECOMENDADA sobre la foto —
 * si fuera un tramo arriba, una parcial quedaría por encima de las
 * completas y se rompería la regla `fit > priorizar`.
 *
 * El foco (el local que se eligió en "Buscar local") es una **animación que
 * llega y se va** (decisión del usuario, 2026-10-20): al aplicar, la card
 * queda a la vista con un velo que oscurece el resto de la zona, y a los
 * ~1,2s el velo se va y la card vuelve a ser una card más. NO queda enfocada.
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { SearchResponseDTO, SearchResultCardDTO } from '@/lib/validators/search';
import type { ServicioElegido } from '@/lib/types/search';
import { SEARCH_PAGE_SIZE } from '@/lib/validators/search';
import { Button } from '@/components/ui/button';
import { FitDivider } from './FitDivider';
import { TenantCard } from './TenantCard';
import { bloquesDeLista } from './explorer-model';

interface ExplorerProps {
  /**
   * El `id` de la sección. **Opcional a propósito**: en la pantalla principal
   * el ancla la lleva la zona (`ExplorerZone`, que es la que empieza con el
   * mapa), y en la ruta de preview cada bloque lleva el suyo.
   */
  id?: string;
  /** La búsqueda (la corre la page, en el servidor). */
  respuesta: SearchResponseDTO;
  /** Los servicios que el usuario eligió (orden y los tres estados de los chips). */
  serviciosElegidos: ServicioElegido[];
  /** El local elegido en "Buscar local" (su nombre): dispara el foco. */
  local?: string;
  /** La búsqueda real (Fase 2) es asíncrona: mientras tanto, el esqueleto. */
  cargando?: boolean;
}

/** Cuánto dura el velo del foco (llega, se queda, se va). */
const DURACION_FOCO_MS = 1200;

export default function Explorer({
  id,
  respuesta,
  serviciosElegidos,
  local,
  cargando = false,
}: ExplorerProps): React.JSX.Element {
  const [mostradas, setMostradas] = useState(SEARCH_PAGE_SIZE);
  const [enfocado, setEnfocado] = useState<string | null>(null);
  const listaRef = useRef<HTMLDivElement | null>(null);
  /**
   * Los favoritos: **estado local, sin lógica** (decisión del usuario,
   * 2026-10-21). Es un override del estado que trae la búsqueda: el mapa
   * guarda el valor final de cada local (así se puede apagar una que ya
   * venía marcada). No persiste ni llama a la API: cuando exista el
   * favourites de verdad, esto se reemplaza por la mutación.
   */
  const [favs, setFavs] = useState<Map<number, boolean>>(() => new Map());

  const esFavorita = (card: SearchResultCardDTO): boolean => favs.get(card.tenantId) ?? card.isFavorite;

  const alternarFavorita = (card: SearchResultCardDTO): void => {
    setFavs((prev) => {
      const actual = prev.get(card.tenantId) ?? card.isFavorite;
      const siguiente = new Map(prev);
      siguiente.set(card.tenantId, !actual);
      return siguiente;
    });
  };

  const bloques = useMemo(() => bloquesDeLista(respuesta), [respuesta]);
  const destacadaId = respuesta.recomendada?.tenantId;

  // El corte es client-side (lo hace la query real con un cursor): se muestran
  // los primeros `SEARCH_PAGE_SIZE` y "Mostrar más" agrega la misma tanda.
  const visibles = bloques.map((b) => ({ ...b, cards: b.cards.slice(0, mostradas) }));
  const quedan = respuesta.total - visibles.reduce((n, b) => n + b.cards.length, 0);
  const hayMas = quedan > 0;

  /**
   * El foco: al aplicar el filtro de "Buscar local", la card de ese local
   * queda a la vista y el resto de la zona se oscurece un instante.
   *
   * Con movimiento reducido **no hay velo**: sólo el scroll (el velo es un
   * fundido, y el interruptor global de `globals.css` lo dejaría fijo).
   */
  useEffect(() => {
    if (local === undefined || local === '') return;
    const todas = [...respuesta.coincidencias, ...respuesta.parciales, ...respuesta.explorando];
    const slug = todas.find((c) => c.name === local)?.slug;
    if (slug === undefined) return;
    const el = listaRef.current?.querySelector<HTMLElement>(`[data-slug="${slug}"]`);
    if (el === undefined || el === null) return;
    const reducido = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.scrollIntoView({ behavior: reducido ? 'auto' : 'smooth', block: 'center' });
    if (reducido) return;
    /* El velo se enciende en el siguiente frame (y no en el cuerpo del
       efecto: un `setState` síncrono ahí cascada renders) y se apaga solo. */
    const t0 = window.requestAnimationFrame(() => setEnfocado(slug));
    const t1 = window.setTimeout(() => setEnfocado(null), DURACION_FOCO_MS);
    return () => {
      window.cancelAnimationFrame(t0);
      window.clearTimeout(t1);
    };
  }, [local, respuesta]);

  return (
    <section id={id} aria-label="Resultados" data-testid="zone-explorer" className="explorer">
      <div className="explorer__lista" ref={listaRef}>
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
                    serviciosElegidos={serviciosElegidos}
                    enfocada={card.slug === enfocado}
                    favorita={esFavorita(card)}
                    onFavorito={alternarFavorita}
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

      {/* El velo del foco: tapa la zona y se va solo (el estado lo apaga). Va
          al `body` por portal: el `main` de la page recorta con
          `overflow-x: clip` y un overlay fijo dentro quedaría recortado. */}
      {enfocado !== null &&
        createPortal(<div className="explorer__velo" aria-hidden="true" />, document.body)}
    </section>
  );
}
