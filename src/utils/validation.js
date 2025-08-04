const Joi = require('joi');

const schemas = {
  // Validación para registro de usuario
  userRegistration: Joi.object({
    email: Joi.string().email().required().messages({
      'string.email': 'El email debe tener un formato válido',
      'any.required': 'El email es requerido'
    }),
    password: Joi.string().min(6).required().messages({
      'string.min': 'La contraseña debe tener al menos 6 caracteres',
      'any.required': 'La contraseña es requerida'
    }),
    name: Joi.string().min(2).max(100).required().messages({
      'string.min': 'El nombre debe tener al menos 2 caracteres',
      'string.max': 'El nombre no puede exceder 100 caracteres',
      'any.required': 'El nombre es requerido'
    }),
    phone: Joi.string().pattern(/^[0-9+\-\s()]+$/).optional().messages({
      'string.pattern.base': 'El teléfono debe contener solo números y caracteres válidos'
    }),
    role: Joi.string().valid('admin', 'employee', 'client').optional()
  }),

  // Validación para login
  userLogin: Joi.object({
    email: Joi.string().email().required(),
    password: Joi.string().required()
  }),

  // Validación para actualización de usuario
  userUpdate: Joi.object({
    name: Joi.string().min(2).max(100).optional(),
    phone: Joi.string().pattern(/^[0-9+\-\s()]+$/).optional(),
    email: Joi.string().email().optional()
  }),

  // Validación para reserva
  reservation: Joi.object({
    vehicle_plate: Joi.string().min(3).max(20).required().messages({
      'string.min': 'La matrícula debe tener al menos 3 caracteres',
      'string.max': 'La matrícula no puede exceder 20 caracteres',
      'any.required': 'La matrícula es requerida'
    }),
    vehicle_model: Joi.string().max(100).optional(),
    start_time: Joi.date().iso().greater('now').required().messages({
      'date.greater': 'La fecha de inicio debe ser futura',
      'any.required': 'La fecha de inicio es requerida'
    }),
    end_time: Joi.date().iso().greater(Joi.ref('start_time')).required().messages({
      'date.greater': 'La fecha de fin debe ser posterior a la fecha de inicio',
      'any.required': 'La fecha de fin es requerida'
    })
  }),

  // Validación para parámetros de ID
  idParam: Joi.object({
    id: Joi.number().integer().positive().required()
  })
};

const validate = (schema) => {
  return (req, res, next) => {
    const { error } = schema.validate(req.body);
    if (error) {
      return res.status(400).json({
        error: 'Datos de entrada no válidos',
        details: error.details.map(detail => detail.message)
      });
    }
    next();
  };
};

const validateParams = (schema) => {
  return (req, res, next) => {
    const { error } = schema.validate(req.params);
    if (error) {
      return res.status(400).json({
        error: 'Parámetros no válidos',
        details: error.details.map(detail => detail.message)
      });
    }
    next();
  };
};

module.exports = {
  schemas,
  validate,
  validateParams
};