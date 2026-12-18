-- MediPosta: esquema relacional para MySQL / MariaDB (XAMPP y phpMyAdmin)
-- Importar este archivo desde phpMyAdmin. La base de datos se crea automáticamente.

CREATE DATABASE IF NOT EXISTS mediposta
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE mediposta;

CREATE TABLE IF NOT EXISTS usuarios (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  nombre VARCHAR(100) NOT NULL,
  email VARCHAR(254) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  rol ENUM('admin', 'medico', 'enfermeria', 'recepcion') NOT NULL DEFAULT 'recepcion',
  especialidad VARCHAR(150) NULL,
  cmp VARCHAR(50) NULL,
  activo TINYINT(1) NOT NULL DEFAULT 1,
  ultimo_acceso DATETIME NULL,
  creado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  actualizado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_usuarios_email (email),
  KEY idx_usuarios_rol_activo (rol, activo),
  KEY idx_usuarios_creado_en (creado_en)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS pacientes (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  numero_hc VARCHAR(20) NOT NULL,
  dni CHAR(8) NOT NULL,
  nombres VARCHAR(150) NOT NULL,
  apellidos VARCHAR(150) NOT NULL,
  fecha_nacimiento DATE NOT NULL,
  sexo ENUM('M', 'F') NOT NULL,
  grupo_sanguineo ENUM('O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-') NULL,
  telefono VARCHAR(30) NULL,
  email VARCHAR(254) NULL,
  direccion VARCHAR(255) NULL,
  distrito VARCHAR(120) NULL,
  seguro ENUM('SIS', 'EsSalud', 'Particular', 'Ninguno') NOT NULL DEFAULT 'SIS',
  antecedentes TEXT NULL,
  contacto_emergencia_nombre VARCHAR(200) NULL,
  contacto_emergencia_telefono VARCHAR(30) NULL,
  contacto_emergencia_parentesco VARCHAR(100) NULL,
  activo TINYINT(1) NOT NULL DEFAULT 1,
  creado_por BIGINT UNSIGNED NULL,
  creado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  actualizado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_pacientes_numero_hc (numero_hc),
  UNIQUE KEY uq_pacientes_dni (dni),
  KEY idx_pacientes_nombre (apellidos, nombres),
  KEY idx_pacientes_seguro_sexo (seguro, sexo),
  KEY idx_pacientes_activo_creado (activo, creado_en),
  CONSTRAINT fk_pacientes_creado_por
    FOREIGN KEY (creado_por) REFERENCES usuarios (id)
    ON UPDATE CASCADE ON DELETE SET NULL
) ENGINE=InnoDB;

-- Las alergias son múltiples por paciente; se almacenan en filas independientes.
CREATE TABLE IF NOT EXISTS alergias_paciente (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  paciente_id BIGINT UNSIGNED NOT NULL,
  alergia VARCHAR(200) NOT NULL,
  PRIMARY KEY (id),
  KEY idx_alergias_paciente (paciente_id),
  CONSTRAINT fk_alergias_paciente
    FOREIGN KEY (paciente_id) REFERENCES pacientes (id)
    ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS consultas (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  paciente_id BIGINT UNSIGNED NOT NULL,
  medico_id BIGINT UNSIGNED NOT NULL,
  fecha DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  motivo VARCHAR(500) NOT NULL,
  anamnesis TEXT NULL,
  presion_arterial VARCHAR(20) NULL,
  frecuencia_cardiaca SMALLINT UNSIGNED NULL,
  frecuencia_respiratoria SMALLINT UNSIGNED NULL,
  temperatura DECIMAL(4,1) NULL,
  saturacion_o2 DECIMAL(5,2) NULL,
  peso DECIMAL(6,2) NULL,
  talla DECIMAL(6,2) NULL,
  examen_fisico TEXT NULL,
  indicaciones TEXT NULL,
  proxima_cita DATETIME NULL,
  creado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  actualizado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_consultas_paciente_fecha (paciente_id, fecha),
  KEY idx_consultas_medico_fecha (medico_id, fecha),
  KEY idx_consultas_fecha (fecha),
  CONSTRAINT fk_consultas_paciente
    FOREIGN KEY (paciente_id) REFERENCES pacientes (id)
    ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_consultas_medico
    FOREIGN KEY (medico_id) REFERENCES usuarios (id)
    ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS diagnosticos (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  consulta_id BIGINT UNSIGNED NOT NULL,
  cie10 VARCHAR(20) NULL,
  descripcion VARCHAR(500) NOT NULL,
  tipo ENUM('presuntivo', 'definitivo', 'repetitivo') NOT NULL DEFAULT 'presuntivo',
  PRIMARY KEY (id),
  KEY idx_diagnosticos_consulta (consulta_id),
  KEY idx_diagnosticos_cie10 (cie10),
  KEY idx_diagnosticos_descripcion (descripcion(191)),
  CONSTRAINT fk_diagnosticos_consulta
    FOREIGN KEY (consulta_id) REFERENCES consultas (id)
    ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS tratamientos (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  consulta_id BIGINT UNSIGNED NOT NULL,
  medicamento VARCHAR(255) NOT NULL,
  dosis VARCHAR(150) NULL,
  frecuencia VARCHAR(150) NULL,
  duracion VARCHAR(150) NULL,
  PRIMARY KEY (id),
  KEY idx_tratamientos_consulta (consulta_id),
  CONSTRAINT fk_tratamientos_consulta
    FOREIGN KEY (consulta_id) REFERENCES consultas (id)
    ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS citas (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  paciente_id BIGINT UNSIGNED NOT NULL,
  medico_id BIGINT UNSIGNED NOT NULL,
  fecha DATETIME NOT NULL,
  motivo VARCHAR(500) NOT NULL,
  estado ENUM('programada', 'atendida', 'cancelada', 'no_asistio') NOT NULL DEFAULT 'programada',
  notas TEXT NULL,
  creado_por BIGINT UNSIGNED NULL,
  creado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  actualizado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_citas_fecha_estado (fecha, estado),
  KEY idx_citas_paciente_fecha (paciente_id, fecha),
  KEY idx_citas_medico_fecha (medico_id, fecha),
  KEY idx_citas_creado_por (creado_por),
  CONSTRAINT fk_citas_paciente
    FOREIGN KEY (paciente_id) REFERENCES pacientes (id)
    ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_citas_medico
    FOREIGN KEY (medico_id) REFERENCES usuarios (id)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_citas_creado_por
    FOREIGN KEY (creado_por) REFERENCES usuarios (id)
    ON UPDATE CASCADE ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS bitacora (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  usuario_id BIGINT UNSIGNED NULL,
  usuario_nombre VARCHAR(150) NULL,
  accion ENUM('login', 'crear', 'editar', 'eliminar') NOT NULL,
  entidad VARCHAR(100) NOT NULL,
  entidad_id VARCHAR(100) NULL,
  detalle TEXT NULL,
  ip VARCHAR(45) NULL,
  creado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_bitacora_creado (creado_en),
  KEY idx_bitacora_accion_entidad (accion, entidad),
  KEY idx_bitacora_usuario (usuario_id),
  CONSTRAINT fk_bitacora_usuario
    FOREIGN KEY (usuario_id) REFERENCES usuarios (id)
    ON UPDATE CASCADE ON DELETE SET NULL
) ENGINE=InnoDB;

-- Secuencia usada para asignar códigos HC-000001, HC-000002, etc.
CREATE TABLE IF NOT EXISTS contadores (
  nombre VARCHAR(100) NOT NULL,
  valor BIGINT UNSIGNED NOT NULL DEFAULT 0,
  PRIMARY KEY (nombre)
) ENGINE=InnoDB;

INSERT INTO contadores (nombre, valor)
VALUES ('historia_clinica', 0)
ON DUPLICATE KEY UPDATE nombre = VALUES(nombre);
