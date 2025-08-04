const request = require('supertest');
const app = require('../../src/app');
const pool = require('../../src/database/connection');
const createTables = require('../../src/database/migrate');
const seedData = require('../../src/database/seed');

describe('Parking E2E Tests - Caso de uso 2', () => {
  let employeeToken;
  let adminToken;
  let clientToken;

  beforeAll(async () => {
    // Crear tablas y datos de prueba
    await createTables();
    await seedData();

    // Obtener tokens de autenticación
    const employeeLogin = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'employee@parking.com',
        password: 'employee123'
      });
    employeeToken = employeeLogin.body.token;

    const adminLogin = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'admin@parking.com',
        password: 'admin123'
      });
    adminToken = adminLogin.body.token;

    const clientLogin = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'client@parking.com',
        password: 'client123'
      });
    clientToken = clientLogin.body.token;
  });

  afterAll(async () => {
    // Limpiar datos de prueba
    await pool.query('DELETE FROM reservations');
  });

  describe('GET /api/parking/occupancy', () => {
    test('Empleado debe poder consultar la ocupación del parking', async () => {
      const response = await request(app)
        .get('/api/parking/occupancy')
        .set('Authorization', `Bearer ${employeeToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('timestamp');
      expect(response.body).toHaveProperty('statistics');
      expect(response.body.statistics).toHaveProperty('total_spots');
      expect(response.body.statistics).toHaveProperty('occupied_spots');
      expect(response.body.statistics).toHaveProperty('available_spots');
      expect(response.body.statistics).toHaveProperty('occupancy_percentage');
      expect(response.body).toHaveProperty('active_reservations');
      expect(response.body).toHaveProperty('available_spots');

      // Verificar que los números son consistentes
      const stats = response.body.statistics;
      expect(stats.total_spots).toBe(stats.occupied_spots + stats.available_spots);
    });

    test('Admin debe poder consultar la ocupación del parking', async () => {
      const response = await request(app)
        .get('/api/parking/occupancy')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('statistics');
      expect(response.body.statistics.total_spots).toBe(50); // 50 plazas creadas en seed
    });

    test('Cliente no debe poder consultar la ocupación del parking', async () => {
      await request(app)
        .get('/api/parking/occupancy')
        .set('Authorization', `Bearer ${clientToken}`)
        .expect(403);
    });

    test('Debe fallar sin token de autenticación', async () => {
      await request(app)
        .get('/api/parking/occupancy')
        .expect(401);
    });

    test('Debe mostrar ocupación correcta con reservas activas', async () => {
      // Crear algunas reservas activas
      const now = new Date();
      const startTime = new Date(now.getTime() - 30 * 60 * 1000).toISOString(); // 30 min atrás
      const endTime = new Date(now.getTime() + 30 * 60 * 1000).toISOString(); // 30 min adelante

      // Crear 3 reservas activas
      for (let i = 0; i < 3; i++) {
        await request(app)
          .post('/api/reservations')
          .set('Authorization', `Bearer ${clientToken}`)
          .send({
            vehicle_plate: `ACTIVE${i}`,
            vehicle_model: 'Test Vehicle',
            start_time: startTime,
            end_time: endTime
          });
      }

      const response = await request(app)
        .get('/api/parking/occupancy')
        .set('Authorization', `Bearer ${employeeToken}`)
        .expect(200);

      expect(response.body.statistics.occupied_spots).toBeGreaterThanOrEqual(3);
      expect(response.body.active_reservations.length).toBeGreaterThanOrEqual(3);
      expect(response.body.statistics.available_spots).toBeLessThanOrEqual(47);
    });
  });

  describe('GET /api/parking/spots', () => {
    test('Debe obtener todas las plazas con su estado', async () => {
      const response = await request(app)
        .get('/api/parking/spots')
        .set('Authorization', `Bearer ${employeeToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('spots');
      expect(Array.isArray(response.body.spots)).toBe(true);
      expect(response.body.spots.length).toBe(50);

      // Verificar estructura de cada plaza
      const spot = response.body.spots[0];
      expect(spot).toHaveProperty('id');
      expect(spot).toHaveProperty('spot_number');
      expect(spot).toHaveProperty('is_available');
      expect(spot).toHaveProperty('is_currently_occupied');
    });
  });

  describe('GET /api/parking/spots/:spotNumber', () => {
    test('Debe obtener detalles de una plaza específica', async () => {
      const response = await request(app)
        .get('/api/parking/spots/A01')
        .set('Authorization', `Bearer ${employeeToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('spot');
      expect(response.body).toHaveProperty('current_reservation');
      expect(response.body).toHaveProperty('upcoming_reservations');
      expect(response.body).toHaveProperty('is_currently_occupied');
      expect(response.body.spot.spot_number).toBe('A01');
    });

    test('Debe fallar con plaza inexistente', async () => {
      await request(app)
        .get('/api/parking/spots/INVALID')
        .set('Authorization', `Bearer ${employeeToken}`)
        .expect(404);
    });
  });
});