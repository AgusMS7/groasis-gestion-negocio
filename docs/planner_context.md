# Contexto estratégico del Planner

Este documento contiene el contexto estratégico que el Planner necesita para continuar el proyecto entre sesiones. **No repite decisiones confirmadas** (esas están en `docs/decisions.md`), **no repite requisitos** (`docs/requirements.md`), **no repite la visión** (`docs/vision.md`) y **no repite el estado** (`docs/progress.md`).

Su función es preservar el razonamiento, las hipótesis abiertas y las preguntas que el Planner necesita para seguir pensando.

---

## Líneas de razonamiento vigentes

- Stack confirmado: Next.js 16 (App Router) + TypeScript + PostgreSQL (Neon) + Prisma 7 (estable) + NextAuth.js v5 (Google, Facebook, Email con password + JWT + roles por tenant) + Tailwind v4 + system design de Stitch propio (sin shadcn; `@base-ui/react` opcional para primitives accesibles, iconos Material Symbols) + TanStack Query + Pusher/Ably (real-time, Fase 4) + Vercel. Monolito modular, multitenancy desde día 1, RLS + Proxy, API-first con SSR híbrido.
- Alternativa descartada: Spring Boot + React separado — multiplica infraestructura (dos repos, dos despliegues, dos lenguajes), duplica el esfuerzo de un solo dev y no alinea con el perfil de portfolio fullstack moderno.
- Decisión de multitenancy en BD confirmada: RLS de PostgreSQL + middleware Next.js (no solo columna `tenantId` en queries). Defensa en profundidad: aislamiento garantizado a nivel de BD aunque el código de la aplicación falle.
- La arquitectura es monolito modular con multitenancy desde el día 1, RLS en PostgreSQL + Middleware de Next.js. Confirmado en `docs/decisions.md`.
- La agenda es el núcleo operativo: toda automatización depende de que la disponibilidad se calcule correctamente. Disponibilidad ≠ "horario vacío" sino "¿este horario puede utilizarse para este servicio?".
- Los canales pueden cambiar pero la operación es una sola. Toda entrada converge en la misma gestión de reservas.
- La IA es evolución futura, no producto inicial. No construir IA como fin en sí mismo.
- La identidad del cliente debe ser mínima y persistente al principio. No construir CRM ni perfiles complejos desde el inicio.
- "Automatizar lo normal y hacer visible lo extraordinario" es el principio rector de cada decisión de producto.
- **Diseño del portal cliente:** La pantalla principal se estructura en 4 bloques invisibles (filtros, mapa, mejor opción, resultados). Sistema de colores de disponibilidad (verde/amarillo/gris). Comunicación visual con iconos ✓/✗ para servicios. Popup de reserva sin navegación. Filtros de rango para día y horario. Ver `docs/design.md`.
- **Servicios dinámicos:** Cada barbería configura sus servicios con precios y duraciones variables. El sistema calcula disponibilidad según la combinación de servicios seleccionados por el cliente.
- **Identidad de marca:** ✅ DECIDIDO (versión definitiva = Stitch). Sistema "Ateliers de Autor & Cuidado Botánico", variante tipográfica Neo-Swiss Atelier. Fonts: Syne + Newsreader (itálica) + Space Mono + Plus Jakarta Sans. Iconos: Material Symbols Outlined. Esquinas rectas (cero `rounded-full`), sin bordes (profundidad por sombra), tokens en CSS variables (`:root` dark / `html.light`). Paleta y tokens completos en `docs/design.md`. La identidad anterior (Rubik/Fira/Telex, Lucide, paleta teal/menta) queda **descartada**.
- **Diseño de schema con DBML:** El usuario quiere usar DBML (Database Markup Language) y dbdiagram.io para diseñar el schema de la base de datos visualmente. Esto permite colaborar y ver el diagrama ER en tiempo real. El schema se traducirá a Prisma después de la validación visual. Ver `docs/schema.dbml`.

## Decisiones todavía no confirmadas

Las decisiones pendientes están listadas en `docs/decisions.md`. Aquí se registra el razonamiento estratégico que las rodea, no la lista en sí.

