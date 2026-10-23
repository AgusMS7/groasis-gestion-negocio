'use client';

/**
 * Groasis — Preview de la card: el board de variantes (`/preview/card`).
 *
 * Herramienta de trabajo: junta las opciones que se están decidiendo **con los
 * componentes reales**, para elegir con los ojos y no con una descripción.
 *
 * Dos tableros:
 *  1. **El glifo del encaje** — seis tratamientos, cada uno con los tres
 *     niveles (lleno · medio · vacío) y la versión ámbar de la Recomendada,
 *     sobre una foto real (que es donde tiene que funcionar).
 *  2. **La cinta del favorito** — la card real, en reposo y guardada: la caída
 *     con el sobrepaso y el estallido de partículas.
 *
 * Los favoritos son estado local, sin lógica: sólo cambian de estado.
 */

import { useState } from 'react';
import type { SearchResultCardDTO } from '@/lib/validators/search';
import type { ServicioElegido } from '@/lib/types/search';
import { GlifoEncaje, type VarianteGlifo } from '@/components/organisms/explorer/GlifoEncaje';
import { TenantCard } from '@/components/organisms/explorer/TenantCard';
import './preview.css';

/** Una foto de fondo para ver los marks sobre imagen (no sobre blanco). */
const FOTO = '/images/mock/local-08.jpg';

const VARIANTES_GLIFO: { id: VarianteGlifo; titulo: string; nota: string }[] = [
  {
    id: 'forma',
    titulo: '1 · La plenitud con filete',
    nota: 'El mismo círculo siempre: lleno · medio (partido verticalmente) · vacío. Con filete blanco de 1,5px: el patrón de los marcadores de mapa (Salesforce: contorno blanco constante → siempre ≥11:1 contra cualquier fondo). El que puede ser pin en el mapa.',
  },
  {
    id: 'seco',
    titulo: '2 · Seco',
    nota: 'La misma plenitud en blanco, con sombra. El color queda libre para la Recomendada y la card no grita.',
  },
  {
    id: 'gota',
    titulo: '3 · Gota con la plenitud dentro',
    nota: 'El pin clásico con la plenitud adentro. Un pin clavado en la foto: el usuario ve en la card lo que va a ver en el mapa.',
  },
  {
    id: 'gota-forma',
    titulo: '3a · Gota con la plenitud de la 1',
    nota: 'La variante 1 convertida tal cual en gota de mapa: la silueta del pin con el mismo lenguaje de niveles adentro.',
  },
  {
    id: 'gota-corte',
    titulo: '3b · Gota sólida con corte',
    nota: 'La gota llena y el nivel como corte blanco. El cuerpo tiene masa: el nivel no depende de un trazo fino (a 16px, un anillo no se distingue).',
  },
  {
    id: 'gota-punto',
    titulo: '3c · Gota en trazo con punto',
    nota: 'La gota en trazo (el pin de los mapas) y el punto en el centro: el nivel lo dice el punto.',
  },
];

const NIVELES: { fit: 'full' | 'partial' | 'exploring'; etiqueta: string }[] = [
  { fit: 'full', etiqueta: 'lleno' },
  { fit: 'partial', etiqueta: 'medio' },
  { fit: 'exploring', etiqueta: 'vacío' },
];

interface BoardProps {
  /** Una card por nivel de encaje, para verlos todos. */
  cards: SearchResultCardDTO[];
  destacadaId?: number;
  serviciosElegidos: ServicioElegido[];
}

/** Una card de demo con su propio estado de favorito. */
function CartaDemo({
  card,
  destacada,
  serviciosElegidos,
  favoritaInicial = false,
}: {
  card: SearchResultCardDTO;
  destacada: boolean;
  serviciosElegidos: ServicioElegido[];
  favoritaInicial?: boolean;
}): React.JSX.Element {
  const [favorita, setFavorita] = useState(favoritaInicial);
  return (
    <TenantCard
      card={card}
      destacada={destacada}
      serviciosElegidos={serviciosElegidos}
      favorita={favorita}
      varianteGlifo="forma"
      onFavorito={() => setFavorita((v) => !v)}
    />
  );
}

/** Los candidatos de color de la cinta guardada (decisión 2026-10-23,
 *  CERRADA: elegido el oro).
 *  El producto usa el token `--favorite` (#D4AF37); los overrides de esta
 *  lista (`--favorito` sobre el envoltorio) quedan como registro de la
 *  comparación — la mirada vuelve acá si se repregunta. */
