import { useEffect, useState, useMemo } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "../context/useAuth";
import {
  fetchAllJobs,
  fetchHires,
  fetchCategories,
  createJob,
  updateJob,
  deleteJob,
  createHire,
} from "../api";
import PageHeader from "../components/PageHeader";

export default function Jobs() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [params,setParams]=useSearchParams();
  const [query,setQuery]=useState('');
  const [proposal,setProposal]=useState(null);
  const [proposals,setProposals]=useState([]);
  const [error,setError]=useState('');
  const [notice,setNotice]=useState('');
  const [applying,setApplying]=useState(false);
  const emptyForm={title:"",description:"",skills:[],budget:"",category:"",location:"Remote",type:"FIXED_PRICE"};
  const [allJobs, setAllJobs] = useState([]);
  const [categories, setCategories] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editingJob, setEditingJob] = useState(null);
  const [activeFilter, setActiveFilter] = useState("all");
  const [isLoading, setIsLoading] = useState(true);

  const [formData, setFormData] = useState({
    ...emptyForm,
  });

  const loadData = async () => {
    try {
      setIsLoading(true);
      const [jobs, cats, hires] = await Promise.all([fetchAllJobs(), fetchCategories(), user ? fetchHires() : Promise.resolve([])]);
      setProposals(hires || []);
      setError("");
      setAllJobs(jobs || []);
      setCategories(cats || []);
    } catch (err) {
      setError(err.message || "Unable to load projects.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => { loadData(); }, [user]);

  const [isPublishing, setIsPublishing] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setIsPublishing(true);
      setError("");setNotice("");
      const payload = { ...formData, budget:Number(formData.budget), skills:Array.isArray(formData.skills)?formData.skills:String(formData.skills).split(',').map(s=>s.trim()).filter(Boolean) };
      
      if (editingJob) await updateJob(editingJob.id, payload);
      else await createJob(payload);
      
      setFormData(emptyForm);
      setNotice(editingJob?"Project updated.":"Project published.");
      setShowForm(false);
      setEditingJob(null);
      await loadData();
    } catch (err) { 
      setError(err.message);
    } finally {
      setIsPublishing(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to close this project?")) return;
    try {
      await deleteJob(id);
      await loadData();
    } catch (err) { setError(err.message); }
  };

  const hasProposal=id=>proposals.some(h=>h.jobId===String(id)&&h.kind==='PROPOSAL'&&h.status!=='CANCELLED');
  const startProposal=job=>setProposal({jobId:job.id,title:job.title,amountValue:job.budget,notes:''});
  const handleApply=async e=>{
    e.preventDefault();if(applying)return;
    setApplying(true);setError("");setNotice("");
    try {
      await createHire({jobId:proposal.jobId,amountValue:Number(proposal.amountValue),notes:proposal.notes});
      setProposal(null);setNotice("Proposal submitted. Track the client decision under Contracts.");await loadData();
    }catch(err){setError(err.message);}finally{setApplying(false);}
  };
  const project=params.get('project');
  useEffect(()=>{
    if(!project||!user||user.role!=='PROFESSIONAL'||!allJobs.length)return;
    const job=allJobs.find(j=>String(j.id)===project);
    if(job&&job.status==='OPEN'&&!hasProposal(job.id)&&!proposal)startProposal(job);
  // project deep link only; closing form removes the query.
  },[project,user?.role,allJobs]);
  const filteredVisibleJobs = useMemo(() =>
    allJobs.filter(j=>(activeFilter==='all'||j.category?.toLowerCase()===activeFilter.toLowerCase())&&
      (!project||String(j.id)===project)&&
      (!query.trim()||[j.title,j.description,j.category,...(j.skills||[])].some(v=>String(v||'').toLowerCase().includes(query.trim().toLowerCase())))),
    [allJobs,activeFilter,query,project]);

  if (isLoading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center space-y-8 animate-reveal">
         <div className="w-12 h-12 border-[3px] border-white/5 border-t-indigo-600 rounded-full animate-spin"></div>
         <p className="text-[10px] font-black text-indigo-500 uppercase tracking-[0.5em] animate-pulse italic">Scanning Job Board...</p>
      </div>
    );
  }

  return (
    <div className="space-y-16 animate-reveal max-w-7xl mx-auto px-4">
      
      <PageHeader 
        stackActions title="Freelance Projects"
        subtitle="Find freelance work, submit a proposal, or publish a project for skilled freelancers."
        badge="Project Marketplace"
      >
        <div className="flex flex-wrap items-center gap-3 premium-glass p-2 border-white/10 bg-white/5 rounded-full border shadow-xl">
            <div className="flex flex-wrap gap-1 p-1 bg-white/5 rounded-full max-w-full">
               {['all',...new Set(categories.map(c=>c.name).filter(Boolean))].map(f => (
                   <button key={f} onClick={() => setActiveFilter(f)} className={`px-8 py-2.5 rounded-full text-[8.5px] font-black uppercase tracking-[0.2em] italic transition-all ${activeFilter === f ? 'bg-indigo-600 text-white shadow-lg scale-105' : 'text-slate-400 hover:text-white'}`}>
                       {f}
                   </button>
               ))}
            </div>
            {user?.role === "USER" && (
                <button
                    onClick={() => { setShowForm(!showForm); setEditingJob(null);setFormData(emptyForm); }}
                    className={`px-8 py-2.5 font-black uppercase tracking-[0.4em] text-[8.5px] rounded-full transition-all shadow-xl italic ${showForm ? "bg-white text-slate-950" : "bg-indigo-600 text-white"}`}
                >
                    {showForm ? "Cancel" : "Post Project"}
                </button>
            )}
        </div>
      </PageHeader>

      {error&&<p role="alert" className="text-pink-500 font-bold">{error}</p>}{notice&&<p role="status" className="text-emerald-500 font-bold">{notice}</p>}
      <input aria-label="Search projects" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search project title, skills or category" className="input-premium w-full bg-white/5 border-white/10 rounded-2xl px-8 py-6" />
      {project&&<button onClick={()=>{setParams({});setProposal(null);}} className="text-indigo-500 font-bold">Show all projects</button>}
      {proposal&&<form onSubmit={handleApply} className="premium-glass p-10 bg-white/5 border-white/10 rounded-[3rem] space-y-6">
        <h3 className="text-2xl font-black italic uppercase">Proposal for {proposal.title}</h3>
        <label className="block text-sm font-bold">Proposed total price ($)<input aria-label="Proposed total price" type="number" min="1" step=".01" required value={proposal.amountValue} onChange={e=>setProposal({...proposal,amountValue:e.target.value})} className="input-premium block w-full bg-white/5 border-white/10 rounded-2xl py-4 px-5"/></label>
        <label className="block text-sm font-bold">Cover letter and delivery plan<textarea aria-label="Cover letter and delivery plan" required maxLength={4000} value={proposal.notes} onChange={e=>setProposal({...proposal,notes:e.target.value})} className="input-premium w-full bg-white/5 border-white/10 rounded-2xl p-5" /></label>
        <div className="flex gap-4"><button type="submit" disabled={applying} className="btn-glow px-8 py-4 rounded-2xl">Send proposal</button><button type="button" onClick={()=>{setProposal(null);setParams({});}} className="px-8 py-4 rounded-2xl border border-white/10">Cancel</button></div>
      </form>}
      {showForm && (
        <div className="max-w-4xl mx-auto animate-reveal">
            <div className="premium-glass p-12 bg-white/5 border-white/10 shadow-2xl relative overflow-hidden group/forge border-[2.5rem] rounded-[3.5rem]">
                <h3 className="text-3xl font-black tracking-tighter uppercase mb-12 italic leading-none">{editingJob ? 'EDIT PROJECT' : 'POST NEW PROJECT'}</h3>
                
                <form onSubmit={handleSubmit} className="space-y-10 relative z-10">
                    <div className="grid md:grid-cols-2 gap-10">
                        <div className="space-y-4">
                            <label className="block text-[9px] font-black text-slate-500 uppercase tracking-[0.4em] italic px-1 pl-4 border-l-[3px] border-indigo-600">Project Title</label>
                            <input 
                              aria-label="Project title" value={formData.title}
                              onChange={(e) => setFormData({...formData, title: e.target.value})} 
                              placeholder="e.g. Build a responsive website"
                              className="input-premium w-full bg-white/5 border-white/10 text-xl font-black italic shadow-inner py-6 px-8 rounded-2xl" 
                              required 
                            />
                        </div>
                        <div className="space-y-4">
                            <label className="block text-[9px] font-black text-slate-500 uppercase tracking-[0.4em] italic px-1 pl-4 border-l-[3px] border-indigo-600">Budget ($)</label>
                            <input 
                              type="number" min="1" step="0.01"
                              aria-label="Project budget" value={formData.budget}
                              onChange={(e) => setFormData({...formData, budget: e.target.value})} 
                              placeholder="Project budget"
                              className="input-premium w-full bg-white/5 border-white/10 text-xl font-black italic shadow-inner py-6 px-8 rounded-2xl" 
                              required 
                            />
                        </div>
                    </div>

                    <div className="space-y-4">
                        <label className="block text-[9px] font-black text-slate-500 uppercase tracking-[0.4em] italic px-1 pl-4 border-l-[3px] border-indigo-600">Category</label>
                        <div className="relative group/select">
                          <select 
                            aria-label="Project category" value={formData.category}
                            onChange={(e) => setFormData({...formData, category: e.target.value})} 
                            className="input-premium w-full bg-white/5 border-white/10 text-sm font-black italic shadow-inner py-6 px-8 rounded-2xl outline-none appearance-none cursor-pointer uppercase tracking-[0.3em]"
                            required
                          >
                              <option value="" className="bg-slate-900">SELECT CATEGORY</option>
                              {categories.map(c=><option key={c.id} value={c.name} className="bg-slate-900">{c.name}</option>)}
                          </select>
                          <div className="absolute right-8 top-1/2 -translate-y-1/2 pointer-events-none opacity-40">▼</div>
                        </div>
                    </div>

                    <div className="grid md:grid-cols-2 gap-10">
                        <div className="space-y-4">
                            <label className="block text-[9px] font-black text-slate-500 uppercase tracking-[0.4em] italic px-1 pl-4 border-l-[3px] border-indigo-600">Location</label>
                            <input 
                              aria-label="Project location" value={formData.location || ''}
                              onChange={(e) => setFormData({...formData, location: e.target.value})} 
                              placeholder="Remote / HQ Location" 
                              className="input-premium w-full bg-white/5 border-white/10 text-xl font-black italic shadow-inner py-6 px-8 rounded-2xl" 
                              required 
                            />
                        </div>
                        <div className="space-y-4">
                            <label className="block text-[9px] font-black text-slate-500 uppercase tracking-[0.4em] italic px-1 pl-4 border-l-[3px] border-indigo-600">Contract Type</label>
                            <div className="relative group/select">
                              <select 
                                aria-label="Contract type" value={formData.type || ''}
                                onChange={(e) => setFormData({...formData, type: e.target.value})} 
                                className="input-premium w-full bg-white/5 border-white/10 text-sm font-black italic shadow-inner py-6 px-8 rounded-2xl outline-none appearance-none cursor-pointer uppercase tracking-[0.3em]"
                                required
                              >
                                  <option value="" className="bg-slate-900">SELECT TYPE</option>
                                  <option value="FIXED_PRICE" className="bg-slate-900">Fixed price</option>
                                  <option value="HOURLY" className="bg-slate-900">Hourly estimate</option>
                              </select>
                              <div className="absolute right-8 top-1/2 -translate-y-1/2 pointer-events-none opacity-40">▼</div>
                            </div>
                        </div>
                    </div>

                    <div className="space-y-4">
                        <label className="block text-[9px] font-black text-slate-500 uppercase tracking-[0.4em] italic px-1 pl-4 border-l-[3px] border-indigo-600">Description</label>
                        <textarea 
                          aria-label="Project description" value={formData.description}
                          onChange={(e) => setFormData({...formData, description: e.target.value})} 
                          placeholder="Describe deliverables, scope and timeline..."
                          className="input-premium w-full min-h-[180px] bg-white/5 border-white/10 p-10 italic text-sm font-bold shadow-inner rounded-[2.5rem] leading-relaxed" 
                          required 
                        />
                    </div>

                    <div className="space-y-4"><label className="block text-[9px] font-black uppercase text-slate-500 tracking-[0.4em] italic">Required skills (comma-separated)</label><input value={Array.isArray(formData.skills)?formData.skills.join(', '):formData.skills} onChange={e=>setFormData({...formData,skills:e.target.value})} placeholder="React, Java, UI design" className="input-premium w-full bg-white/5 border-white/10 py-6 px-8 rounded-2xl" /></div>
                    <div className="flex flex-col sm:flex-row gap-6 pt-10 border-t border-white/5 items-stretch">
                        <button 
                          type="submit" 
                          disabled={isPublishing}
                          className="flex-1 py-8 bg-white text-slate-950 hover:bg-indigo-600 hover:text-white rounded-[1.5rem] shadow-2xl transition-all font-black text-[10px] uppercase tracking-[0.6em] italic active:scale-95 disabled:opacity-50"
                        >
                          {isPublishing ? 'PUBLISHING PROJECT...' : (editingJob ? 'UPDATE PROJECT' : 'PUBLISH PROJECT')}
                        </button>
                        <button 
                          onClick={() => setShowForm(false)} 
                          type="button" 
                          className="px-12 py-8 bg-white/5 text-slate-500 hover:text-white hover:bg-pink-600/10 font-black uppercase text-[10px] tracking-[0.4em] rounded-[1.5rem] transition-all italic"
                        >
                          DISCARD
                        </button>
                    </div>
                </form>
            </div>
        </div>
      )}

      <div className="space-y-10">
          <div className="flex items-center justify-between px-8 border-l-[3px] border-emerald-600 mb-2">
              <h3 className="text-[10px] font-black uppercase tracking-[0.8em] italic opacity-40">Available Projects</h3>
          </div>

          <div className="grid md:grid-cols-2 gap-8">
            {filteredVisibleJobs.map((job) => (
              <div key={job.id} className="premium-glass p-10 bg-white/5 border-white/10 group relative overflow-hidden shadow-2xl rounded-[3rem] hover:border-emerald-500/30 flex flex-col justify-between min-h-[350px] transition-all">
                <div className="space-y-8 relative z-10">
                  <div className="flex justify-between items-start gap-6">
                      <div className="space-y-5 flex-1 min-w-0">
                          <div className="flex items-center gap-5">
                              <span className="px-5 py-2 bg-emerald-600/10 border border-emerald-500/20 text-emerald-500 text-[8.5px] font-black uppercase tracking-[0.3em] rounded-full italic">{job.category}</span>
                              <span className="text-slate-500 text-[8.5px] font-black uppercase italic opacity-30 tracking-widest">BY: {job.poster?.fullName || job.posterName || 'Client'}</span>
                          </div>
                          <h4 className="text-3xl font-black tracking-tight uppercase italic leading-tight line-clamp-2 pr-12">{job.title}</h4>
                      </div>
                      <div className="text-right">
                          <p className="text-4xl font-black italic leading-none text-emerald-500 transition-all group-hover:scale-110">${job.budget}</p>
                      </div>
                  </div>

                  <p className="text-slate-500 text-base font-bold leading-relaxed italic opacity-80 pl-8 border-l-[2.5px] border-white/5">
                    {job.description}
                  </p><p className="text-xs text-slate-500 font-bold">Location: {job.location} · {job.type==="HOURLY"?"Hourly estimate":"Fixed project"}</p>
                </div>

                <div className="flex flex-col items-start gap-6 pt-8 border-t border-white/5 mt-10 min-w-0">
                  <div className="flex flex-wrap gap-2.5">
                      {(job.skills || []).length > 0 ? (
                        job.skills.map(skill => (
                          <span key={skill} className="px-4 py-1.5 bg-white/5 border border-white/10 rounded-xl text-[8.5px] font-black text-slate-500 uppercase tracking-[0.2em] italic">{skill}</span>
                        ))
                      ) : (
                        <span className="text-[8.5px] font-black text-slate-600 uppercase italic opacity-30">Skills not specified</span>
                      )}
                  </div>
                  
                  <div className="flex flex-wrap items-center gap-4 w-full min-w-0">
                    {(user && (String(user.id) === String(job.poster?.id ?? job.posterId ?? job.userId) || user.role === "ADMIN")) ? (
                      <div className="flex gap-4">
                        {job.status==='OPEN'&&<>{!proposals.some(h=>h.jobId===String(job.id))&&<button onClick={() => { setEditingJob(job); setFormData({...emptyForm,...job}); setShowForm(true); }} className="text-[10px] font-black uppercase text-indigo-500 hover:text-white transition-all underline decoration-indigo-500/30 underline-offset-8 italic">Edit</button>}
                        <button onClick={() => handleDelete(job.id)} className="text-[10px] font-black uppercase text-pink-500 hover:text-white transition-all underline decoration-pink-500/30 underline-offset-8 italic">Close</button></>}<button onClick={()=>navigate("/hires")} className="text-[10px] font-black uppercase text-indigo-500 hover:text-white">View proposals ({proposals.filter(h=>h.jobId===String(job.id)&&h.status==="PENDING").length})</button>
                      </div>
                    ) : user?.role==='PROFESSIONAL'&&job.status==='OPEN' ? (
                      <div className="flex flex-wrap gap-3 items-center w-full">
                        <button 
                          onClick={() => navigate("/messages", { state: { selectedUser: job.poster } })}
                          className="px-6 py-4 border border-white/10 text-slate-400 hover:text-white hover:bg-white/5 rounded-[1rem] text-[9.5px] font-black uppercase tracking-[0.4em] transition-all italic active:scale-95"
                        >
                          MESSAGE CLIENT
                        </button>
                        <button 
                          disabled={hasProposal(job.id)} onClick={() => startProposal(job)}
                          className="px-6 py-4 bg-emerald-600 text-white rounded-[1rem] text-[9.5px] font-black uppercase tracking-[0.4em] shadow-xl hover:bg-white hover:text-slate-950 transition-all italic active:scale-95"
                        >
                          {hasProposal(job.id)?"Proposal sent":"Send proposal"}
                        </button>
                      </div>
                    ) : !user ? <button className="btn-glow px-6 py-3 rounded-xl" onClick={()=>navigate('/login')}>Sign in to apply</button> : null}
                    <span className="text-[9px] font-bold text-slate-500 uppercase">{job.status}</span>
                  </div>
                </div>
              </div>
            ))}
            {filteredVisibleJobs.length === 0 && (
              <div className="col-span-full py-32 text-center opacity-30 border-[2px] border-dashed border-white/5 rounded-[4rem]">
                <p className="text-2xl font-black italic uppercase tracking-[0.4em]">No matching freelance projects.</p>
              </div>
            )}
          </div>
      </div>

    </div>
  );
}
