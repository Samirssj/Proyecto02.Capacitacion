package com.capacitacion.backend.entity;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.*;

@Entity
@Table(name="cap_lesson")
public class Lesson {
    @Id @GeneratedValue(strategy=GenerationType.IDENTITY)
    public Long id;
    @ManyToOne(optional=false) @JoinColumn(nullable=false) public Course course;
    @Column(nullable=false) public String title;
    @Column(nullable=false, length=12000) public String content;
    @Column(nullable=false) public int position;

}
