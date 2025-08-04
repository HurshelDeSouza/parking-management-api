const express = require('express');
const bcrypt = require('bcryptjs');
const pool = require('../database/connection');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');
const { validate, validateParams, schemas } = require('../utils/validation');
const logActivity = require('../middleware/logger');

const router = express.Router();

// Obtener perfil del usuario actual
router.get('/profile',
  authenticateToken,
  async (req, res, next) => {
    try {
      const result = await pool.query(
        'SELECT id, email, name, phone, role, created_at FROM users WHERE id = $1',
        [req.user.id]
      );

      if (result.rows.length === 0) {
        return res.status(404).json({ error: 'Usuario no encontrado' });
      }

      res.json({
        user: result.rows[0]
      });
    } catch (error) {
      next(error);
    }
  }
);

// Actualizar detalles de usuario (Caso de uso 3)
router.put('/:id',
  authenticateToken,
  authorizeRoles('admin'),
  validateParams(schemas.idParam),
  validate(schemas.userUpdate),
  logActivity('USER_UPDATE', 'user'),
  async (req, res, next) => {
    try {
      const userId = req.params.id;
      const { name, phone, email } = req.body;

      // Verificar que el usuario existe
      const userExists = await pool.query(
        'SELECT id FROM users WHERE id = $1',
        [userId]
      );

      if (userExists.rows.length === 0) {
        return res.status(404).json({ error: 'Usuario no encontrado' });
      }

      // Si se está actualizando el email, verificar que no esté en uso
      if (email) {
        const emailExists = await pool.query(
          'SELECT id FROM users WHERE email = $1 AND id != $2',
          [email, userId]
        );

        if (emailExists.rows.length > 0) {
          return res.status(409).json({ error: 'El email ya está en uso' });
        }
      }

      // Construir query dinámicamente
      const updates = [];
      const values = [];
      let paramCount = 1;

      if (name) {
        updates.push(`name = $${paramCount}`);
        values.push(name);
        paramCount++;
      }

      if (phone) {
        updates.push(`phone = $${paramCount}`);
        values.push(phone);
        paramCount++;
      }

      if (email) {
        updates.push(`email = $${paramCount}`);
        values.push(email);
        paramCount++;
      }

      if (updates.length === 0) {
        return res.status(400).json({ error: 'No hay campos para actualizar' });
      }

      updates.push(`updated_at = CURRENT_TIMESTAMP`);
      values.push(userId);

      const query = `
        UPDATE users 
        SET ${updates.join(', ')} 
        WHERE id = $${paramCount}
        RETURNING id, email, name, phone, role, created_at, updated_at
      `;

      const result = await pool.query(query, values);

      res.json({
        message: 'Usuario actualizado exitosamente',
        user: result.rows[0]
      });
    } catch (error) {
      next(error);
    }
  }
);

// Actualizar perfil propio
router.put('/profile/update',
  authenticateToken,
  validate(schemas.userUpdate),
  logActivity('PROFILE_UPDATE', 'user'),
  async (req, res, next) => {
    try {
      const userId = req.user.id;
      const { name, phone, email } = req.body;

      // Si se está actualizando el email, verificar que no esté en uso
      if (email) {
        const emailExists = await pool.query(
          'SELECT id FROM users WHERE email = $1 AND id != $2',
          [email, userId]
        );

        if (emailExists.rows.length > 0) {
          return res.status(409).json({ error: 'El email ya está en uso' });
        }
      }

      // Construir query dinámicamente
      const updates = [];
      const values = [];
      let paramCount = 1;

      if (name) {
        updates.push(`name = $${paramCount}`);
        values.push(name);
        paramCount++;
      }

      if (phone) {
        updates.push(`phone = $${paramCount}`);
        values.push(phone);
        paramCount++;
      }

      if (email) {
        updates.push(`email = $${paramCount}`);
        values.push(email);
        paramCount++;
      }

      if (updates.length === 0) {
        return res.status(400).json({ error: 'No hay campos para actualizar' });
      }

      updates.push(`updated_at = CURRENT_TIMESTAMP`);
      values.push(userId);

      const query = `
        UPDATE users 
        SET ${updates.join(', ')} 
        WHERE id = $${paramCount}
        RETURNING id, email, name, phone, role, created_at, updated_at
      `;

      const result = await pool.query(query, values);

      res.json({
        message: 'Perfil actualizado exitosamente',
        user: result.rows[0]
      });
    } catch (error) {
      next(error);
    }
  }
);

// Obtener todos los usuarios (solo admin)
router.get('/',
  authenticateToken,
  authorizeRoles('admin'),
  async (req, res, next) => {
    try {
      const { page = 1, limit = 10, role } = req.query;
      const offset = (page - 1) * limit;

      let query = `
        SELECT id, email, name, phone, role, created_at, updated_at
        FROM users
      `;
      
      const params = [];
      
      if (role) {
        query += ' WHERE role = $1';
        params.push(role);
      }
      
      query += ' ORDER BY created_at DESC LIMIT $' + (params.length + 1) + ' OFFSET $' + (params.length + 2);
      params.push(limit, offset);

      const result = await pool.query(query, params);

      // Obtener total de usuarios para paginación
      let countQuery = 'SELECT COUNT(*) FROM users';
      let countParams = [];
      
      if (role) {
        countQuery += ' WHERE role = $1';
        countParams.push(role);
      }

      const countResult = await pool.query(countQuery, countParams);
      const total = parseInt(countResult.rows[0].count);

      res.json({
        users: result.rows,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total: total,
          pages: Math.ceil(total / limit)
        }
      });
    } catch (error) {
      next(error);
    }
  }
);

// Eliminar usuario (solo admin)
router.delete('/:id',
  authenticateToken,
  authorizeRoles('admin'),
  validateParams(schemas.idParam),
  logActivity('USER_DELETE', 'user'),
  async (req, res, next) => {
    try {
      const userId = req.params.id;

      // No permitir que el admin se elimine a sí mismo
      if (parseInt(userId) === req.user.id) {
        return res.status(400).json({ error: 'No puedes eliminar tu propia cuenta' });
      }

      // Verificar que el usuario existe
      const userExists = await pool.query(
        'SELECT id, name FROM users WHERE id = $1',
        [userId]
      );

      if (userExists.rows.length === 0) {
        return res.status(404).json({ error: 'Usuario no encontrado' });
      }

      // Eliminar usuario (las reservas se eliminarán en cascada)
      await pool.query('DELETE FROM users WHERE id = $1', [userId]);

      res.json({
        message: 'Usuario eliminado exitosamente',
        deleted_user: userExists.rows[0]
      });
    } catch (error) {
      next(error);
    }
  }
);

module.exports = router;