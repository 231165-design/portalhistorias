import { ApiError } from '../utils/helpers.js';

export const notFound = (req, _res, next) =>
  next(new ApiError(404, `Ruta no encontrada: ${req.method} ${req.originalUrl}`));

// eslint-disable-next-line no-unused-vars
export const errorHandler = (err, _req, res, _next) => {
  let status = err.status || 500;
  let message = err.message || 'Error interno del servidor';

  if (err.name === 'ValidationError') {
    status = 400;
    message = Object.values(err.errors).map((e) => e.message).join('. ');
  } else if (err.code === 11000) {
    status = 409;
    const campo = Object.keys(err.keyValue || {})[0] || 'dato';
    message = `Ya existe un registro con ese ${campo}`;
  } else if (err.name === 'CastError') {
    status = 400;
    message = 'Identificador o valor inválido';
  } else if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
    status = 401;
    message = 'Sesión inválida o expirada';
  }

  if (status >= 500) console.error(err);
  res.status(status).json({ message });
};
