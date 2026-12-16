package com.capacitacion.backend.repository;

import com.capacitacion.backend.entity.*;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.*;

public interface EnrollmentRepo extends JpaRepository<Enrollment,Long> {
    int countByCourse(Course course);
    Optional<Enrollment> findByStudentAndCourse(Account student, Course course);
}
