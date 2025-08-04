# 📊 Modelo de Datos del Negocio - Parking Management API

## 🗂️ Diagrama de Entidades y Relaciones

```
┌─────────────────┐       ┌─────────────────┐       ┌─────────────────┐
│     USERS       │       │  PARKING_SPOTS  │       │  RESERVATIONS   │
├─────────────────┤       ├─────────────────┤       ├─────────────────┤
│ id (PK)         │◄──────┤ id (PK)         │◄──────┤ id (PK)         │
│ email (UNIQUE)  │       │ spot_number     │       │ user_id (FK)    │
│ password        │       │ is_available    │       │ spot_id (FK)    │
│ name            │       │ created_at      │       │ vehicle_plate   │
│ phone           │       └─────────────────┘       │ vehicle_model   │
│ role            │                                 │ start_time      │
│ created_at      │       ┌─────────────────┐       │ end_time        │
│ updated_at      │       │ ACTIVITY_LOGS   │       │ status          │
└─────────────────┘       ├─────────────────┤       │ created_at      │
                          │ id (PK)         │       │ updated_at      │
                          │ user_id (FK)    │◄──────┤                 │
                          │ action          │       └─────────────────┘
                          │ entity_type     │
                          │ entity_id       │
                          │ details (JSON)  │
                          │ ip_address      │
                          │ user_agent      │
                          │ created_at      │
                          └─────────────────┘
```

## 📋 Descripción de Entidades

### 👥 **USERS** (Usuarios del sistema)
Almacena información de todos los usuarios del sistema con diferentes roles.

| Campo | Tipo | Descripción | Restricciones |
|-------|------|-------------|---------------|
| `id` | SERIAL | Identificador único del usuario | PRIMARY KEY |
| `email` | VARCHAR(255) | Correo electrónico del usuario | UNIQUE, NOT NULL |
| `password` | VARCHAR(255) | Contraseña hasheada con bcrypt | NOT NULL |
| `name` | VARCHAR(255) | Nombre completo del usuario | NOT NULL |
| `phone` | VARCHAR(20) | Número de teléfono | NULLABLE |
| `role` | VARCHAR(20) | Rol del usuario | DEFAULT 'client', CHECK (admin, employee, client) |
| `created_at` | TIMESTAMP | Fecha de creación del registro | DEFAULT CURRENT_TIMESTAMP |
| `updated_at` | TIMESTAMP | Fecha de última actualización | DEFAULT CURRENT_TIMESTAMP |

**Roles disponibles:**
- `admin`: Acceso completo al sistema
- `employee`: Puede consultar ocupación y gestionar reservas
- `client`: Puede crear y gestionar sus propias reservas

### 🚗 **PARKING_SPOTS** (Plazas de aparcamiento)
Representa las plazas físicas disponibles en el parking.

| Campo | Tipo | Descripción | Restricciones |
|-------|------|-------------|---------------|
| `id` | SERIAL | Identificador único de la plaza | PRIMARY KEY |
| `spot_number` | VARCHAR(10) | Número identificador de la plaza | UNIQUE, NOT NULL |
| `is_available` | BOOLEAN | Indica si la plaza está disponible | DEFAULT true |
| `created_at` | TIMESTAMP | Fecha de creación del registro | DEFAULT CURRENT_TIMESTAMP |

**Formato de numeración:** A01, A02, ..., A50 (50 plazas totales)

### 📅 **RESERVATIONS** (Reservas de plazas)
Gestiona las reservas realizadas por los usuarios.

| Campo | Tipo | Descripción | Restricciones |
|-------|------|-------------|---------------|
| `id` | SERIAL | Identificador único de la reserva | PRIMARY KEY |
| `user_id` | INTEGER | ID del usuario que realiza la reserva | FOREIGN KEY → users(id) |
| `spot_id` | INTEGER | ID de la plaza reservada | FOREIGN KEY → parking_spots(id) |
| `vehicle_plate` | VARCHAR(20) | Matrícula del vehículo | NOT NULL |
| `vehicle_model` | VARCHAR(100) | Modelo del vehículo | NULLABLE |
| `start_time` | TIMESTAMP | Fecha y hora de inicio de la reserva | NOT NULL |
| `end_time` | TIMESTAMP | Fecha y hora de fin de la reserva | NOT NULL |
| `status` | VARCHAR(20) | Estado de la reserva | DEFAULT 'active', CHECK (active, completed, cancelled) |
| `created_at` | TIMESTAMP | Fecha de creación de la reserva | DEFAULT CURRENT_TIMESTAMP |
| `updated_at` | TIMESTAMP | Fecha de última actualización | DEFAULT CURRENT_TIMESTAMP |

**Estados de reserva:**
- `active`: Reserva activa
- `completed`: Reserva completada
- `cancelled`: Reserva cancelada

### 📝 **ACTIVITY_LOGS** (Logs de actividad)
Registra todas las actividades importantes del sistema para auditoría.

| Campo | Tipo | Descripción | Restricciones |
|-------|------|-------------|---------------|
| `id` | SERIAL | Identificador único del log | PRIMARY KEY |
| `user_id` | INTEGER | ID del usuario que realizó la acción | FOREIGN KEY → users(id) |
| `action` | VARCHAR(100) | Tipo de acción realizada | NOT NULL |
| `entity_type` | VARCHAR(50) | Tipo de entidad afectada | NOT NULL |
| `entity_id` | INTEGER | ID de la entidad afectada | NULLABLE |
| `details` | JSONB | Detalles adicionales de la acción | NULLABLE |
| `ip_address` | INET | Dirección IP del usuario | NULLABLE |
| `user_agent` | TEXT | User agent del navegador | NULLABLE |
| `created_at` | TIMESTAMP | Fecha y hora de la acción | DEFAULT CURRENT_TIMESTAMP |

