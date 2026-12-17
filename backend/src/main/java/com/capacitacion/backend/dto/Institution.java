package com.capacitacion.backend.dto;

import jakarta.validation.constraints.*;
import java.time.LocalDate;

public class Institution {
    public record Identity(
        @NotNull(message = "El DNI es obligatorio")
        @Pattern(regexp = "[0-9]{8}", message = "El DNI debe tener exactamente 8 dígitos numéricos")
        String dni,
        @AssertTrue(message = "Se requiere autorización del titular para consultar el DNI")
        boolean consent
    ) {}

    public record Person(
        @NotNull(message = "El DNI es obligatorio")
        @Pattern(regexp = "[0-9]{8}", message = "El DNI debe tener exactamente 8 dígitos numéricos")
        String dni,
        @NotBlank(message = "Los nombres son obligatorios")
        @Size(max = 100, message = "Máximo 100 caracteres")
        String nombres,
        @NotBlank(message = "Los apellidos son obligatorios")
        @Size(max = 150, message = "Máximo 150 caracteres")
        String apellidos,
        @NotBlank(message = "El número de celular es obligatorio")
        @Pattern(
            regexp = "^9[0-9]{8}$",
            message = "Datos erróneos. El celular debe comenzar por 9 y contener exactamente 9 dígitos."
        )
        String celular,
        @Size(max = 200, message = "Máximo 200 caracteres")
        String institucion,
        @Size(max = 100, message = "Máximo 100 caracteres")
        String profesion,
        @Past(message = "La fecha de nacimiento debe ser anterior a hoy")
        LocalDate nacimiento
    ) {}

    public record Offering(
        @NotBlank(message = "El código es obligatorio")
        @Pattern(regexp = "[A-Za-z0-9_-]{1,20}", message = "El código solo acepta letras, números, guion y guion bajo (máx. 20)")
        String codigo,
        @NotBlank(message = "El nombre del curso es obligatorio")
        @Size(max = 200, message = "Máximo 200 caracteres")
        String nombre,
        @Size(max = 3000, message = "Máximo 3000 caracteres")
        String descripcion,
        @NotNull(message = "La fecha de inicio es obligatoria")
        LocalDate inicio,
        @NotNull(message = "La fecha de finalización es obligatoria")
        LocalDate fin,
        @Size(max = 100, message = "Máximo 100 caracteres")
        String horario,
        @NotNull(message = "La modalidad es obligatoria")
        @Pattern(regexp = "VIRTUAL|PRESENCIAL|HIBRIDA", message = "Modalidad inválida")
        String modalidad,
        @Min(value = 1, message = "La capacidad mínima es 1")
        @Max(value = 100000, message = "Capacidad máxima excedida")
        int capacidad,
        @NotNull(message = "El estado es obligatorio")
        @Pattern(regexp = "DISPONIBLE|CERRADO|FINALIZADO|INACTIVO", message = "Estado inválido")
        String estado
    ) {}
}
