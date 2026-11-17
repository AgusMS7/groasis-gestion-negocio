/**
 * Groasis — La zona Explorer: mapa + lista de cards (M3).
 *
 * La zona es de **dos columnas en desktop** (≥1024px): el mapa a la izquierda
 * y la lista de cards a la derecha (decisión del usuario, 2026-10-21; ya era
 * lo que decía `screens.md`: "Mapa │ Cards"). Por qué en ese orden y no al
 * revés: es el que mantiene la coherencia con mobile, donde el mapa va
 * ARRIBA y las cards abajo — en los dos tamaños el mapa es lo primero.
 *
 * El mapa es hoy un **placeholder**: tiene la geometría real (sticky, del
 * alto de la ventana menos el header fijo) para que la lista se mida contra
 * la columna que le va a tocar. En M4 este bloque se reemplaza por Leaflet +
 * OSM y se le suma la sincronía hover card↔pin (el pin ilumina la card y al
 * revés), que necesita estado compartido entre las dos columnas.
 *
 * La lista sigue siendo la que decide (`Explorer`): la zona no aporta datos,
 * sólo la geometría de la pantalla.
 */

import type { SearchResponseDTO } from '@/lib/validators/search';
import type { ServicioElegido } from '@/lib/types/search';
import Explorer from './Explorer';

interface ExplorerZoneProps {
  /** La búsqueda (la corre la page, en el servidor). */
  respuesta: SearchResponseDTO;
  /** Los servicios que el usuario eligió (orden y los tres estados de los chips). */
  serviciosElegidos: ServicioElegido[];
  /** El local elegido en "Buscar local" (su nombre): dispara el foco. */
  local?: string;
  /** La búsqueda real (Fase 2) es asíncrona: mientras tanto, el esqueleto. */
  cargando?: boolean;
}

export default function ExplorerZone({
  respuesta,
  serviciosElegidos,
  local,
  cargando,
}: ExplorerZoneProps): React.JSX.Element {
  return (
    /* El `id` vive acá (no en la lista): el ancla del CTA "Descubrir ↓" y la
       acomodada hero→explorer tienen que caer en el **tope de la zona**, que en
       mobile es el mapa y en desktop la fila donde arrancan mapa y lista. */
    <div id="explorer" className="explorer-zona">
      {/* PLACEHOLDER del mapa (M4: Leaflet + OSM). Es decorativo: la
          información real del mapa no existe todavía. */}
      <div className="explorer-zona__mapa" aria-hidden="true">
        <span className="explorer-zona__mapa-nota">Mapa · M4</span>
      </div>

      <Explorer
        respuesta={respuesta}
        serviciosElegidos={serviciosElegidos}
        local={local}
        cargando={cargando}
      />
    </div>
  );
}
