import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid, ResponsiveContainer, PieChart, Pie, Cell, BarChart, Bar,
} from 'recharts';
import { Users, Stethoscope, CalendarDays, Clock, TrendingUp, UserPlus, CalendarPlus, Activity } from 'lucide-react';
import api, { errMsg } from '../api/client.js';
import { useAuth, useToast } from '../context/AppContext.jsx';
import { Loader, PageHeader, Empty, Avatar } from '../components/ui.jsx';
import { fmtDateTime } from '../utils/format.js';

const COLORS = ['#0d9488', '#2563eb', '#f59e0b', '#ef4444', '#8b5cf6'];

export default function Dashboard() {
  const { user, can } = useAuth();
  const toast = useToast();
  const [s, setS] = useState(null);
  const [analitica, setAnalitica] = useState(null);

  useEffect(() => {
    api.get('/stats').then((r) => setS(r.data)).catch((e) => toast.error(errMsg(e)));
  }, []);

  useEffect(() => {
    if (user?.rol !== 'admin') return;
    api.get('/stats/analitica').then((r) => setAnalitica(r.data)).catch(() => {});
  }, [user]);

  if (!s) return <Loader />;
  const t = s.totales;
  const clinico = can('admin', 'medico', 'enfermeria');

  const cards = [
    { label: 'Pacientes registrados', value: t.totalPacientes, sub: `+${t.pacientesMes} este mes`, icon: Users, cls: 'c1' },
    clinico && { label: 'Consultas de hoy', value: t.consultasHoy, sub: `${t.consultasMes} en el mes`, icon: Stethoscope, cls: 'c2' },
    { label: 'Citas de hoy', value: t.citasHoy, sub: 'Programadas para hoy', icon: CalendarDays, cls: 'c3' },
    { label: 'Citas pendientes', value: t.citasPendientes, sub: 'Próximas por atender', icon: Clock, cls: 'c4' },
  ].filter(Boolean);

  return (
    <>
      <PageHeader title="Dashboard" subtitle="Resumen general de la actividad del establecimiento">
        <Link className="btn btn-ghost" to="/app/citas"><CalendarPlus size={17} /> Nueva cita</Link>
        <Link className="btn btn-primary" to="/app/pacientes?nuevo=1"><UserPlus size={17} /> Nuevo paciente</Link>
      </PageHeader>

      <div className="stat-grid">
        {cards.map((c) => (
          <div key={c.label} className={`stat-card ${c.cls}`}>
            <div className="stat-icon"><c.icon size={24} /></div>
            <div>
              <p>{c.label}</p>
              <h2>{c.value}</h2>
              <small><TrendingUp size={13} /> {c.sub}</small>
            </div>
          </div>
        ))}
      </div>

      {analitica && (
        <div className="card" style={{ marginTop: 20 }}>
          <div className="card-title">
            <h3><Activity size={18} /> Analítica Web</h3>
            <small className="muted">Semana 15 · Conversión de visitantes</small>
          </div>
          <div className="stat-grid" style={{ gridTemplateColumns: 'repeat(4, 1fr)' }}>
            <div className="stat-card c1"><div><p>Visitas totales</p><h2>{analitica.totales.totalVisitas}</h2></div></div>
            <div className="stat-card c2"><div><p>Visitas hoy</p><h2>{analitica.totales.visitasHoy}</h2></div></div>
            <div className="stat-card c3"><div><p>Solicitudes (conversión)</p><h2>{analitica.totales.conversiones}</h2></div></div>
            <div className="stat-card c4"><div><p>Tasa de conversión</p><h2>{analitica.totales.tasaConversion}%</h2></div></div>
          </div>
        </div>
      )}

      <div className="grid-2">
        {clinico && (
          <div className="card">
            <div className="card-title"><h3>Consultas por mes</h3><small className="muted">Últimos 6 meses</small></div>
            <div className="chart">
              <ResponsiveContainer width="100%" height={260}>
                <AreaChart data={s.consultasPorMes}>
                  <defs>
                    <linearGradient id="g1" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#0d9488" stopOpacity={0.45} />
                      <stop offset="95%" stopColor="#0d9488" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" strokeOpacity={0.25} />
                  <XAxis dataKey="mes" tick={{ fill: '#94a3b8', fontSize: 12 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: '#94a3b8', fontSize: 12 }} axisLine={false} tickLine={false} allowDecimals={false} />
                  <Tooltip />
                  <Area type="monotone" dataKey="total" name="Consultas" stroke="#0d9488" strokeWidth={3} fill="url(#g1)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        <div className="card">
          <div className="card-title"><h3>Pacientes por seguro</h3><small className="muted">Distribución</small></div>
          <div className="chart">
            <ResponsiveContainer width="100%" height={260}>
              <PieChart>
                <Pie data={s.pacientesPorSeguro} dataKey="total" nameKey="nombre" innerRadius={55} outerRadius={90} paddingAngle={3} label>
                  {s.pacientesPorSeguro.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
            <div className="legend">
              {s.pacientesPorSeguro.map((x, i) => (
                <span key={x.nombre}><i style={{ background: COLORS[i % COLORS.length] }} />{x.nombre}</span>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="grid-2">
        {clinico && (
          <div className="card">
            <div className="card-title"><h3>Diagnósticos más frecuentes</h3><small className="muted">Top 5</small></div>
            {s.topDiagnosticos.length === 0 ? (
              <Empty title="Sin datos" text="Aún no hay diagnósticos registrados." />
            ) : (
              <div className="chart">
                <ResponsiveContainer width="100%" height={260}>
                  <BarChart data={s.topDiagnosticos} layout="vertical" margin={{ left: 10 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" strokeOpacity={0.25} horizontal={false} />
                    <XAxis type="number" tick={{ fill: '#94a3b8', fontSize: 12 }} allowDecimals={false} axisLine={false} tickLine={false} />
                    <YAxis type="category" dataKey="cie10" tick={{ fill: '#94a3b8', fontSize: 12 }} width={55} axisLine={false} tickLine={false} />
                    <Tooltip formatter={(v, _n, p) => [v, p.payload.nombre]} />
                    <Bar dataKey="total" name="Casos" radius={[0, 8, 8, 0]} fill="#2563eb" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        )}

        <div className="card">
          <div className="card-title"><h3>Próximas citas</h3><Link to="/app/citas" className="link">Ver todas</Link></div>
          {s.proximasCitas.length === 0 ? (
            <Empty title="Sin citas próximas" text="No hay citas programadas." />
          ) : (
            <ul className="list">
              {s.proximasCitas.map((c) => (
                <li key={c._id}>
                  <Avatar name={`${c.paciente?.nombres} ${c.paciente?.apellidos}`} />
                  <div className="grow">
                    <strong>{c.paciente?.apellidos}, {c.paciente?.nombres}</strong>
                    <small className="muted">{c.motivo} · {c.medico?.nombre}</small>
                  </div>
                  <span className="badge badge-blue">{fmtDateTime(c.fecha)}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </>
  );
}