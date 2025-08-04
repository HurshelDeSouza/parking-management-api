const pool = require('../database/connection');
const logger = require('../utils/logger');

const logActivity = (action, entityType) => {
  return async (req, res, next) => {
    const originalSend = res.send;
    
    res.send = function(data) {
      // Solo loguear si la respuesta es exitosa
      if (res.statusCode >= 200 && res.statusCode < 300) {
        const logData = {
          user_id: req.user ? req.user.id : null,
          action,
          entity_type: entityType,
          entity_id: req.params.id || null,
          details: {
            method: req.method,
            url: req.originalUrl,
            body: req.body,
            params: req.params,
            query: req.query
          },
          ip_address: req.ip || req.connection.remoteAddress,
          user_agent: req.get('User-Agent')
        };

        // Guardar log de forma asíncrona sin bloquear la respuesta
        pool.query(`
          INSERT INTO activity_logs (user_id, action, entity_type, entity_id, details, ip_address, user_agent)
          VALUES ($1, $2, $3, $4, $5, $6, $7)
        `, [
          logData.user_id,
          logData.action,
          logData.entity_type,
          logData.entity_id,
          JSON.stringify(logData.details),
          logData.ip_address,
          logData.user_agent
        ]).catch(err => {
          logger.error('Error guardando log de actividad:', err);
        });
      }

      originalSend.call(this, data);
    };

    next();
  };
};

module.exports = logActivity;