**Tipos de acciones registradas:**
- `USER_REGISTER`: Registro de nuevo usuario
- `USER_LOGIN`: Inicio de sesión
- `USER_UPDATE`: Actualización de usuario
- `PROFILE_UPDATE`: Actualización de perfil propio
- `RESERVATION_CREATE`: Creación de reserva
- `RESERVATION_CANCEL`: Cancelación de reserva

## 🔗 Relaciones entre Entidades

### 1. **Users → Reservations** (1:N)
- Un usuario puede tener múltiples reservas
- Una reserva pertenece a un solo usuario
- Relación: `reservations.user_id → users.id`
- Acción en eliminación: `CASCADE` (si se elimina un usuario, se eliminan sus reservas)

### 2. **Parking_Spots → Reservations** (1:N)
- Una plaza puede tener múltiples reservas (en diferentes momentos)
- Una reserva corresponde a una sola plaza
- Relación: `reservations.spot_id → parking_spots.id`
- Acción en eliminación: `CASCADE` (si se elimina una plaza, se eliminan sus reservas)

### 3. **Users → Activity_Logs** (1:N)
- Un usuario puede generar múltiples logs de actividad
- Un log pertenece a un solo usuario
- Relación: `activity_logs.user_id → users.id`
- Acción en eliminación: `SET NULL` (si se elimina un usuario, los logs se mantienen pero sin referencia)

## 📊 Índices para Optimización

### Índices Implementados:
```sql
-- Optimización para consultas de reservas por usuario
CREATE INDEX idx_reservations_user_id ON reservations(user_id);

-- Optimización para consultas de reservas por plaza
CREATE INDEX idx_reservations_spot_id ON reservations(spot_id);

-- Optimización para consultas de disponibilidad por tiempo
CREATE INDEX idx_reservations_start_time ON reservations(start_time);

-- Optimización para consultas de logs por usuario
CREATE INDEX idx_activity_logs_user_id ON activity_logs(user_id);

-- Optimización para consultas de logs por fecha
CREATE INDEX idx_activity_logs_created_at ON activity_logs(created_at);
```

## 🔒 Restricciones de Integridad

### Restricciones CHECK:
1. **Users.role**: Solo permite valores 'admin', 'employee', 'client'
2. **Reservations.status**: Solo permite valores 'active', 'completed', 'cancelled'

### Restricciones UNIQUE:
1. **Users.email**: Cada email debe ser único en el sistema
2. **Parking_spots.spot_number**: Cada número de plaza debe ser único

### Restricciones de Validación a Nivel de Aplicación:
1. **Email**: Formato válido de correo electrónico
2. **Password**: Mínimo 6 caracteres
3. **Phone**: Solo números y caracteres válidos (+, -, espacios, paréntesis)
4. **Vehicle_plate**: Entre 3 y 20 caracteres
5. **Fechas**: start_time debe ser futura y end_time posterior a start_time

## 📈 Casos de Uso del Modelo

### 1. **Verificación de Disponibilidad**
```sql
-- Buscar plazas disponibles en un rango de tiempo
SELECT ps.id, ps.spot_number 
FROM parking_spots ps
WHERE ps.is_available = true
AND ps.id NOT IN (
  SELECT DISTINCT r.spot_id 
  FROM reservations r 
  WHERE r.status = 'active'
  AND (
    (r.start_time <= ? AND r.end_time > ?) OR
    (r.start_time < ? AND r.end_time >= ?) OR
    (r.start_time >= ? AND r.end_time <= ?)
  )
);
```

### 2. **Estadísticas de Ocupación**
```sql
-- Obtener estadísticas actuales del parking
SELECT 
  COUNT(*) as total_spots,
  COUNT(CASE WHEN is_available = true THEN 1 END) as available_spots,
  COUNT(CASE WHEN is_available = false THEN 1 END) as occupied_spots
FROM parking_spots;
```

### 3. **Auditoría de Actividades**
```sql
-- Obtener logs de actividad con información del usuario
SELECT 
  al.*,
  u.name as user_name,
  u.email as user_email
FROM activity_logs al
LEFT JOIN users u ON al.user_id = u.id
WHERE al.created_at >= ?
ORDER BY al.created_at DESC;
```

## 🚀 Escalabilidad y Consideraciones Futuras

### Posibles Extensiones:
1. **Tabla de Tarifas**: Para gestionar precios por tiempo/tipo de vehículo
2. **Tabla de Pagos**: Para registrar transacciones financieras
3. **Tabla de Vehículos**: Para gestionar múltiples vehículos por usuario
4. **Tabla de Notificaciones**: Para alertas y recordatorios
5. **Particionado**: Por fechas para mejorar rendimiento en logs históricos

### Optimizaciones Futuras:
1. **Índices compuestos** para consultas complejas
2. **Vistas materializadas** para estadísticas frecuentes
3. **Archivado automático** de logs antiguos
4. **Réplicas de lectura** para consultas de solo lectura