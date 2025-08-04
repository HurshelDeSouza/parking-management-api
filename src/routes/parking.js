const express = require('express');
const pool = require('../database/connection');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');

const router = express.Router();

// Consultar ocupación del parking (Caso de uso 2)
router.get('/occupancy',
  authenticateToken,
  authorizeRoles('employee', 'admin'),
  async (req, res, next) => {
    try {
      // Obtener estadísticas generales
      const statsResult = await pool.query(`
        SELECT 
          COUNT(*) as total_spots,
          COUNT(CASE WHEN ps.is_available = true THEN 1 END) as available_spots,
          COUNT(CASE WHEN ps.is_available = false THEN 1 END) as occupied_spots
        FROM parking_spots ps
      `);

      // Obtener reservas activas actuales
      const activeReservationsResult = await pool.query(`
        SELECT 
          r.id,
          r.vehicle_plate,
          r.vehicle_model,
          r.start_time,
          r.end_time,
          ps.spot_number,
          u.name as user_name,
          u.email as user_email
        FROM reservations r
        JOIN parking_spots ps ON r.spot_id = ps.id
        JOIN users u ON r.user_id = u.id
        WHERE r.status = 'active'
        AND r.start_time <= CURRENT_TIMESTAMP
        AND r.end_time > CURRENT_TIMESTAMP
        ORDER BY ps.spot_number
      `);

      // Obtener plazas disponibles
      const availableSpotsResult = await pool.query(`
        SELECT ps.id, ps.spot_number
        FROM parking_spots ps
        WHERE ps.is_available = true
        AND ps.id NOT IN (
          SELECT DISTINCT r.spot_id 
          FROM reservations r 
          WHERE r.status = 'active'
          AND r.start_time <= CURRENT_TIMESTAMP
          AND r.end_time > CURRENT_TIMESTAMP
        )
        ORDER BY ps.spot_number
      `);

      const stats = statsResult.rows[0];
      const occupancyPercentage = stats.total_spots > 0 
        ? ((stats.total_spots - availableSpotsResult.rows.length) / stats.total_spots * 100).toFixed(2)
        : 0;

      res.json({
        timestamp: new Date().toISOString(),
        statistics: {
          total_spots: parseInt(stats.total_spots),
          occupied_spots: activeReservationsResult.rows.length,
          available_spots: availableSpotsResult.rows.length,
          occupancy_percentage: parseFloat(occupancyPercentage)
        },
        active_reservations: activeReservationsResult.rows,
        available_spots: availableSpotsResult.rows
      });
    } catch (error) {
      next(error);
    }
  }
);

// Obtener detalles de una plaza específica
router.get('/spots/:spotNumber',
  authenticateToken,
  authorizeRoles('employee', 'admin'),
  async (req, res, next) => {
    try {
      const { spotNumber } = req.params;

      // Obtener información de la plaza
      const spotResult = await pool.query(
        'SELECT * FROM parking_spots WHERE spot_number = $1',
        [spotNumber]
      );

      if (spotResult.rows.length === 0) {
        return res.status(404).json({ error: 'Plaza no encontrada' });
      }

      const spot = spotResult.rows[0];

      // Obtener reserva actual si existe
      const currentReservationResult = await pool.query(`
        SELECT r.*, u.name as user_name, u.email as user_email
        FROM reservations r
        JOIN users u ON r.user_id = u.id
        WHERE r.spot_id = $1 
        AND r.status = 'active'
        AND r.start_time <= CURRENT_TIMESTAMP
        AND r.end_time > CURRENT_TIMESTAMP
      `, [spot.id]);

      // Obtener próximas reservas
      const upcomingReservationsResult = await pool.query(`
        SELECT r.*, u.name as user_name, u.email as user_email
        FROM reservations r
        JOIN users u ON r.user_id = u.id
        WHERE r.spot_id = $1 
        AND r.status = 'active'
        AND r.start_time > CURRENT_TIMESTAMP
        ORDER BY r.start_time
        LIMIT 5
      `, [spot.id]);

      res.json({
        spot: spot,
        current_reservation: currentReservationResult.rows[0] || null,
        upcoming_reservations: upcomingReservationsResult.rows,
        is_currently_occupied: currentReservationResult.rows.length > 0
      });
    } catch (error) {
      next(error);
    }
  }
);

// Obtener todas las plazas con su estado
router.get('/spots',
  authenticateToken,
  authorizeRoles('employee', 'admin'),
  async (req, res, next) => {
    try {
      const result = await pool.query(`
        SELECT 
          ps.*,
          CASE 
            WHEN EXISTS (
              SELECT 1 FROM reservations r 
              WHERE r.spot_id = ps.id 
              AND r.status = 'active'
              AND r.start_time <= CURRENT_TIMESTAMP
              AND r.end_time > CURRENT_TIMESTAMP
            ) THEN true
            ELSE false
          END as is_currently_occupied
        FROM parking_spots ps
        ORDER BY ps.spot_number
      `);

      res.json({
        spots: result.rows
      });
    } catch (error) {
      next(error);
    }
  }
);

module.exports = router;