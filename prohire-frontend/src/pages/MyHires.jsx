import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { fetchHires, updateHire, reviewHire, createMilestone, updateMilestone } from "../api";
import { useAuth } from "../context/useAuth";
import PageHeader from "../components/PageHeader";

function MyHires() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [filterStatus, setFilterStatus] = useState("All");
  const [notice,setNotice]=useState("");
  const [busy,setBusy]=useState(false);
  const [draft,setDraft]=useState({});
  const [review,setReview]=useState(null);
  const [delivery,setDelivery]=useState(null);
  const [milestone,setMilestone]=useState(null);
  const freelancer=user?.role==="PROFESSIONAL";
  const client=user?.role==="USER";
  const [hires, setHires] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  const loadData = async () => {
    try {
      setIsLoading(true);
      const data = await fetchHires();
      setHires(data || []);
    } catch (err) {
      setError(err.message || "Unable to load contracts.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const filteredHires = useMemo(
    () => (hires || []).filter((hire) => filterStatus === "All" || (filterStatus==="ACTIVE"?["ONGOING","SUBMITTED"].includes(hire.status):hire.status===filterStatus)),
    [hires, filterStatus]
  );

  const perform=async (hire,payload,message)=>{
    if(busy)return;
    setBusy(true);setError("");setNotice("");
    try{await updateHire(hire.id,payload);setDelivery(null);setNotice(message);await loadData();}
    catch(err){setError(err.message);}finally{setBusy(false);}
  };
  const sendReview=async e=>{
    e.preventDefault();if(busy)return;setBusy(true);setError("");
    try {await reviewHire(review.id,{rating:Number(review.rating),comment:review.comment});setReview(null);setNotice("Review published.");await loadData();}
    catch(err){setError(err.message);}finally{setBusy(false);}
  };
  const submitMilestone=async e=>{
    e.preventDefault();if(busy)return;setBusy(true);setError("");
    try{
      if(milestone.mode==="create")await createMilestone(milestone.hire.id,{title:milestone.title,description:milestone.notes});
      else await updateMilestone(milestone.hire.id,milestone.item.id,milestone.mode==="submit"?{status:"SUBMITTED",deliveryNotes:milestone.notes}:{status:milestone.mode==="approve"?"APPROVED":"PENDING",reviewNotes:milestone.notes});
      setMilestone(null);setNotice("Milestone updated.");await loadData();
    }catch(err){setError(err.message);}finally{setBusy(false);}
  };
  const canAccept=h=>h.status==="PENDING"&&(h.kind==="PROPOSAL"?client:freelancer);
  const actionClass="shrink-0 max-w-full px-5 sm:px-8 py-3.5 bg-emerald-600 text-white rounded-xl text-[8px] font-black uppercase tracking-[0.4em] shadow-2xl active:scale-95 italic hover:bg-slate-950 transition-all";
  const secondaryClass="shrink-0 max-w-full px-5 sm:px-8 py-3.5 bg-white/5 border border-white/5 hover:border-white text-slate-400 hover:text-white rounded-xl text-[8.5px] font-black uppercase tracking-[0.3em] transition active:scale-95 italic shadow-md";

  if (isLoading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center space-y-10 animate-reveal">
         <div className="w-12 h-12 border-[3px] border-white/5 border-t-indigo-600 rounded-full animate-spin"></div>
         <p className="text-[10px] font-black text-indigo-500 uppercase tracking-[0.4em] animate-pulse italic">Scanning Your Projects...</p>
      </div>
    );
  }

  return (
    <div className="space-y-24 animate-reveal">
      
      {/* 🌙 EXTREME COMPACT HIRES HEADER */}
      <PageHeader 
        stackActions title="My Contracts"
        subtitle="Review proposals and offers, track work, submit deliverables and confirm completed contracts."
        badge="Project Workspace"
      >
        <div className="glass-panel p-2.5 bg-white/5 border-white/5 shadow-2xl flex flex-wrap gap-2 rounded-full border-[2px]">
          {["All", "ACTIVE", "COMPLETED", "PENDING", "CANCELLED"].map((status) => (
            <button
              key={status}
              onClick={() => setFilterStatus(status)}
              className={`px-8 py-3 rounded-full text-[8.5px] font-black uppercase tracking-[0.25em] font-mono italic transition-all ${filterStatus === status
                  ? "bg-emerald-600 text-white shadow-xl scale-105"
                  : "text-slate-500 hover:text-white hover:bg-white/5"
                }`}
            >
              {status}
            </button>
          ))}
        </div>
      </PageHeader>

      {error && <div className="p-8 bg-pink-50 border border-pink-100 rounded-3xl text-pink-600 text-center text-[10px] font-black uppercase tracking-[0.5em] italic leading-none">{error}</div>}

      {notice&&<p role="status" className="text-emerald-500 font-bold">{notice}</p>}
      {review&&<form onSubmit={sendReview} className="premium-glass p-10 rounded-[2.5rem] border-white/10 space-y-6"><h3 className="text-2xl font-black italic">Review completed contract</h3><label className="block text-sm">Rating<select aria-label="Rating" className="input-premium block w-full py-4 rounded-xl" value={review.rating} onChange={e=>setReview({...review,rating:e.target.value})}>{[1,2,3,4,5].map(i=><option key={i} value={i}>{i} / 5</option>)}</select></label><textarea aria-label="Review comment" placeholder="Your experience working with this freelancer" required value={review.comment} onChange={e=>setReview({...review,comment:e.target.value})} maxLength={2000} className="input-premium w-full rounded-xl p-5"/><div className="flex gap-2"><button className={actionClass} disabled={busy} type="submit">Publish review</button><button type="button" className={secondaryClass} onClick={()=>setReview(null)}>Cancel</button></div></form>}
      {delivery&&<form onSubmit={e=>{e.preventDefault();perform(delivery.hire,{status:"SUBMITTED",deliveryNotes:delivery.notes},"Delivery submitted for client review.");}} className="premium-glass p-10 rounded-[2.5rem] border-white/10 space-y-6"><h3 className="text-2xl font-black italic">Submit completed deliverables</h3><textarea aria-label="Delivery notes" placeholder="Describe the completed work and provide a secure delivery link if needed" required maxLength={4000} value={delivery.notes} onChange={e=>setDelivery({...delivery,notes:e.target.value})} className="input-premium w-full rounded-xl p-5"/><div className="flex gap-2"><button type="submit" disabled={busy} className={actionClass}>Submit delivery</button><button type="button" className={secondaryClass} onClick={()=>setDelivery(null)}>Cancel</button></div></form>}
      {milestone&&<form onSubmit={submitMilestone} className="premium-glass p-10 rounded-[2.5rem] border-white/10 space-y-6"><h3 className="text-2xl font-black italic">{milestone.mode==="create"?"Add project milestone":milestone.mode==="submit"?"Submit milestone deliverable":milestone.mode==="approve"?"Approve milestone":"Request milestone revisions"}</h3>{milestone.mode==="create"&&<input aria-label="Milestone title" placeholder="Milestone title" required maxLength={150} value={milestone.title} onChange={e=>setMilestone({...milestone,title:e.target.value})} className="input-premium w-full rounded-xl p-5"/>}<textarea aria-label="Milestone details" required maxLength={4000} value={milestone.notes} placeholder={milestone.mode==="create"?"Agreed deliverable and acceptance criteria":"Describe delivery or review feedback"} onChange={e=>setMilestone({...milestone,notes:e.target.value})} className="input-premium w-full rounded-xl p-5"/><div className="flex gap-2"><button disabled={busy} type="submit" className={actionClass}>Save milestone</button><button type="button" className={secondaryClass} onClick={()=>setMilestone(null)}>Cancel</button></div></form>}
      <div className="grid gap-10">
        {!filteredHires.length&&<div className="py-20 text-center font-black italic uppercase text-slate-500">No contracts in this view.</div>}
        {filteredHires.map((hire) => (
          <div key={hire.id} className="tactile-node p-10 bg-white/5 border-white/5 group relative overflow-hidden shadow-2xl rounded-[2.5rem] hover:border-emerald-500/50 flex flex-col min-h-[300px]">
             <div className="absolute top-0 left-0 w-[3.5px] h-full bg-gradient-to-b from-transparent via-emerald-500 to-transparent opacity-10 group-hover:opacity-100 transition-opacity"></div>
             
             <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center relative z-10 w-full flex-1">
                {/* 🌙 COMPACT PROJECT INFO */}
                <div className="lg:col-span-5 space-y-8">
                   <div className="flex items-center gap-6">
                      <div className="w-16 h-16 rounded-2xl bg-emerald-500/15 border border-emerald-500/10 flex items-center justify-center font-black text-emerald-500 text-3xl shadow-inner group-hover:rotate-6 transition-all group-hover:bg-emerald-600 group-hover:text-white italic">
                        {hire.serviceTitle?.[0] || 'P'}
                      </div>
                      <div className="space-y-1.5 flex-1 min-w-0">
                         <div className="flex items-center gap-3">
                            <h3 className="text-2xl font-black group-hover:text-emerald-500 transition tracking-tighter uppercase italic leading-none truncate">{hire.serviceTitle}</h3>
                            <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse shadow-2xl"></div>
                         </div>
                         <p className="text-[9px] text-slate-500 font-black uppercase tracking-[0.3em] italic leading-none truncate pr-4">{freelancer?(hire.clientName || hire.clientUser?.fullName || 'Client'):(hire.professionalName || hire.professional?.user?.fullName || 'Freelancer')}</p>
                      </div>
                   </div>
                   <p className="text-[10px] font-bold uppercase text-indigo-500">{hire.kind==='PROPOSAL'?'Project proposal':'Service offer'} · {hire.status}</p>
                   {hire.notes && <p className="text-sm text-slate-500 font-bold italic leading-relaxed whitespace-pre-wrap max-w-lg opacity-60">"{hire.notes}"</p>}
                </div>

                {/* 🌙 MINI PROGRESS RING */}
                <div className="lg:col-span-3 flex flex-col items-center justify-center space-y-4">
                   <div className="relative w-28 h-28 group/ring filter drop-shadow-xl">
                      <svg className="w-full h-full transform -rotate-90">
                         <circle cx="56" cy="56" r="50" fill="transparent" stroke="currentColor" strokeWidth="2" className="text-white/5" />
                         <circle cx="56" cy="56" r="50" fill="transparent" stroke="currentColor" strokeWidth="6"
                           strokeDasharray={314} strokeDashoffset={314 - (314 * (hire.progress || 0)) / 100}
                           className={`${hire.status === 'COMPLETED' ? 'text-emerald-500' : 'text-indigo-600'} transition-all duration-1000 group-hover:stroke-[8]`}
                         />
                      </svg>
                      <div className="absolute inset-0 flex flex-col items-center justify-center">
                         <span className="text-[7.5px] font-black text-slate-500 uppercase tracking-[0.3em] font-mono italic leading-none">WORK</span>
                         <span className="text-2xl font-black italic leading-none mt-1">{hire.progress || 0}%</span>
                      </div>
                   </div>
                </div>

                {/* 🌙 COMPACT FINANCIAL DATA */}
                <div className="lg:col-span-3 text-center lg:text-right space-y-3">
                   <p className="text-[9px] font-black text-slate-500 uppercase tracking-[0.5em] italic leading-none">Agreed / Proposed Budget</p>
                   <p className="text-4xl font-black tracking-[-0.05em] italic leading-none text-emerald-500">{hire.amount || '$0'}</p>
                   <p className="text-[8.5px] font-black text-slate-500 uppercase tracking-[0.3em] leading-none italic opacity-40">Payment handled outside ProHire</p>
                </div>

                {/* 🌙 COMPACT OPERATIONS */}
                <div className="lg:col-span-12 flex flex-col gap-4 mt-8 pt-8 border-t border-white/5 items-start min-w-0 w-full">
                   <div className="flex gap-1.5 opacity-10">
                      {[...Array(5)].map((_, i) => <div key={i} className="w-1.5 h-1.5 bg-white rounded-full"></div>)}
                   </div>
                   <div className="flex flex-wrap items-center justify-start gap-3 w-full min-w-0">
                      {(freelancer||client)&&<button onClick={()=>navigate("/messages",{state:{selectedUser:freelancer?hire.clientUser:hire.professional?.user}})} className={secondaryClass}>Message {freelancer?"client":"freelancer"}</button>}
                      {canAccept(hire)&&<button disabled={busy} className={actionClass} onClick={()=>perform(hire,{status:"ONGOING"},"Contract accepted.")}>Accept {hire.kind==="PROPOSAL"?"proposal":"offer"}</button>}
                      {(freelancer||client)&&hire.status==="PENDING"&&<button disabled={busy} className={secondaryClass} onClick={()=>perform(hire,{status:"CANCELLED"},"Pending request cancelled.")}>{canAccept(hire)?"Decline":"Withdraw"}</button>}
                      {freelancer&&hire.status==="ONGOING"&&<><input aria-label="Work progress percent" className="input-premium w-24 rounded-xl" type="number" min="0" max="99" value={draft[hire.id]??hire.progress??0} onChange={e=>setDraft({...draft,[hire.id]:e.target.value})}/><button disabled={busy} className={secondaryClass} onClick={()=>perform(hire,{progress:Number(draft[hire.id]??hire.progress??0)},"Progress saved.")}>Save progress</button><button className={actionClass} disabled={busy||(hire.milestones||[]).some(m=>m.status!=="APPROVED")} onClick={()=>setDelivery({hire,notes:""})}>Deliver work</button></>}
                      {client&&hire.status==="SUBMITTED"&&<><button disabled={busy} className={secondaryClass} onClick={()=>perform(hire,{status:"ONGOING"},"Revision requested.")}>Request revision</button><button disabled={busy} className={actionClass} onClick={()=>perform(hire,{status:"COMPLETED"},"Delivery accepted; contract completed.")}>Accept delivery</button></>}
                      {client&&hire.status==="COMPLETED"&&!hire.review&&<button disabled={busy} className={actionClass} onClick={()=>setReview({id:hire.id,rating:5,comment:""})}>Leave review</button>}
                   </div>
                </div>
             </div>
             {(hire.status!=="PENDING"&&hire.status!=="CANCELLED")&&<section className="mt-6 border-t border-white/10 pt-6 space-y-4">
               <div className="flex flex-wrap items-center justify-between gap-2"><h4 className="text-xs font-black uppercase tracking-widest text-indigo-500">Milestones ({(hire.milestones||[]).length})</h4>{client&&hire.status==="ONGOING"&&<button type="button" className={secondaryClass} disabled={busy} onClick={()=>setMilestone({hire,mode:"create",title:"",notes:""})}>Add milestone</button>}</div>
               {!(hire.milestones||[]).length&&<p className="text-sm text-slate-500">No separate milestones yet. Agree the scope before starting work.</p>}
               {(hire.milestones||[]).map(m=><article key={m.id} className="p-5 bg-white/5 rounded-xl space-y-2"><div className="flex justify-between items-center gap-2"><strong>{m.title}</strong><span className="font-bold text-xs text-indigo-500">{m.status}</span></div><p className="text-sm whitespace-pre-wrap">{m.description}</p>{m.deliveryNotes&&<p className="text-sm whitespace-pre-wrap">Delivery: {m.deliveryNotes}</p>}{m.reviewNotes&&<p className="text-sm whitespace-pre-wrap">Review: {m.reviewNotes}</p>}
               {hire.status==="ONGOING"&&<div className="flex flex-wrap gap-2">{freelancer&&m.status==="PENDING"&&<button disabled={busy} className={actionClass} onClick={()=>setMilestone({hire,item:m,mode:"submit",notes:""})}>Submit milestone</button>}{client&&m.status==="SUBMITTED"&&<><button disabled={busy} className={actionClass} onClick={()=>setMilestone({hire,item:m,mode:"approve",notes:""})}>Approve milestone</button><button disabled={busy} className={secondaryClass} onClick={()=>setMilestone({hire,item:m,mode:"revision",notes:""})}>Request revision</button></>}</div>}</article>)}
             </section>}
             {hire.deliveryNotes&&<div className="mt-5 p-5 bg-white/5 rounded-xl"><p className="text-xs font-bold uppercase text-indigo-500">Delivery notes</p><p className="whitespace-pre-wrap break-words text-sm">{hire.deliveryNotes}</p></div>}
             {hire.review&&<div className="mt-5 p-5 bg-white/5 rounded-xl"><p className="text-xs font-bold uppercase text-emerald-500">Client review · {hire.review.rating}/5</p><p className="text-sm whitespace-pre-wrap">{hire.review.comment}</p></div>}
          </div>
        ))}
      </div>

    </div>
  );
}

export default MyHires;
