import { useEffect, useState } from 'react';
import api, { errMsg } from '../api/client.js';
import { useToast } from '../context/AppContext.jsx';
import { Modal, Field, PatientPicker } from './ui.jsx';
import { ESTADOS, toInputDateTime } from '../utils/format.js';

export default function AppointmentFormModal({ open, onClose, onSaved, appointment, patient }) {
  const toast = useToast();
  const [doctors, setDoctors] = useState([]);
  const [pac, setPac] = useState(null);
  const [f, setF] = useState({ medico: '', fecha: '', motivo: '', estado: 'programada', notas: '' });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const editing = !!appointment;

  useEffect(() => {
    if (!open) return;
    setError('');
    api.get('/users/doctors').then((r) => setDoctors(r.data)).catch(() => {});
    if (appointment) {
      setPac(appointment.paciente);
      setF({
        medico: appointment.medico?._id || '',
        fecha: toInputDateTime(appointment.fecha),
        motivo: appointment.motivo,
        estado: appointment.estado,
        notas: appointment.notas || '',
      });
    } else {
      setPac(patient || null);
      setF({ medico: '', fecha: toInputDateTime(new Date(Date.now() + 3600_000)), motivo: '', estado: 'programada', notas: '' });
    }
  }, [open, appointment, patient]);

  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (!pac) return setError('Selecciona un paciente');
    if (!f.medico) return setError('Selecciona un médico');
    setSaving(true);
    try {
      const payload = { ...f, paciente: pac._id, fecha: new Date(f.fecha).toISOString() };
      const { data } = editing ? await api.put(`/appointments/${appointment._id}`, payload) : await api.post('/appointments', payload);
      toast.success(editing ? 'Cita actualizada' : 'Cita programada');
      onSaved?.(data);
      onClose();
    } catch (err) {
      setError(errMsg(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editing ? 'Editar cita' : 'Programar cita'}
      footer={
        <>
          <button type="button" className="btn btn-ghost" onClick={onClose}>Cancelar</button>
          <button form="cita-form" className="btn btn-primary" disabled={saving}>{saving ? 'Guardando...' : 'Guardar'}</button>
        </>
      }
    >
      <form id="cita-form" onSubmit={submit} className="form-grid cols-2">
        {error && <div className="alert alert-error span-all">{error}</div>}
        <Field label="Paciente" required className="span-all"><PatientPicker value={pac} onChange={setPac} disabled={!!patient || editing} /></Field>
        <Field label="Médico" required>
          <select value={f.medico} onChange={set('medico')} required>
            <option value="">Seleccionar...</option>
            {doctors.map((d) => <option key={d._id} value={d._id}>{d.nombre}{d.especialidad ? ` — ${d.especialidad}` : ''}</option>)}
          </select>
        </Field>
        <Field label="Fecha y hora" required><input type="datetime-local" value={f.fecha} onChange={set('fecha')} required /></Field>
        <Field label="Motivo" required className="span-all"><input value={f.motivo} onChange={set('motivo')} required /></Field>
        {editing && (
          <Field label="Estado">
            <select value={f.estado} onChange={set('estado')}>{Object.entries(ESTADOS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}</select>
          </Field>
        )}
        <Field label="Notas" className="span-all"><textarea rows={2} value={f.notas} onChange={set('notas')} /></Field>
      </form>
    </Modal>
  );
}
