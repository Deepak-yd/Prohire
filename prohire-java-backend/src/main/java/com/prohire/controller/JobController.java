package com.prohire.controller;

import com.prohire.model.Job;
import com.prohire.model.User;
import com.prohire.repository.JobRepository;
import com.prohire.repository.HireRepository;
import com.prohire.repository.UserRepository;
import com.prohire.dto.MarketplaceViews;
import org.springframework.web.bind.annotation.*;
import org.springframework.transaction.annotation.Transactional;
import lombok.RequiredArgsConstructor;
import java.util.*;
import static com.prohire.controller.MarketplaceAccess.*;

@RestController
@RequestMapping("/jobs")
@RequiredArgsConstructor
public class JobController {
    private final JobRepository jobRepository;
    private final UserRepository userRepository;
    private final HireRepository hireRepository;

    @GetMapping
    @Transactional(readOnly=true)
    public List<Map<String,Object>> getAllJobs() {
        User actor=optional(userRepository);
        return jobRepository.findAll().stream()
            .filter(j->("OPEN".equals(j.getStatus())&&client(j.getPoster()))||admin(actor)||same(actor,j.getPoster()))
            .sorted(Comparator.comparing(Job::getId).reversed()).map(MarketplaceViews::job).toList();
    }

    @GetMapping("/professional/{id}")
    @Transactional(readOnly=true)
    public List<Map<String,Object>> getJobsByProfessional(@PathVariable Long id) { return getAllJobs(); }

    @PostMapping
    @Transactional
    public Map<String,Object> createJob(@RequestBody Job request) {
        User actor=current(userRepository);
        require(client(actor),"Only clients can post projects");
        Job job=new Job();
        copy(job,request);
        job.setPoster(actor);
        job.setStatus("OPEN");
        return MarketplaceViews.job(jobRepository.save(job));
    }

    @PutMapping("/{id}")
    @Transactional
    public Map<String,Object> updateJob(@PathVariable Long id,@RequestBody Job request) {
        Job job=jobRepository.lockById(id).orElseThrow(()->missing("Project not found"));
        User actor=current(userRepository);
        require(same(actor,job.getPoster())||admin(actor),"Only project owner may edit");
        state("OPEN".equals(job.getStatus()),"Only an open project can be edited");
        if(request.getStatus()!=null)valid("OPEN".equals(request.getStatus())||"CLOSED".equals(request.getStatus()),"Invalid project status");
        state(hireRepository.findByJobId(id).isEmpty() || "CLOSED".equals(request.getStatus()),"Project with proposals cannot be changed; close it and post a new project");
        copy(job,request);
        if("CLOSED".equals(request.getStatus()))close(job);
        return MarketplaceViews.job(jobRepository.save(job));
    }

    @DeleteMapping("/{id}")
    @Transactional
    public Map<String,Object> closeJob(@PathVariable Long id) {
        Job job=jobRepository.lockById(id).orElseThrow(()->missing("Project not found"));
        User actor=current(userRepository);
        require(same(actor,job.getPoster())||admin(actor),"Only project owner may close");
        state("OPEN".equals(job.getStatus()),"Only open projects can be closed");
        close(job);
        return MarketplaceViews.job(jobRepository.save(job));
    }

    private void close(Job job) {
        job.setStatus("CLOSED");
        for(var h:hireRepository.findByJobId(job.getId())) if("PENDING".equals(h.getStatus())) {
            h.setStatus("CANCELLED");hireRepository.save(h);
        }
    }

    private void copy(Job job,Job req) {
        job.setTitle(text(req.getTitle()==null?job.getTitle():req.getTitle(),150,true,"Project title required"));
        job.setDescription(text(req.getDescription()==null?job.getDescription():req.getDescription(),10000,true,"Project description required"));
        job.setCategory(text(req.getCategory()==null?job.getCategory():req.getCategory(),120,true,"Category is required"));
        job.setLocation(text(req.getLocation()==null?(job.getLocation()==null?"Remote":job.getLocation()):req.getLocation(),120,true,"Location is invalid"));
        String type=req.getType()==null?(job.getType()==null?"FIXED_PRICE":job.getType()):req.getType().toUpperCase();
        valid(List.of("FIXED_PRICE","HOURLY","CONTRACT","FULL_TIME","PART_TIME").contains(type),"Invalid project type");
        job.setType(type);
        job.setBudget(money(req.getBudget()==null?job.getBudget():req.getBudget()));
        var skills=req.getSkills()==null?(job.getSkills()==null?List.<String>of():job.getSkills()):req.getSkills();
        valid(skills.size()<=25,"Up to 25 skills allowed");
        job.setSkills(new ArrayList<>(skills.stream().map(s->text(s,80,true,"Invalid skill")).distinct().toList()));
    }
}
