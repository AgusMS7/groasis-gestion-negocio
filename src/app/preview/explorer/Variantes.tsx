'use client';

/**
 * Groasis — Preview del Explorer: las tarjetas que se itera (`/preview/explorer`).
 *
 * Herramienta de trabajo (no es una página del producto): muestra las cards
 * con el componente real. La comparación `a-sangre` vs `encuadrada` cerró el
 * 2026-10-22 (quedó **la foto a sangre**): la variante perdedora se borró
 * del componente, del CSS y de este preview.
 *
 * También permite tocar el favorito (estado local, sin lógica).
 */

import { useState } from 'react';
import type { SearchResultCardDTO } from '@/lib/validators/search';
import type { ServicioElegido } from '@/lib/types/search';
import { TenantCard } from '@/components/organisms/explorer/TenantCard';

interface VariantesProps {
  tarjetas: SearchResultCardDTO[];
  destacadaId?: number;
  serviciosElegidos: ServicioElegido[];
}

export function Variantes({
  tarjetas,
  destacadaId,
  serviciosElegidos,
}: VariantesProps): React.JSX.Element {
  const [favs, setFavs] = useState<Map<number, boolean>>(() => new Map());

  const esFavorita = (card: SearchResultCardDTO): boolean =>
    favs.get(card.tenantId) ?? card.isFavorite;

  const alternar = (card: SearchResultCardDTO): void => {
    setFavs((prev) => {
      const actual = prev.get(card.tenantId) ?? card.isFavorite;
      const siguiente = new Map(prev);
      siguiente.set(card.tenantId, !actual);
      return siguiente;
    });
  };

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 16 }}>
        <span style={{ color: 'var(--neutral-600)', fontSize: 13 }}>
          El favorito se puede tocar en cada card. Para elegir el glifo y la cinta:{' '}
          <code>/preview/card</code>.
        </span>
      </div>

      <div
        style={{
          display: 'grid',
          // La columna REAL de la lista (640px, `screens.md`): se compara a la
          // anchura en la que va a vivir.
          gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 640px))',
          gap: 32,
          justifyContent: 'start',
        }}
      >
        <section style={{ minWidth: 0 }}>
          <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: 15, margin: '0 0 4px' }}>
            La foto a sangre (decisión cerrada)
          </h3>
          <p style={{ color: 'var(--neutral-600)', fontSize: 13, margin: '0 0 12px' }}>
            La foto pega al borde izquierdo de la card y ocupa todo el alto. Los indicadores
            (encaje, favorito, rating y distancia) viven sobre la foto.
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {tarjetas.map((card) => (
              <TenantCard
                key={card.tenantId}
                card={card}
                destacada={card.tenantId === destacadaId}
                serviciosElegidos={serviciosElegidos}
                favorita={esFavorita(card)}
                onFavorito={alternar}
              />
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
