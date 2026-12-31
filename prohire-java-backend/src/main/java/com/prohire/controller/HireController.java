package com.prohire.controller;

import com.prohire.model.*;
import com.prohire.repository.*;
import com.prohire.dto.MarketplaceViews;
import org.springframework.web.bind.annotation.*;
import org.springframework.transaction.annotation.Transactional;
import lombok.RequiredArgsConstructor;
import java.time.LocalDateTime;
import java.util.*;
import static com.prohire.controller.MarketplaceAccess.*;

@RestController
@RequestMapping("/hires")
@RequiredArgsConstructor
public class HireController {
    private final HireRepository hireRepository;
    private final UserRepository userRepository;
    private final ProfessionalRepository professionalRepository;
    private final JobRepository jobRepository;
    private final ServiceRepository serviceRepository;
    private final MilestoneRepository milestoneRepository;

    public record HireRequest(Long jobId,Long professionalId,Long serviceId,String serviceTitle,Double amount,Double amountValue,String notes){}
    public record HireUpdate(String status,Integer progress,String deliveryNotes){}
    public record ReviewRequest(Integer rating,String comment){}
    public record MilestoneRequest(String title,String description){}
    public record MilestoneUpdate(String status,String deliveryNotes,String reviewNotes){}

    @GetMapping
    @Transactional(readOnly=true)
    public List<Map<String,Object>> getHires() {
        User actor=current(userRepository);
        List<Hire> hires=admin(actor)?hireRepository.findAll():freelancer(actor)?
            professionalRepository.findByUser(actor).map(hireRepository::findByProfessional).orElse(List.of()):
            hireRepository.findByClientUser(actor);
        return hires.stream().sorted(Comparator.comparing(Hire::getId).reversed()).map(this::view).toList();
    }

    @PostMapping
    @Transactional
    public Map<String,Object> create(@RequestBody HireRequest req){
        User actor=current(userRepository);
        Hire h=new Hire();
        if(req.jobId()!=null){
            require(freelancer(actor),"Only freelancers can submit proposals");
            Job j=jobRepository.lockById(req.jobId()).orElseThrow(()->missing("Project not found"));
            state("OPEN".equals(j.getStatus())&&client(j.getPoster()),"Project is no longer open");
            Professional p=professionalRepository.findByUser(actor).orElseThrow(()->missing("Create a freelancer profile first"));
            state(hireRepository.findByJobId(j.getId()).stream().noneMatch(x->x.getProfessional().getId().equals(p.getId())&&!"CANCELLED".equals(x.getStatus())),"A proposal already exists for this project");
            h.setJob(j);h.setKind("PROPOSAL");h.setClientUser(j.getPoster());h.setProfessional(p);
            h.setServiceTitle(j.getTitle());
            h.setAmountValue(money(req.amountValue()!=null?req.amountValue():req.amount()!=null?req.amount():j.getBudget()));
            h.setNotes(text(req.notes(),10000,true,"A proposal and scope are required"));
        }else{
            require(client(actor),"Only clients can make offers");
            valid(req.professionalId()!=null,"Select a freelancer");
            Professional p=professionalRepository.findById(req.professionalId()).orElseThrow(()->missing("Freelancer not found"));
            valid(freelancer(p.getUser()),"Freelancer is not available");
            h.setKind("OFFER");h.setClientUser(actor);h.setProfessional(p);
            if(req.serviceId()!=null){
                Service s=serviceRepository.findById(req.serviceId()).orElseThrow(()->missing("Service not found"));
                valid(s.getProfessional().getId().equals(p.getId()),"Service does not belong to this freelancer");
                h.setService(s);h.setServiceTitle(s.getName());h.setAmountValue(money(s.getPrice()));
            } else {
                h.setServiceTitle(text(req.serviceTitle(),150,true,"Offer title required"));
                h.setAmountValue(money(req.amountValue()!=null?req.amountValue():req.amount()));
            }
            h.setNotes(text(req.notes(),10000,true,"Scope and instructions are required"));
        }
        h.setStatus("PENDING");h.setProgress(0);
        return view(hireRepository.save(h));
    }

