const request = require('supertest');
const app = require('../../src/app');
const pool = require('../../src/database/connection');
const createTables = require('../../src/database/migrate');
const seedData = require('../../src/database/seed');

describe('Reservations E2E Tests - Caso de uso 1', () => {
  let clientToken;
  let adminToken;

  beforeAll(async () => {
    // Crear tablas y datos de prueba
    await createTables();
    await seedData();

    // Obtener tokens de autenticación
    const clientLogin = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'client@parking.com',
        password: 'client123'
      });
    clientToken = clientLogin.body.token;

    const adminLogin = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'admin@parking.com',
        password: 'admin123'
      });
    adminToken = adminLogin.body.token;
  });

  afterAll(async () => {
    // Limpiar datos de prueba
    await pool.query('DELETE FROM reservations');
    await pool.query("DELETE FROM users WHERE email LIKE '%test%'");
  });

  describe('POST /api/reservations', () => {
    test('Debe crear una reserva exitosamente', async () => {
      const reservationData = {
        vehicle_plate: 'ABC123',
        vehicle_model: 'Toyota Corolla',
        start_time: new Date(Date.now() + 60 * 60 * 1000).toISOString(), // 1 hora en el futuro
        end_time: new Date(Date.now() + 3 * 60 * 60 * 1000).toISOString() // 3 horas en el futuro
      };

      const response = await request(app)
        .post('/api/reservations')
        .set('Authorization', `Bearer ${clientToken}`)
        .send(reservationData)
        .expect(201);

      expect(response.body.message).toBe('Reserva creada exitosamente');
      expect(response.body.reservation).toHaveProperty('id');
      expect(response.body.reservation.vehicle_plate).toBe('ABC123');
      expect(response.body.reservation.status).toBe('active');
      expect(response.body.reservation).toHaveProperty('spot_number');
    });

    test('Debe fallar si no hay token de autenticación', async () => {
      const reservationData = {
        vehicle_plate: 'XYZ789',
        vehicle_model: 'Honda Civic',
        start_time: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
        end_time: new Date(Date.now() + 3 * 60 * 60 * 1000).toISOString()
      };

      await request(app)
        .post('/api/reservations')
        .send(reservationData)
        .expect(401);
    });

    test('Debe fallar con datos inválidos', async () => {
      const invalidData = {
        vehicle_plate: '', // Matrícula vacía
        start_time: new Date(Date.now() - 60 * 60 * 1000).toISOString(), // Fecha pasada
        end_time: new Date(Date.now() + 60 * 60 * 1000).toISOString()
      };

      const response = await request(app)
        .post('/api/reservations')
        .set('Authorization', `Bearer ${clientToken}`)
        .send(invalidData)
        .expect(400);

      expect(response.body.error).toBe('Datos de entrada no válidos');
    });

    test('Debe verificar disponibilidad de plazas', async () => {
      // Crear múltiples reservas para ocupar todas las plazas
      const startTime = new Date(Date.now() + 4 * 60 * 60 * 1000).toISOString();
      const endTime = new Date(Date.now() + 6 * 60 * 60 * 1000).toISOString();

      // Crear 50 reservas (todas las plazas disponibles)
      const promises = [];
      for (let i = 0; i < 50; i++) {
        promises.push(
          request(app)
            .post('/api/reservations')
            .set('Authorization', `Bearer ${clientToken}`)
            .send({
              vehicle_plate: `TEST${i.toString().padStart(3, '0')}`,
              vehicle_model: 'Test Vehicle',
              start_time: startTime,
              end_time: endTime
            })
        );
      }

      await Promise.all(promises);

      // Intentar crear una reserva más
      const response = await request(app)
        .post('/api/reservations')
        .set('Authorization', `Bearer ${clientToken}`)
        .send({
          vehicle_plate: 'OVERFLOW',
          vehicle_model: 'Test Vehicle',
          start_time: startTime,
          end_time: endTime
        })
        .expect(409);

      expect(response.body.error).toBe('No hay plazas disponibles para el horario solicitado');
    });
  });

  describe('GET /api/reservations/my-reservations', () => {
    test('Debe obtener las reservas del usuario actual', async () => {
      const response = await request(app)
        .get('/api/reservations/my-reservations')
        .set('Authorization', `Bearer ${clientToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('reservations');
      expect(Array.isArray(response.body.reservations)).toBe(true);
    });
  });

  describe('PATCH /api/reservations/:id/cancel', () => {
    test('Debe cancelar una reserva exitosamente', async () => {
      // Crear una reserva primero
      const reservationData = {
        vehicle_plate: 'CANCEL123',
        vehicle_model: 'Test Cancel',
        start_time: new Date(Date.now() + 7 * 60 * 60 * 1000).toISOString(),
        end_time: new Date(Date.now() + 9 * 60 * 60 * 1000).toISOString()
      };

      const createResponse = await request(app)
        .post('/api/reservations')
        .set('Authorization', `Bearer ${clientToken}`)
        .send(reservationData);

      const reservationId = createResponse.body.reservation.id;

      // Cancelar la reserva
      const response = await request(app)
        .patch(`/api/reservations/${reservationId}/cancel`)
        .set('Authorization', `Bearer ${clientToken}`)
        .expect(200);

      expect(response.body.message).toBe('Reserva cancelada exitosamente');
      expect(response.body.reservation.status).toBe('cancelled');
    });
  });
});