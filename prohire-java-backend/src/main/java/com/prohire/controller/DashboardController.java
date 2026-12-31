package com.prohire.controller;

import com.prohire.repository.HireRepository;
import com.prohire.repository.ProfessionalRepository;
import com.prohire.repository.UserRepository;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import lombok.RequiredArgsConstructor;

import java.util.HashMap;
import java.util.Map;

@RestController
@RequestMapping("/dashboard")
@RequiredArgsConstructor
@SuppressWarnings("null")
public class DashboardController {

    private final UserRepository userRepository;

    private final ProfessionalRepository professionalRepository;

    private final HireRepository hireRepository;
    private final com.prohire.repository.ServiceRepository serviceRepository;
    private final com.prohire.repository.JobRepository jobRepository;

    @GetMapping("/metrics")
    public Map<String, Object> getMetrics() {
        Map<String, Object> metrics = new HashMap<>();
        metrics.put("totalUsers", userRepository.count());
        metrics.put("totalProfessionals", professionalRepository.count());
        
        long totalHires = hireRepository.count();
        metrics.put("totalHires", totalHires);

        double revenue = hireRepository.findAll().stream()
                .filter(h -> "COMPLETED".equalsIgnoreCase(h.getStatus()))
                .mapToDouble(h -> h.getAmountValue() != null ? h.getAmountValue() : 0.0)
                .sum();
        
        // Contract value is not proof of payment or platform revenue.
        metrics.put("revenue", revenue);
        metrics.put("totalContractValue", revenue);
        var hires=hireRepository.findAll();
        metrics.put("activeContracts",hires.stream().filter(h->java.util.List.of("ONGOING","SUBMITTED").contains(h.getStatus())).count());
        metrics.put("completedContracts",hires.stream().filter(h->"COMPLETED".equals(h.getStatus())).count());
        metrics.put("pendingProposals",hires.stream().filter(h->"PENDING".equals(h.getStatus())).count());
        metrics.put("totalJobs",jobRepository.count());
        metrics.put("totalServices", serviceRepository.count());
        
        return metrics;
    }
}
