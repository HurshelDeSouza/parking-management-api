const logger = require('../utils/logger');

const errorHandler = (err, req, res, next) => {
  logger.error(err.stack);

  // Error de validación de Joi
  if (err.isJoi) {
    return res.status(400).json({
      error: 'Datos de entrada no válidos',
      details: err.details.map(detail => detail.message)
    });
  }

  // Error de JWT
  if (err.name === 'JsonWebTokenError') {
    return res.status(401).json({ error: 'Token no válido' });
  }

  if (err.name === 'TokenExpiredError') {
    return res.status(401).json({ error: 'Token expirado' });
  }

  // Error de base de datos
  if (err.code === '23505') { // Unique violation
    return res.status(409).json({ error: 'El recurso ya existe' });
  }

  if (err.code === '23503') { // Foreign key violation
    return res.status(400).json({ error: 'Referencia no válida' });
  }

  // Error por defecto
  res.status(err.status || 500).json({
    error: err.message || 'Error interno del servidor'
  });
};

module.exports = errorHandler;