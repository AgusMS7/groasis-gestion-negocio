'use client';

/**
 * Groasis — Zona Explorer (M3): la lista de cards.
 *
 * Datos: la búsqueda la corre la **page** (servidor) y le pasa el resultado
 * (misma forma que `SearchResponseDTO`); la UI no conoce el mock y en Fase 2
 * esa corrida pasa a ser la query real sin tocar este componente (regla 1:1).
 * Excepción deliberada (decisión 2026-10-19): el control de orden
 * re-prioriza en cliente con la MISMA función que el mock
 * (`sortWithinBlock`, que vive en `@/lib/types/search` — no en el mock, para
 * que este import no arrastre los datos mock al bundle del cliente) — la
 * cascada no cambia el fit ni los bloques, no hace falta volver al
 * servidor, y una sola implementación de comparación no puede separarse.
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
 * Y se dispara **una sola vez por búsqueda** (arreglo del 2026-11-13): el
 * efecto depende del slug del local, no de `respuesta` — que es un objeto
 * nuevo en cada render del server — así que cambiar cualquier otro filtro
 * ya no devuelve al usuario a la card (no se podía scrollear).
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { usePathname, useRouter } from 'next/navigation';
import type { SearchResponseDTO, SearchResultCardDTO } from '@/lib/validators/search';
import {
  EMPTY_HERO_FILTERS,
  parseHeroFilters,
  serializeHeroFilters,
  type HeroFilters,
} from '@/lib/hero-params';
import type { SearchPriority, ServicioElegido } from '@/lib/types/search';
import {
  DEFAULT_PRIORITY_ORDER,
  reordenarPrioridades,
  SEARCH_PAGE_SIZE,
  sortWithinBlock,
} from '@/lib/types/search';
import { Button } from '@/components/ui/button';
import { BarraResultados } from './BarraResultados';
import { FitDivider } from './FitDivider';
import { TenantCard } from './TenantCard';
import { bloquesDeLista, etiquetaOrden } from './explorer-model';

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
  const router = useRouter();
  const pathname = usePathname();
  /**
   * Los favoritos: **estado local, sin lógica** (decisión del usuario,
   * 2026-10-21). Es un override del estado que trae la búsqueda: el mapa
   * guarda el valor final de cada local (así se puede apagar una que ya
   * venía marcada). No persiste ni llama a la API: cuando exista el
   * favourites de verdad, esto se reemplaza por la mutación.
   */
  const [favs, setFavs] = useState<Map<number, boolean>>(() => new Map());

  /**
   * El control de orden (screens.md §236): la clave elegida va al frente de
   * la cascada (decisión 2026-10-19, `reordenarPrioridades`) y eso REORDENA
   * dentro de cada bloque — no recorta ni esconde nada (el recorte duro
   * "Solo favoritas" se retiró: redundante con el criterio `Favoritos`).
   * Estado local a propósito: la page ya corrió la búsqueda con la cascada
   * default; re-priorizar no cambia el fit ni los bloques, sólo el orden — no
   * hay que volver al servidor.
   * En Fase 2 con query real, esto pasa a un `priorizarPor` en la URL.
   */
  const [criterio, setCriterio] = useState<SearchPriority>(DEFAULT_PRIORITY_ORDER[0]);

  const esFavorita = (card: SearchResultCardDTO): boolean => favs.get(card.tenantId) ?? card.isFavorite;

  const alternarFavorita = (card: SearchResultCardDTO): void => {
    setFavs((prev) => {
      const actual = prev.get(card.tenantId) ?? card.isFavorite;
      const siguiente = new Map(prev);
      siguiente.set(card.tenantId, !actual);
      return siguiente;
    });
  };

  /**
   * "Limpiar filtros" del estado vacío: es el único camino de recuperación, así
   * que tiene que hacer algo (hallazgo F-07).
   *
   * Limpia los filtros REALES —servicios, día, hora, precio, distancia y
   * ubicación— y **deja el localizador** (`local`), que no es un filtro
   * (decisión D-2, 2026-11-16): quitarlo apagaría el foco del local sin que el
   * usuario lo haya pedido.
   *
   * La URL se escribe con el MISMO contrato que el resto de la app
   * (`serializeHeroFilters`), así la limpieza no puede dejar un param fantasma;
   * el header re-siembra sus filtros cuando la page re-renderiza con la URL
   * nueva (la URL es la fuente de verdad de lo aplicado).
   */
  const limpiarFiltros = (): void => {
    const actuales = parseHeroFilters(new URLSearchParams(window.location.search));
    const limpios: HeroFilters = { ...EMPTY_HERO_FILTERS, local: actuales.local };
    router.replace(`${pathname}${serializeHeroFilters(limpios, new URLSearchParams())}`, {
      scroll: false,
    });
  };

  const bloques = useMemo(() => bloquesDeLista(respuesta), [respuesta]);

  /**
   * El orden dentro de cada bloque, con la cascada vigente y el favorito
   * efectivo (la cinta manda sobre el DTO). Reusa la MISMA función del mock
   * (`sortWithinBlock`): si mañana cambia la semántica de una clave, no hay
   * dos implementaciones que se separen.
   */
  const bloquesOrden = useMemo(() => {
    const orden = reordenarPrioridades(criterio);
    return bloques.map((b) => {
      const efectivas = b.cards.map((c) => {
        const local = favs.get(c.tenantId);
        return local === undefined ? c : { ...c, isFavorite: local };
      });
      return { ...b, cards: sortWithinBlock(efectivas, orden) };
    });
  }, [bloques, criterio, favs]);

  /**
   * La Recomendada re-corre la misma regla del mock sobre el orden vigente:
   * la primera de Coincidencia total, o de Parcial si no hay completas.
   */
  const recomendadaId = useMemo(() => {
    const total = bloquesOrden.find((b) => b.clave === 'total');
    if (total !== undefined && total.cards.length > 0) return total.cards[0].tenantId;
    const parcial = bloquesOrden.find((b) => b.clave === 'parcial');
    return parcial?.cards[0]?.tenantId;
  }, [bloquesOrden]);

  // El corte es client-side (lo hace la query real con un cursor): se muestran
  // los primeros `SEARCH_PAGE_SIZE` y "Mostrar más" agrega la misma tanda.
  const bloquesRender = bloquesOrden.map((b) => ({
    ...b,
    total: b.cards.length,
    cards: b.cards.slice(0, mostradas),
  }));
  // El total de cards de TODOS los bloques (no son las favoritas): es contra
  // este número que se calcula cuántas quedan por mostrar.
  const totalCards = bloquesOrden.reduce((n, b) => n + b.cards.length, 0);
  const visiblesTotal = bloquesRender.reduce((n, b) => n + b.cards.length, 0);
  const quedan = totalCards - visiblesTotal;
  const hayMas = quedan > 0;

  /**
   * El slug del local que se eligió en "Buscar local". Se resuelve **en el
   * render** (datos puros) y no dentro del efecto del foco: el efecto tiene
   * que depender del slug y no de `respuesta`, porque `respuesta` es un objeto
   * NUEVO en cada render de la page (el server la corre de nuevo) — depender
   * de ella hacía que el foco se volviera a disparar en cada cambio de filtro
   * y el scroll volviera atrás, y el usuario no podía scrollear.
   */
  const slugLocal = useMemo(() => {
    if (local === undefined || local === '') return undefined;
    const todas = [...respuesta.coincidencias, ...respuesta.parciales, ...respuesta.explorando];
    return todas.find((c) => c.name === local)?.slug;
  }, [local, respuesta]);

  /**
   * El foco: al aplicar el filtro de "Buscar local", la card de ese local
   * queda a la vista y el resto de la zona se oscurece un instante.
   *
   * **Una sola vez por búsqueda**: el efecto depende del slug, así que se
   * dispara cuando el local elegido cambia (o cuando deja de estar en los
   * resultados) y NO en cada re-render. Después, el uso es normal: el filtro
   * se puede tocar, la lista se puede scrollear.
   *
   * Con movimiento reducido **no hay velo**: sólo el scroll (el velo es un
   * fundido, y el interruptor global de `globals.css` lo dejaría fijo).
   */
  useEffect(() => {
    if (slugLocal === undefined) return;
    const el = listaRef.current?.querySelector<HTMLElement>(`[data-slug="${slugLocal}"]`);
    if (el === undefined || el === null) return;
    const reducido = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.scrollIntoView({ behavior: reducido ? 'auto' : 'smooth', block: 'center' });
    if (reducido) return;
    /* El velo se enciende en el siguiente frame (y no en el cuerpo del
       efecto: un `setState` síncrono ahí cascada renders) y **se apaga cuando
       termina su animación** (`onAnimationEnd`, abajo): la duración vive una
       sola vez, en `port.css`, y el JS no la espeja. */
    const t0 = window.requestAnimationFrame(() => setEnfocado(slugLocal));
    return () => {
      window.cancelAnimationFrame(t0);
      /* Si el foco se interrumpe (el local sale de los resultados), el velo
         no queda colgado: se apaga con el estado. */
      setEnfocado(null);
    };
  }, [slugLocal]);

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
            <Button variant="soft" color="primary" size="medium" onClick={limpiarFiltros}>
              Limpiar filtros
            </Button>
          </div>
        ) : (
          <>
            <BarraResultados total={totalCards} criterio={criterio} onCriterio={setCriterio} />

            {bloquesRender.map((bloque) => (
                <section className="explorer__bloque" key={bloque.clave} aria-label={bloque.titulo}>
                  <FitDivider titulo={bloque.titulo} total={bloque.total} />
                  <div className="explorer__cards">
                    {bloque.cards.map((card) => (
                      <TenantCard
                        key={card.tenantId}
                        card={card}
                        destacada={card.tenantId === recomendadaId}
                        serviciosElegidos={serviciosElegidos}
                        enfocada={card.slug === enfocado}
                        favorita={esFavorita(card)}
                        onFavorito={alternarFavorita}
                      />
                    ))}
                  </div>
                </section>
              ))}
          </>
        )}
      </div>

      {/* El "Mostrar más" sólo existe cuando hay más: el botón apagado con
          "No hay más locales" ocupaba espacio y anunciaba algo que no es una
          acción (decisión del usuario, 2026-11-13). El total de la barra de
          arriba es el que dice dónde termina la lista.
          El `role="status"` anuncia el orden vigente también: cambiar el
          orden reordena la lista en el sitio y, sin esto, un lector de
          pantalla no se entera (VA.gov `Sort`: el cambio se anuncia con
          `aria-live="polite"`). */}
      {!cargando && totalCards > 0 && (
        <>
          <span className="sr-only" role="status">
            Ordenado por {etiquetaOrden(criterio)}. Mostrando {visiblesTotal} de {totalCards}{' '}
            locales.
          </span>
          {hayMas && (
            <div className="explorer__mas">
              <Button
                variant="text"
                color="primary"
                size="medium"
                onClick={() => setMostradas((n) => n + SEARCH_PAGE_SIZE)}
              >
                Mostrar más
              </Button>
            </div>
          )}
        </>
      )}

      {/* El velo del foco: tapa la zona y se va solo (el estado lo apaga). Va
          al `body` por portal: el `main` de la page recorta con
          `overflow-x: clip` y un overlay fijo dentro quedaría recortado.
          Se apaga al terminar SU animación (`explorer-velo`), no con un
          temporizador espejo. */}
      {enfocado !== null &&
        createPortal(
          <div
            className="explorer__velo"
            aria-hidden="true"
            onAnimationEnd={(e) => {
              if (e.animationName === 'explorer-velo') setEnfocado(null);
            }}
          />,
          document.body,
        )}
    </section>
  );
}
