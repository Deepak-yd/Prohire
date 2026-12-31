package com.prohire.repository;
import com.prohire.model.SupportTicket;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
public interface SupportTicketRepository extends JpaRepository<SupportTicket,Long>{
 List<SupportTicket> findByUserIdOrderByIdDesc(Long userId);
}
