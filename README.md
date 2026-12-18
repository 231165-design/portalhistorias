# MediPosta — Portal de Historias Clínicas para Postas de Salud

Proyecto N° 8 del catálogo · **React + Node.js (Express) + MongoDB**

```
zprou/salud/portalhistorias/
├── backend/    API REST (Express + Mongoose + JWT)
└── frontend/   SPA (React + Vite + React Router)
```

## 1. Requisitos
- Node.js 18 o superior
- MongoDB local **o** una cuenta gratuita en MongoDB Atlas

## 2. Puesta en marcha

### Backend
```bash
cd backend
npm install
# Edita .env (ya viene uno listo para MongoDB local). Para Atlas, pega tu cadena en MONGODB_URI
npm run seed      # crea usuarios y datos de ejemplo (borra lo existente)
npm run dev       # API en http://localhost:4000/api
```

### Frontend (en otra terminal)
```bash
cd frontend
npm install
npm run dev       # http://localhost:5173
```

## 3. Cuentas de prueba
| Rol | Correo | Contraseña |
|---|---|---|
| Administrador | admin@posta.pe | Admin123! |
| Médico | medico@posta.pe | Medico123! |
| Enfermería | enfermera@posta.pe | Enfermera123! |
| Recepción | recepcion@posta.pe | Recepcion123! |

## 4. Permisos por rol
| Módulo | Admin | Médico | Enfermería | Recepción |
|---|:-:|:-:|:-:|:-:|
| Dashboard | ✔ | ✔ | ✔ | ✔ (sin datos clínicos) |
| Pacientes (ver/crear/editar) | ✔ | ✔ | ✔ | ✔ (sin alergias/antecedentes) |
| Pacientes (eliminar) | ✔ | – | – | – |
| Consultas / historia clínica (ver) | ✔ | ✔ | ✔ | – |
| Consultas (crear/editar) | ✔ | ✔ (solo las suyas) | – | – |
| Consultas (eliminar) | ✔ | – | – | – |
| Citas (crear/editar) | ✔ | ✔ | ✔ | ✔ |
| Citas (eliminar) | ✔ | – | – | ✔ |
| Usuarios y Bitácora | ✔ | – | – | – |

## 5. Endpoints principales (`/api`)
- `POST /auth/login` · `GET /auth/me` · `PUT /auth/profile` · `PUT /auth/password`
- `GET|POST /patients` · `GET|PUT|DELETE /patients/:id`
- `GET|POST /consultations` · `GET|PUT|DELETE /consultations/:id`
- `GET|POST /appointments` · `PUT|DELETE /appointments/:id`
- `GET|POST /users` · `PUT|DELETE /users/:id` · `GET /users/doctors`
- `GET /stats` · `GET /audit`

Todas (excepto login) requieren `Authorization: Bearer <token>`.

## 6. Despliegue (Versión 4)
1. **Base de datos:** crea un clúster gratis en MongoDB Atlas, un usuario y habilita acceso de red (0.0.0.0/0). Copia la cadena `mongodb+srv://...`.
2. **Backend (Render/Railway):** carpeta `backend`, build `npm install`, start `npm start`. Variables: `MONGODB_URI`, `JWT_SECRET` (larga y aleatoria), `CLIENT_URL` (URL del frontend, sin `/` final), `NODE_ENV=production`.
   Para cargar datos iniciales una vez: ejecuta `npm run seed` apuntando a Atlas desde tu PC.
3. **Frontend (Vercel/Netlify):** carpeta `frontend`, build `npm run build`, salida `dist`. Variable: `VITE_API_URL=https://tu-backend.onrender.com/api`.
   Ya incluye `vercel.json` y `public/_redirects` para que funcione React Router.
4. **Dominio propio:** agrégalo en Vercel/Netlify y añádelo también a `CLIENT_URL` del backend (puedes poner varios separados por coma).
5. **Importante:** cambia las contraseñas de las cuentas de prueba o elimina esos usuarios antes de publicar.

## 7. Seguridad implementada
Contraseñas con bcrypt (12 rondas) · JWT con expiración · control de acceso por rol en API y en la interfaz · helmet · CORS restringido · límite de intentos de login · validación en esquemas Mongoose · bitácora de auditoría.

## 8. Esquema SQL para XAMPP (opcional)
El archivo `database.sql` crea en MySQL/MariaDB la base `mediposta` y sus tablas para usuarios, pacientes, alergias, consultas, diagnósticos, tratamientos, citas, bitácora y contadores. Para importarlo, abre phpMyAdmin, selecciona **Importar** y carga ese archivo.

**Importante:** la API de este proyecto actualmente utiliza MongoDB/Mongoose. Importar `database.sql` crea el esquema relacional, pero no cambia la API para conectarse a MySQL; esa migración requiere modificar el backend.
