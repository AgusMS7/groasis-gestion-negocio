# Contexto estratégico del Planner

Este documento contiene el contexto estratégico que el Planner necesita para continuar el proyecto entre sesiones. **No repite decisiones confirmadas** (esas están en `docs/decisions.md`), **no repite requisitos** (`docs/requirements.md`), **no repite la visión** (`docs/vision.md`) y **no repite el estado** (`docs/progress.md`).

Su función es preservar el razonamiento, las hipótesis abiertas y las preguntas que el Planner necesita para seguir pensando.

---

## Líneas de razonamiento vigentes

- Stack confirmado: Next.js 15 (App Router) + TypeScript + PostgreSQL (Neon) + Prisma + NextAuth.js v5 (Google OAuth + JWT + roles por tenant) + shadcn/ui (New York, base color por definir) + Tailwind + TanStack Query + Pusher/Ably (real-time, Fase 4) + Vercel. Monolito modular, multitenancy desde día 1, RLS + Middleware, API-first con SSR híbrido.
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
- **Identidad de marca:** En proceso con Brandolia. La marca debe transmitir: calma, eficiencia, profesionalismo, modernidad. El nombre "Groasis" evoca un oasis donde convergen todos los canales de comunicación. Pendiente definir paleta, tipografía y logo.

## Decisiones todavía no confirmadas

Las decisiones pendientes están listadas en `docs/decisions.md`. Aquí se registra el razonamiento estratégico que las rodea, no la lista en sí.

- **shadcn/ui (style + base color):** ✅ DECIDIDO. Estilo Nova (base-nova), color base neutral. Los colores se personalizarán después en `globals.css` con la paleta de Groasis (teal, naranja, etc.).
- **Proveedores de autenticación:** ✅ DECIDIDO. Google + Facebook + Email (Magic Link). Instagram no ofrece OAuth (limitación de Meta). El nombre y apellido se auto-completan desde Google/Facebook.
- **Datos mínimos del usuario:** ✅ DECIDIDO. Nombre (obligatorio), apellido (obligatorio), edad (opcional), género (opcional). Estos datos se auto-completan desde el proveedor OAuth cuando están disponibles.
- **Real-time (Pusher vs Ably):** ambos son viables. El SDK y el precio serán el factor discriminante. No presionar la elección antes de la Fase 4.
- **WhatsApp Cloud API vs Twilio:** la visión prioriza WhatsApp como canal. La API directa de Meta es más alineada con "no depender de intermediarios", pero requiere evaluar limitaciones de formato y costos.
- **Identidad cross-channel del cliente:** el matching por número de teléfono es la hipótesis más ligera. Se debe mantener simple. No construir un sistema de matching complejo.
- **Email para confirmaciones:** proveedor ligero (Resend o similar). No es decisión bloqueante para la Fase 3.
- **Esquema de precios de servicios:** el precio es un atributo del servicio pero no debe interferir con la disponibilidad. Separar la luz del precio de la lógica de espacios utilizables.
- **Ratings externos:** aprovechar información existente (mapas) sin construir sistema propio. No es prioridad antes de Fase 6.
- **Librería de mapas:** para el portal cliente se necesita integrar un mapa. Opciones: Mapbox, Leaflet, Google Maps. Evaluar según costo, facilidad de uso y rendimiento.

## Hipótesis abiertas

- El cliente que reserva sin login puede identificarse cross-channel por un dato mínimo (teléfono o nombre + contacto). Aún no validado.
- El procesamiento de mensajes de WhatsApp en Fase 5 puede ser suficiente con matching de patrones simples, sin necesidad de IA.
- El motor de disponibilidad puede implementarse con reglas modulares desde el inicio y crecer en complejidad sin reescribirse.
- El mercado de barberías/servicios de estética validará el producto con un MVP que incluya agenda, reservas y WhatsApp.
- El agente de diseño definirá la identidad visual (paleta, tipografía, radius, shadows, dark mode) antes de generar cualquier componente shadcn. Esto condiciona la ejecución de la Fase 0.
- La agenda semana/día es la pantalla más crítica para el profesional — su UX debe reflejar el flujo "llega → consulta agenda → atiende → se va".
- El portal cliente sin login debe ser radicalmente simple: necesidad → buscar → filtrar → elegir → reservar.
- El diseño de 4 bloques invisibles para la pantalla principal del cliente ha sido validado. Ver `docs/design.md`.

## Preferencias del usuario

