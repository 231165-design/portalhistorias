import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, CalendarPlus, Search, Loader2, CheckCircle2 } from 'lucide-react';
import api, { errMsg } from '../api/client.js';

const initialForm = {
  dni: '', nombres: '', apellidos: '', fechaNacimiento: '', sexo: 'M',
  telefono: '', distrito: '', motivo: '', fechaPreferida: '',
};

export default function PublicRequest() {
  const [form, setForm] = useState(initialForm);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [ok, setOk] = useState(null);

  const [codigo, setCodigo] = useState('');
  const [seguimiento, setSeguimiento] = useState(null);
  const [buscando, setBuscando] = useState(false);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const { data } = await api.post('/publico/solicitudes', form);
      setOk(data);
      setForm(initialForm);
    } catch (err) {
      setError(errMsg(err));
    } finally {
      setLoading(false);
    }
  };

  const consultar = async (e) => {
    e.preventDefault();
    if (!codigo.trim()) return;
    setBuscando(true);
    setSeguimiento(null);
    try {
      const { data } = await api.get(`/publico/solicitudes/${codigo.trim()}`);
      setSeguimiento(data.solicitud);
    } catch (err) {
      setSeguimiento({ error: errMsg(err) });
    } finally {
      setBuscando(false);
    }
  };

  return (
    <div className="login-page" style={{ gridTemplateColumns: '1fr' }}>
      <main className="login-main" style={{ maxWidth: 720, margin: '0 auto' }}>
        <Link to="/" className="back-link"><ArrowLeft size={16} /> Volver al inicio</Link>

        <div className="login-card" style={{ maxWidth: 700 }}>
          <h1><CalendarPlus size={24} /> Solicitar cita médica</h1>
          <p className="muted">Completa tus datos y Recepción te confirmará la cita.</p>

          {ok && (
            <div className="alert alert-success" style={{ marginBottom: 16 }}>
              <CheckCircle2 size={18} /> {ok.message}
              <div style={{ marginTop: 8 }}>
                Tu código de seguimiento es: <strong>{ok.codigo}</strong>
              </div>
            </div>
          )}
          {error && <div className="alert alert-error">{error}</div>}

          <form onSubmit={submit} className="form-grid">
            <label className="field">
              <span className="field-label">DNI *</span>
              <input required maxLength={8} pattern="\d{8}" value={form.dni} onChange={set('dni')} placeholder="8 dígitos" />
            </label>
            <label className="field">
              <span className="field-label">Teléfono *</span>
              <input required maxLength={9} pattern="9\d{8}" value={form.telefono} onChange={set('telefono')} placeholder="9XXXXXXXX" />
            </label>
            <label className="field">
              <span className="field-label">Nombres *</span>
              <input required value={form.nombres} onChange={set('nombres')} />
            </label>
            <label className="field">
              <span className="field-label">Apellidos *</span>
              <input required value={form.apellidos} onChange={set('apellidos')} />
            </label>
            <label className="field">
              <span className="field-label">Fecha de nacimiento</span>
              <input type="date" value={form.fechaNacimiento} onChange={set('fechaNacimiento')} />
            </label>
            <label className="field">
              <span className="field-label">Sexo</span>
              <select value={form.sexo} onChange={set('sexo')}>
                <option value="M">Masculino</option>
                <option value="F">Femenino</option>
              </select>
            </label>
            <label className="field">
              <span className="field-label">Distrito</span>
              <input value={form.distrito} onChange={set('distrito')} />
            </label>
            <label className="field">
              <span className="field-label">Fecha preferida</span>
              <input type="datetime-local" value={form.fechaPreferida} onChange={set('fechaPreferida')} />
            </label>
            <label className="field" style={{ gridColumn: '1 / -1' }}>
              <span className="field-label">Motivo de consulta *</span>
              <textarea required rows={3} value={form.motivo} onChange={set('motivo')} placeholder="Describe brevemente tus síntomas o motivo" />
            </label>
            <div style={{ gridColumn: '1 / -1' }}>
              <button className="btn btn-primary btn-lg btn-block" disabled={loading}>
                {loading ? <><Loader2 size={18} className="spin" /> Enviando...</> : 'Enviar solicitud'}
              </button>
            </div>
          </form>
        </div>

        <div className="login-card" style={{ maxWidth: 700, marginTop: 24 }}>
          <h2><Search size={20} /> Consultar estado de mi solicitud</h2>
          <form onSubmit={consultar} style={{ display: 'flex', gap: 8, marginTop: 12 }}>
            <input value={codigo} onChange={(e) => setCodigo(e.target.value)} placeholder="Ej. SOL-123456" style={{ flex: 1 }} />
            <button className="btn btn-primary" disabled={buscando}>{buscando ? 'Buscando...' : 'Consultar'}</button>
          </form>
          {seguimiento && (
            <div style={{ marginTop: 16 }}>
              {seguimiento.error ? (
                <div className="alert alert-error">{seguimiento.error}</div>
              ) : (
                <div className="card" style={{ padding: 16 }}>
                  <p><strong>Paciente:</strong> {seguimiento.apellidos}, {seguimiento.nombres}</p>
                  <p><strong>Estado:</strong> {seguimiento.estado}</p>
                  <p><strong>Motivo:</strong> {seguimiento.motivo}</p>
                  {seguimiento.observacionRecepcion && <p><strong>Observación:</strong> {seguimiento.observacionRecepcion}</p>}
                </div>
              )}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}