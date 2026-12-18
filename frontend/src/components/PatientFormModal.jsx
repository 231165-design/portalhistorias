import { useEffect, useState } from 'react';
import api, { errMsg } from '../api/client.js';
import { useToast } from '../context/AppContext.jsx';
import { Modal, Field } from './ui.jsx';
import { toInputDate } from '../utils/format.js';

const empty = {
  dni: '', nombres: '', apellidos: '', fechaNacimiento: '', sexo: 'F', grupoSanguineo: '', telefono: '', email: '',
  direccion: '', distrito: '', seguro: 'SIS', alergias: '', antecedentes: '', activo: true,
  contactoEmergencia: { nombre: '', telefono: '', parentesco: '' },
};

export default function PatientFormModal({ open, onClose, onSaved, patient }) {
  const toast = useToast();
  const [f, setF] = useState(empty);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const editing = !!patient;

  useEffect(() => {
    if (!open) return;
    setError('');
    setF(
      patient
        ? {
            ...empty,
            ...patient,
            fechaNacimiento: toInputDate(patient.fechaNacimiento),
            alergias: (patient.alergias || []).join(', '),
            contactoEmergencia: { ...empty.contactoEmergencia, ...(patient.contactoEmergencia || {}) },
          }
        : empty
    );
  }, [open, patient]);

  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const setEm = (k) => (e) => setF({ ...f, contactoEmergencia: { ...f.contactoEmergencia, [k]: e.target.value } });

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (!/^\d{8}$/.test(f.dni)) return setError('El DNI debe tener exactamente 8 dígitos');
    setSaving(true);
    try {
      const payload = { ...f, alergias: f.alergias.split(',').map((a) => a.trim()).filter(Boolean) };
      const { data } = editing ? await api.put(`/patients/${patient._id}`, payload) : await api.post('/patients', payload);
      toast.success(editing ? 'Paciente actualizado' : `Paciente registrado (${data.numeroHC})`);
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
      size="lg"
      title={editing ? 'Editar paciente' : 'Nuevo paciente'}
      subtitle={editing ? patient.numeroHC : 'El número de historia clínica se genera automáticamente'}
      footer={
        <>
          <button type="button" className="btn btn-ghost" onClick={onClose}>Cancelar</button>
          <button form="patient-form" className="btn btn-primary" disabled={saving}>{saving ? 'Guardando...' : editing ? 'Guardar cambios' : 'Registrar paciente'}</button>
        </>
      }
    >
      <form id="patient-form" onSubmit={submit} className="form-grid">
        {error && <div className="alert alert-error span-all">{error}</div>}

        <h4 className="form-section span-all">Datos personales</h4>
        <Field label="DNI" required><input value={f.dni} onChange={set('dni')} maxLength={8} inputMode="numeric" placeholder="8 dígitos" required /></Field>
        <Field label="Nombres" required><input value={f.nombres} onChange={set('nombres')} required /></Field>
        <Field label="Apellidos" required><input value={f.apellidos} onChange={set('apellidos')} required /></Field>
        <Field label="Fecha de nacimiento" required><input type="date" max={toInputDate(new Date())} value={f.fechaNacimiento} onChange={set('fechaNacimiento')} required /></Field>
        <Field label="Sexo" required>
          <select value={f.sexo} onChange={set('sexo')}><option value="F">Femenino</option><option value="M">Masculino</option></select>
        </Field>
        <Field label="Grupo sanguíneo">
          <select value={f.grupoSanguineo} onChange={set('grupoSanguineo')}>
            <option value="">No registrado</option>
            {['O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-'].map((g) => <option key={g}>{g}</option>)}
          </select>
        </Field>

        <h4 className="form-section span-all">Contacto y seguro</h4>
        <Field label="Teléfono"><input value={f.telefono} onChange={set('telefono')} placeholder="9XXXXXXXX" /></Field>
        <Field label="Correo electrónico"><input type="email" value={f.email} onChange={set('email')} /></Field>
        <Field label="Seguro de salud">
          <select value={f.seguro} onChange={set('seguro')}>{['SIS', 'EsSalud', 'Particular', 'Ninguno'].map((s) => <option key={s}>{s}</option>)}</select>
        </Field>
        <Field label="Dirección" className="span-2"><input value={f.direccion} onChange={set('direccion')} /></Field>
        <Field label="Distrito"><input value={f.distrito} onChange={set('distrito')} /></Field>

        <h4 className="form-section span-all">Información clínica</h4>
        <Field label="Alergias" hint="Sepáralas con comas" className="span-all"><input value={f.alergias} onChange={set('alergias')} placeholder="Penicilina, Mariscos..." /></Field>
        <Field label="Antecedentes" className="span-all"><textarea rows={3} value={f.antecedentes} onChange={set('antecedentes')} placeholder="Patológicos, quirúrgicos, familiares..." /></Field>

        <h4 className="form-section span-all">Contacto de emergencia</h4>
        <Field label="Nombre"><input value={f.contactoEmergencia.nombre} onChange={setEm('nombre')} /></Field>
        <Field label="Teléfono"><input value={f.contactoEmergencia.telefono} onChange={setEm('telefono')} /></Field>
        <Field label="Parentesco"><input value={f.contactoEmergencia.parentesco} onChange={setEm('parentesco')} /></Field>

        {editing && (
          <label className="switch span-all">
            <input type="checkbox" checked={f.activo} onChange={(e) => setF({ ...f, activo: e.target.checked })} />
            <span className="slider" /> Paciente activo
          </label>
        )}
      </form>
    </Modal>
  );
}
