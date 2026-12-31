package com.prohire.controller;

import com.prohire.model.*;
import com.prohire.repository.*;
import com.prohire.dto.MarketplaceViews;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import lombok.RequiredArgsConstructor;
import java.util.*;
import static com.prohire.controller.MarketplaceAccess.*;

@RestController
@RequestMapping("/connections")
@RequiredArgsConstructor
public class ConnectionController {
    private final ConnectionRepository connectionRepository;
    private final UserRepository userRepository;

    @GetMapping("/sent") @Transactional(readOnly=true)
    public List<Map<String,Object>> sent(){return connectionRepository.findBySender(current(userRepository)).stream().map(MarketplaceViews::connection).toList();}
    @GetMapping("/incoming") @Transactional(readOnly=true)
    public List<Map<String,Object>> received(){return connectionRepository.findByReceiver(current(userRepository)).stream().map(MarketplaceViews::connection).toList();}
    @GetMapping("/friends") @Transactional(readOnly=true)
    public List<Map<String,Object>> friends(){
        User me=current(userRepository);
        return connectionRepository.findFriends(me,me,"ACCEPTED").stream().map(c->same(me,c.getSender())?c.getReceiver():c.getSender()).map(MarketplaceViews::publicUser).toList();
    }

    @PostMapping @Transactional
    public Map<String,Object> send(@RequestBody Map<String,String> req){
        User me=current(userRepository); require(client(me)||freelancer(me),"Marketplace account required");
        String email=text(req.get("email"),254,true,"Contact email required").toLowerCase(Locale.ROOT);
        User receiver=userRepository.findByEmail(email).orElseThrow(()->missing("Contact not found"));
        require(!same(me,receiver)&&(client(receiver)||freelancer(receiver)),"Contact unavailable");
        List<Connection> existing=new ArrayList<>(connectionRepository.findBySender(me));
        existing.addAll(connectionRepository.findByReceiver(me));
        state(existing.stream().noneMatch(c->(same(receiver,c.getSender())||same(receiver,c.getReceiver()))&&!"REJECTED".equals(c.getStatus())),"Connection already exists");
        return MarketplaceViews.connection(connectionRepository.save(Connection.builder().sender(me).receiver(receiver).status("PENDING").build()));
    }

    @PutMapping("/{id}/accept") @Transactional
    public Map<String,Object> accept(@PathVariable Long id){return decide(id,"ACCEPTED");}
    @PutMapping("/{id}/reject") @Transactional
    public Map<String,Object> reject(@PathVariable Long id){return decide(id,"REJECTED");}
    @PutMapping("/{id}/withdraw") @Transactional
    public Map<String,Object> withdraw(@PathVariable Long id){
        User me=current(userRepository);Connection c=connectionRepository.lockById(id).orElseThrow(()->missing("Connection not found"));
        require(same(me,c.getSender()),"Only sender may withdraw");state("PENDING".equals(c.getStatus()),"Connection already decided");
        c.setStatus("REJECTED");return MarketplaceViews.connection(connectionRepository.save(c));
    }
    private Map<String,Object> decide(Long id,String status){
        User me=current(userRepository);Connection c=connectionRepository.lockById(id).orElseThrow(()->missing("Connection not found"));
        require(same(me,c.getReceiver()),"Only recipient may respond");state("PENDING".equals(c.getStatus()),"Connection already decided");
        c.setStatus(status);return MarketplaceViews.connection(connectionRepository.save(c));
    }
}
