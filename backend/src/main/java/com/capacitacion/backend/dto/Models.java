package com.capacitacion.backend.dto;

import jakarta.validation.constraints.*;
import java.time.Instant;
import java.util.List;

public class Models {
    public record Login(@NotBlank @Email @Size(max=200) String email, @NotBlank @Size(max=72) String password) {}
    public record Signup(@NotBlank @Size(max=80) String name, @NotBlank @Email @Size(max=150) String email,
                         @NotBlank @Size(min=10,max=72) String password) {}
    public record User(Long id,String name,String email,String role) {}
    public record Input(@NotBlank @Size(max=120) String title,@NotBlank @Size(max=2000) String description,
        @NotBlank @Size(max=80) String category,@NotBlank @Size(max=100) String instructor,
        @NotNull @Pattern(regexp="https://[^\\s]+|") @Size(max=1000) String image,boolean published,
        @Min(1) @Max(100000) Integer capacity) {}
    public record Chapter(@NotBlank @Size(max=150) String title,@NotBlank @Size(max=12000) String content) {}
    public record Unit(Long id,String title,String content,boolean done) {}
    public record Card(Long id,String title,String description,String category,String instructor,String image,
        Instant createdAt,boolean published,boolean enrolled,List<Unit> lessons,int capacity,int available) {}
}
