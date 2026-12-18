import { query } from '../config/db.js';

export async function nextSeq(nombre) {
  await query(
    `INSERT INTO contadores (nombre, valor) VALUES ($1, 1)
     ON CONFLICT (nombre) DO UPDATE SET valor = contadores.valor + 1`,
    [nombre]
  );
  const res = await query('SELECT valor FROM contadores WHERE nombre = $1', [nombre]);
  return Number(res.rows[0].valor);
}

export default { nextSeq };