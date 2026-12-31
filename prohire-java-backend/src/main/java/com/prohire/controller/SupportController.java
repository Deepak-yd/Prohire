package com.prohire.controller;
import com.prohire.model.*;
import com.prohire.repository.*;
import com.prohire.dto.MarketplaceViews;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import lombok.RequiredArgsConstructor;
import java.util.*;
import static com.prohire.controller.MarketplaceAccess.*;

@RestController @RequestMapping("/support") @RequiredArgsConstructor
public class SupportController{
 private final SupportTicketRepository tickets;
 private final UserRepository users;
 public record TicketRequest(String subject,String message){}
 public record TicketUpdate(String status,String response){}
 @GetMapping @Transactional(readOnly=true)
 public List<Map<String,Object>> get(){User u=current(users);return (admin(u)?tickets.findAll():tickets.findByUserIdOrderByIdDesc(u.getId())).stream().map(SupportController::view).toList();}
 @PostMapping @Transactional
 public Map<String,Object> create(@RequestBody TicketRequest r){
   User u=current(users);return view(tickets.save(SupportTicket.builder().user(u).subject(text(r.subject(),150,true,"Subject required")).message(text(r.message(),10000,true,"Message required")).status("OPEN").build()));
 }
 @PutMapping("/{id}") @Transactional
 public Map<String,Object> update(@PathVariable Long id,@RequestBody TicketUpdate r){
   User u=current(users);require(admin(u),"Admin access required");
   SupportTicket t=tickets.findById(id).orElseThrow(()->missing("Ticket not found"));state(!"RESOLVED".equals(t.getStatus()),"Ticket already resolved");
   valid(List.of("IN_PROGRESS","RESOLVED").contains(r.status()),"Invalid status");
   t.setStatus(r.status());t.setResponse(text(r.response(),10000,true,"Response required"));return view(tickets.save(t));
 }
 private static Map<String,Object> view(SupportTicket t){return MarketplaceViews.map("id",t.getId(),"subject",t.getSubject(),"message",t.getMessage(),"status",t.getStatus(),"response",t.getResponse(),"userId",t.getUser().getId(),"userName",t.getUser().getFullName(),"createdAt",t.getCreatedAt(),"updatedAt",t.getUpdatedAt());}
}
