package com.prohire.controller;

import com.prohire.model.Hire;
import com.prohire.model.User;
import com.prohire.repository.HireRepository;
import com.prohire.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/reports")
@RequiredArgsConstructor
@SuppressWarnings("null")
public class ReportController {

    private final UserRepository userRepository;
    private final HireRepository hireRepository;

    @GetMapping
    public Map<String, Object> getReports() {
        Map<String, Object> reports = new HashMap<>();

        // Group users by role
        List<User> users = userRepository.findAll();
        Map<String, Long> usersByRole = new HashMap<>();
        usersByRole.put("user", 0L);
        usersByRole.put("professional", 0L);
        usersByRole.put("admin", 0L);

        for (User u : users) {
            String role = (u.getRole() != null) ? u.getRole().toLowerCase() : "user";
            if("client".equals(role))role="user";
            usersByRole.put(role, usersByRole.getOrDefault(role, 0L) + 1);
        }
        reports.put("usersByRole", usersByRole);

        // Group hires by status
        List<Hire> hires = hireRepository.findAll();
        Map<String, Long> hiresByStatus = new HashMap<>();
        hiresByStatus.put("COMPLETED", 0L);
        hiresByStatus.put("PENDING", 0L);
        hiresByStatus.put("ONGOING", 0L);
        hiresByStatus.put("SUBMITTED",0L);
        hiresByStatus.put("CANCELLED", 0L);

        for (Hire h : hires) {
            String status = (h.getStatus() != null) ? h.getStatus() : "Pending";

            // Standardize capitalization to match frontend expectations
            String formattedStatus = status.toUpperCase(java.util.Locale.ROOT);
            hiresByStatus.put(formattedStatus, hiresByStatus.getOrDefault(formattedStatus, 0L) + 1);
        }
        reports.put("hiresByStatus", hiresByStatus);

        // Total revenue (sum of completed hires)
        double totalRevenue = hires.stream()
                .filter(h -> "COMPLETED".equalsIgnoreCase(h.getStatus()))
                .mapToDouble(h -> h.getAmountValue() != null ? h.getAmountValue() : 0.0)
                .sum();

        // Actual completed contract value; no payment processing.
        reports.put("totalRevenue",totalRevenue);
        reports.put("totalContractValue",totalRevenue);

        return reports;
    }
}
