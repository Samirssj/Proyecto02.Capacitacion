package com.capacitacion.backend.dto;

import java.time.LocalDate;
import jakarta.validation.constraints.*;

public class Institution {
    public record Identity(@NotNull @Pattern(regexp="[0-9]{8}") String dni) {}
    public record Person(@NotNull @Pattern(regexp="[0-9]{8}") String dni,
        @NotBlank @Size(max=100) String nombres, @NotBlank @Size(max=150) String apellidos,
        @NotNull @Pattern(regexp="[0-9]{9,15}") String celular, @Size(max=200) String institucion,
        @Size(max=100) String profesion, @Past LocalDate nacimiento) {}
    public record Offering(@NotBlank @Pattern(regexp="[A-Za-z0-9_-]{1,20}") String codigo,
        @NotBlank @Size(max=200) String nombre, @Size(max=3000) String descripcion,
        @NotNull LocalDate inicio, @NotNull LocalDate fin, @Size(max=100) String horario,
        @NotNull @Pattern(regexp="VIRTUAL|PRESENCIAL|HIBRIDA") String modalidad,
        @Min(1) @Max(100000) int capacidad, @NotNull @Pattern(regexp="DISPONIBLE|CERRADO") String estado) {}
}
