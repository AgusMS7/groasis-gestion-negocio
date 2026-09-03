# Referencia DBML — dbdiagram.io

Guía de sintaxis para diseñar el schema de la base de datos.
Fuente oficial: https://dbml.dbdiagram.io/docs/

> **Nota:** Los ejemplos de este documento son **ilustrativos de sintaxis DBML** (usan nombres como `usuarios`, `clients`, `MembershipRole`, `owner`). NO reflejan el schema real de Groasis. El schema real vive en `docs/schema.dbml` (donde, por ejemplo, **no existe tabla `clients`** ni rol **`OWNER`** por-tenant).

---

## Herramientas

### dbdiagram.io (web)
- Sin registro para probar: pegar el código y se ve el diagrama.
- Permite: exportar SQL, imagen (PNG/PDF), o schema de Prisma.
- Colorear tablas: `Table users [headerColor: #ff0000]`.
- Grupos visuales: `TableGroup auth { users accounts sessions }`.
- Compartir vía link.

### Extensión VS Code (oficial)
- Nombre: `dbdiagram.dbdiagram-vscode` (ya instalada).
- Instalación: `code --install-extension dbdiagram.dbdiagram-vscode`.
- Uso: abrir un archivo `.dbml` → click en el ícono de preview en la barra del editor (o Command Palette → "DBML: Open Preview to the Side").
- El diagrama ER se actualiza en vivo al editar el `.dbml`.
- No requiere login para las funciones gratis (login solo para features pagas).

---

## Proyecto

```dbml
Project groasis {
  database_type: 'PostgreSQL'
  Note: 'Plataforma de gestión y automatización para barberías'
}
```

---

## Tablas

```dbml
Table usuarios {
  id integer [pk, increment]
  nombre varchar(100) [not null]
  email varchar(255) [unique, not null]
  creado_en timestamp [default: `now()`]
}
```

### Configuraciones de columna

| Setting | Descripción | Ejemplo |
|---------|-------------|---------|
| `pk` | Primary key | `id integer [pk]` |
| `increment` | Auto-increment | `id integer [pk, increment]` |
| `not null` | No puede ser null | `nombre varchar [not null]` |
| `null` | Puede ser null (default) | `bio text [null]` |
| `unique` | Valor único | `email varchar [unique]` |
| `default: valor` | Valor por defecto (ver abajo) | `activo boolean [default: true]` |
| `note: 'texto'` | Nota/documentación | `id int [note: 'Identificador']` |

### Default values (IMPORTANTE — sintaxis exacta)

El `default` SOLO acepta:
- **Número**: `default: 123` o `default: 123.456`
- **String con comilla simple**: `default: 'activo'` (NO doble comilla `"activo"`)
- **Expresión SQL entre backticks**: `` default: `now()` ``
- **Booleano**: `default: true` / `default: false` / `default: null`

⚠️ **Para default de un enum**, usar el valor como string con comilla simple:
```dbml
enum BookingStatus { pending confirmed cancelled }
Table bookings {
  status BookingStatus [not null, default: 'pending']
}
```

⚠️ **NO usar comillas dobles** para valores de default — las comillas dobles son para nombres de columna/tabla, NO para valores.

---

## Enums

```dbml
enum MembershipRole {
  owner
  admin
  professional
}

enum BookingStatus {
  pending
  confirmed
  completed
  cancelled
  no_show
}
```

Uso en tabla:
```dbml
Table bookings {
  status BookingStatus [default: 'pending']
}
```

Notas:
- Los valores del enum se escriben en minúscula, sin comillas (a menos que tengan espacios, entonces `"doble comilla"`).
- Si el enum tiene espacios, usar doble comilla: `enum grade { "A+" "Not Yet Set" }`.

---

## Relaciones

### Tipos

| Operador | Significado | Ejemplo |
|----------|-------------|---------|
| `<` | One-to-many (uno a muchos) | `users.id < posts.user_id` |
| `>` | Many-to-one (muchos a uno) | `posts.user_id > users.id` |
| `-` | One-to-one (uno a uno) | `users.id - profiles.user_id` |
| `<>` | Many-to-many (muchos a muchos) | `authors.id <> books.id` |

