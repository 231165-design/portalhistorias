import { query } from '../config/db.js';
import { asyncHandler, ApiError } from '../utils/helpers.js';

export const trackVisit = asyncHandler(async (req, res) => {
  const { ruta, referrer, utm_source, utm_medium, utm_campaign, dispositivo } = req.body;

  if (!ruta || typeof ruta !== 'string') {
    throw new ApiError(400, 'La ruta es obligatoria');
  }

  await query(
    `INSERT INTO visitas_web (ruta, referrer, utm_source, utm_medium, utm_campaign, dispositivo)
     VALUES ($1,$2,$3,$4,$5,$6)`,
    [
      ruta.slice(0, 255),
      referrer?.slice(0, 500) || null,
      utm_source?.slice(0, 100) || null,
      utm_medium?.slice(0, 100) || null,
      utm_campaign?.slice(0, 100) || null,
      dispositivo?.slice(0, 50) || null,
    ]
  );

  res.status(204).end();
});

export const getAnalytics = asyncHandler(async (req, res) => {
  const [totalVisitas, visitasHoy, visitasMes, porRuta, porOrigen, visitasPorDia] =
    await Promise.all([
      query('SELECT COUNT(*)::int AS count FROM visitas_web'),
      query(`SELECT COUNT(*)::int AS count FROM visitas_web WHERE creado_en >= CURRENT_DATE`),
      query(`SELECT COUNT(*)::int AS count FROM visitas_web WHERE creado_en >= DATE_TRUNC('month', NOW())`),
      query(
        `SELECT ruta AS nombre, COUNT(*)::int AS total
         FROM visitas_web
         GROUP BY ruta
         ORDER BY total DESC
         LIMIT 10`
      ),
      query(
        `SELECT COALESCE(utm_source, 'directo') AS nombre, COUNT(*)::int AS total
         FROM visitas_web
         GROUP BY COALESCE(utm_source, 'directo')
         ORDER BY total DESC
         LIMIT 10`
      ),
      query(
        `SELECT TO_CHAR(creado_en, 'YYYY-MM-DD') AS dia, COUNT(*)::int AS total
         FROM visitas_web
         WHERE creado_en >= NOW() - INTERVAL '14 days'
         GROUP BY dia
         ORDER BY dia ASC`
      ),
    ]);

  const conversionesRes = await query(`SELECT COUNT(*)::int AS count FROM solicitudes_cita`);
  const conversiones = conversionesRes.rows[0].count;
  const total = totalVisitas.rows[0].count;
  const tasaConversion = total > 0 ? Math.round((conversiones / total) * 100) : 0;

  res.json({
    totales: {
      totalVisitas: total,
      visitasHoy: visitasHoy.rows[0].count,
      visitasMes: visitasMes.rows[0].count,
      conversiones,
      tasaConversion,
    },
    porRuta: porRuta.rows,
    porOrigen: porOrigen.rows,
    visitasPorDia: visitasPorDia.rows,
  });
});