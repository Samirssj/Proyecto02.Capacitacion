package com.capacitacion.backend.repository;

import com.capacitacion.backend.entity.*;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.*;

public interface LessonRepo extends JpaRepository<Lesson,Long> {
    List<Lesson> findByCourseOrderByPosition(Course course);
}
