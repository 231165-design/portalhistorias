import { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import api, { errMsg } from '../api/client.js';
import { useToast } from '../context/AppContext.jsx';
import { Modal, Field, PatientPicker } from './ui.jsx';
import { CIE10, calcIMC, imcLabel, toInputDateTime } from '../utils/format.js';

const emptyDx = { cie10: '', descripcion: '', tipo: 'presuntivo' };
const emptyRx = { medicamento: '', dosis: '', frecuencia: '', duracion: '' };
const emptyVitals = { presionArterial: '', frecuenciaCardiaca: '', frecuenciaRespiratoria: '', temperatura: '', saturacionO2: '', peso: '', talla: '' };

const blank = () => ({
  fecha: toInputDateTime(), motivo: '', anamnesis: '', signosVitales: { ...emptyVitals }, examenFisico: '',
  diagnosticos: [{ ...emptyDx }], tratamiento: [{ ...emptyRx }], indicaciones: '', proximaCita: '',
});

const num = (v) => (v === '' || v === undefined || v === null ? undefined : Number(v));

export default function ConsultationFormModal({ open, onClose, onSaved, patient, consultation }) {
  const toast = useToast();
  const [f, setF] = useState(blank());
  const [pac, setPac] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const editing = !!consultation;

  useEffect(() => {
    if (!open) return;
    setError('');
    if (consultation) {
      const sv = consultation.signosVitales || {};
      setPac(consultation.paciente);
      setF({
        fecha: toInputDateTime(consultation.fecha),
        motivo: consultation.motivo || '',
        anamnesis: consultation.anamnesis || '',
        signosVitales: Object.fromEntries(Object.keys(emptyVitals).map((k) => [k, sv[k] ?? ''])),
        examenFisico: consultation.examenFisico || '',
        diagnosticos: consultation.diagnosticos?.length ? consultation.diagnosticos.map((d) => ({ ...emptyDx, ...d })) : [{ ...emptyDx }],
        tratamiento: consultation.tratamiento?.length ? consultation.tratamiento.map((t) => ({ ...emptyRx, ...t })) : [{ ...emptyRx }],
        indicaciones: consultation.indicaciones || '',
        proximaCita: consultation.proximaCita ? toInputDateTime(consultation.proximaCita) : '',
      });
    } else {
      setPac(patient || null);
      setF(blank());
    }
  }, [open, consultation, patient]);

  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const setV = (k) => (e) => setF({ ...f, signosVitales: { ...f.signosVitales, [k]: e.target.value } });
  const setList = (key, i, field, value) =>
    setF({ ...f, [key]: f[key].map((x, idx) => (idx === i ? { ...x, [field]: value } : x)) });
  const addRow = (key, row) => setF({ ...f, [key]: [...f[key], { ...row }] });
  const delRow = (key, i) => setF({ ...f, [key]: f[key].filter((_, idx) => idx !== i) });

  const onCie = (i, value) => {
    const hit = CIE10.find(([c]) => c.toLowerCase() === value.trim().toLowerCase());
    setF({
      ...f,
      diagnosticos: f.diagnosticos.map((d, idx) =>
        idx === i ? { ...d, cie10: value.toUpperCase(), descripcion: hit && !d.descripcion ? hit[1] : d.descripcion } : d
      ),
    });
  };

  const imc = calcIMC(f.signosVitales.peso, f.signosVitales.talla);

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (!pac) return setError('Selecciona un paciente');
    setSaving(true);
    try {
      const sv = f.signosVitales;
      const payload = {
        paciente: pac._id,
        fecha: new Date(f.fecha).toISOString(),
        motivo: f.motivo,
        anamnesis: f.anamnesis,
        examenFisico: f.examenFisico,
        indicaciones: f.indicaciones,
        proximaCita: f.proximaCita ? new Date(f.proximaCita).toISOString() : null,
        signosVitales: {
          presionArterial: sv.presionArterial,
          frecuenciaCardiaca: num(sv.frecuenciaCardiaca),
          frecuenciaRespiratoria: num(sv.frecuenciaRespiratoria),
          temperatura: num(sv.temperatura),
          saturacionO2: num(sv.saturacionO2),
          peso: num(sv.peso),
          talla: num(sv.talla),
        },
        diagnosticos: f.diagnosticos.filter((d) => d.descripcion.trim()),
        tratamiento: f.tratamiento.filter((t) => t.medicamento.trim()),
      };
      const { data } = editing ? await api.put(`/consultations/${consultation._id}`, payload) : await api.post('/consultations', payload);
      toast.success(editing ? 'Consulta actualizada' : 'Consulta registrada');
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
      size="xl"
      title={editing ? 'Editar consulta' : 'Nueva consulta médica'}
      subtitle="Registro de atención en la historia clínica"
      footer={
        <>
          <button type="button" className="btn btn-ghost" onClick={onClose}>Cancelar</button>
          <button form="consulta-form" className="btn btn-primary" disabled={saving}>{saving ? 'Guardando...' : 'Guardar consulta'}</button>
        </>
      }
    >
      <form id="consulta-form" onSubmit={submit} className="form-grid">
        {error && <div className="alert alert-error span-all">{error}</div>}

        <Field label="Paciente" required className="span-2">
          <PatientPicker value={pac} onChange={setPac} disabled={!!patient || editing} />
        </Field>
        <Field label="Fecha y hora" required><input type="datetime-local" value={f.fecha} onChange={set('fecha')} required /></Field>

        <Field label="Motivo de consulta" required className="span-all"><input value={f.motivo} onChange={set('motivo')} required placeholder="Ej. Fiebre y dolor de garganta desde hace 2 días" /></Field>
        <Field label="Anamnesis / enfermedad actual" className="span-all"><textarea rows={3} value={f.anamnesis} onChange={set('anamnesis')} /></Field>

        <h4 className="form-section span-all">Signos vitales</h4>
        <Field label="Presión arterial"><input value={f.signosVitales.presionArterial} onChange={setV('presionArterial')} placeholder="120/80" /></Field>
        <Field label="Frec. cardíaca (lpm)"><input type="number" min="0" value={f.signosVitales.frecuenciaCardiaca} onChange={setV('frecuenciaCardiaca')} /></Field>
        <Field label="Frec. respiratoria (rpm)"><input type="number" min="0" value={f.signosVitales.frecuenciaRespiratoria} onChange={setV('frecuenciaRespiratoria')} /></Field>
        <Field label="Temperatura (°C)"><input type="number" step="0.1" min="30" max="45" value={f.signosVitales.temperatura} onChange={setV('temperatura')} /></Field>
        <Field label="Sat. O₂ (%)"><input type="number" min="0" max="100" value={f.signosVitales.saturacionO2} onChange={setV('saturacionO2')} /></Field>
        <Field label="Peso (kg)"><input type="number" step="0.1" min="0" value={f.signosVitales.peso} onChange={setV('peso')} /></Field>
        <Field label="Talla (cm)"><input type="number" min="0" value={f.signosVitales.talla} onChange={setV('talla')} /></Field>
        <div className="imc-box">
          <small className="muted">IMC calculado</small>
          <strong>{imc ?? '—'}</strong>
          <span>{imcLabel(imc)}</span>
        </div>

        <Field label="Examen físico" className="span-all"><textarea rows={3} value={f.examenFisico} onChange={set('examenFisico')} /></Field>

        <h4 className="form-section span-all">Diagnósticos (CIE-10)</h4>
        <datalist id="cie10-list">{CIE10.map(([c, d]) => <option key={c} value={c}>{d}</option>)}</datalist>
        <div className="rows span-all">
          {f.diagnosticos.map((d, i) => (
            <div key={i} className="row-item dx">
              <input list="cie10-list" placeholder="CIE-10" value={d.cie10} onChange={(e) => onCie(i, e.target.value)} />
              <input placeholder="Descripción del diagnóstico" value={d.descripcion} onChange={(e) => setList('diagnosticos', i, 'descripcion', e.target.value)} />
              <select value={d.tipo} onChange={(e) => setList('diagnosticos', i, 'tipo', e.target.value)}>
                <option value="presuntivo">Presuntivo</option><option value="definitivo">Definitivo</option><option value="repetitivo">Repetitivo</option>
              </select>
              <button type="button" className="icon-btn danger" onClick={() => delRow('diagnosticos', i)} disabled={f.diagnosticos.length === 1}><Trash2 size={17} /></button>
            </div>
          ))}
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => addRow('diagnosticos', emptyDx)}><Plus size={15} /> Agregar diagnóstico</button>
        </div>

        <h4 className="form-section span-all">Tratamiento / receta</h4>
        <div className="rows span-all">
          {f.tratamiento.map((t, i) => (
            <div key={i} className="row-item rx">
              <input placeholder="Medicamento" value={t.medicamento} onChange={(e) => setList('tratamiento', i, 'medicamento', e.target.value)} />
              <input placeholder="Dosis" value={t.dosis} onChange={(e) => setList('tratamiento', i, 'dosis', e.target.value)} />
              <input placeholder="Frecuencia" value={t.frecuencia} onChange={(e) => setList('tratamiento', i, 'frecuencia', e.target.value)} />
              <input placeholder="Duración" value={t.duracion} onChange={(e) => setList('tratamiento', i, 'duracion', e.target.value)} />
              <button type="button" className="icon-btn danger" onClick={() => delRow('tratamiento', i)} disabled={f.tratamiento.length === 1}><Trash2 size={17} /></button>
            </div>
          ))}
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => addRow('tratamiento', emptyRx)}><Plus size={15} /> Agregar medicamento</button>
        </div>

        <Field label="Indicaciones y recomendaciones" className="span-2"><textarea rows={3} value={f.indicaciones} onChange={set('indicaciones')} /></Field>
        <Field label="Próxima cita (opcional)"><input type="datetime-local" value={f.proximaCita} onChange={set('proximaCita')} /></Field>
      </form>
    </Modal>
  );
}
