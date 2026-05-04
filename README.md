# Módulo de Reservas — Backend NestJS

## Stack
- **NestJS** con TypeORM
- **PostgreSQL** (puerto 5435 por defecto)

---

## Requisitos previos
- Node.js 18+
- PostgreSQL corriendo en `localhost:5435`
- Base de datos `restaurantes` creada

```sql
CREATE DATABASE restaurantes;
```

---

## Levantar el backend

```bash
cd backend
npm install
npm run start:dev
```

El servidor levanta en **http://localhost:3000**

Con `synchronize: true` activo en TypeORM, las tablas se crean automáticamente al arrancar.

---

## Crear datos de prueba

### 1. Crear una sucursal
```bash
POST http://localhost:3000/sucursales
{ "nombre": "Sucursal Centro", "notificaciones": "email", "politicaCobro": "SIN_GARANTIA" }
```

### 2. Crear un usuario HOST vinculado a esa sucursal
```bash
POST http://localhost:3000/usuarios
{
  "nombre": "Diego Host",
  "login": "diego",
  "password": "123456",
  "rol": "HOST",
  "sucursalId": "<uuid-de-la-sucursal>"
}
```

### 3. Crear un cliente
```bash
POST http://localhost:3000/usuarios
{ "nombre": "Juan Cliente", "login": "juan", "password": "123456", "rol": "CLIENTE" }
```

### 4. Crear franjas horarias
```bash
POST http://localhost:3000/franjas
{
  "horaInicio": "18:00",
  "horaFin": "19:00",
  "capacidadMesas": 5,
  "capacidadSillas": 20,
  "sucursalId": "<uuid-de-la-sucursal>"
}
```

---

## Endpoints

### Autenticación
| Método | Path | Descripción |
|--------|------|-------------|
| POST | `/usuarios/login` | Login — devuelve `token` + datos del usuario con su sucursal |

### Sucursales
| Método | Path | Descripción |
|--------|------|-------------|
| GET    | `/sucursales` | Listar todas las sucursales |
| POST   | `/sucursales` | Crear sucursal |
| GET    | `/sucursales/:id` | Obtener sucursal por ID |
| PATCH  | `/sucursales/:id` | Actualizar sucursal |
| DELETE | `/sucursales/:id` | Eliminar sucursal |

### Franjas horarias
| Método | Path | Descripción |
|--------|------|-------------|
| GET    | `/franjas` | Listar todas las franjas |
| GET    | `/franjas?sucursalId=xx` | Franjas de una sucursal específica |
| POST   | `/franjas` | Crear franja horaria |
| PATCH  | `/franjas/:id` | Actualizar franja |
| DELETE | `/franjas/:id` | Eliminar franja |

### Usuarios
| Método | Path | Descripción |
|--------|------|-------------|
| POST   | `/usuarios/login` | Autenticarse |
| GET    | `/usuarios` | Listar usuarios |
| POST   | `/usuarios` | Crear usuario |
| PATCH  | `/usuarios/:id` | Actualizar usuario |
| DELETE | `/usuarios/:id` | Eliminar usuario |

### Reservas
| Método | Path | Descripción |
|--------|------|-------------|
| POST   | `/reservas` | Crear reserva (si no hay capacidad → LISTA_ESPERA automáticamente) |
| GET    | `/reservas` | Listar todas las reservas |
| GET    | `/reservas?sucursalId=xx` | Reservas de una sucursal |
| GET    | `/reservas?usuarioId=xx` | Reservas de un cliente |
| GET    | `/reservas?estado=CONFIRMADA` | Filtrar por estado |
| GET    | `/reservas?franjaId=xx` | Reservas de una franja |
| GET    | `/reservas/lista-espera` | Reservas en lista de espera |
| GET    | `/reservas/lista-espera?sucursalId=xx` | Lista de espera de una sucursal |
| GET    | `/reservas/disponibilidad/:franjaId` | Sillas disponibles en una franja |
| PATCH  | `/reservas/:id/confirmar` | Confirmar reserva (verifica capacidad con bloqueo pesimista) |
| PATCH  | `/reservas/:id/cancelar` | Cancelar reserva |
| DELETE | `/reservas/:id` | Eliminar reserva |

