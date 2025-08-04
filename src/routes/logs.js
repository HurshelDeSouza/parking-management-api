const express = require('express');
const pool = require('../database/connection');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');

const router = express.Router();

// Acceder a los logs del parking (Caso de uso 4)
router.get('/',
  authenticateToken,
  authorizeRoles('admin'),
  async (req, res, next) => {
    try {
      const { 
        page = 1, 
        limit = 50, 
        action, 
        entity_type, 
        user_id,
        start_date,
        end_date 
      } = req.query;
      
      const offset = (page - 1) * limit;

      // Construir query con filtros
      let query = `
        SELECT 
          al.*,
          u.name as user_name,
          u.email as user_email
        FROM activity_logs al
        LEFT JOIN users u ON al.user_id = u.id
        WHERE 1=1
      `;
      
      const params = [];
      let paramCount = 1;

      if (action) {
        query += ` AND al.action = $${paramCount}`;
        params.push(action);
        paramCount++;
      }

      if (entity_type) {
        query += ` AND al.entity_type = $${paramCount}`;
        params.push(entity_type);
        paramCount++;
      }

      if (user_id) {
        query += ` AND al.user_id = $${paramCount}`;
        params.push(user_id);
        paramCount++;
      }

      if (start_date) {
        query += ` AND al.created_at >= $${paramCount}`;
        params.push(start_date);
        paramCount++;
      }

      if (end_date) {
        query += ` AND al.created_at <= $${paramCount}`;
        params.push(end_date);
        paramCount++;
      }

      query += ` ORDER BY al.created_at DESC LIMIT $${paramCount} OFFSET $${paramCount + 1}`;
      params.push(limit, offset);

      const result = await pool.query(query, params);

      // Obtener total para paginación
      let countQuery = `
        SELECT COUNT(*) 
        FROM activity_logs al
        WHERE 1=1
      `;
      
      const countParams = [];
      let countParamCount = 1;

      if (action) {
        countQuery += ` AND al.action = $${countParamCount}`;
        countParams.push(action);
        countParamCount++;
      }

      if (entity_type) {
        countQuery += ` AND al.entity_type = $${countParamCount}`;
        countParams.push(entity_type);
        countParamCount++;
      }

      if (user_id) {
        countQuery += ` AND al.user_id = $${countParamCount}`;
        countParams.push(user_id);
        countParamCount++;
      }

      if (start_date) {
        countQuery += ` AND al.created_at >= $${countParamCount}`;
        countParams.push(start_date);
        countParamCount++;
      }

      if (end_date) {
        countQuery += ` AND al.created_at <= $${countParamCount}`;
        countParams.push(end_date);
        countParamCount++;
      }

      const countResult = await pool.query(countQuery, countParams);
      const total = parseInt(countResult.rows[0].count);

      res.json({
        logs: result.rows,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total: total,
          pages: Math.ceil(total / limit)
        },
        filters: {
          action,
          entity_type,
          user_id,
          start_date,
          end_date
        }
      });
    } catch (error) {
      next(error);
    }
  }
);

// Obtener estadísticas de actividad
router.get('/stats',
  authenticateToken,
  authorizeRoles('admin'),
  async (req, res, next) => {
    try {
      // Estadísticas por acción
      const actionStatsResult = await pool.query(`
        SELECT action, COUNT(*) as count
        FROM activity_logs
        WHERE created_at >= CURRENT_DATE - INTERVAL '30 days'
        GROUP BY action
        ORDER BY count DESC
      `);

      // Estadísticas por tipo de entidad
      const entityStatsResult = await pool.query(`
        SELECT entity_type, COUNT(*) as count
        FROM activity_logs
        WHERE created_at >= CURRENT_DATE - INTERVAL '30 days'
        GROUP BY entity_type
        ORDER BY count DESC
      `);

      // Actividad por día (últimos 7 días)
      const dailyActivityResult = await pool.query(`
        SELECT 
          DATE(created_at) as date,
          COUNT(*) as count
        FROM activity_logs
        WHERE created_at >= CURRENT_DATE - INTERVAL '7 days'
        GROUP BY DATE(created_at)
        ORDER BY date DESC
      `);

      // Usuarios más activos
      const activeUsersResult = await pool.query(`
        SELECT 
          u.name,
          u.email,
          u.role,
          COUNT(al.id) as activity_count
        FROM activity_logs al
        JOIN users u ON al.user_id = u.id
        WHERE al.created_at >= CURRENT_DATE - INTERVAL '30 days'
        GROUP BY u.id, u.name, u.email, u.role
        ORDER BY activity_count DESC
        LIMIT 10
      `);

      res.json({
        period: '30 días',
        statistics: {
          by_action: actionStatsResult.rows,
          by_entity_type: entityStatsResult.rows,
          daily_activity: dailyActivityResult.rows,
          most_active_users: activeUsersResult.rows
        }
      });
    } catch (error) {
      next(error);
    }
  }
);

// Obtener acciones disponibles para filtrar
router.get('/actions',
  authenticateToken,
  authorizeRoles('admin'),
  async (req, res, next) => {
    try {
      const result = await pool.query(`
        SELECT DISTINCT action
        FROM activity_logs
        ORDER BY action
      `);

      res.json({
        actions: result.rows.map(row => row.action)
      });
    } catch (error) {
      next(error);
    }
  }
);

// Obtener tipos de entidad disponibles para filtrar
router.get('/entity-types',
  authenticateToken,
  authorizeRoles('admin'),
  async (req, res, next) => {
    try {
      const result = await pool.query(`
        SELECT DISTINCT entity_type
        FROM activity_logs
        ORDER BY entity_type
      `);

      res.json({
        entity_types: result.rows.map(row => row.entity_type)
      });
    } catch (error) {
      next(error);
    }
  }
);

module.exports = router;