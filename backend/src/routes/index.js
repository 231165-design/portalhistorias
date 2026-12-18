import { Router } from 'express';
import { protect, authorize } from '../middleware/auth.js';
import * as auth from '../controllers/auth.controller.js';
import * as pat from '../controllers/patients.controller.js';
import * as con from '../controllers/consultations.controller.js';
import * as app from '../controllers/appointments.controller.js';
import * as usr from '../controllers/users.controller.js';
import * as sta from '../controllers/stats.controller.js';
import * as reqCtrl from '../controllers/requests.controller.js';
import * as analytics from '../controllers/analytics.controller.js';

const router = Router();
const CLINICO = ['admin', 'medico', 'enfermeria'];

// ---- Público ----
router.post('/publico/solicitudes', reqCtrl.createPublicRequest);
router.get('/publico/solicitudes/:codigo', reqCtrl.trackPublicRequest);
router.post('/publico/visitas', analytics.trackVisit);

// ---- Auth ----
router.post('/auth/login', auth.login);
router.get('/auth/me', protect, auth.me);
router.put('/auth/profile', protect, auth.updateProfile);
router.put('/auth/password', protect, auth.changePassword);

// ---- Requiere sesión ----
router.use(protect);

router.get('/stats', sta.getStats);
router.get('/stats/analitica', authorize('admin'), analytics.getAnalytics);
router.get('/audit', authorize('admin'), sta.listAudit);

// ---- Pacientes ----
router.get('/patients', pat.listPatients);
router.post('/patients', authorize('admin', 'medico', 'enfermeria', 'recepcion'), pat.createPatient);
router.get('/patients/:id', pat.getPatient);
router.put('/patients/:id', authorize('admin', 'medico', 'enfermeria', 'recepcion'), pat.updatePatient);
router.delete('/patients/:id', authorize('admin'), pat.deletePatient);

// ---- Consultas ----
router.get('/consultations', authorize(...CLINICO), con.listConsultations);
router.get('/consultations/:id', authorize(...CLINICO), con.getConsultation);
router.post('/consultations', authorize('admin', 'medico'), con.createConsultation);
router.put('/consultations/:id', authorize('admin', 'medico'), con.updateConsultation);
router.delete('/consultations/:id', authorize('admin'), con.deleteConsultation);

// ---- Citas ----
router.get('/appointments', app.listAppointments);
router.post('/appointments', authorize('admin', 'recepcion', 'medico'), app.createAppointment);
router.put('/appointments/:id', app.updateAppointment);
router.delete('/appointments/:id', authorize('admin', 'recepcion'), app.deleteAppointment);

// ---- Solicitudes ----
router.get('/solicitudes', authorize('admin', 'recepcion'), reqCtrl.listRequests);
router.post('/solicitudes/:id/aprobar', authorize('admin', 'recepcion'), reqCtrl.approveRequest);
router.post('/solicitudes/:id/rechazar', authorize('admin', 'recepcion'), reqCtrl.rejectRequest);

// ---- Usuarios ----
router.get('/users/doctors', usr.listDoctors);
router.get('/users', authorize('admin'), usr.listUsers);
router.post('/users', authorize('admin'), usr.createUser);
router.put('/users/:id', authorize('admin'), usr.updateUser);
router.delete('/users/:id', authorize('admin'), usr.deleteUser);

export default router;