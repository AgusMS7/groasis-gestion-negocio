# Instrucciones para v0 — Groasis

## Qué es Groasis

Groasis es una plataforma de gestión y automatización para barberías y servicios de estética. Conecta a los clientes con los negocios, gestiona reservas, agenda y comunicación. El cliente busca y reserva turnos de forma simple. El profesional gestiona su agenda sin intervención manual.

---

## Stack técnico

- Next.js 16 (App Router)
- TypeScript
- Tailwind CSS
- shadcn/ui (style: New York)
- Lucide React (iconos — NO usar emojis)

---

## Paleta de colores

### Modo claro

| Color | HEX | Uso |
|---|---|---|
| Teal oscuro | #144b53 | Primary dark, hover |
| Teal medio | #227883 | Primary, botones, links |
| Menta claro | #5ec0a3 | Accent, disponible |
| Menta suave | #96d5c9 | Superficies |
| Menta muy claro | #baded5 | Background |
| Cian brillante | #a0f9f9 | Highlight |
| Naranja cálido | #ff8d42 | Accent dorado |
| Durazno claro | #ffc89a | Surface cálido |
| Marrón oscuro | #593c3c | Texto principal |
| Rojo | #ea1717 | Error |
| Dorado/ámbar | #f1a600 | Accent premium |
| Verde | #27b32b | Success, disponible |

### Modo oscuro

| Color | HEX | Uso |
|---|---|---|
| Teal muy oscuro | #0a1a1a | Background |
| Teal oscuro profundo | #0f2424 | Card |
| Teal medio oscuro | #153030 | Surface |
| Teal borde | #1a3a3a | Border |
| Gris cálido claro | #e0e0e0 | Texto principal |
| Gris medio | #a0a0a0 | Texto secundario |
| Menta brillante | #70e0b0 | Accent disponible |
| Naranja brillante | #ffb866 | Accent dorado |
| Rojo brillante | #ff5555 | Error |
| Dorado brillante | #ffcc33 | Accent premium |
| Verde brillante | #55dd55 | Success |

### Disponibilidad (semáforo)

| Estado | Light | Dark |
|---|---|---|
| Disponible | #27b32b | #55dd55 |
| Parcial | #f1a600 | #ffcc33 |
| No disponible | #ea1717 | #ff5555 |

---

## Tipografía

| Fuente | Uso |
|---|---|
| Rubik | Títulos, logotipo |
| Fira Sans Condensed | Subtítulos, botones |
| Telex | Cuerpo de texto, UI |

---

## Logo

Te voy a pasar 3 imágenes del logo. Usalos donde sea apropiado (header, login, splash screen, etc.). Elegí el que mejor se adapte a cada contexto:

- **Isotipo:** solo el ícono (para favicon, app icon, espacios pequeños)
- **Logotipo:** ícono + nombre "Groasis" (para header, branding principal)
- **Isologotipo:** ícono + nombre en formato compacto (para espacios reducidos)

Los logos están en la marca: colores #686766 (gris metal navajas), #227883 (teal oasis), #429b6e (verde planta), #282f32 (gris oscuro borde).

---

## Principios de diseño

1. Minimalista, limpio, mucho espacio blanco
2. Comunicación visual antes que texto
3. Responsive sin scroll horizontal
4. NO usar emojis — usar Lucide React para iconos
5. Exploración opcional

---

## Pantalla a generar: Portal Cliente

### Qué es

Es la pantalla principal donde el cliente busca y reserva turnos en barberías. El cliente no necesita loguearse para usar esta pantalla.

### Qué debe incluir

La pantalla debe permitir al cliente:

1. **Filtrar servicios** — qué tipo de servicio busca (corte, barba, color, etc.)
2. **Filtrar por día y horario** — cuándo quiere ir
3. **Ver un mapa** — dónde están las barberías disponibles
4. **Ver la mejor opción** — la barbería que mejor cumple con lo que busca
5. **Ver resultados** — todas las opciones disponibles
6. **Reservar** — seleccionar servicios, día, horario y barbero

### Elementos de la pantalla

**Filtros:**
- Checklist de servicios con iconos de Lucide React:
  - Corte (Scissors)
  - Barba (Razor)
  - Color (Paintbrush)
  - Uñas (Hand)
  - Facial (Sparkles)
- Slider de día (desde "Hoy" hasta "Sin límite")
- Slider de horario (00:00 a 23:59)
- Los filtros son opcionales — el cliente puede no seleccionar ninguno

**Mapa:**
- Mapa interactivo (puedes usar cualquier librería de mapas que prefieras)
- Pins con color por disponibilidad:
  - Verde (#27b32b): cumple todos los requisitos (servicios + horario)
  - Amarillo (#f1a600): cumple parcialmente (solo horario)
  - Gris (#a0a0a0): no coincide con los filtros
- Tooltip al hacer click en un pin: nombre y rating de la barbería
- Click en pin resalta la card correspondiente en los resultados

**Mejor opción:**
- Card destacada con la barbería que mejor cumple con los filtros
- Badge "★ Mejor opción para vos"
- Nombre de la barbería
- Rating (estrella + número + reseñas)
- Servicios con iconos ✓/✗
- Horario general
- Badge de disponibilidad (verde o amarillo)
- Botón "Reservar"
- Si ninguna barbería cumple perfectamente, muestra la que más se aproxima

**Resultados:**
- Cards de barberías organizadas por disponibilidad (verde/amarillo/gris)
- Ordenar por rating o precio
- Cada card muestra:
  - Nombre de la barbería
  - Rating (estrella + número + cantidad de reseñas)
  - Servicios con iconos ✓ (la barbería lo tiene) o ✗ (no lo tiene)
  - Horario general
  - Badge de disponibilidad
  - Botón "Reservar"

**Popup de reserva:**
- Se abre al hacer click en "Reservar"
- Servicios pre-seleccionados con precio y duración (el cliente puede agregar/quitar)
- Selector de día (independiente de los filtros principales)
- Selector de horario (turnos disponibles según el día seleccionado)
- Selector de barbero (opcional, por defecto "Cualquier barbero disponible")
- Resumen en tiempo real: barbería, servicios, día, hora, barbero, precio total, duración total
- Dos botones: "Reservar en sitio" (primario) y "↗ WhatsApp" (secundario)

### Responsive

- Desktop: layout de 4 bloques
- Tablet: filtros + mapa arriba, resultados abajo
- Móvil: todo apilado verticalmente

---

## Libertad de diseño

Sos libre de diseñar la interfaz como te parezca mejor, respetando:
- La paleta de colores
- Los logos provistos
- Los principios de diseño
- Las funcionalidades descritas

No estás obligado a seguir el layout de 4 bloques exactamente como está descrito. Si ves una mejor forma de organizar la información, hacelo.
