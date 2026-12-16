package com.capacitacion.backend.entity;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.*;

@Entity
@Table(name="cap_account", uniqueConstraints=@UniqueConstraint(columnNames={"email"}))
public class Account {
    @Id @GeneratedValue(strategy=GenerationType.IDENTITY)
    public Long id;
    @Column(nullable=false) public String name;
    @Column(nullable=false) public String email;
    @Column(nullable=false) public String passwordHash;
    @Column(nullable=false) public String role;
    @Column(nullable=false) public long revision;
    @Version public long version;

}
