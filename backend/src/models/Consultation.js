import crypto from 'crypto';
import { query } from '../config/db.js';

export function mapConsultation(row) {
  if (!row) return null;
  return {
    _id: row.id,
    id: row.id,
    paciente: row.paciente_id,
    medico: row.medico_id,
    fecha: row.fecha,
    motivo: row.motivo,
    anamnesis: row.anamnesis,
    signosVitales: row.signos_vitales || {},
    examenFisico: row.examen_fisico,
    diagnosticos: row.diagnosticos || [],
    tratamiento: row.tratamiento || [],
    indicaciones: row.indicaciones,
    hashIntegridad: row.hash_integridad || null,
    hashPrevio: row.hash_previo || null,
    createdAt: row.creado_en,
    updatedAt: row.actualizado_en,
  };
}

function calcularHash(data, hashPrevio) {
  const payload = JSON.stringify({
    paciente: data.paciente,
    medico: data.medico,
    fecha: data.fecha || new Date().toISOString(),
    motivo: data.motivo,
    anamnesis: data.anamnesis || '',
    signosVitales: data.signosVitales || {},
    examenFisico: data.examenFisico || '',
    diagnosticos: data.diagnosticos || [],
    tratamiento: data.tratamiento || [],
    indicaciones: data.indicaciones || '',
    hashPrevio: hashPrevio || 'GENESIS',
  });
  return crypto.createHash('sha256').update(payload).digest('hex');
}

