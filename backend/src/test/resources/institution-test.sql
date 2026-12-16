CREATE TABLE participante(id BIGINT AUTO_INCREMENT PRIMARY KEY, dni CHAR(8) UNIQUE, nombres VARCHAR(100),
 apellidos VARCHAR(150), correo VARCHAR(150), celular VARCHAR(15), institucion VARCHAR(200), profesion VARCHAR(100), fecha_nacimiento DATE);
CREATE TABLE curso(id BIGINT AUTO_INCREMENT PRIMARY KEY, codigo VARCHAR(20) UNIQUE, nombre VARCHAR(200), descripcion TEXT,
 fecha_inicio DATE, fecha_fin DATE, horario VARCHAR(100), modalidad VARCHAR(20), capacidad INT, estado VARCHAR(20));
CREATE TABLE inscripcion(id BIGINT AUTO_INCREMENT PRIMARY KEY, codigo_inscripcion VARCHAR(40) UNIQUE,
 fecha_inscripcion TIMESTAMP DEFAULT CURRENT_TIMESTAMP, estado VARCHAR(20) DEFAULT 'ACTIVA',
 participante_id BIGINT, curso_id BIGINT, UNIQUE(participante_id,curso_id));