- **shadcn/ui (style + base color):** ~~✅ DECIDIDO. Estilo Nova (base-nova), color base neutral.~~ **SUPERSEDIDO (2026-09-04).** Groasis NO usa shadcn/ui como base; la identidad definitiva es el system design de Stitch ("Ateliers de Autor & Cuidado Botánico") implementado con componentes propios sobre tokens CSS en `globals.css` (ver `docs/decisions.md` y `docs/design.md`).
- **Proveedores de autenticación:** ✅ DECIDIDO. Google + Facebook + Email (**con `password_hash` + sesión persistente**; Magic Link descartado para login — el email transaccional solo se usa para recuperación de contraseña). Instagram no ofrece OAuth (limitación de Meta). El nombre y apellido se auto-completan desde Google/Facebook.
- **Datos mínimos del usuario:** ✅ DECIDIDO (actualizado 2026-09-02). Nombre, apellido, edad y género son **obligatorios** (los 4 se obtienen siempre: por Google/Facebook, ingreso del usuario, o preguntando por WhatsApp). En el diseño de schema (`schema.dbml`) estos 4 campos son `not null`. La edad es un `integer` (no fecha de nacimiento) y el género un enum (`male`/`female`/`non_binary`/`undefined`). *(Antes estaba anotado que edad/género eran opcionales; la decisión nueva es que los 4 son obligatorios — ver `decisions.md`.)*
- **Identidad de marca:** ✅ DECIDIDO (versión definitiva = Stitch). Sistema "Ateliers de Autor & Cuidado Botánico", variante Neo-Swiss Atelier. Fonts: Syne + Newsreader + Space Mono + Plus Jakarta Sans. Iconos: Material Symbols Outlined. Esquinas rectas, sin bordes, tokens CSS variables. Ver `docs/design.md`. La identidad anterior queda descartada.
- **Real-time (Pusher vs Ably):** ambos son viables. El SDK y el precio serán el factor discriminante. No presionar la elección antes de la Fase 4.
- **WhatsApp Cloud API vs Twilio:** la visión prioriza WhatsApp como canal. La API directa de Meta es más alineada con "no depender de intermediarios", pero requiere evaluar limitaciones de formato y costos.
- **Identidad cross-channel del cliente:** el matching por número de teléfono es la hipótesis más ligera. Se debe mantener simple. No construir un sistema de matching complejo.
- **Email para confirmaciones:** proveedor ligero (Resend o similar). No es decisión bloqueante para la Fase 3.
- **Esquema de servicios y precios:** hay un **catálogo global de servicios** (sin `tenant_id`) y una **config por-tenant** (precio, duración, activo). El precio/duración no debe interferir con la disponibilidad. Separar la luz del precio de la lógica de espacios utilizables.
- **Ratings externos:** aprovechar información existente (mapas) sin construir sistema propio. No es prioridad antes de Fase 6.
- **Librería de mapas:** para el portal cliente se necesita integrar un mapa. Opciones: Mapbox, Leaflet, Google Maps. Evaluar según costo, facilidad de uso y rendimiento.
- **Roles y niveles (decidido 2026-09-02):** 4 roles / 5 niveles. Developer (plataforma, global), Admin (por tenant), Employee/Professional (por tenant, observador), Client (registrado), Usuario no registrado (visitante → reserva por WhatsApp). Developer es rol de plataforma, NO por-tenant. Detalle en `docs/decisions.md`.
- **Perfil del usuario no registrado:** al reservar por WhatsApp (o interactuar sin cuenta), se puede generar un perfil estático asociado a su número de WhatsApp, para que la barbería lo conozca como si se hubiera registrado. Hipótesis a validar en fases posteriores (3-5). Relacionado con identidad cross-channel.
- **Validación de dirección real:** autocompletado con API de Google Maps en el frontend; la BD solo valida estructura (no "realidad").

## Hipótesis abiertas

- El cliente que reserva sin login puede identificarse cross-channel por un dato mínimo (teléfono o nombre + contacto). Aún no validado.
- El procesamiento de mensajes de WhatsApp en Fase 5 puede ser suficiente con matching de patrones simples, sin necesidad de IA.
- El motor de disponibilidad puede implementarse con reglas modulares desde el inicio y crecer en complejidad sin reescribirse.
- El mercado de barberías/servicios de estética validará el producto con un MVP que incluya agenda, reservas y WhatsApp.
- El agente de diseño definió la identidad visual (paleta, tipografía, dark mode) en `docs/design.md`. Pendiente: radius, shadows y shadcn style/color para la implementación.
- La agenda semana/día es la pantalla más crítica para el profesional — su UX debe reflejar el flujo "llega → consulta agenda → atiende → se va".
- El portal cliente sin login debe ser radicalmente simple: necesidad → buscar → filtrar → elegir → reservar.
- El diseño de 4 bloques invisibles para la pantalla principal del cliente ha sido validado. Ver `docs/design.md`.

## Preferencias del usuario

