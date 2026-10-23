/**
 * Groasis — La chapa de la card (M3).
 *
 * El patrón es Google Maps ("Open · Closes 6 PM") y la regla es una sola:
 * **la línea entera toma el color del estado** — salvia cuando está abierto,
 * neutro cuando está cerrado (cerrado no es un error: no lleva rojo). Sin
 * cápsulas y sin punto de color: el color vive en las palabras, así que el
 * renglón queda con un solo punto, el separador (`·`).
 *
 * El segundo segmento es **contextual** (decisión del usuario, 2026-10-22):
 * responde la pregunta que el usuario puede hacer ahora mismo.
 *  1. Sin rango elegido → la respuesta del horario: `cierra 19:30` /
 *     `abre mañana 09:00` (la calcula `respuestaHorario`).
 *  2. Con rango elegido → la respuesta del rango: `Turnos para vos` (total) /
 *     `Explorar turnos` (parcial o nulo). El horario NO se muestra a la vez:
 *     debajo del nombre no caben dos respuestas.
 *
 * `undefined` en promesa y respuesta al mismo tiempo → el renglón muestra
 * solo el estado (un sin-horarios se degrada, no se rompe).
 *
 * A11y: el significado lo llevan las palabras; el color es refuerzo (nunca
 * existe el estado solo como color). Va en **renglón propio**, debajo del
 * título (2026-10-23: antes vivía junto a la dirección).
 */

import type { EstadoLocal, PromesaTurnos } from './explorer-model';

interface EstadoPromesaProps {
  estado: EstadoLocal;
  /** La respuesta al rango elegido (`undefined` = no se eligió rango). */
  promesa?: PromesaTurnos;
  /** La respuesta del horario (`undefined` = no hay dato que responder). */
  respuesta?: string;
}

export function EstadoPromesa({
  estado,
  promesa,
  respuesta,
}: EstadoPromesaProps): React.JSX.Element {
  const segunda = promesa ?? respuesta;
  return (
    <span
      className="estado-promesa"
      data-abierto={estado === 'Abierto' ? 'si' : undefined}
      data-explorar={promesa === 'Explorar turnos' ? 'si' : undefined}
    >
      <span className="estado-promesa__estado">{estado}</span>
      {segunda !== undefined && (
        <>
          <span className="estado-promesa__sep" aria-hidden="true">
            ·
          </span>
          <span className="estado-promesa__promesa">{segunda}</span>
        </>
      )}
    </span>
  );
}
