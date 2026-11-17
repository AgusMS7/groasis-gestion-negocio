import { notFound } from 'next/navigation';

/**
 * Groasis — Preview del ámbar con texto (ronda de sistema de diseño).
 *
 * Muestra **familias completas de ámbar** —derivadas del anaranjado y del
 * amarillo— que funcionan con **texto blanco** (mínimo AA: 4.5:1), con las
 * superficies reales donde el ámbar lleva texto: el bloque del hero, el botón
 * contenido y el botón con barrido. Los contrastes están **medidos** con la
 * fórmula de WCAG.
 *
 * Cada familia trae su **escala entera** (500 para las estrellas, 600 para el
 * borde de la card destacada, 700 para el botón, 800 hover, 900 presionado):
 * elegir un tono es elegir un tono de,hue, y con él se mueve toda la rampa.
 *
 * Sólo en desarrollo: en **producción devuelve 404**.
 */

import { Button } from '@/components/ui/button';

export const dynamic = 'force-dynamic';

interface Familia {
  nombre: string;
  /** El tono del botón (el 700 de la familia). */
  hex: string;
  hover: string;
  pressed: string;
  /** La rampa completa, con el uso de cada paso. */
  rampa: { paso: string; hex: string; uso: string }[];
  /** Qué tiene de distinto. */
  nota: string;
  /** Si es la de hoy. */
  actual?: boolean;
  /** Si es la elegida (2026-10-21). */
  elegido?: boolean;
}

const FAMILIAS: Familia[] = [
  {
    nombre: 'El de hoy (referencia)',
    hex: '#B45F05',
    hover: '#8F4A06',
    pressed: '#6B3808',
    rampa: [
      { paso: '500', hex: '#E58614', uso: 'estrellas de rating' },
      { paso: '600', hex: '#D97706', uso: 'borde de la card destacada' },
      { paso: '700', hex: '#B45F05', uso: 'botón primario' },
      { paso: '800', hex: '#8F4A06', uso: 'hover' },
      { paso: '900', hex: '#6B3808', uso: 'presionado' },
    ],
    nota: 'Tono 31°: es el que se "ve" más canela/madera de los cuatro. Con blanco da 4.59:1.',
    actual: true,
  },
  {
    nombre: 'Naranja quemado (24°)',
    hex: '#C45308',
    hover: '#9A4206',
    pressed: '#743205',
    rampa: [
      { paso: '500', hex: '#F67B28', uso: 'estrellas de rating' },
      { paso: '600', hex: '#F0660A', uso: 'borde de la card destacada' },
      { paso: '700', hex: '#C45308', uso: 'botón primario' },
      { paso: '800', hex: '#9A4206', uso: 'hover' },
      { paso: '900', hex: '#743205', uso: 'presionado' },
    ],
    nota: 'Naranja de verdad, más rojo que el actual. Es el que más "chispa" se ve.',
    elegido: true,
  },
  {
    nombre: 'Miel (38°)',
    hex: '#A36904',
    hover: '#805303',
    pressed: '#613E02',
    rampa: [
      { paso: '500', hex: '#DA8C06', uso: 'estrellas de rating' },
      { paso: '600', hex: '#C88105', uso: 'borde de la card destacada' },
      { paso: '700', hex: '#A36904', uso: 'botón primario' },
      { paso: '800', hex: '#805303', uso: 'hover' },
      { paso: '900', hex: '#613E02', uso: 'presionado' },
    ],
    nota: 'El amarillo más vivo: miel. Es el punto donde el amarillo todavía brilla sin tirar a oliva.',
  },
  {
    nombre: 'Mostaza cálida (42°)',
    hex: '#986E0A',
    hover: '#785608',
    pressed: '#5A4106',
    rampa: [
      { paso: '500', hex: '#CC930D', uso: 'estrellas de rating' },
      { paso: '600', hex: '#BB870C', uso: 'borde de la card destacada' },
      { paso: '700', hex: '#986E0A', uso: 'botón primario' },
      { paso: '800', hex: '#785608', uso: 'hover' },
      { paso: '900', hex: '#5A4106', uso: 'presionado' },
    ],
    nota: 'La mostaza de sempre, un poco tibia. Más artesanal, menos "chispa".',
  },
  {
    nombre: 'Ocre terroso (46°)',
    hex: '#8C7321',
    hover: '#6E5A1A',
    pressed: '#524313',
    rampa: [
      { paso: '500', hex: '#BB9A2C', uso: 'estrellas de rating' },
      { paso: '600', hex: '#AC8D28', uso: 'borde de la card destacada' },
      { paso: '700', hex: '#8C7321', uso: 'botón primario' },
      { paso: '800', hex: '#6E5A1A', uso: 'hover' },
      { paso: '900', hex: '#524313', uso: 'presionado' },
    ],
    nota: 'Amarillo desaturado: parece pigmento, no color. El más editorial de todos.',
  },
  {
    nombre: 'Aceitunado (52°)',
    hex: '#867506',
    hover: '#6A5C04',
    pressed: '#504503',
    rampa: [
      { paso: '500', hex: '#B39D07', uso: 'estrellas de rating' },
      { paso: '600', hex: '#A58F07', uso: 'borde de la card destacada' },
      { paso: '700', hex: '#867506', uso: 'botón primario' },
      { paso: '800', hex: '#6A5C04', uso: 'hover' },
      { paso: '900', hex: '#504503', uso: 'presionado' },
    ],
    nota: 'El más amarillo. Ojo: junto a la salvia empieza a ser dos verdes, no ámbar y salvia.',
  },
];

