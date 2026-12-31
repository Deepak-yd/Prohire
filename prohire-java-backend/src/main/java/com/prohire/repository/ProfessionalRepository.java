package com.prohire.repository;

import com.prohire.model.Professional;
import com.prohire.model.User;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;

public interface ProfessionalRepository extends JpaRepository<Professional, Long> {
    @org.springframework.data.jpa.repository.Lock(jakarta.persistence.LockModeType.PESSIMISTIC_WRITE)
    @org.springframework.data.jpa.repository.Query("select e from Professional e where e.id = :id")
    java.util.Optional<Professional> lockById(@org.springframework.data.repository.query.Param("id") Long id);
    Optional<Professional> findByUser(User user);
    Optional<Professional> findByUserId(Long userId);
}
