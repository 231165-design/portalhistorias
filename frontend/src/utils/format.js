import { useEffect, useState } from 'react';

export const fmtDate = (d) =>
  d ? new Date(d).toLocaleDateString('es-PE', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';

export const fmtDateTime = (d) =>
  d
    ? new Date(d).toLocaleString('es-PE', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
    : '—';

export const fmtTime = (d) => (d ? new Date(d).toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' }) : '');

const pad = (n) => String(n).padStart(2, '0');
export const toInputDate = (d) => {
  if (!d) return '';
  const x = new Date(d);
  return `${x.getFullYear()}-${pad(x.getMonth() + 1)}-${pad(x.getDate())}`;
};
export const toInputDateTime = (d) => {
  const x = d ? new Date(d) : new Date();
  return `${toInputDate(x)}T${pad(x.getHours())}:${pad(x.getMinutes())}`;
};

export const calcIMC = (peso, talla) => {
  const p = parseFloat(peso), t = parseFloat(talla);
  if (!p || !t) return null;
  return Math.round((p / ((t / 100) ** 2)) * 10) / 10;
};
export const imcLabel = (imc) => {
  if (!imc) return '';
  if (imc < 18.5) return 'Bajo peso';
  if (imc < 25) return 'Normal';
  if (imc < 30) return 'Sobrepeso';
  return 'Obesidad';
};

export const initials = (name = '') =>
  name.replace(/^(Dr\.|Dra\.|Lic\.)\s*/i, '').split(' ').filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase();

export const ROLES = {
  admin: 'Administrador',
  medico: 'Médico',
  enfermeria: 'Enfermería',
  recepcion: 'Recepción',
};

export const ESTADOS = {
  programada: { label: 'Programada', cls: 'badge-blue' },
  atendida: { label: 'Atendida', cls: 'badge-green' },
  cancelada: { label: 'Cancelada', cls: 'badge-red' },
  no_asistio: { label: 'No asistió', cls: 'badge-amber' },
};

export const CIE10 = [
  ['J00', 'Rinofaringitis aguda (resfriado común)'],
  ['J03.9', 'Amigdalitis aguda no especificada'],
  ['J06.9', 'Infección aguda de vías respiratorias superiores'],
  ['J20.9', 'Bronquitis aguda no especificada'],
  ['J45.9', 'Asma no especificada'],
  ['A09', 'Diarrea y gastroenteritis de presunto origen infeccioso'],
  ['K29.7', 'Gastritis no especificada'],
  ['K59.0', 'Estreñimiento'],
  ['N39.0', 'Infección de vías urinarias, sitio no especificado'],
  ['I10', 'Hipertensión esencial (primaria)'],
  ['E11.9', 'Diabetes mellitus tipo 2 sin complicaciones'],
  ['E66.9', 'Obesidad no especificada'],
  ['E44.0', 'Desnutrición proteicocalórica moderada'],
  ['D50.9', 'Anemia por deficiencia de hierro'],
  ['M54.5', 'Lumbago no especificado'],
  ['R51', 'Cefalea'],
  ['R50.9', 'Fiebre no especificada'],
  ['B82.9', 'Parasitosis intestinal no especificada'],
  ['L30.9', 'Dermatitis no especificada'],
  ['Z34.9', 'Supervisión de embarazo normal'],
  ['Z00.1', 'Control de salud del niño sano'],
  ['A90', 'Dengue clásico'],
  ['U07.1', 'COVID-19'],
];

export function useDebounce(value, delay = 350) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return v;
}