function Tarjeta({ f }: { f: Familia }): React.JSX.Element {
  return (
    <section className="pa__familia" data-actual={f.actual ? 'si' : undefined}>
      <div className="pa__head">
        <h3 className="pa__titulo">{f.nombre}</h3>
        {f.actual && <span className="pa__chip">el de hoy</span>}
        {f.elegido && <span className="pa__chip" data-elegido="si">ELEGIDO</span>}
      </div>

      {/* El bloque del hero */}
      <div className="pa__bloque" style={{ backgroundColor: f.hex, color: '#FFFFFF' }}>
        <span>Descubrir</span>
        <span className="pa__flecha" aria-hidden="true">
          ↓
        </span>
      </div>

      <div className="pa__botones">
        <Button
          variant="contained"
          color="amber"
          size="medium"
          style={
            {
              '--variant-bg': f.hex,
              '--variant-color': '#FFFFFF',
              '--variant-hover-bg': f.hover,
            } as React.CSSProperties
          }
        >
          Reservar turno
        </Button>

        <Button
          variant="outlined"
          color="inherit"
          size="medium"
          className="button--sweep"
          style={{ '--sweep-fill': f.hex } as React.CSSProperties}
        >
          <span className="button--sweep__label">Reservar</span>
        </Button>
      </div>

      {/* La rampa */}
      <div className="pa__rampa">
        {f.rampa.map((p) => (
          <div className="pa__paso" key={p.paso}>
            <span className="pa__muestra" style={{ backgroundColor: p.hex }} />
            <span className="pa__paso-nombre">{p.paso}</span>
            <span className="pa__paso-uso">{p.uso}</span>
            <span className="pa__paso-hex">{p.hex}</span>
          </div>
        ))}
      </div>

      {/* La pareja con la salvia (el otro color de marca) */}
      <div className="pa__pareja">
        <span className="pa__muestra" style={{ backgroundColor: f.hex }} />
        <span className="pa__muestra" style={{ backgroundColor: '#4E6347' }} />
        <span className="pa__paso-uso">junto a la salvia 600</span>
      </div>

      <p className="pa__nota">{f.nota}</p>
    </section>
  );
}

export default function PreviewAmber(): React.JSX.Element {
  if (process.env.NODE_ENV === 'production') notFound();

  return (
    <main className="pa">
      <style>{`
        .pa { max-width: 1240px; margin: 0 auto; padding: 40px 24px 96px; }
        .pa h1 { font-family: var(--font-heading); font-size: 26px; margin: 0 0 8px; }
        .pa__intro { color: var(--neutral-600); font-size: 14px; max-width: 82ch; margin: 0 0 8px; }
        .pa__dato { color: var(--neutral-900); font-weight: 600; }
        .pa__grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 20px; margin-top: 24px; }
        .pa__familia { background: var(--neutral-0); border-radius: var(--radius-xl); box-shadow: var(--elev-card); padding: 18px; display: flex; flex-direction: column; gap: 12px; }
        .pa__familia[data-actual='si'] { outline: 2px solid var(--sage-300); outline-offset: -2px; }
        .pa__head { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
        .pa__titulo { font-family: var(--font-heading); font-size: 15px; font-weight: 700; margin: 0; }
        .pa__chip { font-size: 11px; padding: 2px 8px; border-radius: var(--radius-xs); background: var(--sage-100); color: var(--sage-800); }
        .pa__chip[data-elegido='si'] { background: var(--amber-700); color: #FFFFFF; }
        .pa__bloque { border-radius: var(--radius-lg); padding: 20px 18px; display: flex; align-items: center; justify-content: space-between; font-family: var(--font-body); font-weight: 500; font-size: 16px; }
        .pa__flecha { font-size: 20px; line-height: 1; }
        .pa__botones { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; }
        .pa__rampa { display: flex; flex-direction: column; gap: 4px; }
        .pa__paso { display: grid; grid-template-columns: 22px 34px 1fr auto; align-items: center; gap: 8px; }
        .pa__muestra { width: 22px; height: 22px; border-radius: var(--radius-xs); display: inline-block; }
        .pa__paso-nombre { font-size: 12px; font-weight: 600; color: var(--neutral-800); }
        .pa__paso-uso { font-size: 12px; color: var(--neutral-600); }
        .pa__paso-hex { font-size: 11px; color: var(--neutral-500); font-variant-numeric: tabular-nums; }
        .pa__pareja { display: flex; align-items: center; gap: 6px; padding-top: 4px; border-top: 1px solid var(--line-hairline); }
        .pa__nota { margin: 0; font-size: 13px; color: var(--neutral-600); }
      `}</style>

      <h1>Ámbar con texto blanco — seis familias</h1>
      <p className="pa__intro">
        El mínimo de AA para texto normal es <span className="pa__dato">4.5:1</span> (WCAG 2.x; 3:1
        sólo alcanza para texto grande, y nuestro texto de botón va a 14–16px). Todos los tonos de
        abajo miden <span className="pa__dato">4.5:1 o más</span> con texto blanco, y todos
        derivan del anaranjado o del amarillo: lo que cambia es el <span className="pa__dato">tono</span>{' '}
        (el ángulo en la rueda del color) y el brillo.
      </p>
      <p className="pa__intro">
        Cada familia trae su <span className="pa__dato">rampa entera</span>: elegir un tono es
        elegir el de la rampa, y con él se mueven las estrellas, el borde de la card destacada, el
        hover y el presionado. Probá el barrido de cada uno con el mouse.
      </p>

      <div className="pa__grid">
        {FAMILIAS.map((f) => (
          <Tarjeta key={f.nombre} f={f} />
        ))}
      </div>
    </main>
  );
}
