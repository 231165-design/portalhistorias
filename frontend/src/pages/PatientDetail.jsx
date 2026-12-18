import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft, Pencil, Printer, Plus, Phone, MapPin, Droplet, ShieldCheck, AlertTriangle, Trash2, Stethoscope,
  CalendarDays, Mail, HeartPulse, Pill, Thermometer,
} from 'lucide-react';
import api, { errMsg } from '../api/client.js';
import { useAuth, useToast } from '../context/AppContext.jsx';
import { Loader, Empty, Avatar, Badge, ConfirmDialog } from '../components/ui.jsx';
import PatientFormModal from '../components/PatientFormModal.jsx';
import ConsultationFormModal from '../components/ConsultationFormModal.jsx';
import AppointmentFormModal from '../components/AppointmentFormModal.jsx';
import { fmtDate, fmtDateTime, ESTADOS, imcLabel } from '../utils/format.js';

function Info({ icon: Icon, label, value }) {
  return (
    <div className="info">
      {Icon && <Icon size={17} />}
      <div><small className="muted">{label}</small><span>{value || '—'}</span></div>
    </div>
  );
}

function Vitals({ c }) {
  const v = c.signosVitales || {};
  const items = [
    ['PA', v.presionArterial, 'mmHg'], ['FC', v.frecuenciaCardiaca, 'lpm'], ['FR', v.frecuenciaRespiratoria, 'rpm'],
    ['T°', v.temperatura, '°C'], ['SatO₂', v.saturacionO2, '%'], ['Peso', v.peso, 'kg'], ['Talla', v.talla, 'cm'],
    ['IMC', c.imc, c.imc ? imcLabel(c.imc) : ''],
  ].filter(([, val]) => val !== undefined && val !== null && val !== '');
  if (!items.length) return null;
  return (
    <div className="vitals">
      {items.map(([k, val, u]) => (
        <div key={k}><small>{k}</small><b>{val}</b><span>{u}</span></div>
      ))}
    </div>
  );
}

