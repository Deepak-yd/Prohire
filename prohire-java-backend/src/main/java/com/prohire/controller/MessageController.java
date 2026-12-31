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
@RequestMapping("/messages")
@RequiredArgsConstructor
public class MessageController {
    private final MessageRepository messageRepository;
    private final UserRepository userRepository;
    public record SendRequest(Long receiverId,String content){}

    @GetMapping("/conversations")
    @Transactional(readOnly=true)
    public List<Map<String,Object>> conversations(){
        User me=current(userRepository);
        Map<Long,User> users=new LinkedHashMap<>();
        messageRepository.findReceiversByUser(me).forEach(u->users.put(u.getId(),u));
        messageRepository.findSendersByUser(me).forEach(u->users.put(u.getId(),u));
        return users.values().stream().map(MarketplaceViews::publicUser).toList();
    }

    @GetMapping("/{userId}")
    @Transactional
    public List<Map<String,Object>> messages(@PathVariable Long userId){
        User me=current(userRepository),other=userRepository.findById(userId).orElseThrow(()->missing("Contact not found"));
        List<Message> rows=messageRepository.findBySenderAndReceiverOrReceiverAndSenderOrderByCreatedAtAsc(me,other,me,other);
        for(Message m:rows)if(same(me,m.getReceiver())&&!Boolean.TRUE.equals(m.getIsRead()))m.setIsRead(true);
        return rows.stream().map(MarketplaceViews::message).toList();
    }

    @PostMapping
    @Transactional
    public Map<String,Object> send(@RequestBody SendRequest req){
        User me=current(userRepository);
        require(client(me)||freelancer(me),"Marketplace messaging is for clients and freelancers");
        valid(req.receiverId()!=null,"Select a contact");
        User receiver=userRepository.findById(req.receiverId()).orElseThrow(()->missing("Contact not found"));
        require(!same(me,receiver)&&(client(receiver)||freelancer(receiver)),"Contact unavailable");
        String content=text(req.content(),10000,true,"Message cannot be empty");
        return MarketplaceViews.message(messageRepository.save(Message.builder().sender(me).receiver(receiver).content(content).isRead(false).build()));
    }
}
