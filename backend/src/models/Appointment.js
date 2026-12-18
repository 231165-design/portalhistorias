import { query } from '../config/db.js';

export function mapAppointment(row) {
  if (!row) return null;
  return {
    _id: row.id,
    id: row.id,
    paciente: row.paciente_id,
    medico: row.medico_id,
    fecha: row.fecha,
    motivo: row.motivo,
    estado: row.estado,
    notas: row.notas,
    createdBy: row.creado_por,
    createdAt: row.creado_en,
    updatedAt: row.actualizado_en,
  };
}

const Appointment = {
  async find(filter = {}, opts = {}) {
    const where = [];
    const vals = [];
    let i = 1;

    if (filter.estado) { where.push(`c.estado = $${i++}`); vals.push(filter.estado); }
    if (filter.paciente) { where.push(`c.paciente_id = $${i++}`); vals.push(filter.paciente); }
    if (filter.medico) { where.push(`c.medico_id = $${i++}`); vals.push(filter.medico); }
    if (filter.desde) { where.push(`c.fecha >= $${i++}`); vals.push(filter.desde); }
    if (filter.hasta) { where.push(`c.fecha <= $${i++}`); vals.push(filter.hasta); }

    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const order = filter._order === 'asc' ? 'ASC' : 'DESC';

    let sql = `
      SELECT c.*,
             p.nombres AS p_nombres, p.apellidos AS p_apellidos, p.dni AS p_dni,
             p.numero_hc AS p_numero_hc, p.telefono AS p_telefono,
             u.nombre AS m_nombre, u.especialidad AS m_especialidad
      FROM citas c
      LEFT JOIN pacientes p ON p.id = c.paciente_id
      LEFT JOIN usuarios u ON u.id = c.medico_id
      ${whereSql}
      ORDER BY c.fecha ${order}
    `;

    if (opts.limit) { sql += ` LIMIT $${i++}`; vals.push(opts.limit); }
    if (opts.skip) { sql += ` OFFSET $${i++}`; vals.push(opts.skip); }

    const res = await query(sql, vals);
    return res.rows.map((row) => {
      const item = mapAppointment(row);
      item.paciente = row.paciente_id
        ? {
            _id: row.paciente_id,
            nombres: row.p_nombres,
            apellidos: row.p_apellidos,
            dni: row.p_dni,
            numeroHC: row.p_numero_hc,
            telefono: row.p_telefono,
          }
        : null;
      item.medico = row.medico_id
        ? { _id: row.medico_id, nombre: row.m_nombre, especialidad: row.m_especialidad }
        : null;
      return item;
    });
  },

  async findById(id) {
    const res = await query('SELECT * FROM citas WHERE id = $1', [id]);
    return mapAppointment(res.rows[0]);
  },

  async findByIdPopulated(id) {
    const res = await query(
      `SELECT c.*,
              p.nombres AS p_nombres, p.apellidos AS p_apellidos, p.dni AS p_dni,
              p.numero_hc AS p_numero_hc, p.telefono AS p_telefono,
              u.nombre AS m_nombre, u.especialidad AS m_especialidad
       FROM citas c
       LEFT JOIN pacientes p ON p.id = c.paciente_id
       LEFT JOIN usuarios u ON u.id = c.medico_id
       WHERE c.id = $1`,
      [id]
    );
    const row = res.rows[0];
    if (!row) return null;
    const item = mapAppointment(row);
    item.paciente = row.paciente_id
      ? {
          _id: row.paciente_id,
          nombres: row.p_nombres,
          apellidos: row.p_apellidos,
          dni: row.p_dni,
          numeroHC: row.p_numero_hc,
          telefono: row.p_telefono,
        }
      : null;
    item.medico = row.medico_id
      ? { _id: row.medico_id, nombre: row.m_nombre, especialidad: row.m_especialidad }
      : null;
    return item;
  },

  async create(data) {
    const res = await query(
      `INSERT INTO citas (paciente_id, medico_id, fecha, motivo, estado, notas, creado_por)
       VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
      [
        data.paciente,
        data.medico,
        data.fecha,
        data.motivo,
        data.estado || 'programada',
        data.notas || null,
        data.createdBy || null,
      ]
    );
    return mapAppointment(res.rows[0]);
  },

  async update(id, data) {
    const fields = [];
    const vals = [];
    let i = 1;

    const map = {
      paciente: 'paciente_id',
      medico: 'medico_id',
      fecha: 'fecha',
      motivo: 'motivo',
      estado: 'estado',
      notas: 'notas',
    };

    for (const [k, col] of Object.entries(map)) {
      if (data[k] !== undefined) {
        fields.push(`${col} = $${i++}`);
        vals.push(data[k]);
      }
    }

    if (!fields.length) return this.findById(id);

    fields.push(`actualizado_en = NOW()`);
    vals.push(id);

    const res = await query(
      `UPDATE citas SET ${fields.join(', ')} WHERE id = $${i} RETURNING *`,
      vals
    );
    return mapAppointment(res.rows[0]);
  },

  async delete(id) {
    const res = await query('DELETE FROM citas WHERE id = $1 RETURNING *', [id]);
    return mapAppointment(res.rows[0]);
  },

  async countDocuments(filter = {}) {
    const where = [];
    const vals = [];
    let i = 1;

    if (filter.estado) { where.push(`estado = $${i++}`); vals.push(filter.estado); }
    if (filter.paciente) { where.push(`paciente_id = $${i++}`); vals.push(filter.paciente); }
    if (filter.medico) { where.push(`medico_id = $${i++}`); vals.push(filter.medico); }
    if (filter.desde) { where.push(`fecha >= $${i++}`); vals.push(filter.desde); }
    if (filter.hasta) { where.push(`fecha <= $${i++}`); vals.push(filter.hasta); }

    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const res = await query(`SELECT COUNT(*)::int AS count FROM citas ${whereSql}`, vals);
    return res.rows[0].count;
  },

  async insertMany(items) {
    const out = [];
    for (const d of items) out.push(await this.create(d));
    return out;
  },
};

export default Appointment;