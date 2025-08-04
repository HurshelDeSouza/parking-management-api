# 🚗 API de Gestión de Parking

Una API REST completa para la gestión de un sistema de parking con autenticación JWT, roles de usuario y reservas en tiempo real.

## 📋 Tabla de Contenidos

- [Características](#-características)
- [Tecnologías](#-tecnologías)
- [Instalación](#-instalación)
- [Configuración](#-configuración)
- [Uso](#-uso)
- [API Endpoints](#-api-endpoints)
- [Autenticación](#-autenticación)
- [Roles de Usuario](#-roles-de-usuario)
- [Casos de Uso](#-casos-de-uso)
- [Testing](#-testing)
- [Estructura del Proyecto](#-estructura-del-proyecto)
- [Contribución](#-contribución)

## ✨ Características

- 🔐 **Autenticación JWT** con roles de usuario
- 🚗 **Gestión de plazas de parking** (50 plazas disponibles)
- 📅 **Sistema de reservas** con validación de disponibilidad
- 📊 **Estadísticas en tiempo real** de ocupación
- 🛡️ **Middleware de seguridad** (Helmet, CORS, Rate Limiting)
- 📝 **Logging de actividades** para auditoría
- ✅ **Validación de datos** con Joi
- 🧪 **Suite completa de tests** (unitarios y E2E)
- 🐘 **Base de datos PostgreSQL** con migraciones

## 🛠 Tecnologías

- **Backend**: Node.js, Express.js
- **Base de datos**: PostgreSQL
- **Autenticación**: JWT (jsonwebtoken)
- **Validación**: Joi
- **Testing**: Jest, Supertest
- **Logging**: Winston
- **Seguridad**: Helmet, bcryptjs, express-rate-limit
- **Desarrollo**: Nodemon

## 🚀 Instalación

### Prerrequisitos

- Node.js (v14 o superior)
- PostgreSQL (v12 o superior)
- npm o yarn

### Pasos de instalación

1. **Clonar el repositorio**
   ```bash
   git clone <url-del-repositorio>
   cd parking-management-api
   ```

2. **Instalar dependencias**
   ```bash
   npm install
   ```

3. **Configurar variables de entorno**
   ```bash
   cp .env.example .env
   ```
   
   Edita el archivo `.env` con tus configuraciones:
   ```env
   # Database Configuration
   DB_HOST=localhost
   DB_PORT=5432
   DB_NAME=parking_db
   DB_USER=postgres
   DB_PASSWORD=tu_password
   
   # JWT Configuration
   JWT_SECRET=tu-super-secreto-jwt-key
   JWT_EXPIRES_IN=24h
   
   # Server Configuration
   PORT=3000
   NODE_ENV=development
   ```

4. **Configurar la base de datos**
   ```bash
   # Crear la base de datos
   createdb parking_db
   
   # Ejecutar migraciones
   npm run migrate
   
   # Poblar con datos iniciales
   npm run seed
   ```

## ⚙️ Configuración

### Base de datos

El proyecto incluye scripts para configurar automáticamente la base de datos:

- `npm run migrate` - Crea las tablas necesarias
- `npm run seed` - Inserta datos iniciales (usuarios y plazas)

### Usuarios por defecto

Después de ejecutar `npm run seed`, tendrás estos usuarios disponibles:

| Rol | Email | Contraseña |
|-----|-------|------------|
| Admin | admin@parking.com | admin123 |
| Empleado | employee@parking.com | employee123 |
| Cliente | client@parking.com | client123 |

## 🎯 Uso

### Desarrollo
```bash
npm run dev
```

### Producción
```bash
npm start
```

### Testing
```bash
# Todas las pruebas
npm test

# Pruebas E2E
npm run test:e2e
```

## 📡 API Endpoints

### Autenticación
- `POST /api/auth/login` - Iniciar sesión
- `POST /api/auth/register` - Registrar usuario (solo admin)

### Usuarios
- `GET /api/users` - Listar usuarios (admin/employee)
- `GET /api/users/:id` - Obtener usuario específico
- `PUT /api/users/:id` - Actualizar usuario
- `DELETE /api/users/:id` - Eliminar usuario (admin)

### Parking
- `GET /api/parking/spots` - Listar plazas disponibles
- `GET /api/parking/occupancy` - Estadísticas de ocupación

### Reservas
- `POST /api/reservations` - Crear reserva
- `GET /api/reservations` - Listar todas las reservas (admin/employee)
- `GET /api/reservations/my-reservations` - Mis reservas
- `PATCH /api/reservations/:id/cancel` - Cancelar reserva

### Logs
- `GET /api/logs` - Ver logs de actividad (admin)

### Health Check
- `GET /health` - Estado del servidor

## 🔐 Autenticación

La API utiliza JWT (JSON Web Tokens) para la autenticación. 

### Obtener token
```bash
POST /api/auth/login
Content-Type: application/json

{
  "email": "admin@parking.com",
  "password": "admin123"
}
```

### Usar token
```bash
Authorization: Bearer <tu-jwt-token>
```

## 👥 Roles de Usuario

### Admin
- Acceso completo a todas las funcionalidades
- Gestión de usuarios
- Ver todos los logs y reservas

### Employee (Empleado)
- Ver todas las reservas
- Gestión básica del parking
- Sin acceso a gestión de usuarios

### Client (Cliente)
- Crear y gestionar sus propias reservas
- Ver disponibilidad de plazas
- Acceso limitado a sus datos

## 📖 Casos de Uso

### Caso de Uso 1: Verificación de Disponibilidad
```bash
# El sistema asigna automáticamente la primera plaza disponible
POST /api/reservations
{
  "vehicle_plate": "ABC123",
  "vehicle_model": "Toyota Corolla",
  "start_time": "2025-08-04T08:00:00Z",
  "end_time": "2025-08-04T10:00:00Z"
}
```

### Caso de Uso 2: Estadísticas de Ocupación
```bash
GET /api/parking/occupancy
# Respuesta:
{
  "statistics": {
    "total_spots": 50,
    "occupied_spots": 5,
    "available_spots": 45,
    "occupancy_percentage": 10
  },
  "active_reservations": [...],
  "available_spots": [...]
}
```

### Caso de Uso 3: Gestión de Usuarios (Admin)
```bash
# Actualizar usuario
PUT /api/users/1
{
  "name": "Nuevo Nombre",
  "phone": "+1234567890"
}
```

## 🧪 Testing

El proyecto incluye una suite completa de tests:

### Estructura de tests
```
__tests__/
├── e2e/
│   ├── auth.test.js
│   ├── parking.test.js
│   ├── reservations.test.js
│   └── users.test.js
└── unit/
    └── (tests unitarios)
```

### Ejecutar tests
```bash
# Todos los tests
npm test

# Tests E2E específicos
npm run test:e2e

# Tests con coverage
npm test -- --coverage
```

## 📁 Estructura del Proyecto

```
parking-management-api/
├── src/
│   ├── database/
│   │   ├── connection.js      # Configuración de BD
│   │   ├── migrate.js         # Migraciones
│   │   └── seed.js           # Datos iniciales
│   ├── middleware/
│   │   ├── auth.js           # Autenticación y autorización
│   │   ├── errorHandler.js   # Manejo de errores
│   │   └── logger.js         # Logging de actividades
│   ├── routes/
│   │   ├── auth.js           # Rutas de autenticación
│   │   ├── parking.js        # Rutas de parking
│   │   ├── reservations.js   # Rutas de reservas
│   │   ├── users.js          # Rutas de usuarios
│   │   └── logs.js           # Rutas de logs
│   ├── utils/
│   │   ├── logger.js         # Configuración de Winston
│   │   └── validation.js     # Esquemas de validación
│   ├── app.js                # Configuración de Express
│   └── server.js             # Punto de entrada
├── __tests__/                # Tests E2E y unitarios
├── tests/
│   └── setup.js              # Configuración de tests
├── .env.example              # Variables de entorno ejemplo
├── jest.config.js            # Configuración de Jest
├── jest.e2e.config.js        # Configuración Jest E2E
└── package.json
```

## 🤝 Contribución

1. Fork el proyecto
2. Crea una rama para tu feature (`git checkout -b feature/AmazingFeature`)
3. Commit tus cambios (`git commit -m 'Add some AmazingFeature'`)
4. Push a la rama (`git push origin feature/AmazingFeature`)
5. Abre un Pull Request

### Estándares de código

- Usar ESLint para mantener consistencia
- Escribir tests para nuevas funcionalidades
- Documentar cambios en el README
- Seguir convenciones de commit semántico

## 📄 Licencia

Este proyecto está bajo la Licencia MIT. Ver el archivo `LICENSE` para más detalles.

## 🆘 Soporte

Si encuentras algún problema o tienes preguntas:

1. Revisa la documentación
2. Busca en los issues existentes
3. Crea un nuevo issue con detalles del problema

---

**Desarrollado con ❤️ para la gestión eficiente de parking**

## 📞 Contacto

Para consultas técnicas o soporte, contacta al equipo de desarrollo.

## 🔄 Actualizaciones

Consulta el [CHANGELOG.md](CHANGELOG.md) para ver el historial completo de cambios.