    @PutMapping("/{id}")
    @Transactional
    public Map<String,Object> update(@PathVariable Long id,@RequestBody HireUpdate req) {
        User actor=current(userRepository);
        // Lock the project before any proposal to serialize competing acceptances.
        Long jobId=hireRepository.findJobIdById(id);
        Job job=jobId==null?null:jobRepository.lockById(jobId).orElseThrow(()->missing("Project not found"));
        Hire h=hireRepository.lockById(id).orElseThrow(()->missing("Contract not found"));
        boolean buyer=same(actor,h.getClientUser()), seller=same(actor,h.getProfessional().getUser());
        require(buyer||seller,"Not a contract participant");
        String before=h.getStatus(),next=req.status()==null?before:req.status().toUpperCase();
        valid(List.of("PENDING","ONGOING","SUBMITTED","COMPLETED","CANCELLED").contains(next),"Invalid contract status");
        if(!next.equals(before)){
            if("PENDING".equals(before)&&"ONGOING".equals(next)){
                require("PROPOSAL".equals(h.getKind())?buyer:seller,"Only the recipient may accept");
                if(job!=null){
                    state("OPEN".equals(job.getStatus()),"Project already assigned");
                    job.setStatus("ASSIGNED");jobRepository.save(job);
                    for(Hire other:hireRepository.findByJobId(job.getId())) if(!other.getId().equals(id)&&"PENDING".equals(other.getStatus())){
                        other.setStatus("CANCELLED");hireRepository.save(other);
                    }
                }
            }else if("PENDING".equals(before)&&"CANCELLED".equals(next)){
                // Either side may decline/withdraw a pending proposal or offer.
            }else if("ONGOING".equals(before)&&"SUBMITTED".equals(next)){
                require(seller,"Only freelancer may submit work");
                state(milestoneRepository.findByHireIdOrderByPositionAsc(id).stream().allMatch(m->"APPROVED".equals(m.getStatus())),"Approve all milestones before final delivery");
                h.setDeliveryNotes(text(req.deliveryNotes(),10000,true,"Delivery notes are required"));
                h.setProgress(100);
            }else if("SUBMITTED".equals(before)&&"ONGOING".equals(next)){
                require(buyer,"Only client can request revision");h.setProgress(Math.min(99,h.getProgress()==null?0:h.getProgress()));
            }else if("SUBMITTED".equals(before)&&"COMPLETED".equals(next)){
                require(buyer,"Only client may approve completion");h.setProgress(100);
                if(job!=null){job.setStatus("COMPLETED");jobRepository.save(job);}
            }else{
                state(false,"Invalid contract transition");
            }
            h.setStatus(next);
        }
        if(req.progress()!=null && "ONGOING".equals(before)&&"ONGOING".equals(next)){
            require(seller,"Only freelancer may update progress");
            valid(req.progress()>=0&&req.progress()<=99,"Progress must be 0–99");
            h.setProgress(req.progress());
        }else if(req.progress()!=null && next.equals(before)){
            state(false,"Progress can be updated only while active");
        }
        return view(hireRepository.save(h));
    }

    @PostMapping("/{id}/review")
    @Transactional
    public Map<String,Object> review(@PathVariable Long id,@RequestBody ReviewRequest req){
        User actor=current(userRepository);
        Hire h=hireRepository.lockById(id).orElseThrow(()->missing("Contract not found"));
        require(same(actor,h.getClientUser()),"Only this contract's client may review");
        state("COMPLETED".equals(h.getStatus()),"Complete the contract before reviewing");
        state(h.getReviewRating()==null,"Review already submitted");
        valid(req.rating()!=null&&req.rating()>=1&&req.rating()<=5,"Rating must be 1–5");
        Professional p=professionalRepository.lockById(h.getProfessional().getId()).orElseThrow(()->missing("Freelancer not found"));
        h.setReviewRating(req.rating());h.setReviewComment(text(req.comment(),3000,true,"Review text required"));h.setReviewedAt(LocalDateTime.now());hireRepository.saveAndFlush(h);
        List<Hire> reviewed=hireRepository.findByProfessionalIdAndReviewRatingIsNotNull(p.getId());
        p.setReviewCount(reviewed.size());p.setRating(reviewed.stream().mapToInt(Hire::getReviewRating).average().orElse(0));professionalRepository.save(p);
        return view(h);
    }

