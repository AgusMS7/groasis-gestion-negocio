#!/usr/bin/env node
/**
 * check-css.mjs — guardrail de CSS de Groasis (hallazgo F-27).
 *
 * Verifica las reglas de `docs/code-quality.md` §8.4 sobre `src/app/port.css`:
 *
 *   (a) el bloque PRODUCTO está presente, es único y va al final;
 *   (b) las clases de los selectores del bloque PRODUCTO tienen referencia en `src/`;
 *   (c) los `@media` del bloque PRODUCTO usan sólo la escala mobile-first
 *       (`min-width: 768px` / `1024px`) + la excepción registrada `1280`;
 *   (d) el bloque PRODUCTO no lleva `#hex` crudos (consume tokens);
 *   (e) cada `SOURCE: <hoja>, <N> líneas` declara el N real del bloque.
 *
 * Definición de N (F-36 = §8.4): N es la cantidad de líneas del bloque en
 * `port.css`, desde la línea que abre el comentario (`/* ====`) hasta la
 * anterior al marcador de cierre (`--- fin del bloque ... ---`). Es el mismo
 * rango que publica el índice del archivo (`PORT · <hoja> ... <inicio>-<fin>`),
 * o sea `lineaDeCierre - lineaDeApertura`.
 *
 * Modo:
 *   - default `error`: imprime los hallazgos y sale 1 si hay alguno (el CI
 *     falla con cualquier violación de §8.4).
 *   - `--warn`: imprime los hallazgos y sale 0 (corrida local sin bloquear).
 *
 * Uso:
 *   node scripts/check-css.mjs [--warn] [--file <port.css>] [--src <dir>]
 *
 * El guardrail no escribe archivos ni modifica CSS. `showcase-port/` vive fuera
 * del repo: no se audita (N se mide por los marcadores de `port.css`).
 */

import { readdirSync, readFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';

const DEFAULT_FILE = 'src/app/port.css';
const DEFAULT_SRC = 'src';

const ESCALA = new Set([768, 1024]);
const EXCEPCIONES = new Set([1280]);
const EXTENSIONES_CODIGO = new Set(['.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs']);

/**
 * Allowlist de clases del bloque PRODUCTO que el check (b) no puede resolver
 * por búsqueda literal en `src/`. Cada entrada es un falso positivo verificado:
 * la clase SÍ se usa, pero el nombre se arma en runtime (plantilla) o lo aplica
 * una librería/atributo, no una cadena estática. La lista garantiza que sólo
 * quedan acá los casos que la búsqueda literal no puede probar; cualquier
 * entrada nueva debe justificarse igual.
 */
const ALLOWLIST_EXACTA = new Map([
  [
    'button--outlined',
    'Button compone `button--${variant}` en src/components/ui/button.tsx (variant incluye outlined)',
  ],
  [
    'button--color-amber',
    'Button compone `button--color-${color}` en src/components/ui/button.tsx (color incluye amber)',
  ],
]);

/**
 * Prefijos dinámicos: `${base}--${variante}` armado en runtime o por una
 * librería. Se documenta el motivo de cada prefijo.
 */
const ALLOWLIST_PREFIJOS = [
  {
    prefijo: 'rdp-',
    motivo:
      'react-day-picker aplica sus clases en runtime (DayCalendar); no hay literal en src/',
  },
];

// Nota sobre `.is-*`: no van a la allowlist. No se componen dinámicamente: se
// escriben literales en el código (`is-disabled`, `is-filled`, `is-activo`…), así
// que la búsqueda literal del check (b) las resuelve bien.

// ---------------------------------------------------------------------------
// CLI
// ---------------------------------------------------------------------------

function parseArgs(argv) {
  const opts = { mode: 'error', file: DEFAULT_FILE, src: DEFAULT_SRC };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--error') opts.mode = 'error';
    else if (arg === '--warn') opts.mode = 'warn';
    else if (arg === '--file') opts.file = argv[++i];
    else if (arg.startsWith('--file=')) opts.file = arg.slice('--file='.length);
    else if (arg === '--src') opts.src = argv[++i];
    else if (arg.startsWith('--src=')) opts.src = arg.slice('--src='.length);
    else if (arg === '--help' || arg === '-h') {
      process.stdout.write(
        'Uso: node scripts/check-css.mjs [--warn] [--file <port.css>] [--src <dir>]\n',
      );
      process.exit(0);
    } else {
      process.stderr.write(`[css-guardrail] opción desconocida: ${arg}\n`);
      process.exit(2);
    }
  }
  if (!opts.file || !opts.src) {
    process.stderr.write('[css-guardrail] --file y --src requieren un valor\n');
    process.exit(2);
  }
  return opts;
}

