import { query } from '../config/db.js';

export function mapRequest(row) {
  if (!row) return null;
  return {
    _id: row.id,
    id: row.id,
    dni: row.dni,
    nombres: row.nombres,
    apellidos: row.apellidos,
    fechaNacimiento: row.fecha_nacimiento,
    sexo: row.sexo,
    telefono: row.telefono,
    distrito: row.distrito,
    motivo: row.motivo,
    fechaPreferida: row.fecha_preferida,
    estado: row.estado,
    codigoSeguimiento: row.codigo_seguimiento,
    observacionRecepcion: row.observacion_recepcion,
    createdAt: row.creado_en,
    updatedAt: row.actualizado_en,
  };
}

function genCodigo() {
  const n = Math.floor(100000 + Math.random() * 900000);
  return `SOL-${n}`;
}

const AppointmentRequest = {
  async create(data) {
    const codigo = genCodigo();
    const res = await query(
      `INSERT INTO solicitudes_cita
       (dni, nombres, apellidos, fecha_nacimiento, sexo, telefono, distrito, motivo, fecha_preferida, codigo_seguimiento, estado)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,'pendiente') RETURNING *`,
      [
        data.dni,
        data.nombres,
        data.apellidos,
        data.fechaNacimiento || null,
        data.sexo || null,
        data.telefono,
        data.distrito || null,
        data.motivo,
        data.fechaPreferida || null,
        codigo,
      ]
    );
    return mapRequest(res.rows[0]);
  },

  async findByCodigo(codigo) {
    const res = await query('SELECT * FROM solicitudes_cita WHERE codigo_seguimiento = $1', [codigo]);
    return mapRequest(res.rows[0]);
  },

  async findById(id) {
    const res = await query('SELECT * FROM solicitudes_cita WHERE id = $1', [id]);
    return mapRequest(res.rows[0]);
  },

  async find(filter = {}, opts = {}) {
    const where = [];
    const vals = [];
    let i = 1;

    if (filter.estado) { where.push(`estado = $${i++}`); vals.push(filter.estado); }
    if (filter.q) {
      where.push(`(dni ILIKE $${i} OR nombres ILIKE $${i} OR apellidos ILIKE $${i} OR codigo_seguimiento ILIKE $${i})`);
      vals.push(`%${filter.q}%`);
      i++;
    }

    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
    let sql = `SELECT * FROM solicitudes_cita ${whereSql} ORDER BY creado_en DESC`;
    if (opts.limit) { sql += ` LIMIT $${i++}`; vals.push(opts.limit); }
    if (opts.skip) { sql += ` OFFSET $${i++}`; vals.push(opts.skip); }

    const res = await query(sql, vals);
    return res.rows.map(mapRequest);
  },

  async countDocuments(filter = {}) {
    const where = [];
    const vals = [];
    let i = 1;

    if (filter.estado) { where.push(`estado = $${i++}`); vals.push(filter.estado); }
    if (filter.q) {
      where.push(`(dni ILIKE $${i} OR nombres ILIKE $${i} OR apellidos ILIKE $${i} OR codigo_seguimiento ILIKE $${i})`);
      vals.push(`%${filter.q}%`);
      i++;
    }

    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const res = await query(`SELECT COUNT(*)::int AS count FROM solicitudes_cita ${whereSql}`, vals);
    return res.rows[0].count;
  },

  async updateEstado(id, estado, observacion = null) {
    const res = await query(
      `UPDATE solicitudes_cita
       SET estado = $1, observacion_recepcion = $2, actualizado_en = NOW()
       WHERE id = $3 RETURNING *`,
      [estado, observacion, id]
    );
    return mapRequest(res.rows[0]);
  },
};

export default AppointmentRequest;