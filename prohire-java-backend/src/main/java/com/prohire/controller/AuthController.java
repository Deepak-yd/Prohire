package com.prohire.controller;

import com.prohire.config.JwtUtils;
import com.prohire.dto.AuthRequest;
import com.prohire.dto.AuthResponse;
import com.prohire.model.Profile;
import com.prohire.model.User;
import com.prohire.repository.UserRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/auth")
@RequiredArgsConstructor
@SuppressWarnings("null")
public class AuthController {

    private final AuthenticationManager authenticationManager;

    private final UserDetailsService userDetailsService;

    private final JwtUtils jwtUtils;

    private final UserRepository userRepository;

    private final PasswordEncoder passwordEncoder;
    private final com.prohire.repository.ProfessionalRepository professionalRepository;

    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody AuthRequest authRequest) {
        String email=authRequest.getEmail()==null?"":authRequest.getEmail().trim().toLowerCase(java.util.Locale.ROOT);
        try { authenticationManager.authenticate(new UsernamePasswordAuthenticationToken(email, authRequest.getPassword())); }
        catch(org.springframework.security.core.AuthenticationException invalid) {
            throw new org.springframework.web.server.ResponseStatusException(org.springframework.http.HttpStatus.UNAUTHORIZED,"Incorrect email or password");
        }

        final UserDetails userDetails = userDetailsService.loadUserByUsername(email);
        final String jwt = jwtUtils.generateToken(userDetails);

        User user = userRepository.findByEmail(email).orElse(null);

        return ResponseEntity.ok(new AuthResponse(jwt, user));
    }

    @SuppressWarnings("null")
    @PostMapping("/register")
    @org.springframework.transaction.annotation.Transactional
    public ResponseEntity<?> register(@RequestBody AuthRequest authRequest) {
        String email=authRequest.getEmail()==null?"":authRequest.getEmail().trim().toLowerCase(java.util.Locale.ROOT);
        String role=authRequest.getRole()==null?"USER":authRequest.getRole().toUpperCase(java.util.Locale.ROOT);
        if("CLIENT".equals(role))role="USER";
        if("FREELANCER".equals(role))role="PROFESSIONAL";
        MarketplaceAccess.valid(java.util.List.of("USER","PROFESSIONAL").contains(role),"Invalid account role");
        MarketplaceAccess.valid(email.length()<=254&&email.matches("^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$"),"Valid email required");
        MarketplaceAccess.valid(authRequest.getPassword()!=null&&authRequest.getPassword().length()>=8&&authRequest.getPassword().getBytes(java.nio.charset.StandardCharsets.UTF_8).length<=72,"Password must be 8–72 bytes");
        String fullName=MarketplaceAccess.text(authRequest.getFullName(),150,true,"Name required");
        MarketplaceAccess.state(userRepository.findByEmail(email).isEmpty(),"Email already registered");

        User user = User.builder()
                .email(email)
                .password(passwordEncoder.encode(authRequest.getPassword()))
                .fullName(fullName)
                .role(role)
                .isEmailVerified(false)
                .build();

        // Create empty profile
        Profile profile = Profile.builder().user(user).build();
        user.setProfile(profile);

        userRepository.saveAndFlush(user);
        if("PROFESSIONAL".equals(role)) professionalRepository.save(com.prohire.model.Professional.builder().user(user).title("Freelancer").skills(new java.util.ArrayList<>()).rateValue(0.0).rating(0.0).reviewCount(0).build());

        final UserDetails userDetails = userDetailsService.loadUserByUsername(user.getEmail());
        final String jwt = jwtUtils.generateToken(userDetails);

        return ResponseEntity.ok(new AuthResponse(jwt, user));
    }

    @GetMapping("/me")
    public ResponseEntity<?> getCurrentUser() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        String email = authentication.getName();
        User user = userRepository.findByEmail(email).orElseThrow(()->MarketplaceAccess.missing("Account not found"));
        return ResponseEntity.ok(user);
    }

    @SuppressWarnings("null")
    @PutMapping("/me")
    public ResponseEntity<?> updateMe(@RequestBody User userUpdate) {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        String email = authentication.getName();
        User user = userRepository.findByEmail(email).orElseThrow(() -> new RuntimeException("User not found"));

        if (userUpdate.getFullName() != null)
            user.setFullName(userUpdate.getFullName());
        if (userUpdate.getProfileImage() != null)
            user.setProfileImage(userUpdate.getProfileImage());

        if (userUpdate.getProfile() != null && user.getProfile() != null) {
            Profile p = user.getProfile();
            Profile up = userUpdate.getProfile();
            if (up.getPhone() != null)
                p.setPhone(up.getPhone());
            if (up.getLocation() != null)
                p.setLocation(up.getLocation());
            if (up.getCompany() != null)
                p.setCompany(up.getCompany());
            if (up.getWebsite() != null)
                p.setWebsite(up.getWebsite());
            if (up.getBio() != null)
                p.setBio(up.getBio());
            if (up.getAvatar() != null)
                p.setAvatar(up.getAvatar());
            if (up.getLinkedIn() != null)
                p.setLinkedIn(up.getLinkedIn());
            if (up.getGithub() != null)
                p.setGithub(up.getGithub());
            if (up.getTwitter() != null)
                p.setTwitter(up.getTwitter());
            if (up.getPortfolio() != null)
                p.setPortfolio(up.getPortfolio());
        }

        userRepository.save(user);
        return ResponseEntity.ok(user);
    }
}