export default function PatientDetail() {
  const { id } = useParams();
  const { can } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [p, setP] = useState(null);
  const [cons, setCons] = useState([]);
  const [citas, setCitas] = useState([]);
  const [tab, setTab] = useState('consultas');
  const [editP, setEditP] = useState(false);
  const [consModal, setConsModal] = useState({ open: false, item: null });
  const [citaModal, setCitaModal] = useState({ open: false, item: null });
  const [delCons, setDelCons] = useState(null);
  const [delCita, setDelCita] = useState(null);

  const clinico = can('admin', 'medico', 'enfermeria');

  const load = useCallback(async () => {
    try {
      const [pr, ar] = await Promise.all([api.get(`/patients/${id}`), api.get('/appointments', { params: { paciente: id, limit: 50 } })]);
      setP(pr.data);
      setCitas(ar.data.data);
      if (clinico) {
        const cr = await api.get('/consultations', { params: { paciente: id, limit: 100 } });
        setCons(cr.data.data);
      } else setTab('citas');
    } catch (e) {
      toast.error(errMsg(e));
      navigate('/app/pacientes');
    }
  }, [id, clinico]);

  useEffect(() => { load(); }, [load]);

  const remove = async (kind, item, close) => {
    try {
      await api.delete(`/${kind}/${item._id}`);
      toast.success('Registro eliminado');
      close(null);
      load();
    } catch (e) {
      toast.error(errMsg(e));
    }
  };

  if (!p) return <Loader />;
  const nombre = `${p.nombres} ${p.apellidos}`;

  return (
    <>
      <div className="no-print">
        <Link to="/app/pacientes" className="back-link"><ArrowLeft size={16} /> Volver a pacientes</Link>

        <div className="card patient-head">
          <Avatar name={nombre} size={72} />
          <div className="grow">
            <h1>{p.apellidos}, {p.nombres}</h1>
            <div className="chips">
              <Badge cls="badge-blue">{p.numeroHC}</Badge>
              <Badge>DNI {p.dni}</Badge>
              <Badge>{p.edad} años · {p.sexo === 'F' ? 'Femenino' : 'Masculino'}</Badge>
              <Badge cls="badge-green">{p.seguro}</Badge>
              {!p.activo && <Badge cls="badge-red">Inactivo</Badge>}
            </div>
          </div>
          <div className="page-actions">
            {clinico && <button className="btn btn-ghost" onClick={() => window.print()}><Printer size={17} /> Imprimir historia</button>}
            <button className="btn btn-ghost" onClick={() => setEditP(true)}><Pencil size={17} /> Editar</button>
            {can('admin', 'medico') && <button className="btn btn-primary" onClick={() => setConsModal({ open: true, item: null })}><Plus size={17} /> Nueva consulta</button>}
          </div>
        </div>

        {p.alergias?.length > 0 && (
          <div className="alert alert-warn">
            <AlertTriangle size={18} /> <strong>Alergias:</strong> {p.alergias.join(', ')}
          </div>
        )}

        <div className="grid-3">
          <div className="card">
            <div className="card-title"><h3>Datos del paciente</h3></div>
            <div className="info-grid">
              <Info icon={CalendarDays} label="Nacimiento" value={fmtDate(p.fechaNacimiento)} />
              <Info icon={Droplet} label="Grupo sanguíneo" value={p.grupoSanguineo} />
              <Info icon={Phone} label="Teléfono" value={p.telefono} />
              <Info icon={Mail} label="Correo" value={p.email} />
              <Info icon={MapPin} label="Dirección" value={[p.direccion, p.distrito].filter(Boolean).join(', ')} />
              <Info icon={ShieldCheck} label="Contacto de emergencia" value={p.contactoEmergencia?.nombre ? `${p.contactoEmergencia.nombre} (${p.contactoEmergencia.parentesco || '—'}) · ${p.contactoEmergencia.telefono || ''}` : ''} />
            </div>
            {clinico && (
              <>
                <h4 className="form-section">Antecedentes</h4>
                <p className="pre">{p.antecedentes || 'Sin antecedentes registrados.'}</p>
                <div className="mini-stats">
                  <div><b>{p.totalConsultas}</b><small>Consultas</small></div>
                  <div><b>{p.ultimaConsulta ? fmtDate(p.ultimaConsulta) : '—'}</b><small>Última atención</small></div>
                </div>
              </>
            )}
          </div>

          <div className="card span-2col">
            <div className="tabs">
              {clinico && <button className={tab === 'consultas' ? 'active' : ''} onClick={() => setTab('consultas')}><Stethoscope size={16} /> Consultas ({cons.length})</button>}
              <button className={tab === 'citas' ? 'active' : ''} onClick={() => setTab('citas')}><CalendarDays size={16} /> Citas ({citas.length})</button>
            </div>

            {tab === 'consultas' && clinico && (
              cons.length === 0 ? (
                <Empty title="Sin consultas" text="Este paciente aún no tiene atenciones registradas." />
              ) : (
                <div className="timeline">
                  {cons.map((c) => (
                    <div key={c._id} className="tl-item">
                      <span className="tl-dot" />
                      <div className="tl-card">
                        <div className="tl-head">
                          <div>
                            <strong>{c.motivo}</strong>
                            <small className="muted">{fmtDateTime(c.fecha)} · {c.medico?.nombre}</small>
                          </div>
                          <div className="actions">
                            {can('admin', 'medico') && <button className="icon-btn" onClick={() => setConsModal({ open: true, item: c })}><Pencil size={16} /></button>}
                            {can('admin') && <button className="icon-btn danger" onClick={() => setDelCons(c)}><Trash2 size={16} /></button>}
                          </div>
                        </div>
                        <Vitals c={c} />
                        {c.diagnosticos?.length > 0 && (
                          <div className="chips">
                            {c.diagnosticos.map((d, i) => <Badge key={i} cls="badge-purple">{d.cie10 && `${d.cie10} · `}{d.descripcion}</Badge>)}
                          </div>
                        )}
                        {c.tratamiento?.length > 0 && (
                          <ul className="rx-list">
                            {c.tratamiento.map((t, i) => (
                              <li key={i}><Pill size={14} /> <b>{t.medicamento}</b> {[t.dosis, t.frecuencia, t.duracion].filter(Boolean).join(' · ')}</li>
                            ))}
                          </ul>
                        )}
                        {c.indicaciones && <p className="muted small pre">{c.indicaciones}</p>}
                      </div>
                    </div>
                  ))}
                </div>
              )
            )}

            {tab === 'citas' && (
              <>
                <div className="tab-actions">
                  <button className="btn btn-ghost btn-sm" onClick={() => setCitaModal({ open: true, item: null })}><Plus size={15} /> Programar cita</button>
                </div>
                {citas.length === 0 ? (
                  <Empty title="Sin citas" text="No hay citas registradas para este paciente." />
                ) : (
                  <ul className="list">
                    {citas.map((c) => (
                      <li key={c._id}>
                        <div className="grow">
                          <strong>{c.motivo}</strong>
                          <small className="muted">{fmtDateTime(c.fecha)} · {c.medico?.nombre}</small>
                        </div>
                        <Badge cls={ESTADOS[c.estado].cls}>{ESTADOS[c.estado].label}</Badge>
                        <button className="icon-btn" onClick={() => setCitaModal({ open: true, item: c })}><Pencil size={16} /></button>
                        {can('admin', 'recepcion') && <button className="icon-btn danger" onClick={() => setDelCita(c)}><Trash2 size={16} /></button>}
                      </li>
                    ))}
                  </ul>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {/* ----------- Hoja imprimible ----------- */}
      {clinico && (
        <div className="print-only print-sheet">
          <div className="ps-head">
            <div>
              <h1>HISTORIA CLÍNICA</h1>
              <p>MediPosta · Establecimiento de Salud</p>
            </div>
            <div className="ps-hc"><small>N° de Historia</small><strong>{p.numeroHC}</strong></div>
          </div>
          <table className="ps-table">
            <tbody>
              <tr><th>Paciente</th><td>{p.apellidos}, {p.nombres}</td><th>DNI</th><td>{p.dni}</td></tr>
              <tr><th>Nacimiento</th><td>{fmtDate(p.fechaNacimiento)} ({p.edad} años)</td><th>Sexo</th><td>{p.sexo === 'F' ? 'Femenino' : 'Masculino'}</td></tr>
              <tr><th>Grupo sanguíneo</th><td>{p.grupoSanguineo || '—'}</td><th>Seguro</th><td>{p.seguro}</td></tr>
              <tr><th>Dirección</th><td>{[p.direccion, p.distrito].filter(Boolean).join(', ') || '—'}</td><th>Teléfono</th><td>{p.telefono || '—'}</td></tr>
              <tr><th>Alergias</th><td colSpan={3}>{p.alergias?.join(', ') || 'Ninguna conocida'}</td></tr>
              <tr><th>Antecedentes</th><td colSpan={3}>{p.antecedentes || '—'}</td></tr>
            </tbody>
          </table>
          <h2>Registro de atenciones</h2>
          {cons.length === 0 && <p>Sin atenciones registradas.</p>}
          {cons.map((c) => (
            <div key={c._id} className="ps-cons">
              <div className="ps-cons-head"><b>{fmtDateTime(c.fecha)}</b><span>{c.medico?.nombre} {c.medico?.cmp && `· ${c.medico.cmp}`}</span></div>
              <p><b>Motivo:</b> {c.motivo}</p>
              {c.anamnesis && <p><b>Anamnesis:</b> {c.anamnesis}</p>}
              <Vitals c={c} />
              {c.examenFisico && <p><b>Examen físico:</b> {c.examenFisico}</p>}
              {c.diagnosticos?.length > 0 && <p><b>Diagnóstico:</b> {c.diagnosticos.map((d) => `${d.cie10 ? d.cie10 + ' ' : ''}${d.descripcion} (${d.tipo})`).join('; ')}</p>}
              {c.tratamiento?.length > 0 && <p><b>Tratamiento:</b> {c.tratamiento.map((t) => `${t.medicamento} ${[t.dosis, t.frecuencia, t.duracion].filter(Boolean).join(' ')}`).join('; ')}</p>}
              {c.indicaciones && <p><b>Indicaciones:</b> {c.indicaciones}</p>}
            </div>
          ))}
          <p className="ps-foot">Documento generado el {fmtDateTime(new Date())}</p>
        </div>
      )}

      <PatientFormModal open={editP} patient={p} onClose={() => setEditP(false)} onSaved={load} />
      <ConsultationFormModal open={consModal.open} patient={p} consultation={consModal.item} onClose={() => setConsModal({ open: false, item: null })} onSaved={load} />
      <AppointmentFormModal open={citaModal.open} patient={p} appointment={citaModal.item} onClose={() => setCitaModal({ open: false, item: null })} onSaved={load} />
      <ConfirmDialog open={!!delCons} title="Eliminar consulta" message="¿Eliminar esta consulta de la historia clínica? No se puede deshacer." onConfirm={() => remove('consultations', delCons, setDelCons)} onCancel={() => setDelCons(null)} />
      <ConfirmDialog open={!!delCita} title="Eliminar cita" message="¿Eliminar esta cita?" onConfirm={() => remove('appointments', delCita, setDelCita)} onCancel={() => setDelCita(null)} />
    </>
  );
}
