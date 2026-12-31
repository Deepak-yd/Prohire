package com.prohire.controller;

import com.prohire.model.*;
import com.prohire.repository.*;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import lombok.RequiredArgsConstructor;
import java.util.*;
import static com.prohire.controller.MarketplaceAccess.*;

@RestController
@RequestMapping("/users")
@RequiredArgsConstructor
public class UserController {
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final ProfessionalRepository professionalRepository;

    public record CreateUserRequest(String name,String fullName,String email,String password,String role){}
    public record UpdateUserRequest(String fullName,String status){}
    @GetMapping public List<User> getAllUsers(){return userRepository.findAll();}

    @PostMapping
    @Transactional
    public User create(@RequestBody CreateUserRequest req){
        User actor=current(userRepository);require(admin(actor),"Admin access required");
        String email=text(req.email(),254,true,"Valid email required").toLowerCase(Locale.ROOT);
        valid(email.matches("^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$"),"Valid email required");
        state(userRepository.findByEmail(email).isEmpty(),"Email already registered");
        valid(req.password()!=null&&req.password().length()>=8&&req.password().getBytes(java.nio.charset.StandardCharsets.UTF_8).length<=72,"Password must be 8–72 bytes");
        String role=req.role()==null?"USER":req.role().toUpperCase(Locale.ROOT);
        valid(List.of("USER","PROFESSIONAL","ADMIN").contains(role),"Invalid role");
        User u=User.builder().fullName(text(req.fullName()!=null?req.fullName():req.name(),150,true,"Name required")).email(email).password(passwordEncoder.encode(req.password())).role(role).active(true).build();
        u.setProfile(Profile.builder().user(u).build());userRepository.save(u);
        if("PROFESSIONAL".equals(role))professionalRepository.save(Professional.builder().user(u).title("Freelancer").rateValue(0.0).skills(new ArrayList<>()).build());
        return u;
    }

    @PutMapping("/{id}")
    @Transactional
    public User update(@PathVariable Long id,@RequestBody UpdateUserRequest req){
        User actor=current(userRepository);require(admin(actor),"Admin access required");
        User target=userRepository.findById(id).orElseThrow(()->missing("Account not found"));
        if(req.fullName()!=null)target.setFullName(text(req.fullName(),150,true,"Name required"));
        if(req.status()!=null){
            require(!same(actor,target),"Cannot deactivate your own admin account");
            valid(List.of("Active","Inactive").contains(req.status()),"Invalid account status");
            target.setActive("Active".equals(req.status()));
        }
        return userRepository.save(target);
    }

    @DeleteMapping("/{id}")
    @Transactional
    public User deactivate(@PathVariable Long id){
        return update(id,new UpdateUserRequest(null,"Inactive"));
    }
}
