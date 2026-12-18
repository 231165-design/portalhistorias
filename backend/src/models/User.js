import bcrypt from 'bcryptjs';
import { query } from '../config/db.js';

export const ROLES = ['admin', 'medico', 'enfermeria', 'recepcion'];

export function mapUser(row) {
  if (!row) return null;
  const user = {
    _id: row.id,
    id: row.id,
    nombre: row.nombre,
    email: row.email,
    password: row.password_hash,
    rol: row.rol,
    especialidad: row.especialidad,
    cmp: row.cmp,
    activo: Boolean(row.activo),
    ultimoAcceso: row.ultimo_acceso,
    createdAt: row.creado_en,
    updatedAt: row.actualizado_en,
  };
  user.select = () => user;
  user.matchPassword = (plain) => bcrypt.compare(plain, row.password_hash);
  return user;
}

const User = {
  async findOne(filter = {}) {
    const keys = Object.keys(filter);
    const vals = Object.values(filter);
    const cond = keys.map((k, i) => `${k} = $${i + 1}`).join(' AND ');
    const sql = `SELECT * FROM usuarios ${keys.length ? 'WHERE ' + cond : ''} LIMIT 1`;
    const res = await query(sql, vals);
    return mapUser(res.rows[0]);
  },

  async findById(id) {
    const res = await query('SELECT * FROM usuarios WHERE id = $1', [id]);
    return mapUser(res.rows[0]);
  },

  async find(filter = {}, opts = {}) {
    const where = [];
    const vals = [];
    let i = 1;

    if (filter.rol) { where.push(`rol = $${i++}`); vals.push(filter.rol); }
    if (filter.activo !== undefined) { where.push(`activo = $${i++}`); vals.push(filter.activo); }
    if (filter.q) {
      where.push(`(nombre ILIKE $${i} OR email ILIKE $${i})`);
      vals.push(`%${filter.q}%`);
      i++;
    }

    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const order = filter._sort === 'nombre' ? 'ORDER BY nombre ASC' : 'ORDER BY creado_en DESC';

    let sql = `SELECT * FROM usuarios ${whereSql} ${order}`;
    if (opts.limit) { sql += ` LIMIT $${i++}`; vals.push(opts.limit); }
    if (opts.skip) { sql += ` OFFSET $${i++}`; vals.push(opts.skip); }

    const res = await query(sql, vals);
    return res.rows.map(mapUser);
  },

  async create(data) {
    if (Array.isArray(data)) {
      const out = [];
      for (const item of data) out.push(await this.create(item));
      return out;
    }
    const hash = data.password ? await bcrypt.hash(data.password, 10) : null;
    const res = await query(
      `INSERT INTO usuarios (nombre, email, password_hash, rol, especialidad, cmp, activo)
       VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
      [
        data.nombre,
        data.email,
        hash,
        data.rol || 'recepcion',
        data.especialidad || null,
        data.cmp || null,
        data.activo !== false,
      ]
    );
    return mapUser(res.rows[0]);
  },

  async update(id, data) {
    const fields = [];
    const vals = [];
    let i = 1;

    const map = {
      nombre: 'nombre',
      email: 'email',
      rol: 'rol',
      especialidad: 'especialidad',
      cmp: 'cmp',
      activo: 'activo',
      ultimoAcceso: 'ultimo_acceso',
    };

    for (const [k, col] of Object.entries(map)) {
      if (data[k] !== undefined) {
        fields.push(`${col} = $${i++}`);
        vals.push(data[k]);
      }
    }

    if (data.password) {
      fields.push(`password_hash = $${i++}`);
      vals.push(await bcrypt.hash(data.password, 10));
    }

    if (!fields.length) return this.findById(id);

    fields.push(`actualizado_en = NOW()`);
    vals.push(id);

    const res = await query(
      `UPDATE usuarios SET ${fields.join(', ')} WHERE id = $${i} RETURNING *`,
      vals
    );
    return mapUser(res.rows[0]);
  },

  async delete(id) {
    const res = await query('DELETE FROM usuarios WHERE id = $1 RETURNING *', [id]);
    return mapUser(res.rows[0]);
  },

  async countDocuments(filter = {}) {
    const where = [];
    const vals = [];
    let i = 1;

    if (filter.rol) { where.push(`rol = $${i++}`); vals.push(filter.rol); }
    if (filter.activo !== undefined) { where.push(`activo = $${i++}`); vals.push(filter.activo); }
    if (filter.q) {
      where.push(`(nombre ILIKE $${i} OR email ILIKE $${i})`);
      vals.push(`%${filter.q}%`);
      i++;
    }

    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const res = await query(`SELECT COUNT(*)::int AS count FROM usuarios ${whereSql}`, vals);
    return res.rows[0].count;
  },

  async exists(id) {
    const res = await query('SELECT 1 FROM usuarios WHERE id = $1', [id]);
    return res.rowCount > 0;
  },
};

export default User;