const COLORES_CINTA: { id: string; titulo: string; nota: string }[] = [
  {
    id: 'frambuesa',
    titulo: 'Frambuesa · #AF2B5C (≈335°)',
    nota: 'La más cálida de las dos rosadas: cuenta "corazón" enseguida y convive bien con el ámbar. 5,4:1 con blanco. La apuesta de Frontend.',
  },
  {
    id: 'ciruela',
    titulo: 'Ciruela · #7E2E66 (≈310°)',
    nota: 'La más sobria y la de mejor contraste (7,8:1), pero lee más "premium" que "guardada": la señal de corazón es más floja.',
  },
  {
    id: 'guinda',
    titulo: 'Guinda · #9E2740 (≈350°)',
    nota: 'Es la menos separada del ladrillo de error (350° contra 11°): el riesgo es que dos colores rojizos de la misma app digan cosas distintas. En la lista para no descartarla sin verla.',
  },
  {
    id: 'oro',
    titulo: 'Oro · #D4AF37 (≈46°) — ✓ elegido',
    nota: 'El dorado metálico clásico: dice "premiado"/"guardado con cariño". El más claro de la familia (2,1:1 con blanco — la forma y la animación lo sostienen). Es el elegido: token `--favorite` del producto.',
  },
  {
    id: 'dorado',
    titulo: 'Dorado · #C9A227 (≈47°)',
    nota: 'El punto medio del dorado (2,4:1 con blanco): conserva la luz y no se lava del todo. El equilibrio de la familia.',
  },
  {
    id: 'dorado-oscuro',
    titulo: 'Dorado oscuro · #8F6B0D (≈45°)',
    nota: 'La más visible de la familia (4,9:1, borde a AA): se sostiene sola contra el blanco y contra cualquier foto. La apuesta seria de las doradas.',
  },
];

export function Board({ cards, destacadaId, serviciosElegidos }: BoardProps): React.JSX.Element {
  return (
    <div className="board">
      {/* --- 1. El glifo --------------------------------------------------- */}
      <section className="board__seccion">
        <h2 className="board__titulo">1 · El glifo del encaje</h2>
        <p className="board__intro">
          Los seis tratamientos, con los tres niveles y la versión ámbar de la
          Recomendada, sobre una foto real (que es donde tiene que leerse).
        </p>
        <div className="board__fila">
          {VARIANTES_GLIFO.map((v) => (
            <figure className="board__columna" key={v.id}>
              <div className="board__tile" style={{ backgroundImage: `url(${FOTO})` }}>
                <div className="board__glifos">
                  {NIVELES.map((n) => (
                    <span className="board__glifo" key={n.fit}>
                      <GlifoEncaje fit={n.fit} variante={v.id} size={26} />
                      <span className="board__pie">{n.etiqueta}</span>
                    </span>
                  ))}
                  <span className="board__glifo">
                    <GlifoEncaje fit="full" variante={v.id} size={26} destacada />
                    <span className="board__pie">recomendada</span>
                  </span>
                </div>
              </div>
              <figcaption>
                <strong>{v.titulo}</strong>
                <span>{v.nota}</span>
              </figcaption>
            </figure>
          ))}
        </div>
      </section>

      {/* --- 2. La cinta ---------------------------------------------------- */}
      <section className="board__seccion">
        <h2 className="board__titulo">2 · La cinta del favorito</h2>
        <p className="board__intro">
          La card real: la primera con la cinta en reposo (gris) y la segunda
          guardada (el oro elegido, token <code>--favorite</code>).{' '}
          <strong>Hacé clic en la cinta</strong>: cae, se pasa del punto
          final y vuelve, y saltan las partículas.
        </p>
        <div className="board__cards">
          {cards.slice(0, 2).map((card, i) => (
            <CartaDemo
              key={card.tenantId}
              card={card}
              destacada={card.tenantId === destacadaId}
              serviciosElegidos={serviciosElegidos}
              favoritaInicial={i === 1}
            />
          ))}
        </div>
      </section>

      {/* --- 3. La cinta: los candidatos de color ---------------------------- */}
      <section className="board__seccion">
        <h2 className="board__titulo">3 · La cinta: los candidatos de color</h2>
        <p className="board__intro">
          La card real con la cinta <strong>guardada</strong> en cada color
          candidato. Hacé clic para ver la caída y las partículas, que también
          toman el color. Dos familias: las rosadas —lejanas al rojo de
          alerta (<code>--danger</code>, ladrillo)— y las doradas que pediste
          probar, que riman con el ámbar de marca y con la estrella del
          rating. <strong>Eligió el oro (#D4AF37)</strong>: ya es el token
          <code>--favorite</code> del producto, y el tablero queda como
          registro de la comparación.
        </p>
        <div className="board__cards">
          {COLORES_CINTA.map((color) => (
            <figure className="board__columna" key={color.id}>
              <div className="board__color" data-color={color.id}>
                <CartaDemo
                  card={cards[0]}
                  destacada={cards[0]?.tenantId === destacadaId}
                  serviciosElegidos={serviciosElegidos}
                  favoritaInicial
                />
              </div>
              <figcaption>
                <strong>{color.titulo}</strong>
                <span>{color.nota}</span>
              </figcaption>
            </figure>
          ))}
        </div>
      </section>
    </div>
  );
}
