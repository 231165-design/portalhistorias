import AppointmentRequest from '../models/AppointmentRequest.js';
import Patient from '../models/Patient.js';
import Appointment from '../models/Appointment.js';
import User from '../models/User.js';
import { nextSeq } from '../models/Counter.js';
import {
  asyncHandler, ApiError, audit, getPagination, buildPagination,
} from '../utils/helpers.js';

// ---- PÚBLICO ----
export const createPublicRequest = asyncHandler(async (req, res) => {
  const { dni, nombres, apellidos, fechaNacimiento, sexo, telefono, distrito, motivo, fechaPreferida } = req.body;

  if (!dni || !/^\d{8}$/.test(String(dni))) throw new ApiError(400, 'El DNI debe tener exactamente 8 dígitos');
  if (!nombres || !apellidos) throw new ApiError(400, 'Nombres y apellidos son obligatorios');
  if (!telefono || !/^9\d{8}$/.test(String(telefono))) throw new ApiError(400, 'El teléfono debe tener 9 dígitos y empezar por 9');
  if (!motivo || motivo.trim().length < 5) throw new ApiError(400, 'Describe el motivo de la consulta (mínimo 5 caracteres)');

  const solicitud = await AppointmentRequest.create({
    dni: String(dni).trim(),
    nombres: nombres.trim(),
    apellidos: apellidos.trim(),
    fechaNacimiento: fechaNacimiento || null,
    sexo: sexo || null,
    telefono: String(telefono).trim(),
    distrito: distrito?.trim() || null,
    motivo: motivo.trim(),
    fechaPreferida: fechaPreferida || null,
  });

  res.status(201).json({
    message: 'Solicitud registrada. Recepción se pondrá en contacto contigo.',
    codigo: solicitud.codigoSeguimiento,
    solicitud,
  });
});

export const trackPublicRequest = asyncHandler(async (req, res) => {
  const solicitud = await AppointmentRequest.findByCodigo(req.params.codigo);
  if (!solicitud) throw new ApiError(404, 'No se encontró la solicitud con ese código');
  res.json({ solicitud });
});

// ---- PROTEGIDO (recepción / admin) ----
export const listRequests = asyncHandler(async (req, res) => {
  const { estado, q } = req.query;
  const { page, limit, skip } = getPagination(req.query);

  const filter = {};
  if (estado) filter.estado = estado;
  if (q) filter.q = q.trim();

  const [data, total] = await Promise.all([
    AppointmentRequest.find(filter, { limit, skip }),
    AppointmentRequest.countDocuments(filter),
  ]);

  res.json({ data, pagination: buildPagination(page, limit, total) });
});

export const approveRequest = asyncHandler(async (req, res) => {
  const { medico, fecha, motivo, notas } = req.body;
  if (!medico || !fecha) throw new ApiError(400, 'Debes indicar médico y fecha/hora de la cita');

  const solicitud = await AppointmentRequest.findById(req.params.id);
  if (!solicitud) throw new ApiError(404, 'Solicitud no encontrada');
  if (solicitud.estado !== 'pendiente') throw new ApiError(400, 'La solicitud ya fue procesada');

  let pacientes = await Patient.find({ q: solicitud.dni });
  let paciente = pacientes.find((p) => p.dni === solicitud.dni);

  if (!paciente) {
    const n = await nextSeq('historia_clinica');
    paciente = await Patient.create({
      numeroHC: `HC-${String(n).padStart(6, '0')}`,
      dni: solicitud.dni,
      nombres: solicitud.nombres,
      apellidos: solicitud.apellidos,
      fechaNacimiento: solicitud.fechaNacimiento || new Date('1990-01-01'),
      sexo: solicitud.sexo || 'M',
      telefono: solicitud.telefono,
      distrito: solicitud.distrito,
      seguro: 'SIS',
      createdBy: req.user._id,
    });
  }

  const medicoDoc = await User.findById(medico);
  if (!medicoDoc || medicoDoc.rol !== 'medico' || !medicoDoc.activo) {
    throw new ApiError(400, 'Médico no válido');
  }

  const cita = await Appointment.create({
    paciente: paciente._id,
    medico: Number(medico),
    fecha: new Date(fecha),
    motivo: motivo || solicitud.motivo,
    estado: 'programada',
    notas: notas || null,
    createdBy: req.user._id,
  });

  await AppointmentRequest.updateEstado(solicitud._id, 'aprobada', `Cita programada para ${fecha}`);
  audit(req, 'editar', 'SolicitudCita', solicitud._id, `Aprobada → cita #${cita._id}`);

  const citaPop = await Appointment.findByIdPopulated(cita._id);
  res.json({ message: 'Solicitud aprobada y cita creada', cita: citaPop, paciente });
});

export const rejectRequest = asyncHandler(async (req, res) => {
  const { observacion } = req.body;
  const solicitud = await AppointmentRequest.findById(req.params.id);
  if (!solicitud) throw new ApiError(404, 'Solicitud no encontrada');
  if (solicitud.estado !== 'pendiente') throw new ApiError(400, 'La solicitud ya fue procesada');

  const updated = await AppointmentRequest.updateEstado(
    solicitud._id,
    'rechazada',
    observacion || 'Rechazada por recepción'
  );
  audit(req, 'editar', 'SolicitudCita', solicitud._id, 'Solicitud rechazada');
  res.json({ message: 'Solicitud rechazada', solicitud: updated });
});