// ---------------------------------------------------------------------------
// Lectura y limpieza de CSS
// ---------------------------------------------------------------------------

function leerLineas(path) {
  const raw = readFileSync(path, 'utf8');
  // Normaliza CRLF para que los rangos del índice y los conteos sean estables.
  const lineas = raw.replace(/\r\n?/g, '\n').split('\n');
  // Un salto final no agrega una línea: el archivo termina en `\n`, no en una
  // línea vacía. Sin esto, el cierre de PRODUCTO parecería tener cola.
  if (lineas.length > 0 && lineas[lineas.length - 1] === '') lineas.pop();
  return lineas;
}

/**
 * Reemplaza los comentarios CSS por espacios conservando las líneas, para que
 * el parser no confunda `#hex`/clases comentadas con código real.
 */
function quitarComentarios(lineas) {
  let enComentario = false;
  return lineas.map((linea) => {
    let salida = '';
    for (let i = 0; i < linea.length; i += 1) {
      const ch = linea[i];
      if (enComentario) {
        if (ch === '*' && linea[i + 1] === '/') {
          enComentario = false;
          salida += '  ';
          i += 1;
        } else {
          salida += ' ';
        }
      } else if (ch === '/' && linea[i + 1] === '*') {
        enComentario = true;
        salida += '  ';
        i += 1;
      } else {
        salida += ch;
      }
    }
    return salida;
  });
}

/**
 * Parser mínimo de CSS: devuelve las reglas (preludios) y las declaraciones
 * (segmentos `prop: valor`). No valida CSS; sólo separa por llaves y `;`
 * respetando strings y comentarios ya removidos.
 *
 * @param {string[]} lineas líneas limpias (sin comentarios)
 * @param {number} desde índice 0-based de la primera línea del bloque
 * @param {number} hasta índice 0-based exclusivo del cierre del bloque
 */
