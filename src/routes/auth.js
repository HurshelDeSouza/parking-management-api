const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../database/connection');
const { validate, schemas } = require('../utils/validation');
const logActivity = require('../middleware/logger');

const router = express.Router();

// Registro de usuario
router.post('/register', 
  validate(schemas.userRegistration),
  logActivity('USER_REGISTER', 'user'),
  async (req, res, next) => {
    try {
      const { email, password, name, phone, role = 'client' } = req.body;

      // Verificar si el usuario ya existe
      const existingUser = await pool.query(
        'SELECT id FROM users WHERE email = $1',
        [email]
      );

      if (existingUser.rows.length > 0) {
        return res.status(409).json({ error: 'El usuario ya existe' });
      }

      // Hash de la contraseña
      const hashedPassword = await bcrypt.hash(password, 10);

      // Crear usuario
      const result = await pool.query(
        `INSERT INTO users (email, password, name, phone, role) 
         VALUES ($1, $2, $3, $4, $5) 
         RETURNING id, email, name, phone, role, created_at`,
        [email, hashedPassword, name, phone, role]
      );

      const user = result.rows[0];

      // Generar JWT
      const token = jwt.sign(
        { userId: user.id, email: user.email, role: user.role },
        process.env.JWT_SECRET,
        { expiresIn: process.env.JWT_EXPIRES_IN }
      );

      res.status(201).json({
        message: 'Usuario registrado exitosamente',
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          phone: user.phone,
          role: user.role,
          created_at: user.created_at
        },
        token
      });
    } catch (error) {
      next(error);
    }
  }
);

// Login de usuario
router.post('/login',
  validate(schemas.userLogin),
  logActivity('USER_LOGIN', 'user'),
  async (req, res, next) => {
    try {
      const { email, password } = req.body;

      // Buscar usuario
      const result = await pool.query(
        'SELECT id, email, password, name, phone, role FROM users WHERE email = $1',
        [email]
      );

      if (result.rows.length === 0) {
        return res.status(401).json({ error: 'Credenciales inválidas' });
      }

      const user = result.rows[0];

      // Verificar contraseña
      const isValidPassword = await bcrypt.compare(password, user.password);
      if (!isValidPassword) {
        return res.status(401).json({ error: 'Credenciales inválidas' });
      }

      // Generar JWT
      const token = jwt.sign(
        { userId: user.id, email: user.email, role: user.role },
        process.env.JWT_SECRET,
        { expiresIn: process.env.JWT_EXPIRES_IN }
      );

      res.json({
        message: 'Login exitoso',
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          phone: user.phone,
          role: user.role
        },
        token
      });
    } catch (error) {
      next(error);
    }
  }
);

module.exports = router;