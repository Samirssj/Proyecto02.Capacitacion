package com.capacitacion.backend.service;

import com.capacitacion.backend.entity.*;
import com.capacitacion.backend.repository.*;
import com.capacitacion.backend.dto.Models.*;
import java.util.*;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.time.Instant;

@Service
@Transactional
public class Catalog {
    private final CourseRepo courses;
    private final EnrollmentRepo enrollments;
    private final LessonRepo lessons;

    public Catalog(CourseRepo courses,EnrollmentRepo enrollments,LessonRepo lessons) {
        this.courses=courses;
        this.enrollments=enrollments;
        this.lessons=lessons;
    }

    private Course get(long id) {
        return courses.findLockedById(id).filter(c -> !c.archived)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
    }

    public List<Card> list(Account user) {
        boolean admin=user!=null && user.role.equals("ADMIN");
        return courses.findByArchivedFalseOrderByIdDesc().stream().filter(c -> admin || c.published).map(c -> {
            var entry=user==null ? null : enrollments.findByStudentAndCourse(user,c).orElse(null);
            var units=lessons.findByCourseOrderByPosition(c).stream().map(l ->
                new Unit(l.id,l.title,admin || entry!=null ? l.content : null,
                    entry!=null && entry.completed.contains(l))).toList();
            return new Card(c.id,c.title,c.description,c.category,c.instructor,c.image,c.createdAt,c.published,entry!=null,units,
                c.capacity, Math.max(0,c.capacity-enrollments.countByCourse(c)));
        }).toList();
    }

    public Long save(Long id,Input input) {
        Course c=id==null ? new Course() : get(id);
        if(id==null) c.createdAt=Instant.now();
        if(id==null) c.capacity=30;
        if(input.capacity()!=null) c.capacity=input.capacity();
        if(id!=null && c.capacity<enrollments.countByCourse(c))
            throw new ResponseStatusException(HttpStatus.CONFLICT,"La capacidad es menor que las inscripciones");
        c.title=input.title();
        c.description=input.description();
        c.category=input.category();
        c.instructor=input.instructor();
        c.image=input.image();
        c.published=input.published();
        return courses.save(c).id;
    }

    public void archive(long id) {
        get(id).archived=true;
    }

    public void chapter(long id,Long lessonId,Chapter input) {
        Course c=get(id);
        var all=lessons.findByCourseOrderByPosition(c);
        Lesson l=lessonId==null ? new Lesson() : all.stream().filter(x -> x.id.equals(lessonId))
            .findFirst().orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
        if(lessonId==null) l.position=all.size();
        l.course=c;
        l.title=input.title();
        l.content=input.content();
        lessons.save(l);
    }

    public void study(Account student,long id,Long lessonId) {
        Course c=get(id);
        if(!c.published) throw new ResponseStatusException(HttpStatus.NOT_FOUND);
        var entry=enrollments.findByStudentAndCourse(student,c);
        if(lessonId==null) {
            if(entry.isEmpty()) {
                if(enrollments.countByCourse(c)>=c.capacity)
                    throw new ResponseStatusException(HttpStatus.CONFLICT,"No quedan vacantes");
                Enrollment e=new Enrollment();
                e.course=c;
                e.student=student;
                enrollments.save(e);
            } else throw new ResponseStatusException(HttpStatus.CONFLICT,"Ya tienes una inscripción");
        } else {
            var e=entry.orElseThrow(() -> new ResponseStatusException(HttpStatus.FORBIDDEN));
            e.completed.add(lessons.findById(lessonId).filter(l -> l.course.id.equals(id))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND)));
        }
    }
}