- **Preguntar antes de ejecutar comandos:** El usuario prefiere que le expliquemos qué vamos a hacer antes de ejecutar comandos. No asumir que podemos ejecutar directamente. Explicar el qué, el por qué y las alternativas antes de proceder.
- **Planificar, no implementar:** El usuario prefiere que el Planner documente decisiones y planifique, pero NO edite archivos de código ni ejecute comandos de implementación (contract.prisma, base de datos, etc.). La implementación corresponde a otras fases del equipo.
- **Delegar al Architect:** Las decisiones técnicas de cómo implementar se delegan al Architect. El Planner define QUÉ se hace, el Architect define CÓMO se hace técnicamente.

### Cómo el usuario toma decisiones (lecciones de la conversación, 2026-09-03)

- **Separa "lo que dice la investigación" de "lo mejor para este proyecto".** El usuario valora presentar primero lo que dicen las fuentes/recomendaciones estándar y después decidir explícitamente qué aplicar al caso concreto de Groasis. No toma la recomendación genérica como verdad absoluta; la pondera contra las necesidades reales del proyecto.
- **Pondera simplicidad vs complejidad.** Ante una decisión, quiere ver las opciones y su trade-off de complejidad, y elegir la que sea suficiente sin sobre-ingeniería. Si una parte del sistema puede ser más simple sin sacrificar lo esencial, prefiere lo simple.
- **Aclara la justificación para que un reviewer no la "corrija".** Cuando se toma una decisión que rompe una regla estándar (por ejemplo, la denormalización intencional de `tenant_id` por RLS, que técnicamente viola 3FN), quiere que el motivo quede explícito en el código/documento (ej: `// NOTA PARA EL REVIEWER — ...`) para que nadie la revierta argumentando la regla "correcta".
- **Valora la investigación con múltiples fuentes antes de decidir.** Antes de cerrar una decisión técnica importante, aprecia que se investigue en varias fuentes (Neon, Vercel, Supabase, guías oficiales) y se compare, en lugar de elegir por intuición o moda.
- **Busca decisiones fundamentadas, no por moda.** No quiere elegir una tecnología/patrón simplemente porque sea popular. Quiere que la decisión se justifique respecto de las necesidades del proyecto y de la visión.

> **Consecuencia para el equipo:** al proponer cualquier decisión técnica o de producto, presentar (1) lo que dice la investigación/recomendación, (2) qué propongo para Groasis y por qué (con su trade-off de complejidad), y (3) dejar la justificación escrita para que un reviewer no la revierta.

## Criterios de evaluación para futuras decisiones

Antes de tomar cualquier decisión nueva, el Planner debería evaluar:

1. ¿Esto hace que Groasis sea mejor gestionando y automatizando la relación entre el negocio y sus clientes, o estamos construyendo otra cosa?
2. ¿A quién ayuda? ¿Al cliente? ¿Al profesional? ¿A ambos?
3. ¿Qué problema resuelve? ¿Existe una necesidad concreta detrás?
4. ¿Reduce trabajo? ¿Reduce fricción?
5. ¿Fortalece la automatización? ¿Ayuda a que Groasis encargue una tarea que hoy requiere intervención humana?
6. ¿Mantiene el núcleo? ¿Sigue siendo parte de la misma visión?
7. ¿Agrega complejidad innecesaria?

---

## Flujo de trabajo Git (workflow)

### Convenciones de ramas

| Tipo | Nombre | Ejemplo |
|------|--------|---------|
| Feature | `feature/<issue-id>-<descripción>` | `feature/1-configurar-nextauth` |
| Bugfix | `bugfix/<issue-id>-<descripción>` | `bugfix/42-corregir-zona-horaria` |
| Refactor | `refactor/<issue-id>-<descripción>` | `refactor/55-simplificar-queries` |
| Docs | `docs/<issue-id>-<descripción>` | `docs/30-actualizar-api-docs` |
| Chore | `chore/<issue-id>-<descripción>` | `chore/12-actualizar-nextjs` |

**Sin issue:** Si no hay issue creado, usar ID genérico: `feature/configurar-nextauth`.

### Convenciones de commits

Formato: `<type>(<scope>): <descripción en español>`

| Type | Cuándo usar |
|------|-------------|
| `feat` | Nueva funcionalidad |
| `fix` | Corrección de bug |
| `docs` | Solo documentación |
| `style` | Formato, lint, espacios |
| `refactor` | Refactorización sin cambio de comportamiento |
| `test` | Agregar/corregir tests |
| `build` | Cambios en build o dependencias |
| `ci` | Cambios en CI/CD |
| `chore` | Mantenimiento |

**Scope:** `auth`, `prisma`, `ui`, `api`, `middleware`, `db`, `config`

