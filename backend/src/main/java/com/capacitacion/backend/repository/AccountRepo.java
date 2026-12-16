package com.capacitacion.backend.repository;

import com.capacitacion.backend.entity.*;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.*;

public interface AccountRepo extends JpaRepository<Account,Long> {
    Optional<Account> findByEmail(String email);
}
