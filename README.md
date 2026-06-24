<div align="center">
  <h1>🏫 School Appointment System</h1>
  <p>Sistema institucional para la gestión de turnos entre familias y docentes</p>

  ![Node.js](https://img.shields.io/badge/Node.js-20-339933?style=flat-square&logo=node.js&logoColor=white)
  ![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=flat-square&logo=typescript&logoColor=white)
  ![React](https://img.shields.io/badge/React-18-61DAFB?style=flat-square&logo=react&logoColor=black)
  ![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-4169E1?style=flat-square&logo=postgresql&logoColor=white)
  ![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?style=flat-square&logo=docker&logoColor=white)
  ![Prisma](https://img.shields.io/badge/Prisma-ORM-2D3748?style=flat-square&logo=prisma&logoColor=white)
</div>

---

## 📋 Descripción

Sistema completo de gestión de turnos para instituciones educativas. Permite a las familias solicitar reuniones con docentes y administrativos, y a los docentes gestionar su disponibilidad, confirmar o rechazar solicitudes, y coordinar reuniones grupales o individuales.

Construido con una arquitectura **modular y extensible** — cada nueva funcionalidad es un módulo independiente que no requiere modificar el código existente.

> 💡 El sistema es **multi-institución por diseño**: cambiar el nombre, dominio y colores institucionales requiere modificar únicamente variables de entorno.

---

## ✨ Funcionalidades

### 👤 Para familias / alumnos
- Registro con código de acceso institucional
- Explorar docentes por área: Kinder, Primaria, Secundaria, Administración
- Buscar y filtrar por nombre, materia o cargo
- Solicitar turnos seleccionando día → horario en dos pasos
- Historial de turnos con estados en tiempo real
- Cancelar turnos con justificación
- Participar en salas de reunión grupal

### 🎓 Para docentes / administrativos
- Panel con estadísticas de solicitudes
- Confirmar o rechazar solicitudes con feedback visual
- Configurar disponibilidad semanal con duración y tiempo libre entre reuniones
- Vista previa de slots generados antes de guardar
- Sincronización automática con Google Calendar
- Configurar reuniones como virtuales (link) o presenciales (descripción)
- Salas de reunión grupal para múltiples familias

### 🏫 Para el administrador
- Invitar docentes por mail (individual o masivo con CSV)
- Gestionar todos los usuarios: editar, dar de baja, reactivar
- Generar códigos de acceso para registro de familias
- Estadísticas institucionales

### 🔐 Seguridad
- JWT con expiración configurable
- Rate limiting: bloqueo tras 5 intentos fallidos
- Soft delete (baja sin pérdida de historial)
- Registro con validación de dominio + código de acceso
- Contraseñas hasheadas con bcrypt (factor 12)
- Recuperación de contraseña por mail (token con expiración de 1 hora)

---

## 🛠 Stack tecnológico

### Backend
| Tecnología | Uso |
|-----------|-----|
| Node.js 20 + TypeScript | Runtime y tipado estricto |
| Express.js | Framework HTTP |
| Prisma ORM | Acceso a BD con migraciones versionadas |
| PostgreSQL 16 | Base de datos relacional |
| Zod | Validación de esquemas en runtime |
| Nodemailer | Mails transaccionales con templates HTML |
| Google APIs | Calendar y OAuth 2.0 |
| JWT + bcryptjs | Autenticación y hashing seguro |

### Frontend
| Tecnología | Uso |
|-----------|-----|
| React 18 + TypeScript | UI declarativa y tipada |
| Vite | Bundler ultrarrápido con HMR |
| React Router v6 | Navegación SPA con guards de roles |
| Zustand | Estado global sin boilerplate |
| Axios | Cliente HTTP tipado con interceptors |
| CSS Custom Properties | Design system sin dependencias externas |

### Infraestructura
| Tecnología | Uso |
|-----------|-----|
| Docker + Docker Compose | Entorno reproducible en un comando |
| Prisma Migrations | Control de versiones de la BD |

---

## 🚀 Correr el proyecto localmente

### Requisitos
- Docker Desktop

### Instalación

```bash
# 1. Clonar el repositorio
git clone https://github.com/tu-usuario/school-appointment-system.git
cd school-appointment-system

# 2. Configurar variables de entorno
cp .env.example .env
# Editar .env con tus credenciales de Google y Gmail

# 3. Levantar todo (BD + backend + frontend + seed automático)
docker compose up --build
```

Abrí `http://localhost:5173` en el navegador.

### Credenciales de prueba

| Rol | Email | Contraseña |
|-----|-------|-----------|
| Administrador | `admin@institucion.edu.ar` | `demo123456` |
| Docente | `ana.lopez@institucion.edu.ar` | `demo123456` |
| Familia | `maria.gomez@institucion.edu.ar` | `demo123456` |

---

## 📁 Estructura del proyecto

```
school-appointment-system/
├── backend/
│   └── src/
│       ├── modules/
│       │   ├── auth/           ← Login, JWT, recuperación de contraseña
│       │   ├── users/          ← Perfiles y gestión
│       │   ├── tutors/         ← Docentes y disponibilidad de horarios
│       │   ├── appointments/   ← Turnos (core del negocio)
│       │   ├── meetings/       ← Salas grupales y tipos de reunión
│       │   ├── notifications/  ← Templates de mail HTML
│       │   ├── calendar/       ← Google Calendar API
│       │   ├── registration/   ← Registro con código institucional
│       │   ├── invitations/    ← Invitaciones de tutores por mail
│       │   └── admin/          ← Panel de administración
│       ├── shared/             ← Middleware, utils, config tipada
│       └── prisma/             ← Schema, migraciones, seed
└── frontend/
    └── src/
        ├── components/         ← UI atómica y reutilizable
        ├── pages/              ← Vistas completas por rol
        ├── hooks/              ← Lógica reutilizable
        ├── services/           ← Llamadas a la API (axios)
        ├── store/              ← Estado global (Zustand)
        └── types/              ← Tipos y helpers compartidos
```

---

## 🔌 API — Endpoints principales

| Método | Ruta | Rol | Descripción |
|--------|------|-----|-------------|
| POST | `/api/auth/login` | Todos | Autenticación |
| POST | `/api/auth/forgot-password` | Todos | Solicitar reset |
| GET | `/api/tutors` | USER | Listar con filtros |
| GET | `/api/tutors/:id/slots` | USER | Slots disponibles (30 días) |
| POST | `/api/appointments` | USER | Solicitar turno |
| PATCH | `/api/appointments/:id/confirm` | TUTOR | Confirmar → Calendar + mail |
| PATCH | `/api/appointments/:id/reject` | TUTOR | Rechazar → mail al usuario |
| POST | `/api/meetings/rooms` | TUTOR | Crear sala grupal |
| POST | `/api/registration/register` | Público | Registro con código |
| POST | `/api/invitations` | ADMIN | Invitar docente |
| GET | `/api/admin/users` | ADMIN | Gestión de usuarios |

---

## 🧩 Agregar un nuevo módulo

```
backend/src/modules/nuevo-modulo/
├── nuevo-modulo.service.ts    ← lógica de negocio
└── nuevo-modulo.controller.ts ← rutas HTTP
```

```typescript
// En app.ts — una línea para integrar
api.use("/nuevo-modulo", nuevoRouter);
```

El módulo hereda automáticamente: autenticación JWT, rate limiting, validación Zod y error handling global.

---

## 👨‍💻 Autor

Desarrollado por **Ariel** — [GitHub](https://github.com/tu-usuario) · [LinkedIn](https://linkedin.com/in/tu-perfil)

---

<div align="center">
  <sub>⭐ Si te resultó útil, dejá una estrella en el repo</sub>
</div>