**Ejemplo:**
```
feat(auth): agregar login con Google
feat(prisma): agregar modelos Tenant y User
fix(ui): corregir alineación del botón en móvil
```

### Proceso de Pull Request

1. Crear rama desde `main`
2. Desarrollar con commits frecuentes
3. Push al remoto
4. Abrir PR → `main`
5. Título del PR = mismo formato que commit
6. Revisión obligatoria antes de merge
7. Squash and merge para mantener historial lineal
8. Eliminar rama después del merge

### Antes de cada commit

```bash
npm run lint      # Verificar linting
npm run type-check # Verificar tipos
npm test          # Ejecutar tests (si existen)
```

### Definition of Done

- [ ] Código en rama fusionada a `main` mediante PR aprobado
- [ ] Tests pasan
- [ ] Linting sin errores
- [ ] TypeScript types limpios
- [ ] Documentación actualizada
- [ ] Criterios de aceptación cumplidos

---

## Preguntas abiertas que requieren investigación

- ¿Cómo vincular al mismo cliente cuando interactúa desde WhatsApp y desde la webapp sin crear un perfil complejo?
- ¿Qué formato de mensaje de WhatsApp permite mejor experiencia para reservas y consultas de disponibilidad?
- ¿Cómo integrar valoraciones de plataformas de mapas sin construir un sistema de reseñas propio ni depender de una API compleja?
- ¿Cuál es el impacto real de las limitaciones de conexión del free tier de Neon cuando el volumen de tenants crezca?
- ¿Cómo estructurar CSS variables para permitir theming por tenant futuro (brand colors por barbería) sin romper el diseño base?
- ¿Qué librería de mapas es la más adecuada para el portal cliente (Mapbox, Leaflet, Google Maps)? Evaluar costo, facilidad de uso, rendimiento y tier gratuito.
- ¿Cómo implementar los sliders de rango de día y horario de forma responsive y táctil en móvil?
- ¿Cómo manejar la carga de disponibilidad en tiempo real cuando el usuario ajusta los sliders sin generar demasiadas peticiones al servidor?

---

## Riesgos estratégicos a monitorear

- El motor de disponibilidad es el corazón del producto. Si es incorrecto, la confianza en la agenda se pierde. Requiere pruebas rigurosas desde la Fase 2.
- La identidad cross-channel del cliente es un problema difícil que puede requerir más investigación de la anticipada.
- La dependencia de proveedores externos (Neon, Vercel, Pusher/Ably) en free tier puede generar costos inesperados al crecer. Monitorear límites.
- El monolito modular funciona mientras sea 1 dev. Si el equipo crece, la disciplina de límites de módulos será crítica.
- Ejecutar `shadcn init` con defaults genéricos obligaría a rehacer componentes o editar a mano `globals.css` y `tailwind.config.ts` después. Mitigación: esperar decisión del agente de diseño.
- El setup de NextAuth v5 + Prisma + RLS + Middleware tenant en Fase 0 tiene complejidad técnica concentrada. Si falla, bloquea todo. Mitigación: validar aislamiento RLS manualmente antes de avanzar a Fase 1.
- **Diseño responsive:** El layout de 4 bloques debe funcionar en desktop, tablet y móvil sin scroll horizontal. El reto principal es reorganizar los bloques sin perder funcionalidad ni legibilidad. Mitigación: diseñar mobile-first y escalar a desktop.
- **Rendimiento del mapa:** La integración de un mapa con pins en tiempo real puede ser pesada. Si el usuario ajusta los sliders frecuentemente, se deben evitar peticiones excesivas al servidor. Mitigación: debounce en los sliders y caché de disponibilidad.
- **Complejidad del popup de reserva:** El popup maneja servicios, día, horario, barbero y resumen. Si se complica demasiado, puede generar fricción. Mitigación: mantener el popup simple y claro, con solo los campos estrictamente necesarios.

---

## Estado actual de ejecución (verificación 2026-09-03, post-consolidación)

