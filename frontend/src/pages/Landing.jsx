import { Link } from 'react-router-dom';
import {
  HeartPulse, ShieldCheck, Users, CalendarDays, FileText, Activity, Moon, Sun, ArrowRight, Printer,
  Lock, Zap, ClipboardList, CheckCircle2, UserCog, Stethoscope, MessageCircle, Search, CheckCheck, HeartHandshake,
} from 'lucide-react';
import { Logo } from '../components/Layout.jsx';
import { useTheme } from '../context/AppContext.jsx';

const features = [
  { icon: FileText, title: 'Historia clínica digital', text: 'Registra anamnesis, signos vitales, diagnósticos CIE-10 y tratamientos en un solo lugar, siempre disponible.' },
  { icon: Users, title: 'Gestión de pacientes', text: 'Padrón completo con DNI, seguro (SIS / EsSalud), alergias y contacto de emergencia. Búsqueda instantánea.' },
  { icon: CalendarDays, title: 'Citas y seguimiento', text: 'Programa citas por médico, controla asistencias y no pierdas el seguimiento de tus pacientes.' },
  { icon: Activity, title: 'Indicadores en vivo', text: 'Dashboard con consultas por mes, diagnósticos más frecuentes y distribución de pacientes.' },
  { icon: Lock, title: 'Roles y permisos', text: 'Administrador, médico, enfermería y recepción: cada quien ve solo lo que necesita ver.' },
  { icon: Printer, title: 'Historia imprimible', text: 'Genera la historia clínica completa del paciente lista para imprimir o guardar en PDF.' },
];

const steps = [
  { n: '01', title: 'Registra al paciente', text: 'Datos personales, seguro y antecedentes con número de historia automático.' },
  { n: '02', title: 'Atiende la consulta', text: 'Signos vitales, IMC automático, diagnóstico CIE-10 y receta médica.' },
  { n: '03', title: 'Da seguimiento', text: 'Agenda la próxima cita y consulta todo el historial cuando lo necesites.' },
];

const roles = [
  { icon: UserCog, name: 'Administrador', text: 'Control total, usuarios y bitácora de auditoría.' },
  { icon: Stethoscope, name: 'Médico', text: 'Atiende consultas y gestiona historias clínicas.' },
  { icon: HeartPulse, name: 'Enfermería', text: 'Consulta historias y registra pacientes.' },
  { icon: ClipboardList, name: 'Recepción', text: 'Registra pacientes, programa citas y aprueba solicitudes.' },
];

const funnel = [
  { icon: Search, title: 'Te encuentran', text: 'SEO local y palabras clave: “posta de salud”, “historia clínica digital”, “cita médica”.' },
  { icon: MessageCircle, title: 'Solicitan su cita', text: 'Formulario público en línea con código de seguimiento.' },
  { icon: CheckCheck, title: 'Recepción confirma', text: 'Validación del paciente y asignación de médico y horario.' },
  { icon: HeartHandshake, title: 'Atención y seguimiento', text: 'Historia clínica digital disponible para el médico tratante.' },
];

