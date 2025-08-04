const request = require('supertest');
const app = require('../../src/app');
const pool = require('../../src/database/connection');
const createTables = require('../../src/database/migrate');
const seedData = require('../../src/database/seed');

describe('Users E2E Tests - Caso de uso 3', () => {
  let adminToken;
  let clientToken;
  let testUserId;

  beforeAll(async () => {
    // Crear tablas y datos de prueba
    await createTables();
    await seedData();

    // Obtener tokens de autenticación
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

    // Crear un usuario de prueba para actualizar
    const testUser = await request(app)
      .post('/api/auth/register')
      .send({
        email: 'test.user@parking.com',
        password: 'test123',
        name: 'Usuario Test',
        phone: '123456789',
        role: 'client'
      });
    testUserId = testUser.body.user.id;
  });

  afterAll(async () => {
    // Limpiar datos de prueba
    await pool.query("DELETE FROM users WHERE email LIKE '%test%'");
  });

  describe('PUT /api/users/:id', () => {
    test('Admin debe poder actualizar detalles de un usuario', async () => {
      const updateData = {
        name: 'Usuario Test Actualizado',
        phone: '987654321',
        email: 'test.updated@parking.com'
      };

      const response = await request(app)
        .put(`/api/users/${testUserId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send(updateData)
        .expect(200);

      expect(response.body.message).toBe('Usuario actualizado exitosamente');
      expect(response.body.user.name).toBe('Usuario Test Actualizado');
      expect(response.body.user.phone).toBe('987654321');
      expect(response.body.user.email).toBe('test.updated@parking.com');
      expect(response.body.user).toHaveProperty('updated_at');
    });

    test('Admin debe poder actualizar solo algunos campos', async () => {
      const updateData = {
        name: 'Solo Nombre Actualizado'
      };

      const response = await request(app)
        .put(`/api/users/${testUserId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send(updateData)
        .expect(200);

      expect(response.body.user.name).toBe('Solo Nombre Actualizado');
      // El email debe seguir siendo el anterior
      expect(response.body.user.email).toBe('test.updated@parking.com');
    });

    test('Debe fallar si el usuario no existe', async () => {
      const updateData = {
        name: 'Usuario Inexistente'
      };

      await request(app)
        .put('/api/users/99999')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(updateData)
        .expect(404);
    });

    test('Debe fallar si el email ya está en uso', async () => {
      const updateData = {
        email: 'admin@parking.com' // Email ya existente
      };

      const response = await request(app)
        .put(`/api/users/${testUserId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send(updateData)
        .expect(409);

      expect(response.body.error).toBe('El email ya está en uso');
    });

    test('Cliente no debe poder actualizar otros usuarios', async () => {
      const updateData = {
        name: 'Intento de Hack'
      };

      await request(app)
        .put(`/api/users/${testUserId}`)
        .set('Authorization', `Bearer ${clientToken}`)
        .send(updateData)
        .expect(403);
    });

    test('Debe fallar sin token de autenticación', async () => {
      const updateData = {
        name: 'Sin Auth'
      };

      await request(app)
        .put(`/api/users/${testUserId}`)
        .send(updateData)
        .expect(401);
    });

    test('Debe validar datos de entrada', async () => {
      const invalidData = {
        name: 'A', // Muy corto
        email: 'email-invalido' // Email inválido
      };

      const response = await request(app)
        .put(`/api/users/${testUserId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send(invalidData)
        .expect(400);

      expect(response.body.error).toBe('Datos de entrada no válidos');
    });

    test('Debe fallar si no hay campos para actualizar', async () => {
      const response = await request(app)
        .put(`/api/users/${testUserId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({})
        .expect(400);

      expect(response.body.error).toBe('No hay campos para actualizar');
    });
  });

  describe('PUT /api/users/profile/update', () => {
    test('Usuario debe poder actualizar su propio perfil', async () => {
      const updateData = {
        name: 'Cliente Actualizado',
        phone: '555-0123'
      };

      const response = await request(app)
        .put('/api/users/profile/update')
        .set('Authorization', `Bearer ${clientToken}`)
        .send(updateData)
        .expect(200);

      expect(response.body.message).toBe('Perfil actualizado exitosamente');
      expect(response.body.user.name).toBe('Cliente Actualizado');
      expect(response.body.user.phone).toBe('555-0123');
    });
  });

  describe('GET /api/users', () => {
    test('Admin debe poder obtener lista de usuarios', async () => {
      const response = await request(app)
        .get('/api/users')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('users');
      expect(response.body).toHaveProperty('pagination');
      expect(Array.isArray(response.body.users)).toBe(true);
      expect(response.body.users.length).toBeGreaterThan(0);

      // Verificar estructura de usuario
      const user = response.body.users[0];
      expect(user).toHaveProperty('id');
      expect(user).toHaveProperty('email');
      expect(user).toHaveProperty('name');
      expect(user).toHaveProperty('role');
      expect(user).not.toHaveProperty('password'); // No debe incluir password
    });

    test('Debe soportar filtrado por rol', async () => {
      const response = await request(app)
        .get('/api/users?role=admin')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body.users.every(user => user.role === 'admin')).toBe(true);
    });

    test('Cliente no debe poder obtener lista de usuarios', async () => {
      await request(app)
        .get('/api/users')
        .set('Authorization', `Bearer ${clientToken}`)
        .expect(403);
    });
  });

  describe('GET /api/users/profile', () => {
    test('Usuario debe poder obtener su propio perfil', async () => {
      const response = await request(app)
        .get('/api/users/profile')
        .set('Authorization', `Bearer ${clientToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('user');
      expect(response.body.user).toHaveProperty('id');
      expect(response.body.user).toHaveProperty('email');
      expect(response.body.user).toHaveProperty('name');
      expect(response.body.user).toHaveProperty('role');
      expect(response.body.user).not.toHaveProperty('password');
    });
  });
});