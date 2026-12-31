package com.prohire.model;
import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;
@Entity @Table(name="support_tickets") @Data @Builder @NoArgsConstructor @AllArgsConstructor
public class SupportTicket {
 @Id @GeneratedValue(strategy=GenerationType.IDENTITY) private Long id;
 @ManyToOne @JoinColumn(name="user_id",nullable=false) private User user;
 @Column(nullable=false) private String subject;
 @Column(columnDefinition="TEXT",nullable=false) private String message;
 @Column(nullable=false) private String status;
 @Column(columnDefinition="TEXT") private String response;
 private LocalDateTime createdAt;
 private LocalDateTime updatedAt;
 @PrePersist protected void onCreate(){createdAt=LocalDateTime.now();updatedAt=createdAt;}
 @PreUpdate protected void onUpdate(){updatedAt=LocalDateTime.now();}
}