export default function Landing() {
  const { theme, toggle } = useTheme();
  const whatsappUrl = 'https://wa.me/51999999999?text=Hola%2C%20quiero%20solicitar%20una%20cita%20en%20MediPosta%20%28utm_source%3Dlanding%26utm_medium%3Dwhatsapp%26utm_campaign%3Dcitas%29';

  return (
    <div className="landing">
      <header className="l-nav">
        <div className="l-container l-nav-inner">
          <Link to="/" className="l-brand"><Logo /> <span>MediPosta</span></Link>
          <nav className="l-links">
            <a href="#funciones">Funciones</a>
            <a href="#como-funciona">Cómo funciona</a>
            <a href="#embudo">Embudo</a>
            <a href="#roles">Roles</a>
          </nav>
          <div className="l-nav-actions">
            <button className="icon-btn" onClick={toggle} aria-label="Tema">{theme === 'light' ? <Moon size={20} /> : <Sun size={20} />}</button>
            <Link to="/login" className="btn btn-primary">Ingresar <ArrowRight size={16} /></Link>
          </div>
        </div>
      </header>

      <section className="l-hero">
        <div className="l-blob b1" /><div className="l-blob b2" />
        <div className="l-container l-hero-grid">
          <div className="l-hero-text">
            <span className="pill"><Zap size={14} /> Digitalizando la atención primaria</span>
            <h1>La historia clínica de tu posta de salud, <span className="grad">moderna y segura</span></h1>
            <p>
              Olvídate de los folders y archivadores. MediPosta centraliza pacientes, consultas, diagnósticos
              y citas en una plataforma rápida, ordenada y pensada para postas y centros de salud.
            </p>
            <div className="l-cta">
              <Link to="/solicitar-cita" className="btn btn-primary btn-lg">Solicitar cita <ArrowRight size={18} /></Link>
              <a href={whatsappUrl} target="_blank" rel="noreferrer" className="btn btn-ghost btn-lg">
                <MessageCircle size={18} /> WhatsApp
              </a>
            </div>
            <ul className="l-checks">
              <li><CheckCircle2 size={16} /> Diagnósticos CIE-10</li>
              <li><CheckCircle2 size={16} /> Contraseñas cifradas</li>
              <li><CheckCircle2 size={16} /> Integridad SHA-256</li>
            </ul>
          </div>

          <div className="l-mock">
            <div className="mock-card mock-main">
              <div className="mock-head"><span className="dot r" /><span className="dot y" /><span className="dot g" /></div>
              <div className="mock-stats">
                <div><small>Pacientes</small><b>1,248</b></div>
                <div><small>Consultas hoy</small><b>34</b></div>
                <div><small>Citas</small><b>18</b></div>
              </div>
              <div className="mock-bars">
                {[40, 65, 50, 80, 62, 92].map((h, i) => <span key={i} style={{ height: `${h}%` }} />)}
              </div>
            </div>
            <div className="mock-card mock-float f1">
              <HeartPulse size={22} />
              <div><b>PA 120/80</b><small>Signos vitales normales</small></div>
            </div>
            <div className="mock-card mock-float f2">
              <ShieldCheck size={22} />
              <div><b>Acceso protegido</b><small>Roles y auditoría</small></div>
            </div>
          </div>
        </div>
      </section>

      <section id="funciones" className="l-section">
        <div className="l-container">
          <div className="l-title">
            <span className="pill">Funciones</span>
            <h2>Todo lo que necesita tu establecimiento</h2>
            <p>Un sistema completo, intuitivo y listo para el trabajo diario del personal de salud.</p>
          </div>
          <div className="l-grid">
            {features.map((f) => (
              <div key={f.title} className="l-feature">
                <div className="l-icon"><f.icon size={24} /></div>
                <h3>{f.title}</h3>
                <p>{f.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="como-funciona" className="l-section alt">
        <div className="l-container">
          <div className="l-title">
            <span className="pill">Cómo funciona</span>
            <h2>Tres pasos, cero complicaciones</h2>
          </div>
          <div className="l-steps">
            {steps.map((s) => (
              <div key={s.n} className="l-step">
                <span className="l-step-n">{s.n}</span>
                <h3>{s.title}</h3>
                <p>{s.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="embudo" className="l-section">
        <div className="l-container">
          <div className="l-title">
            <span className="pill">Embudo del paciente</span>
            <h2>De la búsqueda en Google a la atención en la posta</h2>
            <p>Marketing digital orientado a la salud pública: SEO local + captación + seguimiento.</p>
          </div>
          <div className="l-grid four">
            {funnel.map((f) => (
              <div key={f.title} className="l-feature">
                <div className="l-icon"><f.icon size={24} /></div>
                <h3>{f.title}</h3>
                <p>{f.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="roles" className="l-section alt">
        <div className="l-container">
          <div className="l-title">
            <span className="pill">Seguridad</span>
            <h2>Cada persona, su nivel de acceso</h2>
            <p>La información clínica es sensible. MediPosta limita el acceso por rol y registra cada acción en una bitácora.</p>
          </div>
          <div className="l-grid four">
            {roles.map((r) => (
              <div key={r.name} className="l-role">
                <r.icon size={26} />
                <h4>{r.name}</h4>
                <p>{r.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="l-container">
        <div className="l-banner">
          <h2>¿Listo para digitalizar tu posta de salud?</h2>
          <p>Ingresa al sistema y comienza a registrar pacientes en minutos.</p>
          <Link to="/login" className="btn btn-white btn-lg">Ingresar al sistema <ArrowRight size={18} /></Link>
        </div>
      </section>

      <footer className="l-footer">
        <div className="l-container">
          <div className="l-brand"><Logo size={30} /> <span>MediPosta</span></div>
          <p>Portal de Historias Clínicas para Postas de Salud · Proyecto académico — React + Node.js + PostgreSQL (Supabase)</p>
          <small>© {new Date().getFullYear()} · Desarrollado por María Teresa Chipa Cárdenas</small>
        </div>
      </footer>
    </div>
  );
}