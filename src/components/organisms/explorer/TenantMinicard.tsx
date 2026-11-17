'use client';

/**
 * Groasis — La minicard de un local (M3; la consumirá el mapa en M4).
 *
 * El contrato (`screens.md` §Minicard vs Card): **identificar + gancho** —
 * "Minicard = identificar + gancho. Card = decidir." Los datos son los mismos
 * que la card, con otra profundidad:
 *
 *  1. la **cabeza** — el nombre (Manrope, ellipsis) a la izquierda y la
 *     distancia a la derecha, sobre el **verde del pin** (`sage-600`, texto
 *     blanco, 6.48:1): la cartela del pin (decisión del usuario, 2026-10-23).
 *  2. la **chapa contextual** centrada en el cuerpo (`Abierto · cierra
 *     20:00`) — el gancho de "ahora". La distancia no va acá: vive en la
 *     cabeza (mismo renglón del nombre).
 *  3. los **chips**, centrados: con servicios elegidos, sólo los filtrados
 *     (el faltante apagado, sin ✗); sin filtros, TODOS los del local en el
 *     mismo orden que la card grande. En ambos casos sólo los que entran y
 *     después `+N` (decisión del usuario, 2026-10-23; la medición es el
 *     mismo hook de la card: `useCorteDeFila`).
 *
 * Y la **viñeta** (cola): un triángulo redondeado que apunta al pin de
 * abajo — la minicard nace del pin y el stem lo cuenta. Va del color del
 * cuerpo (blanco, `background-color: inherit`): es la misma superficie, no
 * una pieza con color propio.
 *
 * Estado del botón (Lenguaje §13): hover = capa de estado 8% (la ya
 * existente), pressed = 16% — sin movimiento, que el brote es el gesto del
 * contenedor.
 *
 * Lo que NO lleva y por qué:
 *  - sin **glifo**: el glifo es el pin — el punto que vive sobre el mapa.
 *    La minicard SALE del pin (hover/click sobre él la hace aparecer con el
 *    efecto elegido en la demo de `/preview/explorer`): mirar el glifo acá
 *    es mirar dos veces el mismo dato.
 *  - sin **favorito** (decisión del usuario, 2026-10-23): el marcador de
 *    favorito es la cinta de la card grande; en la minicard no está ni como
 *    display. Destacar la card grande al hover de la minicard es un pendiente
 *    de M4 (la sync card↔pin ya está en `screens.md`).
 *  - sin rating (no es lo que se compara en un preview).
 *  - sin foto: a este ancho una miniatura se come el nombre.
 *
 * **Entera = un botón**: un preview de pin se abre con un click, no con un
 * botón adentro de otro botón (inválido) ni con un target chico. El click
 * abre el popup directo (camino rápido del mapa, M5).
 */

import type { SearchResultCardDTO } from '@/lib/validators/search';
import type { ServicioElegido } from '@/lib/types/search';
import { ahoraEnLaPlata } from '@/lib/dates';
import { ServiceIcon } from '@/components/ui/service-icons';
import { EstadoPromesa } from './EstadoPromesa';
import { firmaDeChips, useCorteDeFila } from './use-corte-de-fila';
import {
  chipsDeServicios,
  estadoAhora,
  formatoDistancia,
  promesaDeTurnos,
  respuestaHorario,
  type ChipServicio,
} from './explorer-model';

export interface TenantMinicardProps {
  card: SearchResultCardDTO;
  /** Los servicios que el usuario eligió (deciden la fila de chips). */
  serviciosElegidos: ServicioElegido[];
  onSelect?: (card: SearchResultCardDTO) => void;
}

/**
 * La fila de chips del corte: la MEDECIONES viven en la minicard (el hook)
 * porque el ancho que la fila pide define el ancho del botón entero. Acá
 * sólo se pintan con la decisión ya tomada: `data-oculto` + `aria-hidden`
 * en los que no entran, `+N` al final.
 */
function FilaDeChips({
  chips,
  filaRef,
  visibles,
}: {
  chips: ChipServicio[];
  filaRef: React.RefObject<HTMLSpanElement | null>;
  visibles: number;
}): React.JSX.Element {
  const ocultos = chips.length - visibles;

  return (
    <span className="tenant-minicard__servicios" ref={filaRef}>
      {chips.map((chip, i) => (
        <span
          key={chip.serviceId}
          data-chip
          className="tenant-minicard__chip"
          data-estado={chip.estado}
          data-oculto={i >= visibles ? 'si' : undefined}
          aria-hidden={i >= visibles ? true : undefined}
        >
          <span className="tenant-minicard__chip-icon">
            <ServiceIcon id={chip.serviceId} />
          </span>
          {chip.nombre}
        </span>
      ))}
      {ocultos > 0 && (
        <span className="tenant-minicard__chip" data-estado="mas" data-mas="si">
          +{ocultos}
        </span>
      )}
    </span>
  );
}

export function TenantMinicard({
  card,
  serviciosElegidos,
  onSelect,
}: TenantMinicardProps): React.JSX.Element {
  const ahora = ahoraEnLaPlata();
  const estado = estadoAhora(card.businessHours, ahora);
  const promesa = promesaDeTurnos(card.turnos);
  const respuesta = respuestaHorario(estado, card.businessHours, ahora);
  const distancia = card.distanceKm !== undefined ? formatoDistancia(card.distanceKm) : undefined;
  const todos = chipsDeServicios(card, serviciosElegidos);
  // Con filtros: sólo los filtrados (los "extra" informativos no van — el
  // contrato de `screens.md` dice "solo servicios filtrados"). Sin filtros:
  // todos los del local, en el mismo orden que la card grande.
  const chips =
    serviciosElegidos.length > 0 ? todos.filter((c) => c.estado !== 'extra') : todos;

  // El corte de la fila lo decide la minicard (el ancho de la fila y el del
  // botón son el mismo cálculo). La firma invalida el cache cuando cambian los
  // textos sin cambiar la cantidad (arreglo 2026-11-16).
  const { ref: filaRef, visibles, anchoContenido } = useCorteDeFila<HTMLSpanElement>(
    chips.length,
    firmaDeChips(chips),
    40,
  );

  // El ancho (decisión del usuario, 2026-10-23): el mínimo es 200px — la
  // chapa manda (`Cerrado · abre mañana 08:00` ~168px + 20 de padding) — y
  // la fila puede ENSANCHAR: su piso son dos chips + el `+N`, y si pide
  // más, entra (su contenido + 20 de padding). El `+N` sólo puede aparecer
  // con más de dos chips en la fila: con uno o dos, entran solos.
  const ancho = Math.max(200, 20 + anchoContenido);

  return (
    <button
      type="button"
      className="tenant-minicard"
      data-testid="tenant-minicard"
      style={{ width: ancho }}
      onClick={() => onSelect?.(card)}
    >
      <span className="tenant-minicard__cabeza">
        <span className="tenant-minicard__nombre">{card.name}</span>
        {distancia !== undefined && (
          <span className="tenant-minicard__distancia">{distancia}</span>
        )}
      </span>
      <span className="tenant-minicard__cuerpo">
        <EstadoPromesa estado={estado} promesa={promesa} respuesta={respuesta} />
        {chips.length > 0 && (
          <FilaDeChips chips={chips} filaRef={filaRef} visibles={visibles} />
        )}
      </span>
    </button>
  );
}
