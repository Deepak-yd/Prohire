package com.prohire.model;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;

@Entity
@Table(name="milestones")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Milestone {
    @Id @GeneratedValue(strategy=GenerationType.IDENTITY)
    private Long id;
    @ManyToOne @JoinColumn(name="hire_id",nullable=false)
    private Hire hire;
    @Column(nullable=false)
    private String title;
    @Column(columnDefinition="TEXT")
    private String description;
    private Integer position;
    @Column(nullable=false)
    private String status;
    @Column(columnDefinition="TEXT")
    private String deliveryNotes;
    @Column(columnDefinition="TEXT")
    private String reviewNotes;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
    @PrePersist void create(){createdAt=LocalDateTime.now();updatedAt=createdAt;}
    @PreUpdate void update(){updatedAt=LocalDateTime.now();}
}
