package com.prohire.repository;
import com.prohire.model.Milestone;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
public interface MilestoneRepository extends JpaRepository<Milestone,Long>{
    List<Milestone> findByHireIdOrderByPositionAsc(Long hireId);
}
