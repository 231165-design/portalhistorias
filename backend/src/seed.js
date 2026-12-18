import 'dotenv/config';
import { pool } from './config/db.js';
import User from './models/User.js';
import Patient from './models/Patient.js';
import Consultation from './models/Consultation.js';
import Appointment from './models/Appointment.js';
import AuditLog from './models/AuditLog.js';
import Counter, { nextSeq } from './models/Counter.js';

const rnd = (arr) => arr[Math.floor(Math.random() * arr.length)];
const between = (a, b) => Math.round(a + Math.random() * (b - a));
const daysAgo = (n, h = 9) => {
  const d = new Date();
  d.setDate(d.getDate() - n);
  d.setHours(h, between(0, 59), 0, 0);
  return d;
};

const nombres = ['María', 'José', 'Luz', 'Carlos', 'Rosa', 'Juan', 'Elena', 'Pedro', 'Ana', 'Luis', 'Carmen', 'Miguel', 'Julia', 'Víctor', 'Sofía', 'Mateo', 'Valentina', 'Diego', 'Lucía', 'Santiago'];
const apellidos = ['Quispe', 'Huamán', 'Flores', 'Mamani', 'Condori', 'Ccori', 'Salas', 'Vargas', 'Rojas', 'Gutiérrez', 'Ramos', 'Torres', 'Cárdenas', 'Palomino', 'Ccasani', 'Álvarez', 'Chávez', 'Pillaca'];
const distritos = ['Abancay', 'Tamburco', 'Curahuasi', 'Huanipaca', 'Circa', 'Lambrama', 'Pichirhua'];
const sangre = ['O+', 'O+', 'O+', 'A+', 'B+', 'O-', 'A-', 'AB+'];

const cie = [
  ['J00', 'Rinofaringitis aguda (resfriado común)'],
  ['J03.9', 'Amigdalitis aguda no especificada'],
  ['A09', 'Diarrea y gastroenteritis de presunto origen infeccioso'],
  ['E66.9', 'Obesidad no especificada'],
  ['I10', 'Hipertensión esencial (primaria)'],
  ['E11.9', 'Diabetes mellitus tipo 2 sin complicaciones'],
  ['D50.9', 'Anemia por deficiencia de hierro'],
  ['N39.0', 'Infección de vías urinarias'],
  ['K29.7', 'Gastritis no especificada'],
  ['M54.5', 'Lumbago no especificado'],
];

const meds = [
  ['Paracetamol 500 mg', '1 tableta', 'Cada 8 horas', '3 días'],
  ['Amoxicilina 500 mg', '1 cápsula', 'Cada 8 horas', '7 días'],
  ['Ibuprofeno 400 mg', '1 tableta', 'Cada 8 horas', '3 días'],
  ['Omeprazol 20 mg', '1 cápsula', 'En ayunas', '14 días'],
  ['Sulfato ferroso 300 mg', '1 tableta', 'Cada 24 horas', '30 días'],
  ['Losartán 50 mg', '1 tableta', 'Cada 24 horas', '30 días'],
];

const motivos = ['Fiebre y malestar general', 'Dolor de garganta y tos', 'Dolor abdominal', 'Control de presión arterial', 'Control de crecimiento y desarrollo', 'Dolor lumbar', 'Cefalea persistente', 'Control prenatal', 'Diarrea de 2 días de evolución'];

console.log('Limpiando base de datos...');
await pool.query('TRUNCATE TABLE bitacora, citas, consultas, pacientes, usuarios RESTART IDENTITY CASCADE');
await pool.query('UPDATE contadores SET valor = 0 WHERE nombre = $1', ['historia_clinica']);

const [admin, medico1, medico2, enfermera, recep] = await User.create([
  { nombre: 'Administrador General', email: 'admin@posta.pe', password: 'Admin123!', rol: 'admin' },
  { nombre: 'Dr. Ricardo Salazar Pinto', email: 'medico@posta.pe', password: 'Medico123!', rol: 'medico', especialidad: 'Medicina General', cmp: 'CMP 54321' },
  { nombre: 'Dra. Patricia Lazo Ortiz', email: 'medico2@posta.pe', password: 'Medico123!', rol: 'medico', especialidad: 'Pediatría', cmp: 'CMP 61874' },
  { nombre: 'Lic. Carmen Huamán Rojas', email: 'enfermera@posta.pe', password: 'Enfermera123!', rol: 'enfermeria', especialidad: 'Enfermería', cmp: 'CEP 77120' },
  { nombre: 'Rosa Quispe Mamani', email: 'recepcion@posta.pe', password: 'Recepcion123!', rol: 'recepcion' },
]);
console.log('Usuarios creados');

