import { query } from '../config/db.js';
import { asyncHandler, getPagination, buildPagination } from '../utils/helpers.js';
import { mapAppointment } from '../models/Appointment.js';
import { mapAudit } from '../models/AuditLog.js';

const MESES = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];

export const getStats = asyncHandler(async (req, res) => {
  const now = new Date();
  const inicioHoy = new Date(now); inicioHoy.setHours(0, 0, 0, 0);
  const finHoy = new Date(now); finHoy.setHours(23, 59, 59, 999);
  const inicioMes = new Date(now.getFullYear(), now.getMonth(), 1);
  const inicio6m = new Date(now.getFullYear(), now.getMonth() - 5, 1);
  const verClinico = req.user.rol !== 'recepcion';

  const [
    totalPacientesRes,
    pacientesMesRes,
    consultasHoyRes,
    consultasMesRes,
    citasHoyRes,
    citasPendientesRes,
    porMesRes,
    topDxRes,
    porSexoRes,
    porSeguroRes,
    proximasCitasRes,
  ] = await Promise.all([
    query('SELECT COUNT(*)::int AS count FROM pacientes'),
    query('SELECT COUNT(*)::int AS count FROM pacientes WHERE creado_en >= $1', [inicioMes]),
    verClinico
      ? query('SELECT COUNT(*)::int AS count FROM consultas WHERE fecha >= $1 AND fecha <= $2', [inicioHoy, finHoy])
      : Promise.resolve({ rows: [{ count: 0 }] }),
    verClinico
      ? query('SELECT COUNT(*)::int AS count FROM consultas WHERE fecha >= $1', [inicioMes])
      : Promise.resolve({ rows: [{ count: 0 }] }),
    query('SELECT COUNT(*)::int AS count FROM citas WHERE fecha >= $1 AND fecha <= $2', [inicioHoy, finHoy]),
    query("SELECT COUNT(*)::int AS count FROM citas WHERE estado = 'programada' AND fecha >= $1", [now]),
    verClinico
      ? query(
          `SELECT EXTRACT(YEAR FROM fecha)::int AS y,
                  EXTRACT(MONTH FROM fecha)::int AS m,
                  COUNT(*)::int AS total
           FROM consultas
           WHERE fecha >= $1
           GROUP BY y, m`,
          [inicio6m]
        )
      : Promise.resolve({ rows: [] }),
    verClinico
      ? query(
          `SELECT dx->>'descripcion' AS descripcion,
                  dx->>'cie10' AS cie10,
                  COUNT(*)::int AS total
           FROM consultas,
                jsonb_array_elements(diagnosticos) AS dx
           GROUP BY dx->>'descripcion', dx->>'cie10'
           ORDER BY total DESC
           LIMIT 5`
        )
      : Promise.resolve({ rows: [] }),
    query('SELECT sexo AS _id, COUNT(*)::int AS total FROM pacientes GROUP BY sexo'),
    query('SELECT seguro AS _id, COUNT(*)::int AS total FROM pacientes GROUP BY seguro'),
    query(
      `SELECT c.*, p.nombres AS p_nombres, p.apellidos AS p_apellidos, u.nombre AS m_nombre
       FROM citas c
       LEFT JOIN pacientes p ON p.id = c.paciente_id
       LEFT JOIN usuarios u ON u.id = c.medico_id
       WHERE c.estado = 'programada' AND c.fecha >= $1
       ORDER BY c.fecha ASC
       LIMIT 6`,
      [now]
    ),
  ]);

  const totalPacientes = totalPacientesRes.rows[0].count;
  const pacientesMes = pacientesMesRes.rows[0].count;
  const consultasHoy = consultasHoyRes.rows[0].count;
  const consultasMes = consultasMesRes.rows[0].count;
  const citasHoy = citasHoyRes.rows[0].count;
  const citasPendientes = citasPendientesRes.rows[0].count;

  const consultasPorMes = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const hit = porMesRes.rows.find(
      (r) => Number(r.y) === d.getFullYear() && Number(r.m) === d.getMonth() + 1
    );
    consultasPorMes.push({ mes: MESES[d.getMonth()], total: hit?.total || 0 });
  }

  const topDiagnosticos = topDxRes.rows.map((d) => ({
    nombre: d.descripcion,
    cie10: d.cie10,
    total: d.total,
  }));

  const pacientesPorSexo = porSexoRes.rows.map((s) => ({
    nombre: s._id === 'M' ? 'Masculino' : 'Femenino',
    total: s.total,
  }));

  const pacientesPorSeguro = porSeguroRes.rows.map((s) => ({
    nombre: s._id,
    total: s.total,
  }));

  const proximasCitas = proximasCitasRes.rows.map((row) => {
    const item = mapAppointment(row);
    item.paciente = {
      _id: row.paciente_id,
      nombres: row.p_nombres,
      apellidos: row.p_apellidos,
    };
    item.medico = {
      _id: row.medico_id,
      nombre: row.m_nombre,
    };
    return item;
  });

  res.json({
    totales: {
      totalPacientes,
      pacientesMes,
      consultasHoy,
      consultasMes,
      citasHoy,
      citasPendientes,
    },
    consultasPorMes,
    topDiagnosticos,
    pacientesPorSexo,
    pacientesPorSeguro,
    proximasCitas,
  });
});

export const listAudit = asyncHandler(async (req, res) => {
  const { accion, entidad } = req.query;
  const { page, limit, skip } = getPagination(req.query);

  const where = [];
  const vals = [];
  let i = 1;

  if (accion) { where.push(`accion = $${i++}`); vals.push(accion); }
  if (entidad) { where.push(`entidad = $${i++}`); vals.push(entidad); }

  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';

  const [dataRes, countRes] = await Promise.all([
    query(
      `SELECT * FROM bitacora ${whereSql} ORDER BY creado_en DESC LIMIT $${i++} OFFSET $${i++}`,
      [...vals, limit, skip]
    ),
    query(`SELECT COUNT(*)::int AS count FROM bitacora ${whereSql}`, vals),
  ]);

  const data = dataRes.rows.map(mapAudit);
  const total = countRes.rows[0].count;

  res.json({ data, pagination: buildPagination(page, limit, total) });
});