function parsearBloque(lineas, desde, hasta) {
  const texto = lineas.slice(desde, hasta).join('\n');
  const preludios = [];
  const declaraciones = [];

  let buffer = '';
  let bufferLinea = 0;
  /** true cuando el buffer ya tiene su primer carácter no blanco. */
  let bufferTieneTexto = false;
  let linea = 0;
  let enString = null;
  const pila = [];

  const reiniciarBuffer = () => {
    buffer = '';
    bufferLinea = linea;
    bufferTieneTexto = false;
  };

  const marcarPrimerCaracter = (ch) => {
    if (!bufferTieneTexto && !/\s/.test(ch)) {
      bufferLinea = linea;
      bufferTieneTexto = true;
    }
  };

  const registrarPreludio = (preludio, lineaInicio) => {
    const limpio = preludio.replace(/\s+/g, ' ').trim();
    if (!limpio) return;
    const ancestros = [...pila];
    const enKeyframes = ancestros.some((p) => /^@keyframes\b/i.test(p));
    preludios.push({
      preludio: limpio,
      linea: lineaInicio,
      enKeyframes,
      profundidad: pila.length,
    });
    pila.push(limpio);
  };

  const registrarDeclaracion = (segmento, lineaInicio) => {
    const limpio = segmento.trim();
    if (!limpio || !limpio.includes(':')) return;
    // `lineaInicio` es la línea del primer carácter no blanco del segmento;
    // los saltos internos (valores multilínea) se suman al ubicar cada valor.
    declaraciones.push({ texto: limpio, linea: lineaInicio });
  };

  for (let i = 0; i < texto.length; i += 1) {
    const ch = texto[i];
    if (ch === '\n') {
      linea += 1;
      buffer += ch;
      continue;
    }
    if (enString) {
      buffer += ch;
      if (ch === '\\') {
        buffer += texto[i + 1] ?? '';
        i += 1;
      } else if (ch === enString) {
        enString = null;
      }
      continue;
    }
    if (ch === '"' || ch === "'") {
      marcarPrimerCaracter(ch);
      enString = ch;
      buffer += ch;
      continue;
    }
    if (ch === '{') {
      registrarPreludio(buffer, bufferLinea);
      reiniciarBuffer();
      continue;
    }
    if (ch === '}') {
      registrarDeclaracion(buffer, bufferLinea);
      pila.pop();
      reiniciarBuffer();
      continue;
    }
    if (ch === ';') {
      registrarDeclaracion(buffer, bufferLinea);
      reiniciarBuffer();
      continue;
    }
    marcarPrimerCaracter(ch);
    buffer += ch;
  }
  registrarDeclaracion(buffer, bufferLinea);

  // Pasa los índices de línea (0-based del bloque) a 1-based del archivo.
  const desplazamiento = desde + 1;
  return {
    preludios: preludios.map((p) => ({ ...p, linea: p.linea + desplazamiento })),
    declaraciones: declaraciones.map((d) => ({ ...d, linea: d.linea + desplazamiento })),
  };
}

// ---------------------------------------------------------------------------
// Bloques
// ---------------------------------------------------------------------------

const RE_APERTURA_COMENTARIO = /^\s*\/\*\s*=+\s*$/;
const RE_PORT = /^\s*PORT\s+—\s+(.+?)\s*$/;
const RE_PRODUCTO = /^\s*PRODUCTO\s+—\s+(.+?)\s*$/;
const RE_CIERRE_PORT = /^\s*\/\*\s*---\s*fin del bloque PORT\b.*\*\/\s*$/;
const RE_CIERRE_PRODUCTO = /^\s*\/\*\s*---\s*fin del bloque PRODUCTO\s*---\s*\*\/\s*$/;
const RE_SOURCE = /^\s*SOURCE:\s*([^,]+?)\s*(?:,\s*(\d+)\s*l[ií]neas?)?\s*$/;

/**
 * Localiza bloques delimitados por un comentario de apertura (`/* ====`) con
 * una cabecera `PORT — …` / `PRODUCTO — …` y su marcador de cierre.
 */
function localizarBloques(lineas) {
  const port = [];
  const producto = [];

  for (let i = 0; i < lineas.length; i += 1) {
    const mPort = lineas[i].match(RE_PORT);
    if (mPort && i > 0 && RE_APERTURA_COMENTARIO.test(lineas[i - 1])) {
      const apertura = i - 1;
      const cierre = buscarCierre(lineas, i + 1, RE_CIERRE_PORT);
      if (cierre !== -1) {
        port.push({
          nombre: mPort[1].trim(),
          apertura,
          cierre,
          lineas: cierre - apertura, // N (F-36): apertura → anterior al cierre
          source: leerSource(lineas, apertura, cierre),
        });
      }
      continue;
    }
    const mProducto = lineas[i].match(RE_PRODUCTO);
    if (mProducto && i > 0 && RE_APERTURA_COMENTARIO.test(lineas[i - 1])) {
      const apertura = i - 1;
      const cierre = buscarCierre(lineas, i + 1, RE_CIERRE_PRODUCTO);
      producto.push({
        nombre: mProducto[1].trim(),
        apertura,
        cierre: cierre === -1 ? lineas.length - 1 : cierre,
        sinCierre: cierre === -1,
      });
    }
  }

  return { port, producto };
}

