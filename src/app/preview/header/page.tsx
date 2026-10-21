import { notFound } from 'next/navigation';

/**
 * Groasis — Preview del color de la banda del header (Ronda B).
 *
 * La banda es el único elemento del header que NO viene de la referencia (allá
 * es un gris neutro al 80%): es donde más se nota la piel de Groasis. Esta
 * página compara las alternativas **en contexto**: la banda sobre contenido
 * real, con la pestaña blanca colgando, el hairline y la elipse de sombra.
 *
 * Sólo en desarrollo: en **producción devuelve 404**.
 */

export const dynamic = 'force-dynamic';

interface Opcion {
  id: string;
  /** El color de la banda, en RGB. */
  rgb: string;
  /** La opacidad de la banda. */
  a: number;
  /** El texto del header sobre la banda. */
  textoClaro: boolean;
  nota: string;
  /** Si es la elegida. */
  elegida?: boolean;
}

const OPCIONES: Opcion[] = [
  {
    id: 'Salvia 200 @ 80% — ELEGIDA (2026-10-21)',
    rgb: '203 216 198',
    a: 0.8,
    textoClaro: false,
    nota: 'La que quedó: la barra se afirma como superficie de marca, la pestaña blanca se separa y el ámbar chisporea más contra el verde.',
    elegida: true,
  },
  {
    id: 'Salvia 100 @ 80% — la anterior',
    rgb: '228 235 225',
    a: 0.8,
    textoClaro: false,
    nota: 'Cristal verde claro. Lavada: no llega a ser superficie ni cristal.',
  },
  {
    id: 'Salvia 50 @ 80%',
    rgb: '243 246 241',
    a: 0.8,
    textoClaro: false,
    nota: 'Más aire, casi blanco con tinte verde. La pestaña se separa menos.',
  },
  {
    id: 'Salvia 100 @ 92%',
    rgb: '228 235 225',
    a: 0.92,
    textoClaro: false,
    nota: 'Casi opaca: se ve menos contenido abajo, pero también menos cristal.',
  },
  {
    id: 'Blanco @ 80% — el de la referencia',
    rgb: '255 255 255',
    a: 0.8,
    textoClaro: false,
    nota: 'Cristal neutro, como la referencia. Ojo: la pestaña blanca se pierde contra la banda.',
  },
  {
    id: 'Salvia 900 @ 80% — barra oscura (para el modo oscuro)',
    rgb: '32 42 30',
    a: 0.8,
    textoClaro: true,
    nota: 'Queda decidida para el MODO OSCURO (diferido): el header pasa a texto claro. Ver drafts.md.',
  },
];

