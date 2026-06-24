# Guía de setup y deploy

## Levantar en local (desarrollo)

### Requisitos
- Node.js 20+
- Docker + Docker Compose (para la base de datos)
- Cuenta Google Cloud (para Gmail y Calendar)

### 1. Clonar y configurar variables

```bash
git clone <repo>
cd wellspring-turnos

# Copiar variables de entorno
cp .env.example .env
# Editar .env con tus credenciales
```

### 2. Configurar Google Cloud

1. Ir a [console.cloud.google.com](https://console.cloud.google.com)
2. Crear proyecto → "Wellspring Turnos"
3. Habilitar APIs:
   - **Gmail API**
   - **Google Calendar API**
4. Crear credenciales OAuth 2.0:
   - Tipo: Web application
   - Redirect URI: `http://localhost:3000/api/calendar/oauth-callback`
5. Copiar `Client ID` y `Client Secret` al `.env`
6. Para el mail: activar "Contraseñas de aplicación" en la cuenta Gmail

### 3. Levantar con Docker (recomendado)

```bash
# Levanta DB + Backend + Frontend
docker compose up

# Primera vez: ejecutar migraciones y seed
docker compose exec backend npx prisma migrate dev --name init
docker compose exec backend npm run db:seed
```

### 4. Levantar manualmente (sin Docker)

```bash
# Terminal 1: Base de datos (necesitás PostgreSQL corriendo)
# Asegurarse de tener PostgreSQL en localhost:5432

# Terminal 2: Backend
cd backend
npm install
npx prisma generate
npx prisma migrate dev
npm run dev          # http://localhost:3000

# Terminal 3: Frontend
cd frontend
npm install
npm run dev          # http://localhost:5173
```

---

## Cambiar el nombre de la institución

Solo editar el `.env`:

```env
INSTITUTION_NAME="Nombre de tu Institución"
INSTITUTION_DOMAIN="tudominio.edu"
INSTITUTION_STUDENT_DOMAIN="alumnos.tudominio.edu"
```

Todos los mails, la UI y los mensajes se actualizan automáticamente.

---

## Deploy en producción

### Variables de entorno adicionales para producción

```env
NODE_ENV=production
JWT_SECRET=string_aleatorio_de_64_chars_minimo
DATABASE_URL=postgresql://user:pass@host:5432/db
FRONTEND_URL=https://turnos.tudominio.edu
```

### Plataformas recomendadas

| Servicio | Para qué | Precio |
|---------|---------|--------|
| Railway / Render | Backend Node.js | Gratis tier disponible |
| Supabase / Neon | PostgreSQL managed | Gratis tier disponible |
| Vercel / Netlify | Frontend React | Gratis |
| Gmail SMTP | Envío de mails | Gratis hasta 500/día |

---

## Agregar un nuevo módulo

La arquitectura modular hace que agregar funcionalidades sea ensamblable:

```
backend/src/modules/nuevo-modulo/
├── nuevo-modulo.service.ts    ← lógica de negocio
├── nuevo-modulo.controller.ts ← rutas HTTP
└── nuevo-modulo.schema.ts     ← validaciones Zod (opcional)
```

Luego en `app.ts`:
```typescript
import { nuevoRouter } from "./modules/nuevo-modulo/nuevo-modulo.controller";
api.use("/nuevo-modulo", nuevoRouter);
```

Eso es todo. El módulo queda integrado automáticamente con auth, error handling y rate limiting.

---

## Endpoints API

| Método | Ruta | Rol | Descripción |
|--------|------|-----|-------------|
| POST | `/api/auth/login` | Todos | Login |
| GET  | `/api/auth/me` | Autenticado | Perfil propio |
| GET  | `/api/tutors` | USER | Listar tutores con filtros |
| GET  | `/api/tutors/:id/availability` | USER | Horarios disponibles |
| POST | `/api/appointments` | USER | Crear solicitud |
| GET  | `/api/appointments` | Autenticado | Listar turnos propios |
| PATCH| `/api/appointments/:id/confirm` | TUTOR | Confirmar → mail + Calendar |
| PATCH| `/api/appointments/:id/reject` | TUTOR | Rechazar → mail al usuario |
| PATCH| `/api/appointments/:id/cancel` | USER | Cancelar → mail al tutor |
| PATCH| `/api/appointments/:id/cancel-by-tutor` | TUTOR | Dar de baja → mail + eliminar Calendar |
| GET  | `/api/calendar/auth-url` | TUTOR | URL para conectar Google Calendar |
| GET  | `/api/calendar/status` | TUTOR | Ver si Calendar está conectado |