const pacientes = [];
for (let i = 0; i < 24; i++) {
  const sexo = Math.random() > 0.5 ? 'M' : 'F';
  const n = await nextSeq('historia_clinica');
  const nac = new Date();
  nac.setFullYear(nac.getFullYear() - between(1, 78), between(0, 11), between(1, 28));
  pacientes.push(
    await Patient.create({
      numeroHC: `HC-${String(n).padStart(6, '0')}`,
      dni: String(between(10000000, 79999999)),
      nombres: rnd(nombres),
      apellidos: `${rnd(apellidos)} ${rnd(apellidos)}`,
      fechaNacimiento: nac,
      sexo,
      grupoSanguineo: rnd(sangre),
      telefono: `9${between(10000000, 99999999)}`,
      direccion: `Jr. ${rnd(apellidos)} N° ${between(100, 999)}`,
      distrito: rnd(distritos),
      seguro: rnd(['SIS', 'SIS', 'SIS', 'EsSalud', 'Particular', 'Ninguno']),
      alergias: Math.random() > 0.8 ? [rnd(['Penicilina', 'Ibuprofeno', 'Polvo', 'Mariscos'])] : [],
      antecedentes: rnd(['Sin antecedentes de importancia', 'Hipertensión arterial familiar', 'Diabetes mellitus en familiares directos', 'Asma en la infancia', 'Cirugía de apendicectomía']),
      contactoEmergencia: {
        nombre: `${rnd(nombres)} ${rnd(apellidos)}`,
        telefono: `9${between(10000000, 99999999)}`,
        parentesco: rnd(['Madre', 'Esposo/a', 'Hermano/a', 'Hijo/a']),
      },
      createdBy: admin.id,
    })
  );
}
console.log('Pacientes creados');

const consultas = [];
for (let i = 0; i < 70; i++) {
  const p = rnd(pacientes);
  const dx = rnd(cie);
  const m = rnd(meds);
  const peso = between(45, 95);
  const talla = between(150, 185);
  consultas.push({
    paciente: p.id,
    medico: rnd([medico1, medico2]).id,
    fecha: daysAgo(between(0, 170), between(8, 16)),
    motivo: rnd(motivos),
    anamnesis: 'Paciente refiere cuadro de inicio insidioso, sin signos de alarma.',
    signosVitales: {
      presionArterial: `${between(100, 135)}/${between(60, 88)}`,
      frecuenciaCardiaca: between(60, 100),
      frecuenciaRespiratoria: between(14, 22),
      temperatura: Math.round((36 + Math.random() * 2.5) * 10) / 10,
      saturacionO2: between(94, 99),
      peso,
      talla,
    },
    examenFisico: 'Paciente en buen estado general.',
    diagnosticos: [{ cie10: dx[0], descripcion: dx[1], tipo: rnd(['presuntivo', 'definitivo']) }],
    tratamiento: [{ medicamento: m[0], dosis: m[1], frecuencia: m[2], duracion: m[3] }],
    indicaciones: 'Reposo relativo y abundantes líquidos.',
  });
}
await Consultation.insertMany(consultas);
console.log('Consultas creadas');

const citas = [];
for (let i = 0; i < 18; i++) {
  const futuro = i < 12;
  const d = new Date();
  d.setDate(d.getDate() + (futuro ? between(0, 14) : -between(1, 20)));
  d.setHours(between(8, 16), rnd([0, 30]), 0, 0);
  citas.push({
    paciente: rnd(pacientes).id,
    medico: rnd([medico1, medico2]).id,
    fecha: d,
    motivo: rnd(['Control', 'Consulta general', 'Control de presión arterial', 'Entrega de resultados', 'Control prenatal']),
    estado: futuro ? 'programada' : rnd(['atendida', 'atendida', 'cancelada', 'no_asistio']),
    createdBy: recep.id,
  });
}
await Appointment.insertMany(citas);
console.log('Citas creadas');

console.log('\nBase de datos lista. Credenciales de prueba:');
console.log('   admin@posta.pe       / Admin123!');
console.log('   medico@posta.pe      / Medico123!');
console.log('   enfermera@posta.pe   / Enfermera123!');
console.log('   recepcion@posta.pe   / Recepcion123!');
await pool.end();