function buscarCierre(lineas, desde, regex) {
  for (let i = desde; i < lineas.length; i += 1) {
    if (regex.test(lineas[i])) return i;
  }
  return -1;
}

function leerSource(lineas, apertura, cierre) {
  for (let i = apertura; i < cierre; i += 1) {
    const m = lineas[i].match(RE_SOURCE);
    if (m) return { hoja: m[1].trim(), declarado: m[2] ? Number(m[2]) : null, linea: i + 1 };
  }
  return null;
}

// ---------------------------------------------------------------------------
// Checks
// ---------------------------------------------------------------------------

function checkProducto(bloques, totalLineas) {
  const hallazgos = [];
  const { producto } = bloques;
  if (producto.length === 0) {
    hallazgos.push({ check: 'a', linea: null, mensaje: 'no hay bloque PRODUCTO' });
    return hallazgos;
  }
  if (producto.length > 1) {
    for (const p of producto.slice(1)) {
      hallazgos.push({
        check: 'a',
        linea: p.apertura + 1,
        mensaje: 'bloque PRODUCTO duplicado (debe ser único)',
      });
    }
  }
  const bloque = producto[0];
  const ultimoPort = bloques.port.reduce((max, p) => Math.max(max, p.cierre), -1);
  if (ultimoPort > bloque.apertura) {
    hallazgos.push({
      check: 'a',
      linea: bloque.apertura + 1,
      mensaje: 'PRODUCTO debe ir al final: hay bloques PORT después de su apertura',
    });
  }
  if (bloque.cierre < totalLineas - 1) {
    const fin = bloque.cierre + 1;
    const resto = Array.from(
      { length: totalLineas - fin },
      (_, k) => fin + k,
    ).filter((n) => n < totalLineas);
    if (resto.length > 0) {
      hallazgos.push({
        check: 'a',
        linea: bloque.cierre + 1,
        mensaje: `hay ${resto.length} línea(s) después del cierre de PRODUCTO`,
      });
    }
  }
  if (bloque.sinCierre) {
    hallazgos.push({ check: 'a', linea: null, mensaje: 'PRODUCTO sin marcador de cierre' });
  }
  return hallazgos;
}

