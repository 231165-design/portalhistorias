import { query } from '../config/db.js';

export function mapPatient(row) {
  if (!row) return null;
  return {
    _id: row.id,
    id: row.id,
    numeroHC: row.numero_hc,
    dni: row.dni,
    nombres: row.nombres,
    apellidos: row.apellidos,
    fechaNacimiento: row.fecha_nacimiento,
    sexo: row.sexo,
    grupoSanguineo: row.grupo_sanguineo || '',
    telefono: row.telefono,
    email: row.email,
    direccion: row.direccion,
    distrito: row.distrito,
    seguro: row.seguro,
    alergias: row.alergias || [],
    antecedentes: row.antecedentes,
    contactoEmergencia: row.contacto_emergencia || {},
    activo: Boolean(row.activo),
    createdBy: row.creado_por,
    createdAt: row.creado_en,
    updatedAt: row.actualizado_en,
  };
}

const Patient = {
  async find(filter = {}, opts = {}) {
    const where = [];
    const vals = [];
    let i = 1;

    if (filter.seguro) { where.push(`seguro = $${i++}`); vals.push(filter.seguro); }
    if (filter.sexo) { where.push(`sexo = $${i++}`); vals.push(filter.sexo); }
    if (filter.activo !== undefined) { where.push(`activo = $${i++}`); vals.push(filter.activo); }
    if (filter.q) {
      where.push(`(nombres ILIKE $${i} OR apellidos ILIKE $${i} OR dni ILIKE $${i} OR numero_hc ILIKE $${i})`);
      vals.push(`%${filter.q}%`);
      i++;
    }

    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
    let sql = `SELECT * FROM pacientes ${whereSql} ORDER BY creado_en DESC`;

    if (opts.limit) { sql += ` LIMIT $${i++}`; vals.push(opts.limit); }
    if (opts.skip) { sql += ` OFFSET $${i++}`; vals.push(opts.skip); }

    const res = await query(sql, vals);
    return res.rows.map(mapPatient);
  },

  async findById(id) {
    const res = await query('SELECT * FROM pacientes WHERE id = $1', [id]);
    return mapPatient(res.rows[0]);
  },

  async create(data) {
    const res = await query(
      `INSERT INTO pacientes
       (numero_hc, dni, nombres, apellidos, fecha_nacimiento, sexo, grupo_sanguineo, telefono, email, direccion, distrito, seguro, alergias, antecedentes, contacto_emergencia, activo, creado_por)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17) RETURNING *`,
      [
        data.numeroHC,
        data.dni,
        data.nombres,
        data.apellidos,
        data.fechaNacimiento,
        data.sexo,
        data.grupoSanguineo || null,
        data.telefono || null,
        data.email || null,
        data.direccion || null,
        data.distrito || null,
        data.seguro || 'SIS',
        data.alergias || [],
        data.antecedentes || null,
        JSON.stringify(data.contactoEmergencia || {}),
        data.activo !== false,
        data.createdBy || null,
      ]
    );
    return mapPatient(res.rows[0]);
  },

  async update(id, data) {
    const fields = [];
    const vals = [];
    let i = 1;

    const map = {
      dni: 'dni',
      nombres: 'nombres',
      apellidos: 'apellidos',
      fechaNacimiento: 'fecha_nacimiento',
      sexo: 'sexo',
      grupoSanguineo: 'grupo_sanguineo',
      telefono: 'telefono',
      email: 'email',
      direccion: 'direccion',
      distrito: 'distrito',
      seguro: 'seguro',
      alergias: 'alergias',
      antecedentes: 'antecedentes',
      contactoEmergencia: 'contacto_emergencia',
      activo: 'activo',
    };

    for (const [k, col] of Object.entries(map)) {
      if (data[k] !== undefined) {
        fields.push(`${col} = $${i++}`);
        if (k === 'contactoEmergencia') vals.push(JSON.stringify(data[k] || {}));
        else vals.push(data[k]);
      }
    }

    if (!fields.length) return this.findById(id);

    fields.push(`actualizado_en = NOW()`);
    vals.push(id);

    const res = await query(
      `UPDATE pacientes SET ${fields.join(', ')} WHERE id = $${i} RETURNING *`,
      vals
    );
    return mapPatient(res.rows[0]);
  },

  async delete(id) {
    const res = await query('DELETE FROM pacientes WHERE id = $1 RETURNING *', [id]);
    return mapPatient(res.rows[0]);
  },

  async countDocuments(filter = {}) {
    const where = [];
    const vals = [];
    let i = 1;

    if (filter.seguro) { where.push(`seguro = $${i++}`); vals.push(filter.seguro); }
    if (filter.sexo) { where.push(`sexo = $${i++}`); vals.push(filter.sexo); }
    if (filter.activo !== undefined) { where.push(`activo = $${i++}`); vals.push(filter.activo); }
    if (filter.q) {
      where.push(`(nombres ILIKE $${i} OR apellidos ILIKE $${i} OR dni ILIKE $${i} OR numero_hc ILIKE $${i})`);
      vals.push(`%${filter.q}%`);
      i++;
    }

    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const res = await query(`SELECT COUNT(*)::int AS count FROM pacientes ${whereSql}`, vals);
    return res.rows[0].count;
  },

  async exists(id) {
    const res = await query('SELECT 1 FROM pacientes WHERE id = $1', [id]);
    return res.rowCount > 0;
  },
};

export default Patient;