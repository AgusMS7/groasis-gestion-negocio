# Guía de Trabajo con Git y Agentes de IA

Este documento describe la metodología de trabajo recomendada para el proyecto **Groasis**, adaptada al uso colaborativo de desarrolladores humanos y agentes de IA (como OpenCode, Planner, Architect, Developer, Frontend, etc.). El objetivo es mantener un flujo de trabajo claro, reproducible y de alta calidad, aprovechando la automatización donde sea posible y reservando la intervención humana para decisiones que requieran juicio.

---

## 🎯 Principios Rectores

1. **Un solo flujo de verdad**: `main` (o `master`) es la rama estable que siempre refleja la última versión lista para producción.
2. **Trabajo en ramas aisladas**: Cada tarea, funcionalidad, corrección o experimento se desarrolla en su propia rama temporal.
3. **Commits significativos**: Los commits siguen la convención de [Conventional Commits](https://www.conventionalcommits.org/) para generar changelogs automáticos y facilitar la revisión.
4. **Revisión obligatoria**: Todo cambio que ingrese a `main` debe pasar por un Pull Request (PR) aprobado por al menos un revisor (humano o agente designado).
5. **Automatización primero**: Las pruebas, linting, builds y demás chequeos deben ejecutarse en CI antes de permitir el merge.
6. **Documentación viva**: Cada cambio significativo debe reflejarse en la documentación correspondiente (`docs/`, `README.md`, etc.).
7. **Los agentes son miembros del equipo**: Los agentes pueden crear ramas, hacer commits, abrir PRs y participar en revisiones, pero siguen las mismas reglas que los humanos.

---

## 📋 Gestión de Tareas (Issues)

- **Crear un Issue** para cada unidad de trabajo (funcionalidad, bug, mejora, investigación, tarea de documentación, etc.).
- Usar plantillas de Issue cuando existan (por ejemplo: `Bug Report`, `Feature Request`, `Technical Spike`).
- El Issue debe contener:
  - Un título claro y conciso.
  - Una descripción que explique el **porqué** y el **qué** (no el cómo, salvo que sea necesario para acotar alcance).
  - Criterios de aceptación (lista de condiciones que deben cumplirse para considerar el Issue resuelto).
  - Etiquetas apropiadas (`type:feature`, `type:bug`, `area:frontend`, `area:backend`, `priority:high`, etc.).
  - Si corresponde, vincular al Issue con un Epic o un objetivo del roadmap (`roadmap:phase-1`).

> **Nota:** Los agentes pueden crear Issues automáticamente cuando detecten una necesidad (por ejemplo, al encontrar una inconsistencia en el código). Sin embargo, un humano debe validar y priorizar el Issue antes de que se programe su desarrollo.

---

## 🌳 Estrategia de Ramas

Se sigue una variante de **GitHub Flow** adaptada para trabajo con agentes.

| Rama          | Propósito                                                                                                                               |
|---------------|-----------------------------------------------------------------------------------------------------------------------------------------|
| `main`        | Rama de producción. Siempre estable, pasa todas las pruebas y está lista para desplegar.                                                |
| `develop` *(opcional)* | Rama de integración donde se prueban características listas para testing. Si se usa, los merges a `main` se hacen vía release tags.   |
| `feature/<issue-id>-<descripción-en-español>` | Nueva funcionalidad o mejora. Ej: `feature/42-buscar-clientes`.                                                                      |
| `bugfix/<issue-id>-<descripción-en-español>` | Corrección de error. Ej: `bugfix/108-corregir-zona-horaria-calendario`.                                                                        |
| `refactor/<issue-id>-<descripción-en-español>` | Refactorización que no cambia comportamiento. Ej: `refactor/55-simplificar-queries-prisma`.                                              |
| `docs/<issue-id>-<descripción-en-español>` | Cambios exclusivamente de documentación. Ej: `docs/30-actualizar-referencia-api`.                                                           |
| `chore/<issue-id>-<descripción-en-español>` | Tareas de mantenimiento, actualización de dependencias, configuración de CI, etc. Ej: `chore/12-actualizar-nextjs`.                    |
| `experiment/<issue-id>-<descripción-en-español>` | Trabajo exploratorio que puede o no llevarse a `main`. Se elimina tras concluirse.                                                    |

- **Nombre de rama**: debe comenzar con el tipo (en inglés), seguido del número de Issue (si existe) y una descripción corta en español en kebab-case, sin espacios.
- Las ramas se crean siempre desde `main` (o `develop` si se usa) y se hacen push al remoto tan pronto como se tenga el primer commit (incluso si es vacío) para facilitar la asignación de tareas a agentes.
- Los agentes pueden crear ramas automáticamente al ser asignados a un Issue.

---

## 📝 Convenciones de Commits

Utilizamos **Conventional Commits**. Cada mensaje de commit debe tener el siguiente formato:

```
<type>(<scope>): <descripción en español>

[ cuerpo opcional en español ]

[ footer opcional ]
```

- **type**: Tipo de cambio (se mantiene en inglés por convención técnica):
  - `feat`: Nueva funcionalidad para el usuario.
  - `fix`: Corrección de bug.
  - `docs`: Cambios únicamente en documentación.
  - `style`: Cambios de formato, lint, espacios, etc. (no afectan lógica).
  - `refactor`: Refactorización que no corrige bug ni agrega funcionalidad.
  - `perf`: Mejora de rendimiento.
  - `test`: Adición o corrección de pruebas.
  - `build`: Cambios que afectan al sistema de construcción o dependencias.
  - `ci`: Cambios en archivos de CI/CD.
  - `chore`: Tareas de mantenimiento.
- **scope** (opcional): Área del código afectada en inglés técnico (ej: `api`, `ui`, `prisma`, `auth`).
- **descripción corta**: En español, máximo 72 caracteres. Ejemplo: "agregar login con Google"
- **cuerpo**: En español, explicación detallada del *por qué* y del *qué* se cambió (opcional, pero recomendado para commits no triviales).
- **footer**: Puede incluir referencias a Issues (`Closes #42`) o notas de rompimiento (`BREAKING CHANGE: ...`).

Ejemplo:

```
feat(auth): agregar login con Google

- Implementa el flujo de autorización con Google mediante NextAuth.
- Añade variables de entorno AUTH_SECRET, AUTH_GOOGLE_ID y AUTH_GOOGLE_SECRET.
- Actualiza la página de login para mostrar el botón de Google.

Closes #57
```

Los agentes deben seguir esta convención al generar commits. En caso de duda, pueden usar `fix` o `feat` y dejar el cuerpo vacío; un humano puede enmendar posteriormente mediante `git commit --amend` si es necesario.

---

## 🔁 Proceso de Pull Request

1. **Crear la rama** desde `main` (o `develop`).
2. **Desarrollar** el cambio, haciendo commits frecuentes y significativos.
3. **Push** la rama al remoto.
4. **Abrir un Pull Request** dirigido a `main` (o `develop` si se usa).
5. El PR debe contener:
   - Título que siga la misma convención que los commits (tipo(scope): descripción en español).
   - Descripción que incluya:
     - Resumen del cambio en español.
     - Referencia al Issue relacionado (`Closes #XX` o `Related to #XX`).
     - Lista de cambios realizados (puede generarse automáticamente con git diff).
     - Instrucciones de prueba (si no son obvias).
     - Capturas de pantalla o gif si afecta la UI.
   - Checklist de tareas (opcional pero útil).
6. **Revisión requerida**:
   - Al menos **un aprobador** (humano o agente de confianza, como Architect o Planner) debe revisar el código.
   - La revisión debe verificar:
     - Cumplimiento de convenciones (commits, estilo, tipos).
     - Ausencia de errores obvios.
     - Cobertura de pruebas (si aplica).
     - Impacto en documentación.
     - Que no se introduzcan dependencias innecesarias.
   - Los agentes pueden participar como revisores automatizados (ejecutando linters, pruebas, revisando estilo) pero la aprobación final debe ser humana para cambios que afecten arquitectura o lógica de negocio críticos.
7. **CI obligatorio**: El PR no podrá fusionarse hasta que todas las verificaciones de CI pasen (tests, lint, build, type-check, security scan si existe).
8. **Merge**:
   - Se prefiere **Squash and merge** para mantener un historial lineal en `main`.
   - El mensaje del merge será el título del PR (que ya sigue la convención de commit).
   - Después del merge, la rama se elimina automáticamente (configuración de GitHub).
9. **Despliegue** (si aplica): Tras el merge a `main`, el pipeline de CD despliega automáticamente a staging o producción según la configuración.

---

## 🤖 Directrices de Uso de Agentes

### Roles de los agentes (según el agente asignado)

| Agente   | Responsabilidades típicas                                                                 |
|----------|-------------------------------------------------------------------------------------------|
| **Planner** | Define qué se debe hacer, desglosa Issues, establece prioridades, crea roadmap.          |
| **Architect** | Decide cómo se debe construir técnicamente: estructura, componentes, contratos, APIs, decisiones de diseño. |
| **Developer** | Implementa lógica de backend, servicios, integraciones, APIs, validaciones, manejo de errores. |
| **Frontend** | Construye interfaces, componentes de UI, experiencia de usuario, integración con APIs.   |
| **Fast Developer** | Encargado de tareas pequeñas, rápidas y de bajo riesgo (ej: cambios de texto, ajustes de estilo). |
| **Reviewer** | Evalúa código, verifica cumplimiento de convenciones, sugiere mejoras.                  |

### Flujo típico de un agente

1. **Asignación**: Un Issue se asigna a un agente (o a un equipo de agentes) basado en su rol y carga de trabajo.
2. **Preparación**: El agente lee el Issue, revisa la documentación relacionada (`docs/`, `architecture.md`, `design.md`) y comprende los requisitos.
3. **Rama**: Crea una rama siguiendo la convención (`feature/XX-descripción-en-español`).
4. **Desarrollo**: Escribe código, ejecuta pruebas locales (`npm test`, `npm run lint`, etc.) y hace commits frecuentes siguiendo Conventional Commits (type en inglés, descripción en español).
5. **Push y PR**: Sube la rama y abre un PR con la plantilla adecuada.
6. **Revisión**: Participa en la revisión (responde a comentarios, ajusta código) hasta obtener la aprobación.
7. **Cierre**: Tras el merge, elimina la rama local y marca el Issue como completado.

### Límites de los agentes

- No pueden decidir cambios de **arquitectura mayor** sin consulta previa con el Architect (humano o agente senior).
- No deben introducir **dependencias nuevas** sin justificación y revisión.
- No deben romper **APIs públicas** o **contratos** establecidos sin un plan de migración y aprobación explícita.
- Los cambios que afecten la **experiencia del usuario final** deben ser revisados por un agente Frontend o un humano con sentido de producto.

### Buenas prácticas para agentes

- Siempre ejecutar `npm run lint` y `npm test` antes de hacer push.
- Si el agente no sabe cómo proceder, debe **preguntar** (abrir un comentario en el Issue o crear un nuevo Issue de tipo `question`).
- Documentar decisiones no obvias en el cuerpo del commit o en un comentario del PR.
- No sobrecargar los commits: cada commit debe representar un cambio lógico único.

---

## ✅ Definición de Hecho (Definition of Done)

Una tarea (Issue) se considera **completa** cuando se cumplen todos los siguientes criterios:

- [ ] El código está en una rama que ha sido fusionada a `main` mediante PR aprobado.
- [ ] Todos los tests pasan (unitarios, de integración, E2E si existen).
- [ ] El linting no muestra errores.
- [ ] La tipificación de TypeScript está limpia (`npm run type-check` sin errores).
- [ ] Se ha actualizado la documentación relevante (`docs/`, `README.md`, comentarios en código si aplica).
- [ ] Se han añadido o actualizado pruebas unitarias/integración para cubrir el nuevo código o la corrección.
- [ ] Se ha considerado el impacto en performance y se han realizado pruebas básicas si corresponde.
- [ ] Se ha actualizado el changelog (si se utiliza una herramienta automática basada en convenciones de commits, esto ocurre al hacer el squash merge).
- [ ] El Issue tiene sus criterios de aceptación cumplidos.
- [ ] Se ha notificado al stakeholder pertinente (si aplica) mediante comentario en el Issue o medio acordado.

---

## 📦 Gestión de Versiones y Lanzamientos

- Se utiliza **Versioning Semántico** (SemVer) para versiones públicas: `MAJOR.MINOR.PATCH`.
- Los cambios que incluyan **BREAKING CHANGE** en el footer de los commits incrementan `MAJOR`.
- Los cambios que agreguen funcionalidad backward-compatible incrementan `MINOR`.
- Los cambios que solo incluyan fixes o documentación incrementan `PATCH`.
- Los tags de versión se crean desde `main` después de que se haya acumulado un conjunto de cambios listo para release.
- Opcional: usar GitHub Releases para generar notas de liberación automáticamente a partir de los commits convencionales.

---

## 📚 Buenas prácticas adicionales

- **Mantener `main` siempre desplegable**: evitar trabajar directamente en `main`.
- **Hacer `pull --rebase`** antes de iniciar una nueva tarea para mantener la rama actualizada.
- **Usar `git fetch --prune`** regularmente para eliminar ramas locales obsoletas.
- **Evitar commits masivos**: si un cambio es muy grande, dividirlo en múltiples PRs lógicos.
- **Comentarios en código**: escribir comentarios que expliquen el *por qué*, no el *qué* (el código ya dice qué hace).
- **No dejar código comentado** en el repositorio; eliminarlo o moverlo a una rama experimental si se quiere preservar.
- **Security**: nunca commit secrets, tokens o claves reales; usar variables de entorno y archivos `.example`.

---

## 📖 Conclusión

Esta metodología busca combinar lo mejor del desarrollo profesional basado en Git y GitHub con la eficiencia y consistencia que pueden aportar los agentes de IA. Al adherirnos a estas pautas, garantizamos:

- Un historial limpio y comprensible.
- Integración continua confiable.
- Calidad de código alta mediante revisión y pruebas automatizadas.
- Transparencia en el progreso, accesible tanto para humanos como para agentes.
- Una base sólida para escalar el proyecto a medida que crece en funcionalidad y equipo.

¡A codificar y a crear valor con Groasis! 🚀