function clasesDeSelector(preludio) {
  // Sin strings (atributos `[data-x="a.b"]`) para no leer puntos como clases.
  const sinStrings = preludio.replace(/(["'])(?:\\.|(?!\1).)*\1/g, '');
  const clases = new Set();
  const re = /\.(-?[_a-zA-Z][\w-]*)/g;
  let m = re.exec(sinStrings);
  while (m) {
    clases.add(m[1]);
    m = re.exec(sinStrings);
  }
  return clases;
}

function checkClases(bloques, lineasLimpias, srcDir) {
  const hallazgos = [];
  const bloque = bloques.producto[0];
  if (!bloque) return hallazgos;

  const { preludios } = parsearBloque(lineasLimpias, bloque.apertura, bloque.cierre);
  const corpus = leerCorpus(srcDir);
  const vistas = new Map(); // clase → primera línea del selector

  for (const p of preludios) {
    if (p.enKeyframes || p.preludio.startsWith('@')) continue;
    for (const clase of clasesDeSelector(p.preludio)) {
      if (!vistas.has(clase)) vistas.set(clase, p.linea);
      else vistas.set(clase, Math.min(vistas.get(clase), p.linea));
    }
  }

  for (const [clase, linea] of vistas) {
    if (estaEnAllowlist(clase)) continue;
    if (usaClaseLiteral(corpus, clase)) continue;
    hallazgos.push({
      check: 'b',
      linea,
      mensaje: `clase .${clase} sin referencia en ${srcDir}/`,
    });
  }
  return hallazgos;
}

function estaEnAllowlist(clase) {
  if (ALLOWLIST_EXACTA.has(clase)) return true;
  return ALLOWLIST_PREFIJOS.some(({ prefijo }) => clase.startsWith(prefijo));
}

function usaClaseLiteral(corpus, clase) {
  const escapada = clase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  // Frontera de token: evita que `.chip` matchee `chip--filled` o `chip-demo`.
  const re = new RegExp(`(?<![\\w-])${escapada}(?![\\w-])`);
  return re.test(corpus);
}

function leerCorpus(srcDir) {
  const partes = [];
  const recorrer = (dir) => {
    for (const entrada of readdirSync(dir, { withFileTypes: true })) {
      const path = join(dir, entrada.name);
      if (entrada.isDirectory()) {
        if (entrada.name === 'node_modules' || entrada.name === '.next') continue;
        recorrer(path);
      } else if (EXTENSIONES_CODIGO.has(extname(entrada.name))) {
        partes.push(readFileSync(path, 'utf8'));
      }
    }
  };
  recorrer(resolve(srcDir));
  return partes.join('\n');
}

function extname(name) {
  const i = name.lastIndexOf('.');
  return i === -1 ? '' : name.slice(i);
}

function checkMedia(bloques, lineasLimpias) {
  const hallazgos = [];
  const bloque = bloques.producto[0];
  if (!bloque) return hallazgos;

  const { preludios } = parsearBloque(lineasLimpias, bloque.apertura, bloque.cierre);
  for (const p of preludios) {
    if (!/^@media\b/i.test(p.preludio)) continue;
    const condiciones = p.preludio.slice(p.preludio.indexOf('@media') + 6);
    for (const cota of cotasDeAncho(condiciones)) {
      if (cota.tipo === 'max') {
        hallazgos.push({
          check: 'c',
          linea: p.linea,
          mensaje: `${p.preludio} — dirección no mobile-first (sólo min-width)`,
        });
      } else if (!ESCALA.has(cota.valor) && !EXCEPCIONES.has(cota.valor)) {
        hallazgos.push({
          check: 'c',
          linea: p.linea,
          mensaje: `${p.preludio} — breakpoint ${cota.valor} fuera de la escala 768/1024 (excepción 1280)`,
        });
      }
    }
  }
  return hallazgos;
}

/** Devuelve las cotas de ancho de una condición de `@media` como {tipo, valor}. */
function cotasDeAncho(condicion) {
  const cotas = [];
  // min-width: 768px / max-width: 1023px
  const reConPrefijo = /(min|max)-width\s*:\s*([\d.]+)px/g;
  let m = reConPrefijo.exec(condicion);
  while (m) {
    cotas.push({ tipo: m[1] === 'min' ? 'min' : 'max', valor: Number(m[2]) });
    m = reConPrefijo.exec(condicion);
  }
  // width >= 768px / width < 600px
  const reFeaturePrimero = /\bwidth\s*(<=|<|>=|>)\s*([\d.]+)px/g;
  m = reFeaturePrimero.exec(condicion);
  while (m) {
    cotas.push({
      tipo: m[1].startsWith('>') ? 'min' : 'max',
      valor: Number(m[2]),
    });
    m = reFeaturePrimero.exec(condicion);
  }
  // 768px <= width / 600px > width
  const reValorPrimero = /([\d.]+)px\s*(<=|<|>=|>)\s*width/g;
  m = reValorPrimero.exec(condicion);
  while (m) {
    cotas.push({
      tipo: m[2].startsWith('<') ? 'min' : 'max',
      valor: Number(m[1]),
    });
    m = reValorPrimero.exec(condicion);
  }
  return cotas;
}

function checkHex(bloques, lineasLimpias) {
  const hallazgos = [];
  const bloque = bloques.producto[0];
  if (!bloque) return hallazgos;

  const { declaraciones } = parsearBloque(lineasLimpias, bloque.apertura, bloque.cierre);
  const re = /#[0-9a-fA-F]{3,8}\b/gi;
  for (const d of declaraciones) {
    // Los strings se enmascaran con espacios del mismo largo para conservar
    // los índices (y los saltos de línea) sin leer `content: "#fff"` como color.
    const sinStrings = d.texto.replace(
      /(["'])(?:\\.|(?!\1).)*\1/g,
      (texto) => texto.replace(/[^\n]/g, ' '),
    );
    re.lastIndex = 0;
    let m = re.exec(sinStrings);
    while (m) {
      const hex = m[0];
      if ([3, 4, 6, 8].includes(hex.length - 1)) {
        hallazgos.push({
          check: 'd',
          linea: d.linea + contarSaltos(sinStrings.slice(0, m.index)),
          mensaje: `color crudo ${hex} en PRODUCTO (usar token var(--…))`,
        });
      }
      m = re.exec(sinStrings);
    }
  }
  return hallazgos;
}

function contarSaltos(texto) {
  let saltos = 0;
  for (const ch of texto) if (ch === '\n') saltos += 1;
  return saltos;
}

function checkSource(bloques) {
  const hallazgos = [];
  for (const p of bloques.port) {
    if (!p.source) continue; // `herencia` no declara SOURCE (no es arte de una hoja)
    if (p.source.declarado === null) {
      hallazgos.push({
        check: 'e',
        linea: p.source.linea,
        mensaje: `SOURCE de ${p.source.hoja} sin N declarado (real: ${p.lineas})`,
      });
    } else if (p.source.declarado !== p.lineas) {
      hallazgos.push({
        check: 'e',
        linea: p.source.linea,
        mensaje: `SOURCE de ${p.source.hoja} declara ${p.source.declarado}, real ${p.lineas}`,
      });
    }
  }
  return hallazgos;
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

function main() {
  const opts = parseArgs(process.argv.slice(2));
  const filePath = resolve(opts.file);
  const lineas = leerLineas(filePath);
  const limpias = quitarComentarios(lineas);
  const bloques = localizarBloques(lineas);

  const hallazgos = [
    ...checkProducto(bloques, lineas.length),
    ...checkClases(bloques, limpias, opts.src),
    ...checkMedia(bloques, limpias),
    ...checkHex(bloques, limpias),
    ...checkSource(bloques),
  ];

  const porCheck = { a: [], b: [], c: [], d: [], e: [] };
  for (const h of hallazgos) porCheck[h.check].push(h);

  const titulos = {
    a: 'PRODUCTO presente y único (al final)',
    b: 'clases de PRODUCTO sin uso en src/',
    c: 'breakpoints de PRODUCTO fuera de escala',
    d: '#hex crudo en PRODUCTO',
    e: 'SOURCE con N declarado ≠ N real',
  };

  const out = [];
  out.push(
    `[css-guardrail] ${relative(process.cwd(), filePath) || filePath} · ${lineas.length} líneas · modo ${opts.mode}`,
  );
  out.push(
    `[css-guardrail] bloques: ${bloques.port.length} PORT + ${bloques.producto.length} PRODUCTO`,
  );
  for (const check of ['a', 'b', 'c', 'd', 'e']) {
    const items = porCheck[check];
    out.push(`  (${check}) ${titulos[check]}: ${items.length}`);
    for (const h of items) {
      const donde = h.linea ? `l. ${h.linea}` : '—';
      out.push(`      - [${donde}] ${h.mensaje}`);
    }
  }
  out.push(
    `[css-guardrail] ${hallazgos.length} hallazgo(s)${opts.mode === 'warn' ? ' (warn: no bloquea)' : ' (error)'}`,
  );

  process.stdout.write(`${out.join('\n')}\n`);
  process.exit(opts.mode === 'error' && hallazgos.length > 0 ? 1 : 0);
}

main();