    @GetMapping("/{id}/milestones")
    @Transactional(readOnly=true)
    public List<Map<String,Object>> milestones(@PathVariable Long id){
        Hire h=hireRepository.findById(id).orElseThrow(()->missing("Contract not found"));
        require(participant(current(userRepository),h)||admin(current(userRepository)),"Not a contract participant");
        return listMilestones(id);
    }

    @PostMapping("/{id}/milestones")
    @Transactional
    public Map<String,Object> addMilestone(@PathVariable Long id,@RequestBody MilestoneRequest req){
        Hire h=hireRepository.lockById(id).orElseThrow(()->missing("Contract not found"));
        require(same(current(userRepository),h.getClientUser()),"Only client may create milestones");
        state("ONGOING".equals(h.getStatus()),"Contract must be active");
        var existing=milestoneRepository.findByHireIdOrderByPositionAsc(id);
        valid(existing.size()<30,"Maximum 30 milestones");
        Milestone m=Milestone.builder().hire(h).position(existing.size()+1).title(text(req.title(),150,true,"Milestone title required")).description(text(req.description(),5000,true,"Deliverable description required")).status("PENDING").build();
        return milestone(milestoneRepository.save(m));
    }

    @PutMapping("/{id}/milestones/{milestoneId}")
    @Transactional
    public Map<String,Object> updateMilestone(@PathVariable Long id,@PathVariable Long milestoneId,@RequestBody MilestoneUpdate req){
        User actor=current(userRepository);
        Hire h=hireRepository.lockById(id).orElseThrow(()->missing("Contract not found"));
        require(participant(actor,h),"Not a contract participant");
        state("ONGOING".equals(h.getStatus()),"Contract must be active");
        var m=milestoneRepository.findById(milestoneId).filter(x->x.getHire().getId().equals(id)).orElseThrow(()->missing("Milestone not found"));
        String next=req.status();
        if("PENDING".equals(m.getStatus())&&"SUBMITTED".equals(next)){
            require(same(actor,h.getProfessional().getUser()),"Only freelancer may submit milestone");
            m.setDeliveryNotes(text(req.deliveryNotes(),5000,true,"Delivery notes required"));
        }else if("SUBMITTED".equals(m.getStatus())&&List.of("APPROVED","PENDING").contains(next)){
            require(same(actor,h.getClientUser()),"Only client may review");
            m.setReviewNotes(text(req.reviewNotes(),5000,"PENDING".equals(next),"Add revision notes"));
        }else{state(false,"Invalid milestone transition");}
        m.setStatus(next);milestoneRepository.save(m);
        var all=milestoneRepository.findByHireIdOrderByPositionAsc(id);
        long completed=all.stream().filter(x->"APPROVED".equals(x.getStatus())).count();
        h.setProgress(Math.min(99,(int)(completed*100/all.size())));hireRepository.save(h);
        return milestone(m);
    }

    private static boolean participant(User actor,Hire h){return same(actor,h.getClientUser())||same(actor,h.getProfessional().getUser());}
    private Map<String,Object> view(Hire h){Map<String,Object> result=MarketplaceViews.hire(h);result.put("milestones",listMilestones(h.getId()));return result;}
    private List<Map<String,Object>> listMilestones(Long id){return milestoneRepository.findByHireIdOrderByPositionAsc(id).stream().map(HireController::milestone).toList();}
    private static Map<String,Object> milestone(Milestone m){return MarketplaceViews.map("id",m.getId(),"title",m.getTitle(),"description",m.getDescription(),"position",m.getPosition(),"status",m.getStatus(),"deliveryNotes",m.getDeliveryNotes(),"reviewNotes",m.getReviewNotes(),"createdAt",m.getCreatedAt());}
}