### Opcionalidad
Agregar `?` al lado que es opcional (FK nullable):
```dbml
post.user_id [ref: >? users.id]  // post puede no tener user
```

### Formas de definirlas (elegir UNA por relación)

Existen 3 sintaxis. **Elegir una sola por relación — NO duplicar.**

**Forma inline** (dentro de la tabla, FK se marca con `[ref: > ...]`):
```dbml
Table posts {
  id integer [pk]
  user_id integer [ref: > users.id]  // many-to-one
}
```

**Forma short** (separada):
```dbml
Ref: posts.user_id > users.id
```

**Forma long** (separada):
```dbml
Ref nombre { posts.user_id > users.id }
```

### ⚠️ ERROR COMÚN: "References with same endpoints exist"

Este error ocurre cuando se define la MISMA relación DOS veces:
- Se define la relación inline (`[ref: > users.id]`) Y TAMBIÉN una `Ref:` separada para el mismo par.
- O si accidentalmente se dibuja la relación y se duplica.

**Solución:** usar una sola forma. Si usás `[ref: > ...]` inline, NO agregues la `Ref:` separada para ese mismo par.

❌ MAL (duplica la relación):
```dbml
Table bookings {
  client_id integer [ref: > clients.id]
}
Ref: bookings.client_id > clients.id  // ← DUPLICADO, genera error
```

✅ BIEN (una sola forma):
```dbml
// Opción A: solo inline
Table bookings {
  client_id integer [ref: > clients.id]
}

// Opción B: solo Ref separada
Table bookings {
  client_id integer
}
Ref: bookings.client_id > clients.id
```

### Con cascade (solo en forma separada)

```dbml
Ref: posts.user_id > users.id [delete: cascade, update: no action]
```
Los settings de relación (`delete`/`update`) **NO se soportan en forma inline**.

---

## Indexes

```dbml
Table bookings {
  id integer
  tenant_id integer
  start_at timestamp

  indexes {
    (tenant_id)                    // índice simple
    (tenant_id, start_at)          // índice compuesto
    start_at [name: 'idx_start']   // con nombre
    (tenant_id, start_at) [unique] // único
    (user_id, tenant_id) [pk]      // primary key compuesta
  }
}
```

---

## Ejemplo completo CORRECTO: Groasis (base)

```dbml
Project groasis {
  database_type: 'PostgreSQL'
  Note: 'Plataforma de gestión y automatización para barberías'
}

// ========== ENUMS ==========

enum MembershipRole {
  owner
  admin
  professional
}

enum BookingStatus {
  pending
  confirmed
  completed
  cancelled
  no_show
}

// ========== DOMINIO ==========

Table tenants {
  id integer [pk, increment]
  name varchar(255) [not null]
  slug varchar(100) [unique, not null]
  created_at timestamp [default: `now()`]
  updated_at timestamp [default: `now()`]
}

Table services {
  id integer [pk, increment]
  tenant_id integer [ref: > tenants.id, not null]
  name varchar(255) [not null]
  duration_min integer [not null]
  price decimal(10,2) [not null]
  active boolean [default: true]
}

Table clients {
  id integer [pk, increment]
  tenant_id integer [ref: > tenants.id, not null]
  name varchar(255) [not null]
  phone varchar(50) [null]
  email varchar(255) [null]
  created_at timestamp [default: `now()`]
}

Table bookings {
  id integer [pk, increment]
  tenant_id integer [ref: > tenants.id, not null]
  client_id integer [ref: > clients.id, not null]
  service_id integer [ref: > services.id, not null]
  user_id integer [ref: > users.id, not null]
  start_at timestamp [not null]
  end_at timestamp [not null]
  status BookingStatus [default: 'pending']

  indexes {
    (tenant_id)
    (client_id)
    (start_at)
    (status)
  }
}

// ========== AUTH (Auth.js) ==========

Table users {
  id integer [pk, increment]
  name varchar(255) [not null]
  surname varchar(255) [not null]
  email varchar(255) [unique, not null]
  email_verified timestamp [null]
  image varchar(500) [null]
  created_at timestamp [default: `now()`]
}

Table accounts {
  id integer [pk, increment]
  user_id integer [ref: > users.id, not null]
  type varchar(255) [not null]
  provider varchar(255) [not null]
  provider_account_id varchar(255) [not null]
  refresh_token text [null]
  access_token text [null]
  expires_at integer [null]
  token_type varchar(255) [null]
  scope varchar(255) [null]
  id_token text [null]
  session_state varchar(255) [null]

  indexes {
    (provider, provider_account_id) [unique]
  }
}

Table sessions {
  id integer [pk, increment]
  session_token varchar(255) [unique, not null]
  user_id integer [ref: > users.id, not null]
  expires timestamp [not null]
}

Table verification_tokens {
  id integer [pk, increment]
  identifier varchar(255) [not null]
  token varchar(255) [not null]
  expires timestamp [not null]

  indexes {
    (identifier, token) [unique]
  }
}

// user_tenants usa PK compuesta en indexes (NO con [ref:] duplicate)
Table user_tenants {
  user_id integer [not null]
  tenant_id integer [not null]
  role MembershipRole [not null]

  indexes {
    (user_id, tenant_id) [pk]
    (tenant_id)
  }
}

// ========== RELACIONES DOMINIO (solo las que NO van inline) ==========

// user_tenants no se puede definir inline porque usa PK compuesta;
// sus FKs se declaran con Ref separada:
Ref: user_tenants.user_id > users.id
Ref: user_tenants.tenant_id > tenants.id
```

