package com.prohire.dto;

import com.prohire.model.*;
import java.util.*;

public final class MarketplaceViews {
    private MarketplaceViews() {}
    public static Map<String,Object> map(Object... values) {
        Map<String,Object> result=new LinkedHashMap<>();
        for (int i=0;i<values.length;i+=2) result.put((String)values[i],values[i+1]);
        return result;
    }
    public static Map<String,Object> publicUser(User u) {
        if(u==null)return null;
        return map("id",u.getId(),"fullName",u.getFullName(),"name",u.getFullName(),"profileImage",u.getProfileImage(),"role",u.getRole());
    }
    public static Map<String,Object> freelancer(Professional p) {
        Profile profile=p.getUser().getProfile();
        Map<String,Object> user=publicUser(p.getUser());
        Map<String,Object> publicProfile=profile==null ? Map.of() : map("bio",profile.getBio(),"location",profile.getLocation(),"portfolio",profile.getPortfolio(),"avatar",profile.getAvatar(),"website",profile.getWebsite());
        user.put("profile",publicProfile);
        return map("id",p.getId(),"userId",p.getUser().getId(),"user",user,"name",p.getUser().getFullName(),"title",p.getTitle(),"category",p.getCategory(),"categoryId",p.getCategory()==null?null:p.getCategory().getId(),"rateValue",p.getRateValue(),"skills",p.getSkills()==null?List.of():p.getSkills(),"rating",p.getRating(),"reviewCount",p.getReviewCount(),"bio",profile==null?null:profile.getBio(),"avatar",profile==null?null:profile.getAvatar(),"location",profile==null?null:profile.getLocation(),"portfolio",profile==null?null:profile.getPortfolio());
    }
    public static Map<String,Object> service(Service s) {
        return map("id",s.getId(),"professionalId",s.getProfessional().getId(),"name",s.getName(),"title",s.getName(),"description",s.getDescription(),"price",s.getPrice(),"priceLabel",s.getPriceLabel(),"duration",s.getDuration());
    }
    public static Map<String,Object> job(Job j) {
        return map("id",j.getId(),"poster",publicUser(j.getPoster()),"posterId",j.getPoster().getId(),"userId",j.getPoster().getId(),"title",j.getTitle(),"description",j.getDescription(),"location",j.getLocation(),"type",j.getType(),"budget",j.getBudget(),"category",j.getCategory(),"skills",j.getSkills()==null?List.of():j.getSkills(),"status",j.getStatus(),"createdAt",j.getCreatedAt(),"updatedAt",j.getUpdatedAt());
    }
    public static Map<String,Object> review(Hire h) {
        return h.getReviewRating()==null?null:map("rating",h.getReviewRating(),"comment",h.getReviewComment(),"clientName",h.getClientUser().getFullName(),"createdAt",h.getReviewedAt(),"hireId",h.getId());
    }
    public static Map<String,Object> hire(Hire h) {
        return map("id",h.getId(),"clientUserId",h.getClientUser().getId(),"clientUser",publicUser(h.getClientUser()),"clientName",h.getClientUser().getFullName(),"professionalId",h.getProfessional().getId(),"professionalName",h.getProfessional().getUser().getFullName(),"professional",freelancer(h.getProfessional()),"serviceId",h.getService()==null?null:h.getService().getId(),"jobId",h.getJob()==null?null:h.getJob().getId(),"kind",h.getKind()==null?"OFFER":h.getKind(),"serviceTitle",h.getServiceTitle(),"amountValue",h.getAmountValue(),"status",h.getStatus(),"progress",h.getProgress()==null?0:h.getProgress(),"notes",h.getNotes(),"deliveryNotes",h.getDeliveryNotes(),"review",review(h),"createdAt",h.getCreatedAt(),"updatedAt",h.getUpdatedAt());
    }
    public static Map<String,Object> connection(Connection c) {
        return map("id",c.getId(),"sender",publicUser(c.getSender()),"receiver",publicUser(c.getReceiver()),"status",c.getStatus(),"createdAt",c.getCreatedAt());
    }
    public static Map<String,Object> message(Message m) {
        return map("id",m.getId(),"sender",publicUser(m.getSender()),"receiver",publicUser(m.getReceiver()),"senderId",m.getSender().getId(),"receiverId",m.getReceiver().getId(),"content",m.getContent(),"isRead",m.getIsRead(),"createdAt",m.getCreatedAt());
    }
}
