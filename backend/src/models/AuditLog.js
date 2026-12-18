import { query } from '../config/db.js';

export function mapAudit(row) {
  if (!row) return null;
  return {
    _id: row.id,
    id: row.id,
    usuario: row.usuario_id,
    usuarioNombre: row.usuario_nombre,
    accion: row.accion,
    entidad: row.entidad,
    entidadId: row.entidad_id,
    detalle: row.detalle,
    ip: row.ip,
    createdAt: row.creado_en,
  };
}

const AuditLog = {
  async create(d) {
    const res = await query(
      `INSERT INTO bitacora (usuario_id, usuario_nombre, accion, entidad, entidad_id, detalle, ip)
       VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
      [
        d.usuario || null,
        d.usuarioNombre || null,
        d.accion,
        d.entidad,
        d.entidadId || null,
        d.detalle || null,
        d.ip || null,
      ]
    );
    return mapAudit(res.rows[0]);
  },

  async find() {
    const res = await query('SELECT * FROM bitacora ORDER BY creado_en DESC LIMIT 200');
    return res.rows.map(mapAudit);
  },
};

export default AuditLog;