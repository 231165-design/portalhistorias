import { lazy, Suspense, useEffect } from 'react';
import { Routes, Route, Link, useLocation } from 'react-router-dom';
import Layout, { Protected } from './components/Layout.jsx';
import { Loader } from './components/ui.jsx';
import { trackPageView } from './api/analytics.js';

const Landing = lazy(() => import('./pages/Landing.jsx'));
const Login = lazy(() => import('./pages/Login.jsx'));
const PublicRequest = lazy(() => import('./pages/PublicRequest.jsx'));
const Dashboard = lazy(() => import('./pages/Dashboard.jsx'));
const Patients = lazy(() => import('./pages/Patients.jsx'));
const PatientDetail = lazy(() => import('./pages/PatientDetail.jsx'));
const Consultations = lazy(() => import('./pages/Consultations.jsx'));
const Appointments = lazy(() => import('./pages/Appointments.jsx'));
const Users = lazy(() => import('./pages/Users.jsx'));
const Audit = lazy(() => import('./pages/Audit.jsx'));
const Profile = lazy(() => import('./pages/Profile.jsx'));

const NotFound = () => (
  <div className="notfound">
    <h1>404</h1>
    <p>La página que buscas no existe.</p>
    <Link className="btn btn-primary" to="/">Volver al inicio</Link>
  </div>
);

export default function App() {
  const location = useLocation();

  useEffect(() => {
    trackPageView(location.pathname + location.search);
  }, [location]);

  return (
    <Suspense fallback={<Loader />}>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<Login />} />
        <Route path="/solicitar-cita" element={<PublicRequest />} />
        <Route path="/app" element={<Protected><Layout /></Protected>}>
          <Route index element={<Dashboard />} />
          <Route path="pacientes" element={<Patients />} />
          <Route path="pacientes/:id" element={<PatientDetail />} />
          <Route path="consultas" element={<Protected roles={['admin', 'medico', 'enfermeria']}><Consultations /></Protected>} />
          <Route path="citas" element={<Appointments />} />
          <Route path="usuarios" element={<Protected roles={['admin']}><Users /></Protected>} />
          <Route path="auditoria" element={<Protected roles={['admin']}><Audit /></Protected>} />
          <Route path="perfil" element={<Profile />} />
        </Route>
        <Route path="*" element={<NotFound />} />
      </Routes>
    </Suspense>
  );
}