import Consultation from '../models/Consultation.js';
import Patient from '../models/Patient.js';
import {
  asyncHandler, ApiError, audit, pick, getPagination, buildPagination,
} from '../utils/helpers.js';

const FIELDS = [
  'paciente', 'fecha', 'motivo', 'anamnesis', 'signosVitales', 'examenFisico',
  'diagnosticos', 'tratamiento', 'indicaciones', 'proximaCita',
];

const clean = (body) => {
  const data = pick(body, FIELDS);
  if (Array.isArray(data.diagnosticos)) {
    data.diagnosticos = data.diagnosticos.filter((d) => d.descripcion?.trim());
  }
  if (Array.isArray(data.tratamiento)) {
    data.tratamiento = data.tratamiento.filter((t) => t.medicamento?.trim());
  }
  if (!data.proximaCita) delete data.proximaCita;
  return data;
};

export const listConsultations = asyncHandler(async (req, res) => {
  const { paciente, medico, desde, hasta, q } = req.query;
  const { page, limit, skip } = getPagination(req.query);

  const filter = {};
  if (paciente) filter.paciente = paciente;
  if (medico) filter.medico = medico;
  if (desde) filter.desde = new Date(desde);
  if (hasta) filter.hasta = new Date(`${hasta}T23:59:59.999`);
  if (q) filter.q = q.trim();

  const [data, total] = await Promise.all([
    Consultation.find(filter, { limit, skip }),
    Consultation.countDocuments(filter),
  ]);

  res.json({ data, pagination: buildPagination(page, limit, total) });
});

export const getConsultation = asyncHandler(async (req, res) => {
  const c = await Consultation.findByIdPopulated(req.params.id);
  if (!c) throw new ApiError(404, 'Consulta no encontrada');
  res.json(c);
});

export const createConsultation = asyncHandler(async (req, res) => {
  const data = clean(req.body);
  if (!data.paciente || !data.motivo) {
    throw new ApiError(400, 'Paciente y motivo son obligatorios');
  }
  if (!(await Patient.exists(data.paciente))) {
    throw new ApiError(404, 'El paciente no existe');
  }

  data.medico = req.user._id;
  const c = await Consultation.create(data);
  audit(req, 'crear', 'Consulta', c._id, `Consulta: ${c.motivo}`);

  const populated = await Consultation.findByIdPopulated(c._id);
  res.status(201).json(populated);
});

export const updateConsultation = asyncHandler(async (req, res) => {
  const c = await Consultation.findById(req.params.id);
  if (!c) throw new ApiError(404, 'Consulta no encontrada');

  if (req.user.rol === 'medico' && String(c.medico) !== String(req.user._id)) {
    throw new ApiError(403, 'Solo puedes editar tus propias consultas');
  }

  const data = clean(req.body);
  delete data.paciente;

  const updated = await Consultation.update(c._id, data);
  audit(req, 'editar', 'Consulta', updated._id, `Consulta: ${updated.motivo}`);

  const populated = await Consultation.findByIdPopulated(updated._id);
  res.json(populated);
});

export const deleteConsultation = asyncHandler(async (req, res) => {
  const c = await Consultation.findById(req.params.id);
  if (!c) throw new ApiError(404, 'Consulta no encontrada');

  await Consultation.delete(c._id);
  audit(req, 'eliminar', 'Consulta', c._id, `Consulta: ${c.motivo}`);
  res.json({ message: 'Consulta eliminada' });
});