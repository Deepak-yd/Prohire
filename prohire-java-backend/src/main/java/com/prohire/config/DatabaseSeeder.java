package com.prohire.config;

import com.prohire.model.*;
import com.prohire.repository.*;
import org.springframework.boot.CommandLineRunner;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import lombok.RequiredArgsConstructor;
import java.util.*;

@Component
@RequiredArgsConstructor
public class DatabaseSeeder implements CommandLineRunner {
 private final UserRepository users;
 private final CategoryRepository categories;
 private final PasswordEncoder passwordEncoder;
 @Value("${PROHIRE_ADMIN_EMAIL:}") private String adminEmail;
 @Value("${PROHIRE_ADMIN_PASSWORD:}") private String adminPassword;
 @Override @Transactional
 public void run(String... args){
  // Idempotent reference data only. Never delete existing marketplace records.
  String[][] defaults={{"Web Development","Frontend, backend and full-stack projects","🌐"},{"UI/UX Design","Design systems, prototypes and interfaces","🎨"},{"Graphic Design","Branding, illustration and visual content","✏️"},{"Writing & Translation","Content, copy and translation","📝"},{"Digital Marketing","Campaigns, search and social media","📣"},{"Data & AI","Analytics, automation and machine learning","📊"},{"Video & Animation","Editing, motion and production","🎬"},{"Business & Consulting","Business and remote operations","💼"}};
  for(var d:defaults)if(categories.findByName(d[0]).isEmpty())categories.save(Category.builder().name(d[0]).description(d[1]).icon(d[2]).build());
  if(!adminEmail.isBlank()&&!adminPassword.isBlank()){
    String email=adminEmail.trim().toLowerCase(Locale.ROOT);
    if(adminPassword.getBytes(java.nio.charset.StandardCharsets.UTF_8).length<12||adminPassword.getBytes(java.nio.charset.StandardCharsets.UTF_8).length>72)throw new IllegalStateException("Admin bootstrap password must contain 12–72 bytes");
    if(users.findByEmail(email).isEmpty()){
      User admin=User.builder().email(email).password(passwordEncoder.encode(adminPassword)).fullName("Marketplace Administrator").role("ADMIN").active(true).build();
      admin.setProfile(Profile.builder().user(admin).build());users.save(admin);
    }
  }
 }
}
