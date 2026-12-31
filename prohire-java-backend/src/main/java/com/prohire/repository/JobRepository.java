package com.prohire.repository;

import com.prohire.model.Job;
import com.prohire.model.User;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface JobRepository extends JpaRepository<Job, Long> {
    @org.springframework.data.jpa.repository.Lock(jakarta.persistence.LockModeType.PESSIMISTIC_WRITE)
    @org.springframework.data.jpa.repository.Query("select e from Job e where e.id = :id")
    java.util.Optional<Job> lockById(@org.springframework.data.repository.query.Param("id") Long id);
    List<Job> findByPoster(User poster);
}
