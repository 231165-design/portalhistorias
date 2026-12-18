import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Pencil, Trash2, CheckCircle2, XCircle } from 'lucide-react';
import api, { errMsg } from '../api/client.js';
import { useAuth, useToast } from '../context/AppContext.jsx';
import { Loader, PageHeader, Empty, Pagination, Badge, ConfirmDialog, Avatar } from '../components/ui.jsx';
import AppointmentFormModal from '../components/AppointmentFormModal.jsx';
import { fmtDateTime, ESTADOS } from '../utils/format.js';

export default function Appointments() {
  const { can } = useAuth();
  const toast = useToast();
  const [res, setRes] = useState(null);
  const [estado, setEstado] = useState('');
  const [desde, setDesde] = useState('');
  const [hasta, setHasta] = useState('');
  const [page, setPage] = useState(1);
  const [modal, setModal] = useState({ open: false, item: null });
  const [del, setDel] = useState(null);

  // Solicitudes públicas pendientes
  const [solicitudes, setSolicitudes] = useState([]);
  const puedeVerSolicitudes = can('admin', 'recepcion');

  const load = useCallback(() => {
    api.get('/appointments', { params: { estado, desde, hasta, page, limit: 10, orden: estado === 'programada' ? 'asc' : 'desc' } })
      .then((r) => setRes(r.data))
      .catch((e) => toast.error(errMsg(e)));
  }, [estado, desde, hasta, page]);

  const loadSolicitudes = useCallback(() => {
    if (!puedeVerSolicitudes) return;
    api.get('/solicitudes', { params: { estado: 'pendiente', limit: 10 } })
      .then((r) => setSolicitudes(r.data.data))
      .catch(() => {});
  }, [puedeVerSolicitudes]);

  useEffect(load, [load]);
  useEffect(loadSolicitudes, [loadSolicitudes]);
  useEffect(() => setPage(1), [estado, desde, hasta]);

  const changeEstado = async (c, nuevo) => {
    try {
      await api.put(`/appointments/${c._id}`, { estado: nuevo });
      toast.success('Estado actualizado');
      load();
    } catch (e) {
      toast.error(errMsg(e));
    }
  };

  const remove = async () => {
    try {
      await api.delete(`/appointments/${del._id}`);
      toast.success('Cita eliminada');
      setDel(null);
      load();
    } catch (e) {
      toast.error(errMsg(e));
    }
  };

  const aprobarSolicitud = async (s) => {
    // Por simplicidad pedimos médico y fecha con prompt; puedes mejorarlo con un modal
    const medicoStr = window.prompt('ID del médico (ej. 2 o 3):', '2');
    if (!medicoStr) return;
    const fechaStr = window.prompt('Fecha y hora (ej. 2026-12-20T10:30):', '');
    if (!fechaStr) return;
    try {
      await api.post(`/solicitudes/${s._id}/aprobar`, {
        medico: Number(medicoStr),
        fecha: fechaStr,
        motivo: s.motivo,
      });
      toast.success('Solicitud aprobada y cita creada');
      loadSolicitudes();
      load();
    } catch (e) {
      toast.error(errMsg(e));
    }
  };

  const rechazarSolicitud = async (s) => {
    try {
      await api.post(`/solicitudes/${s._id}/rechazar`, { observacion: 'Rechazada por recepción' });
      toast.success('Solicitud rechazada');
      loadSolicitudes();
    } catch (e) {
      toast.error(errMsg(e));
    }
  };

  return (
    <>
      <PageHeader title="Citas" subtitle="Programación y control de citas médicas">
        <button className="btn btn-primary" onClick={() => setModal({ open: true, item: null })}><Plus size={17} /> Programar cita</button>
      </PageHeader>

      {puedeVerSolicitudes && solicitudes.length > 0 && (
        <div className="card" style={{ marginBottom: 20 }}>
          <div className="card-head">
            <h3>Solicitudes pendientes de pacientes</h3>
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Paciente</th>
                  <th>DNI</th>
                  <th>Teléfono</th>
                  <th>Motivo</th>
                  <th>Código</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {solicitudes.map((s) => (
                  <tr key={s._id}>
                    <td><strong>{s.apellidos}, {s.nombres}</strong></td>
                    <td>{s.dni}</td>
                    <td>{s.telefono}</td>
                    <td>{s.motivo}</td>
                    <td><code>{s.codigoSeguimiento}</code></td>
                    <td>
                      <div className="actions">
                        <button className="icon-btn" title="Aprobar" onClick={() => aprobarSolicitud(s)}><CheckCircle2 size={17} /></button>
                        <button className="icon-btn danger" title="Rechazar" onClick={() => rechazarSolicitud(s)}><XCircle size={17} /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div className="card">
        <div className="toolbar">
          <div className="seg">
            {[['', 'Todas'], ...Object.entries(ESTADOS).map(([k, v]) => [k, v.label])].map(([k, l]) => (
              <button key={k} className={estado === k ? 'active' : ''} onClick={() => setEstado(k)}>{l}</button>
            ))}
          </div>
          <input type="date" value={desde} onChange={(e) => setDesde(e.target.value)} title="Desde" />
          <input type="date" value={hasta} onChange={(e) => setHasta(e.target.value)} title="Hasta" />
        </div>

        {!res ? <Loader /> : res.data.length === 0 ? (
          <Empty title="Sin citas" text="No hay citas para los filtros seleccionados." />
        ) : (
          <div className="table-wrap">
            <table>
              <thead><tr><th>Fecha y hora</th><th>Paciente</th><th>Médico</th><th>Motivo</th><th>Estado</th><th /></tr></thead>
              <tbody>
                {res.data.map((c) => (
                  <tr key={c._id}>
                    <td><strong>{fmtDateTime(c.fecha)}</strong></td>
                    <td>
                      <div className="cell-user">
                        <Avatar name={`${c.paciente?.nombres} ${c.paciente?.apellidos}`} size={34} />
                        <div>
                          <Link className="link" to={`/app/pacientes/${c.paciente?._id}`}>{c.paciente?.apellidos}, {c.paciente?.nombres}</Link>
                          <small className="muted block">{c.paciente?.telefono || c.paciente?.numeroHC}</small>
                        </div>
                      </div>
                    </td>
                    <td>{c.medico?.nombre}</td>
                    <td>{c.motivo}</td>
                    <td>
                      <select className={`estado-select ${ESTADOS[c.estado].cls}`} value={c.estado} onChange={(e) => changeEstado(c, e.target.value)}>
                        {Object.entries(ESTADOS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
                      </select>
                    </td>
                    <td>
                      <div className="actions">
                        <button className="icon-btn" onClick={() => setModal({ open: true, item: c })}><Pencil size={17} /></button>
                        {can('admin', 'recepcion') && <button className="icon-btn danger" onClick={() => setDel(c)}><Trash2 size={17} /></button>}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pagination pagination={res?.pagination} onChange={setPage} />
      </div>

      <AppointmentFormModal open={modal.open} appointment={modal.item} onClose={() => setModal({ open: false, item: null })} onSaved={load} />
      <ConfirmDialog open={!!del} title="Eliminar cita" message="¿Seguro que deseas eliminar esta cita?" onConfirm={remove} onCancel={() => setDel(null)} />
    </>
  );
}