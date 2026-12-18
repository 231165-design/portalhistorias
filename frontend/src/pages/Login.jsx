import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Mail, Lock, Eye, EyeOff, ArrowLeft, ShieldCheck, FileText, CalendarDays, Loader2 } from 'lucide-react';
import { Logo } from '../components/Layout.jsx';
import { useAuth, useToast } from '../context/AppContext.jsx';
import { errMsg } from '../api/client.js';

const demos = [
  { rol: 'Admin', email: 'admin@posta.pe', pass: 'Admin123!' },
  { rol: 'Médico', email: 'medico@posta.pe', pass: 'Medico123!' },
  { rol: 'Enfermería', email: 'enfermera@posta.pe', pass: 'Enfermera123!' },
  { rol: 'Recepción', email: 'recepcion@posta.pe', pass: 'Recepcion123!' },
];

export default function Login() {
  const { user, login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: '', password: '' });
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (user) return <Navigate to="/app" replace />;

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const u = await login(form.email, form.password);
      toast.success(`¡Bienvenido(a), ${u.nombre.split(' ')[0]}!`);
      navigate(location.state?.from?.pathname || '/app', { replace: true });
    } catch (err) {
      setError(errMsg(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">
      <aside className="login-side">
        <div className="l-blob b1" /><div className="l-blob b2" />
        <Link to="/" className="l-brand light"><Logo /> <span>MediPosta</span></Link>
        <div className="login-side-body">
          <h2>Historias clínicas digitales para la atención primaria</h2>
          <ul>
            <li><FileText size={20} /> Historia clínica completa y ordenada</li>
            <li><CalendarDays size={20} /> Control de citas y seguimiento</li>
            <li><ShieldCheck size={20} /> Acceso seguro por roles</li>
          </ul>
        </div>
        <small>© {new Date().getFullYear()} MediPosta</small>
      </aside>

      <main className="login-main">
        <Link to="/" className="back-link"><ArrowLeft size={16} /> Volver al inicio</Link>
        <form className="login-card" onSubmit={submit}>
          <h1>Iniciar sesión</h1>
          <p className="muted">Ingresa tus credenciales para acceder al sistema.</p>

          {error && <div className="alert alert-error">{error}</div>}

          <label className="field">
            <span className="field-label">Correo electrónico</span>
            <div className="input-icon">
              <Mail size={18} />
              <input type="email" required autoFocus value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="usuario@posta.pe" />
            </div>
          </label>

          <label className="field">
            <span className="field-label">Contraseña</span>
            <div className="input-icon">
              <Lock size={18} />
              <input type={show ? 'text' : 'password'} required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="••••••••" />
              <button type="button" className="eye" onClick={() => setShow(!show)} aria-label="Mostrar contraseña">{show ? <EyeOff size={18} /> : <Eye size={18} />}</button>
            </div>
          </label>

          <button className="btn btn-primary btn-lg btn-block" disabled={loading}>
            {loading ? <><Loader2 size={18} className="spin" /> Ingresando...</> : 'Ingresar'}
          </button>

          <p className="muted" style={{ textAlign: 'center', marginTop: 12 }}>
            ¿Eres paciente? <Link to="/solicitar-cita" className="link">Solicita tu cita aquí</Link>
          </p>

          <div className="demo">
            <small className="muted">Cuentas de prueba (clic para autocompletar)</small>
            <div className="demo-chips">
              {demos.map((d) => (
                <button type="button" key={d.rol} className="chip" onClick={() => setForm({ email: d.email, password: d.pass })}>{d.rol}</button>
              ))}
            </div>
          </div>
        </form>
      </main>
    </div>
  );
}