---

## Conversión a Prisma

dbdiagram.io permite copiar el schema como Prisma. Para convertir DBML a Prisma:

1. Pegar el DBML en dbdiagram.io
2. Verificar las relaciones visualmente
3. Copiar como Prisma schema
4. Ajustar tipos (`integer` → `Int`, `varchar` → `String`, etc.)

### Mapeo de tipos DBML → Prisma

| DBML | Prisma |
|------|--------|
| `integer` | `Int` |
| `varchar(n)` | `String` |
| `text` | `String` |
| `decimal(p,s)` | `Decimal` |
| `boolean` | `Boolean` |
| `timestamp` | `DateTime` |
| `json` | `Json` |

### Mapeo de settings DBML → Prisma

| DBML | Prisma |
|------|--------|
| `[pk]` | `@id` |
| `[pk, increment]` | `@id @default(autoincrement())` |
| `[not null]` | (requerido por defecto) |
| `[null]` | `?` |
| `[unique]` | `@unique` |
| `[default: valor]` | `@default(valor)` |
| `[note: 'texto']` | `/// texto` |
| `ref: > table.id` | `@relation(fields: [col], references: [id])` |

---

## Errores comunes y soluciones

| Error | Causa | Solución |
|-------|-------|----------|
| **"default must be an enum value, a string literal, number literal, function expression, true, false or null"** | `default` con tipo inválido (ej: default de enum con doble comilla, o default que no es string/número/bool/expresión) | Usar comilla simple para strings: `default: 'pending'`. Para expresiones usar backticks: `` default: `now()` ``. Para bool: `default: true`. |
| **"References with same endpoints exist"** | La misma relación definida 2 veces (inline `[ref:]` + `Ref:` separada) | Usar UNA sola forma de definición por relación. No combinar inline + separada para el mismo par. |
| **No se aplica cascade en inline** | Se puso `[delete: cascade]` en `[ref:]` inline | Los settings de relación (delete/update) solo van en la forma separada `Ref: ... [delete: cascade]`. |

---

## Tips para trabajar bien

1. **Relaciones inline vs separadas:** preferir UNA sola forma consistente. Si vas a poner `[ref: > ...]` en cada FK, NO usar `Ref:` al final para esas mismas. Las `Ref:` separadas se reservan para: FKs con cascade, o tablas con PK compuesta (como `user_tenants`).
2. **Default de enums:** siempre string con comilla simple: `default: 'pending'`.
3. **Usar `[pk, increment]`** como forma corta de primary key autoincremental.
4. **El preview de VS Code** (extensión dbdiagram) actualiza el ERD en vivo. No hace falta abrir el navegador salvo que quieras exportar.
5. **Validar el schema** pegándolo en dbdiagram.io web (gratis, sin registro) para exportar SQL/Prisma o compartir link.
