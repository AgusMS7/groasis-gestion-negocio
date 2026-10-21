# Design System — Groasis (puntero)

> **La identidad visual vigente vive en el paquete
> `design-system/groasis/` (raíz del workspace)** (canónico para agentes y OpenDesign):
>
> | Necesitás | Leé |
> | --- | --- |
> | Intención, roles, tipografías, botones, componentes, contrastes, anti-patrones | `design-system/groasis/DESIGN.md` |
> | Valores (variables CSS, clases de texto y botones) | `design-system/groasis/tokens.css` |
> | Orden de lectura, Do/Avoid, reglas para agentes de diseño | `design-system/groasis/USAGE.md` |
>
> Este archivo queda como puntero para no romper el conjunto cerrado de documentos
> (lista canónica en `Groasis/AGENTS.md`, sección Documentación)
> (el contenido anterior, idéntico en valores, se migró 1:1 al paquete el 2026-09-21;
> el historial completo está en git).
>
> - Identidad: Salvia `#4E6347` (marca) + Ámbar `#B45F05` (una acción por vista; el
>   ámbar que lleva texto es siempre el 700 con texto blanco).
>   El sistema anterior Forest + Terracota sigue **obsoleto**.
> - La **geometría** (radios, elevación, líneas, capas de estado) sale de la
>   referencia (Minimal UI Kit / Material UI 5 — el mismo sistema que porta
>   `showcase-port`); la **identidad** (color, tipografía, palabras) es de
>   Groasis. Regla: `design-system/groasis/DESIGN.md` §0.
> - Composición y flujos (UX): `screens.md`. Procedimiento: Skills `groasis-design` /
>   `groasis-assets`. Cambios de marca confirmados: se editan en el paquete (con
>   confirmación del usuario) y se re-importan a OpenDesign.
