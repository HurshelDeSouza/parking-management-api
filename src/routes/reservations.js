const express = require('express');
const pool = require('../database/connection');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');
const { validate, validateParams, schemas } = require('../utils/validation');
const logActivity = require('../middleware/logger');

const router = express.Router();

// Crear reserva (Caso de uso 1)
router.post('/',
  authenticateToken,
  authorizeRoles('client', 'admin'),
  validate(schemas.reservation),
  logActivity('RESERVATION_CREATE', 'reservation'),
  async (req, res, next) => {
    const client = await pool.connect();
    
    try {
      await client.query('BEGIN');
      
      const { vehicle_plate, vehicle_model, start_time, end_time } = req.body;
      const userId = req.user.id;

      // Verificar disponibilidad de plazas
      const availableSpots = await client.query(`
        SELECT ps.id, ps.spot_number 
        FROM parking_spots ps
        WHERE ps.is_available = true
        AND ps.id NOT IN (
          SELECT DISTINCT r.spot_id 
          FROM reservations r 
          WHERE r.status = 'active'
          AND (
            (r.start_time <= $1 AND r.end_time > $1) OR
            (r.start_time < $2 AND r.end_time >= $2) OR
            (r.start_time >= $1 AND r.end_time <= $2)
          )
        )
        LIMIT 1
      `, [start_time, end_time]);

      if (availableSpots.rows.length === 0) {
        await client.query('ROLLBACK');
        return res.status(409).json({ 
          error: 'No hay plazas disponibles para el horario solicitado' 
        });
      }

      const selectedSpot = availableSpots.rows[0];

      // Crear la reserva
      const reservationResult = await client.query(`
        INSERT INTO reservations (user_id, spot_id, vehicle_plate, vehicle_model, start_time, end_time)
        VALUES ($1, $2, $3, $4, $5, $6)
        RETURNING *
      `, [userId, selectedSpot.id, vehicle_plate, vehicle_model, start_time, end_time]);

      await client.query('COMMIT');

      const reservation = reservationResult.rows[0];

      res.status(201).json({
        message: 'Reserva creada exitosamente',
        reservation: {
          id: reservation.id,
          spot_number: selectedSpot.spot_number,
          vehicle_plate: reservation.vehicle_plate,
          vehicle_model: reservation.vehicle_model,
          start_time: reservation.start_time,
          end_time: reservation.end_time,
          status: reservation.status,
          created_at: reservation.created_at
        }
      });
    } catch (error) {
      await client.query('ROLLBACK');
      next(error);
    } finally {
      client.release();
    }
  }
);

// Obtener reservas del usuario actual
router.get('/my-reservations',
  authenticateToken,
  async (req, res, next) => {
    try {
      const result = await pool.query(`
        SELECT r.*, ps.spot_number, u.name as user_name
        FROM reservations r
        JOIN parking_spots ps ON r.spot_id = ps.id
        JOIN users u ON r.user_id = u.id
        WHERE r.user_id = $1
        ORDER BY r.created_at DESC
      `, [req.user.id]);

      res.json({
        reservations: result.rows
      });
    } catch (error) {
      next(error);
    }
  }
);

// Obtener todas las reservas (solo admin y employee)
router.get('/',
  authenticateToken,
  authorizeRoles('admin', 'employee'),
  async (req, res, next) => {
    try {
      const { page = 1, limit = 10, status } = req.query;
      const offset = (page - 1) * limit;

      let query = `
        SELECT r.*, ps.spot_number, u.name as user_name, u.email as user_email
        FROM reservations r
        JOIN parking_spots ps ON r.spot_id = ps.id
        JOIN users u ON r.user_id = u.id
      `;
      
      const params = [];
      
      if (status) {
        query += ' WHERE r.status = $1';
        params.push(status);
      }
      
      query += ' ORDER BY r.created_at DESC LIMIT $' + (params.length + 1) + ' OFFSET $' + (params.length + 2);
      params.push(limit, offset);

      const result = await pool.query(query, params);

      res.json({
        reservations: result.rows,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total: result.rows.length
        }
      });
    } catch (error) {
      next(error);
    }
  }
);

// Cancelar reserva
router.patch('/:id/cancel',
  authenticateToken,
  validateParams(schemas.idParam),
  logActivity('RESERVATION_CANCEL', 'reservation'),
  async (req, res, next) => {
    try {
      const reservationId = req.params.id;
      const userId = req.user.id;
      const userRole = req.user.role;

      // Verificar que la reserva existe y pertenece al usuario (o es admin)
      let query = 'SELECT * FROM reservations WHERE id = $1';
      let params = [reservationId];

      if (userRole !== 'admin') {
        query += ' AND user_id = $2';
        params.push(userId);
      }

      const reservationResult = await pool.query(query, params);

      if (reservationResult.rows.length === 0) {
        return res.status(404).json({ error: 'Reserva no encontrada' });
      }

      const reservation = reservationResult.rows[0];

      if (reservation.status !== 'active') {
        return res.status(400).json({ error: 'Solo se pueden cancelar reservas activas' });
      }

      // Actualizar estado de la reserva
      const updateResult = await pool.query(
        'UPDATE reservations SET status = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2 RETURNING *',
        ['cancelled', reservationId]
      );

      res.json({
        message: 'Reserva cancelada exitosamente',
        reservation: updateResult.rows[0]
      });
    } catch (error) {
      next(error);
    }
  }
);

module.exports = router;