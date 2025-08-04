const pool = require('../src/database/connection');

// Configuración global para tests
beforeAll(async () => {
  // Configurar variables de entorno para testing
  process.env.NODE_ENV = 'test';
  process.env.PORT = '0'; // Puerto aleatorio para pruebas
  process.env.JWT_SECRET = 'test-jwt-secret';
  process.env.JWT_EXPIRES_IN = '1h';
});

afterAll(async () => {
  // Cerrar conexión a la base de datos
  await pool.end();
});