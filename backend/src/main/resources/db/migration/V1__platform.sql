CREATE TABLE cap_account (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role VARCHAR(255) NOT NULL,
  revision BIGINT NOT NULL,
  version BIGINT NOT NULL,
  UNIQUE (email)
);

CREATE TABLE cap_course (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  title VARCHAR(255) NOT NULL,
  description TEXT NOT NULL,
  category VARCHAR(255) NOT NULL,
  image TEXT NOT NULL,
  instructor VARCHAR(255) NOT NULL,
  published BIT NOT NULL,
  archived BIT NOT NULL,
  created_at TIMESTAMP(6) NOT NULL
);

CREATE TABLE cap_lesson (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  course_id BIGINT NOT NULL, FOREIGN KEY (course_id) REFERENCES cap_course(id),
  title VARCHAR(255) NOT NULL,
  content TEXT NOT NULL,
  position INT NOT NULL
);

CREATE TABLE cap_enrollment (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  student_id BIGINT NOT NULL, FOREIGN KEY (student_id) REFERENCES cap_account(id),
  course_id BIGINT NOT NULL, FOREIGN KEY (course_id) REFERENCES cap_course(id),
  UNIQUE (student_id,course_id)
);

CREATE TABLE cap_progress (
 enrollment_id BIGINT NOT NULL,
 lesson_id BIGINT NOT NULL,
 PRIMARY KEY(enrollment_id,lesson_id),
 FOREIGN KEY(enrollment_id) REFERENCES cap_enrollment(id),
 FOREIGN KEY(lesson_id) REFERENCES cap_lesson(id)
);
