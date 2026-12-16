ALTER TABLE participante ADD COLUMN cuenta_id BIGINT NULL;
ALTER TABLE participante ADD CONSTRAINT uq_participante_cuenta UNIQUE (cuenta_id);
ALTER TABLE participante ADD CONSTRAINT fk_participante_cuenta FOREIGN KEY (cuenta_id) REFERENCES cap_account(id);
ALTER TABLE cap_course ADD COLUMN capacity INT NOT NULL DEFAULT 30;
