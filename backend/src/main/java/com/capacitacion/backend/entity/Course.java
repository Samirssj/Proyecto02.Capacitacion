package com.capacitacion.backend.entity;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.*;

@Entity
@Table(name="cap_course")
public class Course {
    @Id @GeneratedValue(strategy=GenerationType.IDENTITY)
    public Long id;
    @Column(nullable=false) public String title;
    @Column(nullable=false, length=12000) public String description;
    @Column(nullable=false) public String category;
    @Column(nullable=false, length=12000) public String image;
    @Column(nullable=false) public String instructor;
    @Column(nullable=false) public boolean published;
    @Column(nullable=false) public boolean archived;
    @Column(nullable=false) public int capacity;
    @Column(nullable=false) public Instant createdAt;

}
