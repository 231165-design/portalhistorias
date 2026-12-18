import Patient from '../models/Patient.js';
import Consultation from '../models/Consultation.js';
import Appointment from '../models/Appointment.js';
import { nextSeq } from '../models/Counter.js';
import {
  asyncHandler, ApiError, audit, pick, getPagination, buildPagination,
} from '../utils/helpers.js';

const FIELDS = [
  'dni', 'nombres', 'apellidos', 'fechaNacimiento', 'sexo', 'grupoSanguineo', 'telefono', 'email',
  'direccion', 'distrito', 'seguro', 'alergias', 'antecedentes', 'contactoEmergencia', 'activo',
];

const normalize = (body) => {
  const data = pick(body, FIELDS);
  if (typeof data.alergias === 'string') {
    data.alergias = data.alergias.split(',').map((a) => a.trim()).filter(Boolean);
  }
  return data;
};

export const listPatients = asyncHandler(async (req, res) => {
  const { q, seguro, sexo, activo } = req.query;
  const { page, limit, skip } = getPagination(req.query);

  const filter = {};
  if (q) filter.q = q.trim();
  if (seguro) filter.seguro = seguro;
  if (sexo) filter.sexo = sexo;
  if (activo === 'true' || activo === 'false') filter.activo = activo === 'true';

  const [data, total] = await Promise.all([
    Patient.find(filter, { limit, skip }),
    Patient.countDocuments(filter),
  ]);

  res.json({ data, pagination: buildPagination(page, limit, total) });
});

export const getPatient = asyncHandler(async (req, res) => {
  const patient = await Patient.findById(req.params.id);
  if (!patient) throw new ApiError(404, 'Paciente no encontrado');

  const [totalConsultas, ultima] = await Promise.all([
    Consultation.countDocuments({ paciente: patient._id }),
    Consultation.findOne({ paciente: patient._id }),
  ]);

  res.json({ ...patient, totalConsultas, ultimaConsulta: ultima?.fecha || null });
});

export const createPatient = asyncHandler(async (req, res) => {
  const data = normalize(req.body);
  const n = await nextSeq('historia_clinica');
  data.numeroHC = `HC-${String(n).padStart(6, '0')}`;
  data.createdBy = req.user._id;
  const patient = await Patient.create(data);
  audit(req, 'crear', 'Paciente', patient._id, `${patient.apellidos}, ${patient.nombres} (${patient.numeroHC})`);
  res.status(201).json(patient);
});

export const updatePatient = asyncHandler(async (req, res) => {
  const exists = await Patient.findById(req.params.id);
  if (!exists) throw new ApiError(404, 'Paciente no encontrado');
  const patient = await Patient.update(req.params.id, normalize(req.body));
  audit(req, 'editar', 'Paciente', patient._id, `${patient.apellidos}, ${patient.nombres}`);
  res.json(patient);
});

export const deletePatient = asyncHandler(async (req, res) => {
  const patient = await Patient.findById(req.params.id);
  if (!patient) throw new ApiError(404, 'Paciente no encontrado');

  await Consultation.deleteMany({ paciente: patient._id }).catch(() => {});
  await Appointment.deleteMany({ paciente: patient._id }).catch(() => {});
  await Patient.delete(patient._id);

  audit(req, 'eliminar', 'Paciente', patient._id, `${patient.apellidos}, ${patient.nombres} (${patient.numeroHC})`);
  res.json({ message: 'Paciente eliminado junto con su historial' });
});