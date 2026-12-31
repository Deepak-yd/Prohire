import { useEffect, useState, useMemo } from "react";
import { fetchProfessionals, fetchCategories, fetchAllJobs } from "../api";
import { useAuth } from "../context/useAuth";
import { useNavigate, useSearchParams } from "react-router-dom";
import PageHeader from "../components/PageHeader";
import ProfessionalCard from "../components/ProfessionalCard";

export default function Professionals() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [pros, setPros] = useState([]);
  const [jobs, setJobs] = useState([]);
  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState("");
  const [params, setParams] = useSearchParams();
  const selectedFreelancer = params.get("freelancer");
  const selectedCategory = params.get("category") || "all";
  const setSelectedCategory = category => setParams(category === "all" ? {} : { category });
  const [isLoading, setIsLoading] = useState(true);
  const [errors, setErrors] = useState([]);

  useEffect(() => {
    let active = true;
    Promise.allSettled([fetchProfessionals(), fetchCategories(), fetchAllJobs()])
      .then(([p, c, j]) => {
        if (!active) return;
        const errors = [];
        if (p.status === "fulfilled") setPros(p.value || []); else errors.push("Freelancers");
        if (c.status === "fulfilled") setCategories(c.value || []); else errors.push("Categories");
        if (j.status === "fulfilled") setJobs((j.value || []).filter(job => job.status === "OPEN")); else errors.push("Projects");
        setErrors(errors);
        setIsLoading(false);
      });
    return () => { active = false; };
  }, []);

  const matchesSearch = values => values.some(value => String(value || "").toLowerCase().includes(search.trim().toLowerCase()));
  const matchesCategory = category => selectedCategory === "all" || String(category || "").toLowerCase() === selectedCategory.toLowerCase();

  const filteredPros = useMemo(() => pros.filter(p =>
    (!selectedFreelancer || String(p.id) === selectedFreelancer) && matchesSearch([p.name, p.title, p.bio, p.category, ...(p.skills || [])]) && matchesCategory(p.category)
  ), [pros, search, selectedCategory, selectedFreelancer]);

  const filteredJobs = useMemo(() => jobs.filter(j =>
    matchesSearch([j.title, j.description, j.category, ...(j.skills || [])]) && matchesCategory(j.category)
  ), [jobs, search, selectedCategory]);

  if (isLoading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center space-y-12 animate-reveal">
         <div className="w-14 h-14 border-[4px] border-white/5 border-t-indigo-600 rounded-full animate-spin"></div>
         <p className="text-[11px] font-black text-indigo-500 uppercase tracking-[0.6em] animate-pulse italic">Loading freelance marketplace...</p>
      </div>
    );
  }

  return (
    <div className="space-y-24 animate-reveal max-w-7xl mx-auto px-4">
      
      <PageHeader 
        title="Freelancers & Projects"
        subtitle="Find independent talent, browse open projects, and build your next freelance collaboration."
        badge={`${pros.length} Freelancers · ${jobs.length} Open Projects`}
      >
        <div className="flex flex-col gap-4 premium-glass p-2.5 border-white/10 bg-white/5 rounded-[2rem] border shadow-2xl relative group w-full lg:w-[32rem] max-w-full">
           <div className="flex items-center gap-4 px-8 relative z-10 flex-1 min-w-0">
              <span className="text-xl italic grayscale group-hover:grayscale-0 transition opacity-30">🔍</span>
              <input 
                aria-label="Search marketplace" type="text" value={search} onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by freelancer, skill or project..."
                className="bg-transparent border-none outline-none text-sm font-black italic tracking-widest text-indigo-500 placeholder-slate-600 w-full"
              />
           </div>
           
           <div className="flex flex-wrap gap-2 p-1 lg:bg-white/5 lg:rounded-2xl relative z-10 max-w-full">
               <button 
                 aria-pressed={selectedCategory === "all"} onClick={() => setSelectedCategory("all")}
                 className={`px-8 py-3 rounded-full text-[9px] font-black uppercase tracking-[0.3em] italic transition-all ${selectedCategory === 'all' ? 'bg-indigo-600 text-white shadow-xl' : 'text-slate-500 hover:text-white'}`}
               >
                 All Categories
               </button>
                 {categories.map(cat => (
                   <button 
                     key={cat.id} 
                     aria-pressed={selectedCategory === cat.name} onClick={() => setSelectedCategory(cat.name)}
                     className={`px-8 py-3 rounded-full text-[9px] font-black uppercase tracking-[0.3em] italic whitespace-nowrap transition-all ${selectedCategory === cat.name ? 'bg-indigo-600 text-white shadow-xl' : 'text-slate-500 hover:text-white'}`}
                   >
                     {cat.name}
                   </button>
                ))}
           </div>

           {user?.role === "USER" && (
              <button 
                onClick={() => navigate("/jobs")} 
                className="px-12 py-3 bg-white text-slate-950 hover:bg-emerald-600 hover:text-white rounded-[2rem] lg:rounded-full font-black text-[9px] uppercase tracking-[0.5em] italic transition-all shadow-2xl active:scale-95 shrink-0"
              >
                Post Project
              </button>
           )}
        </div>
      </PageHeader>
      {errors.length > 0 && <div role="alert" className="glass-panel p-6 text-amber-500 text-xs font-black uppercase italic">Could not load {errors.join(", ")}. Please try again later.</div>}

      {/* 🌙 EXPERT NODES SECTION */}
      <div className="space-y-12">
          <div className="flex items-center justify-between px-10 border-l-[4px] border-indigo-600">
              <div className="space-y-1">
                  <h3 className="text-[12px] font-black uppercase tracking-[1em] italic leading-none opacity-40">Browse Freelancers</h3>
                  <p className="text-[9px] font-black text-slate-600 uppercase tracking-[0.4em] italic mt-2">Independent Talent</p>
              </div>
              <div className="flex gap-2">
                  <span className="text-[9px] font-black text-indigo-500 opacity-40 uppercase italic tracking-widest">{filteredPros.length} Freelancers Found</span>
              </div>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
             {filteredPros.map((pro) => (
                <ProfessionalCard key={pro.id} pro={pro} />
             ))}
             {filteredPros.length === 0 && <div className="col-span-full py-24 text-center opacity-50 border-[2px] border-dashed border-white/5 rounded-[4rem]"><p className="text-xl font-black italic uppercase tracking-[0.4em]">No matching freelancers.</p></div>}
          </div>
      </div>

      {/* 🌙 MISSIONS FEED SECTION (New Dynamic Addition) */}
      <div className="space-y-12 pt-12 border-t border-white/5">
          <div className="flex items-center justify-between px-10 border-l-[4px] border-emerald-500">
              <div className="space-y-1">
                  <h3 className="text-[12px] font-black uppercase tracking-[1em] italic leading-none opacity-40">Open Projects</h3>
                  <p className="text-[9px] font-black text-slate-600 uppercase tracking-[0.4em] italic mt-2">Freelance Opportunities</p>
              </div>
              <button onClick={() => navigate("/jobs")} className="text-[9px] font-black uppercase tracking-[0.5em] text-indigo-500 hover:text-white transition-all italic underline decoration-indigo-500/30 underline-offset-8">Browse All Projects</button>
          </div>

          <div className="grid md:grid-cols-2 gap-8">
             {filteredJobs.map((job) => (
                <div key={job.id} className="premium-glass p-10 bg-white/5 border-white/5 group relative overflow-hidden shadow-2xl rounded-[3rem] hover:border-emerald-500/30 flex flex-col justify-between min-h-[300px] transition-all">
                   <div className="space-y-6 relative z-10">
                      <div className="flex justify-between items-start">
                         <div className="space-y-4">
                            <div className="flex items-center gap-4">
                               <span className="px-5 py-1.5 bg-emerald-600/10 border border-emerald-500/20 text-emerald-500 text-[8.5px] font-black uppercase tracking-[0.2em] rounded-full italic">{job.category}</span>
                               <span className="text-slate-600 text-[9px] font-black uppercase italic opacity-40">BY: {job.posterName || job.poster?.fullName || job.user?.name || 'Client'}</span>
                            </div>
                            <h4 className="text-2xl font-black tracking-tight uppercase italic leading-tight line-clamp-2">{job.title}</h4>
                         </div>
                         <p className="text-3xl font-black italic text-emerald-500">{`$${Number(job.budget || 0).toLocaleString()}`}</p>
                      </div>
                      <p className="text-slate-500 text-sm font-bold leading-relaxed line-clamp-3 italic opacity-70 border-l-[2px] border-white/5 pl-6">{job.description}</p>
                   </div>
                   <div className="flex justify-between items-center pt-8 border-t border-white/5 mt-8">
                       <div className="flex gap-2">
                          {(job.skills || []).slice(0, 2).map(s => <span key={s} className="text-[8px] font-black text-slate-600 uppercase italic opacity-40">{s}</span>)}
                       </div>
                       <button 
                         onClick={() => navigate(`/jobs?project=${job.id}`)}
                         className="px-8 py-3 bg-white text-slate-950 hover:bg-emerald-600 hover:text-white rounded-xl font-black text-[8px] uppercase tracking-[0.4em] italic transition-all active:scale-95"
                       >
                         {user?.role === "PROFESSIONAL" ? "SEND PROPOSAL" : "VIEW PROJECT"}
                       </button>
                   </div>
                </div>
             ))}
             {filteredJobs.length === 0 && (
                <div className="col-span-full py-24 text-center opacity-30 border-[2px] border-dashed border-white/5 rounded-[4rem]">
                   <p className="text-xl font-black italic uppercase tracking-[0.4em]">No matching open projects.</p>
                </div>
             )}
          </div>
      </div>

    </div>
  );
}