---

## Modelo de datos

```
Sucursale  1──N  Franja   1──N  Reserva  N──1  Usuario
                 (capacidadSillas)
```

### Entidades y campos clave

**Sucursale**
| Campo | Tipo | Descripción |
|-------|------|-------------|
| id | UUID | Clave primaria |
| nombre | string | Nombre de la sucursal |
| notificaciones | string | Canal de notificaciones |
| politicaCobro | enum | `SIN_GARANTIA` · `GARANTIA_TARJETA` · `DEPOSITO_PREVIO` |

**Franja**
| Campo | Tipo | Descripción |
|-------|------|-------------|
| id | UUID | Clave primaria |
| horaInicio | time | Ej. `18:00` |
| horaFin | time | Ej. `19:00` |
| capacidadMesas | int | Número de mesas |
| capacidadSillas | int | **Límite máximo de sillas** (controla el overbooking) |
| sucursalId | UUID | FK → Sucursale |

**Usuario**
| Campo | Tipo | Descripción |
|-------|------|-------------|
| id | UUID | Clave primaria |
| nombre | string | Nombre completo |
| login | string | Usuario único para login |
| password | string | Contraseña (texto plano — en producción usar bcrypt) |
| rol | enum | `GERENTE` · `HOST` · `CLIENTE` |
| sucursalId | UUID (nullable) | FK → Sucursale (solo HOST y GERENTE) |

**Reserva**
| Campo | Tipo | Descripción |
|-------|------|-------------|
| id | UUID | Clave primaria |
| franjaId | UUID | FK → Franja |
| usuarioId | UUID | FK → Usuario (cliente) |
| numSillas | int | Sillas requeridas |
| estado | enum | Ver flujo de estados abajo |
| notas | string | Texto libre opcional |
| createdAt | timestamp | Fecha de creación automática |

### Flujo de estados de una reserva

```
                    [sin capacidad]
  crear ──────────────────────────────► LISTA_ESPERA
    │                                        │
    │ [hay capacidad]              [se libera espacio + confirman]
    ▼                                        ▼
 PENDIENTE ──── confirmar ──────────────► CONFIRMADA ──► COMPLETADA
    │                                        │
    └──── cancelar ──────────────────────► CANCELADA
                                             │
                                          NO_SHOW
```

---

## Lógica anti-overbooking

### Al crear una reserva (`POST /reservas`)
Se suma `numSillas` de todas las reservas en estado `CONFIRMADA` o `PENDIENTE` de esa franja. Si el total supera `capacidadSillas`, la reserva se crea en estado `LISTA_ESPERA` automáticamente.

### Al confirmar una reserva (`PATCH /reservas/:id/confirmar`)
La confirmación ocurre dentro de una **transacción PostgreSQL con bloqueo pesimista** (`SELECT FOR UPDATE`). Antes de confirmar se vuelve a calcular la capacidad real excluyendo la reserva actual. Si no hay sillas suficientes, devuelve `400`:

```json
{ "statusCode": 400, "message": "Sin capacidad: se requieren 4 sillas pero solo hay 2 disponibles en esta franja." }
```

Esto garantiza que incluso si dos hosts hacen clic al mismo tiempo, solo uno podrá confirmar.

---

## Variables de entorno

Crear un archivo `.env` en la raíz del backend:

```env
PORT=3000
DB_HOST=localhost
DB_PORT=5435
DB_USER=postgres
DB_PASS=postgres
DB_NAME=restaurantes
```

> Actualmente la conexión está hardcodeada en `app.module.ts`. Para leer desde `.env` instala `@nestjs/config` y reemplaza los valores por `process.env.DB_*`.

---

## CORS

El backend permite peticiones desde `http://localhost:4200` con los headers:
- `Content-Type`
- `Authorization`
- `X-Tenant-Id`