- **Preguntar antes de ejecutar comandos:** El usuario prefiere que le expliquemos qué vamos a hacer antes de ejecutar comandos. No asumir que podemos ejecutar directamente. Explicar el qué, el por qué y las alternativas antes de proceder.
- **Planificar, no implementar:** El usuario prefiere que el Planner documente decisiones y planifique, pero NO edite archivos de código ni ejecute comandos de implementación (contract.prisma, base de datos, etc.). La implementación corresponde a otras fases del equipo.
- **Delegar al Architect:** Las decisiones técnicas de cómo implementar se delegan al Architect. El Planner define QUÉ se hace, el Architect define CÓMO se hace técnicamente.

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
- ¿Qué estilo shadcn ("Default" vs "New York") y base color (Slate, Zinc, Stone, etc.) encajan mejor con una identidad "estética crece" — profesional, limpia, calma, confianza?
- ¿Cómo estructurar CSS variables para permitir theming por tenant futuro (brand colors por barbería) sin romper el diseño base?
- ¿Qué librería de mapas es la más adecuada para el portal cliente (Mapbox, Leaflet, Google Maps)? Evaluar costo, facilidad de uso, rendimiento y tier gratuito.
- ¿Cómo implementar los sliders de rango de día y horario de forma responsive y táctil en móvil?
- ¿Cómo manejar la carga de disponibilidad en tiempo real cuando el usuario ajusta los sliders sin generar demasiadas peticiones al servidor?
- ¿Qué resultados genera Brandolia para la identidad de marca? ¿Son utilizables o requieren refinamiento manual?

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

## Estado actual de ejecución (sesión 2026-09-02)

| Item | Estado |
|------|--------|
| `create-next-app` ejecutado: `groasis-gestion-negocio/` con TS, Tailwind, ESLint, App Router, src/, Turbopack, alias @/* | ✅ Hecho |
| `shadcn@latest init` ejecutado con estilo Nova (base-nova), color base neutral | ✅ Hecho |
| Neon CLI configurado, proyecto vinculado (`cool-mouse-36470944`, branch `production`) | ✅ Hecho |
| Prisma 8 instalado, contract emitido (schema mínimo) | ✅ Hecho |
| Base de datos conectada (Neon PostgreSQL) | ✅ Hecho |
| GitHub configurado, repo en `AgusMS7/groasis-gestion-negocio` | ✅ Hecho |
| Workflow actualizado para español | ✅ Hecho |
| Prisma schema completo (Tenant, User, Role, etc.) | ⏳ Pendiente Fase 0 (solo decisiones, no implementado) |
| NextAuth.js (Google, Facebook, Email) | ⏳ Pendiente Fase 0 (solo decisiones, no implementado) |
| RLS y Middleware | ⏳ Pendiente Fase 0 |
| CI/CD | ⏳ Pendiente Fase 0 |
| Agente de diseño | 🎨 Paleta definida: light, dark y logo + tipografía (Rubik, Fira Sans Condensed, Telex) + iconos (Lucide React, sin emojis) en `docs/design.md`. Pendiente: radius, shadows, shadcn style/color |
| Diseño pantalla principal cliente | ✅ Definido en `docs/design.md` — estructura de 4 bloques, sistema de colores, cards, popup de reserva, responsive |
| Pantallas priorizadas para diseñar | 📋 Login → Dashboard Pro → Agenda Semana → Agenda Día → Servicios CRUD → Profesionales → Portal Cliente → Selector Turno → Confirmación |

**Próximo paso inmediato:** Continuar con el Architect para definir la implementación técnica de la Fase 0 (schema Prisma, NextAuth, Middleware, RLS).

**Estado del diseño:** La pantalla principal del cliente está completamente definida en `docs/design.md`. Incluye estructura de 4 bloques, sistema de colores de disponibilidad, cards con iconos ✓/✗, popup de reserva, filtros de rango y responsive design. Listo para ser implementado por el agente de ejecución.

**Identidad de marca:** Paleta oficial definida en `docs/design.md`: light (12 colores), dark (13 colores), logo (4 colores). Tipografía: Rubik (logotipo), Fira Sans Condensed (subtítulos), Telex (cuerpo). Iconos: Lucide React (sin emojis). Instrucciones para v0 en `docs/v0-instructions.md`. Pendiente: radius, shadows y shadcn style/color decision.

**shadcn/ui:** Estilo Nova instalado. Color base neutral (se personalizará después). Componente Button de ejemplo creado. `globals.css` actualizado con variables CSS para theming.

**Neon + Prisma:** Neon CLI instalado y autenticado. Proyecto `cool-mouse-36470944` vinculado. Base de datos PostgreSQL v18.6 en `aws-sa-east-1`. Prisma 8 instalado con schema mínimo (User: id, email, name). Contract emitido. Base de datos conectada y funcional.

---

## Nota sobre este documento

Este documento no es un segundo `vision.md`, ni un segundo `decisions.md`, ni un `requirements.md` paralelo.

Si una hipótesis se confirma o se descarta, eliminala de aquí y movela a `docs/decisions.md` si es una decisión, o a `docs/requirements.md` si se convierte en un requisito.

Si una pregunta se responde, eliminala de aquí.

Este documento debe ser liviano: conserva solo lo que el Planner necesita para seguir pensando en la sesión siguiente.
