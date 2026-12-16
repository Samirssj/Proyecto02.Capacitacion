package com.capacitacion.backend.repository;

import com.capacitacion.backend.entity.*;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.*;

public interface CourseRepo extends JpaRepository<Course,Long> {
    @org.springframework.data.jpa.repository.Lock(jakarta.persistence.LockModeType.PESSIMISTIC_WRITE)
    Optional<Course> findLockedById(Long id);
    List<Course> findByArchivedFalseOrderByIdDesc();
}