const Consultation = {
  async find(filter = {}, opts = {}) {
    const where = [];
    const vals = [];
    let i = 1;

    if (filter.paciente) { where.push(`c.paciente_id = $${i++}`); vals.push(filter.paciente); }
    if (filter.medico) { where.push(`c.medico_id = $${i++}`); vals.push(filter.medico); }
    if (filter.desde) { where.push(`c.fecha >= $${i++}`); vals.push(filter.desde); }
    if (filter.hasta) { where.push(`c.fecha <= $${i++}`); vals.push(filter.hasta); }
    if (filter.q) {
      where.push(`(c.motivo ILIKE $${i} OR c.diagnosticos::text ILIKE $${i})`);
      vals.push(`%${filter.q}%`);
      i++;
    }

    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
    let sql = `
      SELECT c.*,
             p.nombres AS p_nombres, p.apellidos AS p_apellidos, p.dni AS p_dni,
             p.numero_hc AS p_numero_hc, p.sexo AS p_sexo, p.fecha_nacimiento AS p_fecha_nacimiento,
             u.nombre AS m_nombre, u.especialidad AS m_especialidad, u.cmp AS m_cmp
      FROM consultas c
      LEFT JOIN pacientes p ON p.id = c.paciente_id
      LEFT JOIN usuarios u ON u.id = c.medico_id
      ${whereSql}
      ORDER BY c.fecha DESC
    `;

    if (opts.limit) { sql += ` LIMIT $${i++}`; vals.push(opts.limit); }
    if (opts.skip) { sql += ` OFFSET $${i++}`; vals.push(opts.skip); }

    const res = await query(sql, vals);
    return res.rows.map((row) => {
      const item = mapConsultation(row);
      item.paciente = row.paciente_id
        ? {
            _id: row.paciente_id,
            nombres: row.p_nombres,
            apellidos: row.p_apellidos,
            dni: row.p_dni,
            numeroHC: row.p_numero_hc,
            sexo: row.p_sexo,
            fechaNacimiento: row.p_fecha_nacimiento,
          }
        : null;
      item.medico = row.medico_id
        ? {
            _id: row.medico_id,
            nombre: row.m_nombre,
            especialidad: row.m_especialidad,
            cmp: row.m_cmp,
          }
        : null;
      return item;
    });
  },

  async findById(id) {
    const res = await query('SELECT * FROM consultas WHERE id = $1', [id]);
    return mapConsultation(res.rows[0]);
  },

  async findByIdPopulated(id) {
    const res = await query(
      `SELECT c.*,
              p.nombres AS p_nombres, p.apellidos AS p_apellidos, p.dni AS p_dni,
              p.numero_hc AS p_numero_hc, p.sexo AS p_sexo, p.fecha_nacimiento AS p_fecha_nacimiento,
              u.nombre AS m_nombre, u.especialidad AS m_especialidad, u.cmp AS m_cmp
       FROM consultas c
       LEFT JOIN pacientes p ON p.id = c.paciente_id
       LEFT JOIN usuarios u ON u.id = c.medico_id
       WHERE c.id = $1`,
      [id]
    );
    const row = res.rows[0];
    if (!row) return null;
    const item = mapConsultation(row);
    item.paciente = row.paciente_id
      ? {
          _id: row.paciente_id,
          nombres: row.p_nombres,
          apellidos: row.p_apellidos,
          dni: row.p_dni,
          numeroHC: row.p_numero_hc,
          sexo: row.p_sexo,
          fechaNacimiento: row.p_fecha_nacimiento,
        }
      : null;
    item.medico = row.medico_id
      ? {
          _id: row.medico_id,
          nombre: row.m_nombre,
          especialidad: row.m_especialidad,
          cmp: row.m_cmp,
        }
      : null;
    return item;
  },

  async create(data) {
    const prevRes = await query(
      'SELECT hash_integridad FROM consultas WHERE paciente_id = $1 ORDER BY id DESC LIMIT 1',
      [data.paciente]
    );
    const hashPrevio = prevRes.rows[0]?.hash_integridad || 'GENESIS';
    const hashIntegridad = calcularHash(data, hashPrevio);

    const res = await query(
      `INSERT INTO consultas
       (paciente_id, medico_id, fecha, motivo, anamnesis, signos_vitales, examen_fisico, diagnosticos, tratamiento, indicaciones, hash_integridad, hash_previo)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) RETURNING *`,
      [
        data.paciente,
        data.medico,
        data.fecha || new Date(),
        data.motivo,
        data.anamnesis || null,
        JSON.stringify(data.signosVitales || {}),
        data.examenFisico || null,
        JSON.stringify(data.diagnosticos || []),
        JSON.stringify(data.tratamiento || []),
        data.indicaciones || null,
        hashIntegridad,
        hashPrevio,
      ]
    );
    return mapConsultation(res.rows[0]);
  },

  async update(id, data) {
    const fields = [];
    const vals = [];
    let i = 1;

    const map = {
      fecha: 'fecha',
      motivo: 'motivo',
      anamnesis: 'anamnesis',
      signosVitales: 'signos_vitales',
      examenFisico: 'examen_fisico',
      diagnosticos: 'diagnosticos',
      tratamiento: 'tratamiento',
      indicaciones: 'indicaciones',
    };

    for (const [k, col] of Object.entries(map)) {
      if (data[k] !== undefined) {
        fields.push(`${col} = $${i++}`);
        if (k === 'signosVitales' || k === 'diagnosticos' || k === 'tratamiento') {
          vals.push(JSON.stringify(data[k] || (k === 'signosVitales' ? {} : [])));
        } else {
          vals.push(data[k]);
        }
      }
    }

    if (!fields.length) return this.findById(id);

    const actual = await this.findById(id);
    const hashPrevio = actual?.hashPrevio || 'GENESIS';
    const hashIntegridad = calcularHash({ ...actual, ...data }, hashPrevio);

    fields.push(`hash_integridad = $${i++}`); vals.push(hashIntegridad);
    fields.push(`hash_previo = $${i++}`); vals.push(hashPrevio);
    fields.push(`actualizado_en = NOW()`);
    vals.push(id);

    const res = await query(
      `UPDATE consultas SET ${fields.join(', ')} WHERE id = $${i} RETURNING *`,
      vals
    );
    return mapConsultation(res.rows[0]);
  },

  async delete(id) {
    const res = await query('DELETE FROM consultas WHERE id = $1 RETURNING *', [id]);
    return mapConsultation(res.rows[0]);
  },

  async deleteMany(filter = {}) {
    if (filter.paciente) {
      await query('DELETE FROM consultas WHERE paciente_id = $1', [filter.paciente]);
    }
    return true;
  },

  async countDocuments(filter = {}) {
    const where = [];
    const vals = [];
    let i = 1;

    if (filter.paciente) { where.push(`paciente_id = $${i++}`); vals.push(filter.paciente); }
    if (filter.medico) { where.push(`medico_id = $${i++}`); vals.push(filter.medico); }
    if (filter.desde) { where.push(`fecha >= $${i++}`); vals.push(filter.desde); }
    if (filter.hasta) { where.push(`fecha <= $${i++}`); vals.push(filter.hasta); }
    if (filter.q) {
      where.push(`(motivo ILIKE $${i} OR diagnosticos::text ILIKE $${i})`);
      vals.push(`%${filter.q}%`);
      i++;
    }

    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const res = await query(`SELECT COUNT(*)::int AS count FROM consultas ${whereSql}`, vals);
    return res.rows[0].count;
  },

  async findOne(filter = {}) {
    const rows = await this.find(filter, { limit: 1 });
    return rows[0] || null;
  },

  async insertMany(items) {
    const out = [];
    for (const d of items) out.push(await this.create(d));
    return out;
  },

  async aggregate(pipeline = []) {
    const stageGroup = pipeline.find((s) => s.$group);
    const groupId = stageGroup?.$group?._id;

    if (groupId === '$medico') {
      const res = await query(
        `SELECT medico_id AS _id, COUNT(*)::int AS total FROM consultas GROUP BY medico_id`
      );
      return res.rows;
    }

    if (groupId && (groupId === '$fecha' || groupId?.$dateToString)) {
      const res = await query(
        `SELECT TO_CHAR(fecha, 'YYYY-MM-DD') AS _id, COUNT(*)::int AS total
         FROM consultas GROUP BY TO_CHAR(fecha, 'YYYY-MM-DD') ORDER BY _id ASC`
      );
      return res.rows;
    }

    if (typeof groupId === 'string' && groupId.includes('diagnosticos')) {
      const res = await query(
        `SELECT jsonb_array_elements(diagnosticos)->>'descripcion' AS _id, COUNT(*)::int AS total
         FROM consultas GROUP BY 1 ORDER BY total DESC LIMIT 10`
      );
      return res.rows;
    }

    const res = await query('SELECT COUNT(*)::int AS total FROM consultas');
    return res.rows;
  },
};

export default Consultation;