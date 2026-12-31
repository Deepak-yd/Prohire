package com.prohire.controller;

import com.prohire.dto.MarketplaceViews;
import com.prohire.model.*;
import com.prohire.repository.*;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import lombok.RequiredArgsConstructor;
import java.util.*;
import static com.prohire.controller.MarketplaceAccess.*;

@RestController
@RequestMapping("/professionals")
@RequiredArgsConstructor
public class ProfessionalController {
    private final ProfessionalRepository professionalRepository;
    private final UserRepository userRepository;
    private final ServiceRepository serviceRepository;
    private final CategoryRepository categoryRepository;
    private final HireRepository hireRepository;

    @GetMapping
    @Transactional(readOnly=true)
    public List<Map<String,Object>> getAllProfessionals() {
        return professionalRepository.findAll().stream().filter(p->freelancer(p.getUser())).map(this::publicView).toList();
    }

    @GetMapping("/{id}")
    @Transactional(readOnly=true)
    public Map<String,Object> getProfessionalById(@PathVariable Long id) { return publicView(find(id)); }

    @GetMapping("/me")
    @Transactional
    public Map<String,Object> getMyProfessionalProfile(){
        User actor=current(userRepository);
        require(freelancer(actor),"Freelancer profile requires a freelancer account");
        return publicView(professionalRepository.findByUser(actor).orElseGet(()->professionalRepository.save(Professional.builder().user(actor).title("Freelancer").rateValue(0.0).skills(new ArrayList<>()).rating(0.0).reviewCount(0).build())));
    }

    @PutMapping("/{id}")
    @Transactional
    public Map<String,Object> updateProfessional(@PathVariable Long id,@RequestBody Professional req){
        Professional p=find(id);
        own(p);
        if(req.getTitle()!=null)p.setTitle(text(req.getTitle(),150,true,"Freelancer title required"));
        if(req.getRateValue()!=null)p.setRateValue(money(req.getRateValue()));
        if(req.getSkills()!=null){
            valid(req.getSkills().size()<=30,"Up to 30 skills allowed");
            p.setSkills(new ArrayList<>(req.getSkills().stream().map(s->text(s,80,true,"Invalid skill")).distinct().toList()));
        }
        if(req.getCategory()!=null){
            valid(req.getCategory().getId()!=null,"Select a category");
            p.setCategory(categoryRepository.findById(req.getCategory().getId()).orElseThrow(()->missing("Category not found")));
        }
        return publicView(professionalRepository.save(p));
    }

    @GetMapping("/{id}/services")
    @Transactional(readOnly=true)
    public List<Map<String,Object>> getServices(@PathVariable Long id) {
        find(id);return serviceRepository.findByProfessionalId(id).stream().map(MarketplaceViews::service).toList();
    }

    @GetMapping("/{id}/reviews")
    @Transactional(readOnly=true)
    public List<Map<String,Object>> getReviews(@PathVariable Long id) {
        find(id);return hireRepository.findByProfessionalIdAndReviewRatingIsNotNull(id).stream().map(MarketplaceViews::review).toList();
    }

    @PostMapping("/{id}/services")
    @Transactional
    public Map<String,Object> createService(@PathVariable Long id,@RequestBody Service req){
        Professional p=find(id);own(p);
        Service s=new Service();s.setProfessional(p);copy(s,req);
        return MarketplaceViews.service(serviceRepository.save(s));
    }

    @PutMapping("/{id}/services/{serviceId}")
    @Transactional
    public Map<String,Object> updateService(@PathVariable Long id,@PathVariable Long serviceId,@RequestBody Service req){
        Professional p=find(id);own(p);Service s=findService(id,serviceId);copy(s,req);return MarketplaceViews.service(serviceRepository.save(s));
    }

    @DeleteMapping("/{id}/services/{serviceId}")
    @Transactional
    public void deleteService(@PathVariable Long id,@PathVariable Long serviceId) {
        Professional p=find(id);own(p);Service s=findService(id,serviceId);state(!hireRepository.existsByServiceId(serviceId),"Cannot remove a service associated with contracts");serviceRepository.delete(s);
    }

    private Map<String,Object> publicView(Professional p){
        Map<String,Object> dto=MarketplaceViews.freelancer(p);
        var verified=hireRepository.findByProfessionalIdAndReviewRatingIsNotNull(p.getId());
        dto.put("reviewCount",verified.size());
        dto.put("rating",verified.stream().mapToInt(Hire::getReviewRating).average().orElse(0));
        return dto;
    }
    private Professional find(Long id){
        return professionalRepository.findById(id).filter(p->freelancer(p.getUser())).orElseThrow(()->missing("Freelancer not found"));
    }
    private void own(Professional p){
        User actor=current(userRepository);require(same(actor,p.getUser())||admin(actor),"Only profile owner may edit");
    }
    private Service findService(Long professionalId,Long serviceId){
        return serviceRepository.findById(serviceId).filter(s->s.getProfessional().getId().equals(professionalId)).orElseThrow(()->missing("Service not found"));
    }
    private void copy(Service s,Service r){
        s.setName(text(r.getName()==null?s.getName():r.getName(),150,true,"Service name required"));
        s.setDescription(text(r.getDescription()==null?s.getDescription():r.getDescription(),10000,true,"Description is required"));
        s.setPrice(money(r.getPrice()==null?s.getPrice():r.getPrice()));
        s.setDuration(text(r.getDuration()==null?s.getDuration():r.getDuration(),80,true,"Delivery time required"));
        s.setPriceLabel(String.format(java.util.Locale.ROOT,"$%.2f fixed",s.getPrice()));
    }
}
