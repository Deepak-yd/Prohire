package com.prohire.controller;

import com.prohire.model.User;
import com.prohire.repository.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.server.ResponseStatusException;

final class MarketplaceAccess {
    private MarketplaceAccess() {}
    static User optional(UserRepository repo) {
        var auth=SecurityContextHolder.getContext().getAuthentication();
        return auth==null?null:repo.findByEmail(auth.getName()).orElse(null);
    }
    static User current(UserRepository repo) {
        User u=optional(repo);
        if(u==null) throw new ResponseStatusException(HttpStatus.UNAUTHORIZED,"Sign in required");
        return u;
    }
    static boolean admin(User user) { return user!=null&&"ADMIN".equals(user.getRole()); }
    static boolean client(User user) { return user!=null&&!Boolean.FALSE.equals(user.getActive())&&("USER".equals(user.getRole())||"CLIENT".equals(user.getRole())); }
    static boolean freelancer(User user) { return user!=null&&!Boolean.FALSE.equals(user.getActive())&&"PROFESSIONAL".equals(user.getRole()); }
    static boolean same(User a,User b) {return a!=null&&b!=null&&a.getId().equals(b.getId());}
    static void require(boolean condition,String message){if(!condition)throw new ResponseStatusException(HttpStatus.FORBIDDEN,message);}
    static void valid(boolean condition,String message){if(!condition)throw new ResponseStatusException(HttpStatus.BAD_REQUEST,message);}
    static void state(boolean condition,String message){if(!condition)throw new ResponseStatusException(HttpStatus.CONFLICT,message);}
    static ResponseStatusException missing(String message){return new ResponseStatusException(HttpStatus.NOT_FOUND,message);}
    static String text(String value,int max,boolean required,String message){
        valid(value==null?!required:(value.length()<=max&&(!required||!value.isBlank())),message);
        return value==null?null:value.trim();
    }
    static double money(Double value){valid(value!=null&&Double.isFinite(value)&&value>0&&value<=100000000,"Valid positive amount required");return value;}
}
