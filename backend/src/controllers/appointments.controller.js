import Appointment from '../models/Appointment.js';
import Patient from '../models/Patient.js';
import User from '../models/User.js';
import { asyncHandler, ApiError, audit, pick, getPagination, buildPagination } from '../utils/helpers.js';

const FIELDS = ['paciente', 'medico', 'fecha', 'motivo', 'estado', 'notas'];

export const listAppointments = asyncHandler(async (req, res) => {
  const { estado, paciente, medico, desde, hasta, orden } = req.query;
  const { page, limit, skip } = getPagination(req.query);

  const filter = {};
  if (estado) filter.estado = estado;
  if (paciente) filter.paciente = paciente;
  if (medico) filter.medico = medico;
  if (desde) filter.desde = new Date(`${desde}T00:00:00`);
  if (hasta) filter.hasta = new Date(`${hasta}T23:59:59.999`);
  if (orden === 'asc') filter._order = 'asc';

  const [data, total] = await Promise.all([
    Appointment.find(filter, { limit, skip }),
    Appointment.countDocuments(filter),
  ]);

  res.json({ data, pagination: buildPagination(page, limit, total) });
});

export const createAppointment = asyncHandler(async (req, res) => {
  const data = pick(req.body, FIELDS);
  if (!data.paciente || !data.medico || !data.fecha || !data.motivo) {
    throw new ApiError(400, 'Paciente, médico, fecha y motivo son obligatorios');
  }
  if (!(await Patient.exists(data.paciente))) {
    throw new ApiError(404, 'El paciente no existe');
  }

  const medico = await User.findById(data.medico);
  if (!medico || medico.rol !== 'medico' || !medico.activo) {
    throw new ApiError(400, 'Médico no válido');
  }

  data.createdBy = req.user._id;
  const a = await Appointment.create(data);
  audit(req, 'crear', 'Cita', a._id, `Cita: ${a.motivo}`);

  const populated = await Appointment.findByIdPopulated(a._id);
  res.status(201).json(populated);
});

export const updateAppointment = asyncHandler(async (req, res) => {
  const exists = await Appointment.findById(req.params.id);
  if (!exists) throw new ApiError(404, 'Cita no encontrada');

  const data = pick(req.body, FIELDS);
  if (data.medico) {
    const medico = await User.findById(data.medico);
    if (!medico || medico.rol !== 'medico' || !medico.activo) {
      throw new ApiError(400, 'Médico no válido');
    }
  }

  const updated = await Appointment.update(req.params.id, data);
  audit(req, 'editar', 'Cita', updated._id, `Cita (${updated.estado}): ${updated.motivo}`);

  const populated = await Appointment.findByIdPopulated(updated._id);
  res.json(populated);
});

export const deleteAppointment = asyncHandler(async (req, res) => {
  const a = await Appointment.findById(req.params.id);
  if (!a) throw new ApiError(404, 'Cita no encontrada');
  await Appointment.delete(a._id);
  audit(req, 'eliminar', 'Cita', a._id, `Cita: ${a.motivo}`);
  res.json({ message: 'Cita eliminada' });
});