| Item | Estado |
|------|--------|
| `create-next-app` + shadcn + Neon + Prisma 7 | ✅ Hecho |
| Auth.js v5 (Google + Facebook + Email credentials) | ✅ Hecho |
| Tenant resolution + RLS (13 tablas, `app_user`, `withTenant`) | ✅ Hecho |
| `proxy.ts` (Next.js 16: auth + tenant slug) | ✅ Hecho |
| Schema Prisma traducido desde `docs/schema.dbml` (dominio completo) | ✅ Hecho + migración aplicada |
| **Workflow CI/CD** (`.github/workflows/ci.yml`, decisión **A1+B2** — branch preview de Neon en PRs, solo calidad de código en push a main) | ✅ Listo y verificado: push a main verde (2026-09-04); camino A1 de PRs validado contra el Neon real (branch preview + migraciones + RLS check + limpieza). Actions en v5 (sin warning Node 20) |
| Tests Vitest (45 tests pasando) | ✅ Hecho |
| Capa de datos de referencia (`docs/data-layer.md` + `src/lib/domain.ts`) | ✅ Hecho |
| `globals.css` con paleta | ✅ Hecho (tokens de Stitch implementados, 2026-09-04) |
| Variables de entorno y setup documentados | ✅ Hecho (`docs/setup.md`, 2026-09-04) |
| **Fase 1 (CRUD de dominio + Agenda visual)** | ⬜ Siguiente fase |
| Agente de diseño | 🎨 Identidad Stitch íntegra definida en `docs/design.md` e **implementada en el stack**: tokens (light+dark), tipografías, Material Symbols, radius/shadows y reglas de componentes en `src/app/globals.css` + `src/components/ui/button.tsx` (2026-09-04) |
| Diseño pantalla principal cliente | ✅ Definido en `docs/design.md` |
| Pantallas priorizadas para diseñar | 📋 Login → Dashboard Pro → Agenda Semana → Agenda Día → Servicios CRUD → Profesionales → Portal Cliente → Selector Turno → Confirmación |

**Próximo paso inmediato:**
1. ~~Abrir el PR de smoke test~~ ✅ Hecho y mergeado (PR #1, `cleanup` OK). ~~Sincronizar `AUTH_SECRET`~~ ✅ Hecho en GitHub.
2. ~~Completar pendiente de Fase 0~~ ✅ Hecho (2026-09-04): `docs/setup.md` creado.
3. Iniciar Fase 1 con Architect: CRUD de servicios/horarios + agenda visual semana/día.

**Estado del diseño:** La pantalla principal del cliente está completamente definida en `docs/design.md`. Listo para implementación.

**Identidad de marca:** ✅ DECIDIDO (versión definitiva = Stitch). Sistema "Ateliers de Autor & Cuidado Botánico" (Neo-Swiss Atelier). Paleta/tokens (light+dark), tipografía (Syne + Newsreader itálica + Space Mono + Plus Jakarta Sans), iconos (Material Symbols Outlined) y reglas de componentes en `docs/design.md`. La identidad anterior (Rubik/Fira/Telex, Lucide, paleta teal/menta) queda descartada.

**Neon + Prisma 7:** Neon PostgreSQL v18 funcionando. Tabla `user` en BD con 6 columnas. Cliente Prisma 7 único configurado (`src/lib/prisma/db.ts` + driver adapter) y verificación repetible vía `npm run db:check` (OK). La migración desde Prisma 8 RC está completa; ya no hay `contract.prisma` ni coexistencia de dos clientes.

**DBML + dbdiagram.io:** El usuario decidió diseñar el schema usando DBML (Database Markup Language) con la extensión de VS Code de dbdiagram.io. Esto permite ver el diagrama ER visualmente mientras se edita el código. Se creó `docs/schema.dbml` con un proyecto DBML básico. El usuario quiere empezar de 0 con las entidades principales, discutirlas con el Architect y después traducir a Prisma. La extensión de VS Code debe instalarse con: `code --install-extension dbdiagram.dbdiagram-vscode`.

**GitHub:** rama `main`. La documentación está integrada y versionada en `docs/` dentro del repo (2026-09-03).

**📌 Migración a Prisma 7 estable (2026-09-02):** Se descartó Prisma 8 RC (`@prisma/orm-postgres`, contract-based) en favor de Prisma 7 (versión recomendada para producción hoy). Un solo cliente `@prisma/client`, driver adapter `@prisma/adapter-pg`, `prisma.config.ts` para Migrate. Se crearon scripts `db:generate`, `db:push`, `db:migrate`, `db:deploy`, `db:studio`, `db:check`. Apareció un warning benigno de SSL en `db:check` (aviso de `pg-connection-string`) que no afecta la conexión.

---

## Nota sobre este documento

Este documento no es un segundo `vision.md`, ni un segundo `decisions.md`, ni un `requirements.md` paralelo.

Si una hipótesis se confirma o se descarta, eliminala de aquí y movela a `docs/decisions.md` si es una decisión, o a `docs/requirements.md` si se convierte en un requisito.

Si una pregunta se responde, eliminala de aquí.

Este documento debe ser liviano: conserva solo lo que el Planner necesita para seguir pensando en la sesión siguiente.
