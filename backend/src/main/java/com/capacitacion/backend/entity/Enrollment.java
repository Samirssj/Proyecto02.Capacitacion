package com.capacitacion.backend.entity;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.*;

@Entity
@Table(name="cap_enrollment", uniqueConstraints=@UniqueConstraint(columnNames={"student_id","course_id"}))
public class Enrollment {
    @Id @GeneratedValue(strategy=GenerationType.IDENTITY)
    public Long id;
    @ManyToOne(optional=false) @JoinColumn(nullable=false) public Account student;
    @ManyToOne(optional=false) @JoinColumn(nullable=false) public Course course;
    @ManyToMany
    @JoinTable(name="cap_progress", joinColumns=@JoinColumn(name="enrollment_id"),
        inverseJoinColumns=@JoinColumn(name="lesson_id"))
    public Set<Lesson> completed = new HashSet<>();
}
