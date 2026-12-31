package com.prohire.model;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "hires")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Hire {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne
    @JoinColumn(name = "client_user_id", nullable = false)
    private User clientUser;

    @ManyToOne
    @JoinColumn(name = "professional_id", nullable = false)
    private Professional professional;

    @ManyToOne
    @JoinColumn(name = "service_id")
    private Service service;

    @ManyToOne
    @JoinColumn(name = "job_id")
    private Job job;

    // OFFER (client-to-freelancer) or PROPOSAL (freelancer-to-client)
    private String kind;

    @Column(columnDefinition = "TEXT")
    private String deliveryNotes;

    private Integer reviewRating;
    @Column(columnDefinition = "TEXT")
    private String reviewComment;
    private LocalDateTime reviewedAt;

    private Double amountValue;
    
    private String serviceTitle;
    
    @Column(columnDefinition = "TEXT")
    private String notes;
    
    private Integer progress;
    
    private String status; // PENDING, ONGOING, COMPLETED, CANCELLED

    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
        updatedAt = LocalDateTime.now();
    }

    @PreUpdate
    protected void onUpdate() {
        updatedAt = LocalDateTime.now();
    }
}