export default function PreviewHeader(): React.JSX.Element {
  if (process.env.NODE_ENV === 'production') notFound();

  return (
    <main className="pv">
      <style>{`
        .pv { max-width: 1080px; margin: 0 auto; padding: 40px 24px 96px; }
        .pv h1 { font-family: var(--font-heading); font-size: 26px; margin: 0 0 8px; }
        .pv__intro { color: var(--neutral-600); font-size: 14px; max-width: 80ch; margin: 0 0 8px; }
        .pv__dato { color: var(--neutral-900); font-weight: 600; }
        .pv__lista { display: flex; flex-direction: column; gap: 28px; margin-top: 28px; }
        .pv__opcion { display: flex; flex-direction: column; gap: 8px; }
        .pv__titulo { font-family: var(--font-heading); font-size: 14px; font-weight: 700; margin: 0; }
        .pv__nota { font-size: 13px; color: var(--neutral-600); margin: 0; }

        /* El lienzo: contenido real, para que se vea el cristal y el blur. */
        .pv__lienzo { position: relative; height: 108px; overflow: hidden; background: var(--neutral-50); border-radius: var(--radius-lg); border: 1px solid var(--neutral-200); }
        .pv__contenido { position: absolute; inset: 40px 0 0; padding: 10px 20px; display: flex; gap: 16px; align-items: flex-start; }
        .pv__linea { height: 10px; border-radius: 5px; background: var(--neutral-200); }
        .pv__linea--larga { width: 46%; }
        .pv__linea--corta { width: 22%; }

        /* La banda, con la misma anatomía que la del header. */
        .pv__banda { position: absolute; inset: 0 0 auto; height: 64px; display: flex; align-items: center; gap: 12px; padding: 0 20px; background-color: rgb(var(--banda-rgb) / var(--banda-a)); -webkit-backdrop-filter: blur(6px); backdrop-filter: blur(6px); box-shadow: inset 0 -1px 0 rgb(111 121 107 / 0.2); z-index: 2; }
        .pv__banda[data-claro='si'] { box-shadow: inset 0 -1px 0 rgb(255 255 255 / 0.22); }
        .pv__logo { font-family: var(--font-heading); font-weight: 700; font-size: 17px; color: var(--neutral-900); }
        .pv__banda[data-claro='si'] .pv__logo { color: #FFFFFF; }
        .pv__login { margin-left: auto; font-size: 14px; font-weight: 500; color: var(--neutral-900); border: 1px solid var(--neutral-300); border-radius: var(--radius-sm); padding: 9px 14px; }
        .pv__banda[data-claro='si'] .pv__login { color: #FFFFFF; border-color: rgb(255 255 255 / 0.5); }
        .pv__pestana { position: absolute; left: 50%; transform: translateX(-50%); bottom: 0; height: 58px; min-width: 220px; display: flex; align-items: center; justify-content: center; gap: 8px; background: var(--neutral-0); border-radius: var(--radius-sm) var(--radius-sm) 0 0; color: var(--neutral-600); font-size: 14px; }

        /* La elipse de sombra, IGUAL que la del header: va POR DEBAJO de la
           banda (z 1 contra z 2), como en la referencia (allá la sombra va en
           z −2 y el fondo translúcido en z −1). Por eso en la app la banda se
           ve plana: la sombra la atenúa la banda al 80%. */
        .pv__sombra { position: absolute; left: 0; right: 0; top: 40px; height: 24px; width: calc(100% - 48px); margin: auto; border-radius: 50%; box-shadow: var(--elev-float); opacity: 0.48; pointer-events: none; z-index: 1; }
      `}</style>

      <h1>El color de la banda del header</h1>
      <p className="pv__intro">
        La banda es lo único del header que <strong>no</strong> viene de la referencia (allá es un
        gris neutro al 80%): es donde más se nota la piel de Groasis. Abajo, cada opción
        <span className="pv__dato"> sobre contenido real</span>, con la pestaña blanca colgando, el
        hairline y la elipse de sombra.
      </p>
      <p className="pv__intro">
        Ojo con dos cosas: la <strong>pestaña es blanca</strong> (es la silueta), así que sobre una
        banda blanca se pierde; y el header en reposo sobre la foto del hero es
        <strong> transparente</strong> — el color sólo se ve scrolleado.
      </p>

      <div className="pv__lista">
        {OPCIONES.map((o) => (
          <section className="pv__opcion" key={o.id}>
            <h2 className="pv__titulo">{o.id}</h2>            <div className="pv__lienzo">
              <div className="pv__contenido">
                <span className="pv__linea pv__linea--larga" />
                <span className="pv__linea pv__linea--corta" />
              </div>
              <div
                className="pv__banda"
                data-claro={o.textoClaro ? 'si' : undefined}
                style={{ '--banda-rgb': o.rgb, '--banda-a': o.a } as React.CSSProperties}
              >
                <span className="pv__logo">Groasis</span>
                <span className="pv__pestana">Sin filtros</span>
                <span className="pv__login">Entrar / Crear cuenta</span>
              </div>
              <span className="pv__sombra" />
            </div>
            <p className="pv__nota">{o.nota}</p>
          </section>
        ))}
      </div>
    </main>
  );
}
