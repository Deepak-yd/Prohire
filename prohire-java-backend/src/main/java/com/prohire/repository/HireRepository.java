package com.prohire.repository;

import com.prohire.model.Hire;
import com.prohire.model.User;
import com.prohire.model.Professional;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface HireRepository extends JpaRepository<Hire, Long> {
    @org.springframework.data.jpa.repository.Lock(jakarta.persistence.LockModeType.PESSIMISTIC_WRITE)
    @org.springframework.data.jpa.repository.Query("select e from Hire e where e.id = :id")
    java.util.Optional<Hire> lockById(@org.springframework.data.repository.query.Param("id") Long id);
    @org.springframework.data.jpa.repository.Query("select e.job.id from Hire e where e.id = :id")
    Long findJobIdById(@org.springframework.data.repository.query.Param("id") Long id);
    List<Hire> findByJobId(Long jobId);
    List<Hire> findByProfessionalIdAndReviewRatingIsNotNull(Long professionalId);
    boolean existsByServiceId(Long serviceId);
    List<Hire> findByClientUser(User clientUser);
    List<Hire> findByProfessional(Professional professional);
}
