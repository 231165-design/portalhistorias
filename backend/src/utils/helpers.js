import AuditLog from '../models/AuditLog.js';

export class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);

export const escapeRegex = (s = '') => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export const pick = (obj = {}, fields = []) =>
  fields.reduce((acc, f) => {
    if (obj[f] !== undefined) acc[f] = obj[f];
    return acc;
  }, {});

export const getPagination = (query) => {
  const page = Math.max(parseInt(query.page) || 1, 1);
  const limit = Math.min(Math.max(parseInt(query.limit) || 10, 1), 100);
  return { page, limit, skip: (page - 1) * limit };
};

export const buildPagination = (page, limit, total) => ({
  page,
  limit,
  total,
  pages: Math.max(Math.ceil(total / limit), 1),
});

// Registro en bitácora (no bloquea la respuesta)
export const audit = (req, accion, entidad, entidadId, detalle = '') => {
  AuditLog.create({
    usuario: req.user?._id,
    usuarioNombre: req.user?.nombre,
    accion,
    entidad,
    entidadId: entidadId ? String(entidadId) : undefined,
    detalle,
    ip: req.ip,
  }).catch(() => {});
};
