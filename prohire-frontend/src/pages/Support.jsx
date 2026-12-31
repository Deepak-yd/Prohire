import {useState,useEffect} from "react";
import {useAuth} from "../context/useAuth";
import {fetchSupportTickets,createSupportTicket,updateSupportTicket} from "../api";
import PageHeader from "../components/PageHeader";

export default function Support() {
  const {user}=useAuth();
  const [tickets,setTickets]=useState([]);
  const [form,setForm]=useState(null);
  const [reply,setReply]=useState(null);
  const [error,setError]=useState("");
  const [notice,setNotice]=useState("");
  const [busy,setBusy]=useState(false);
  const [faq,setFaq]=useState(null);
  const load=async()=>{try{setTickets(await fetchSupportTickets());}catch(err){setError(err.message)}};
  useEffect(()=>{load()},[]);
  const submit=async e=>{
    e.preventDefault();setBusy(true);setError("");setNotice("");
    try {await createSupportTicket(form);setForm(null);setNotice("Support request submitted.");await load();}
    catch(err){setError(err.message)}finally{setBusy(false)}
  };
  const respond=async e=>{
    e.preventDefault();setBusy(true);setError("");setNotice("");
    try {await updateSupportTicket(reply.id,{status:reply.status,response:reply.response});setReply(null);setNotice("Support ticket updated.");await load();}
    catch(err){setError(err.message)}finally{setBusy(false)}
  };
  const faqs=[{title:"How do I submit a proposal?",answer:"Open Find Work, select an open project, and send the client a price and cover letter. Track the decision in Contracts."},{title:"How do milestones work?",answer:"After acceptance, clients can create milestones. Freelancers submit each deliverable and clients approve or request revisions. Final delivery requires approval of all milestones."},{title:"Are payments processed here?",answer:"No. ProHire records agreed contract values only; it does not charge, hold or transfer money."}];

  return (
    <div className="space-y-16 animate-reveal pb-20">
      <PageHeader 
        title="Marketplace Support"
        subtitle="Ask about projects, contracts, your account or technical problems."
        badge="Help Center"
      />

      {error&&<p role="alert" className="text-pink-500">{error}</p>}{notice&&<p role="status" className="text-emerald-500">{notice}</p>}
      {form&&<form onSubmit={submit} className="glass-panel p-10 rounded-[3rem] space-y-6"><h3 className="font-black text-2xl">New support request</h3><input aria-label="Ticket subject" value={form.subject} required maxLength={150} onChange={e=>setForm({...form,subject:e.target.value})} placeholder="Subject" className="input-premium w-full px-6 py-4 rounded-xl"/><textarea aria-label="Ticket message" value={form.message} required maxLength={4000} onChange={e=>setForm({...form,message:e.target.value})} placeholder="Explain the problem" className="input-premium w-full p-6 rounded-xl"/><button disabled={busy} className="btn-glow px-8 py-4 rounded-xl">Submit ticket</button><button type="button" onClick={()=>setForm(null)} className="px-8 py-4">Cancel</button></form>}
      {reply&&<form onSubmit={respond} className="glass-panel p-10 rounded-[3rem] space-y-6"><h3 className="font-black text-2xl">Respond to ticket</h3><select aria-label="Ticket status" value={reply.status} onChange={e=>setReply({...reply,status:e.target.value})} className="input-premium w-full"><option value="IN_PROGRESS">In progress</option><option value="RESOLVED">Resolved</option></select><textarea aria-label="Support response" value={reply.response} required maxLength={4000} onChange={e=>setReply({...reply,response:e.target.value})} className="input-premium w-full p-5 rounded-xl"/><button disabled={busy} className="btn-glow px-8 py-4">Save response</button><button type="button" onClick={()=>setReply(null)} className="px-8 py-4">Cancel</button></form>}
      <div className="grid lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-8">
           <div className="glass-panel p-12 bg-white/5 border-white/5 rounded-[3rem] shadow-2xl space-y-10">
              <h3 className="text-2xl font-black italic uppercase italic leading-none border-l-2 border-indigo-600 pl-6">Support Tickets</h3>
              <div className="space-y-4">
                 {!tickets.length&&<p className="text-sm text-slate-500">No tickets yet.</p>}{tickets.map(t => (
                   <div key={t.id} className="p-6 bg-white/3 border border-white/5 rounded-2xl flex flex-wrap items-start justify-between group hover:bg-white/10 transition-all">
                      <div className="flex items-center gap-6">
                         <div className="text-[10px] font-black text-indigo-500 font-mono tracking-tighter italic"> {t.id} </div>
                         <div className="space-y-1">
                            <p className="text-[14px] font-black italic uppercase leading-none">{t.subject}</p>
                            <p className="text-sm whitespace-pre-wrap mt-2">{t.message}</p>{t.response&&<p className="text-xs text-emerald-500 mt-2">Support: {t.response}</p>}{user?.role==="ADMIN"&&<p className="text-xs">{t.userName}</p>}
                         </div>
                      </div>
                      <div className="text-right">
                         <span className={`px-4 py-1.5 rounded-full text-[8.5px] font-black uppercase tracking-[0.2em] italic border ${t.status === 'RESOLVED' ? 'border-emerald-500/20 text-emerald-500 bg-emerald-500/10' : 'border-indigo-500/20 text-indigo-500 bg-indigo-500/10'}`}>{t.status}</span>{user?.role==="ADMIN"&&t.status!=="RESOLVED"&&<button onClick={()=>setReply({id:t.id,status:"IN_PROGRESS",response:t.response||""})} className="block text-indigo-500 text-xs font-bold mt-2">Respond</button>}
                      </div>
                   </div>
                 ))}
              </div>
              {user?.role!=="ADMIN"&&<button onClick={()=>setForm({subject:"",message:""})} className="w-full py-6 bg-indigo-600 text-white rounded-[1.5rem] font-black italic text-[9px] uppercase tracking-[0.4em] shadow-2xl hover:scale-105 active:scale-95 transition-all">
                 Create support ticket
              </button>}
           </div>
        </div>

        <div className="space-y-8">
            <div className="glass-panel p-10 bg-white/5 border-white/5 rounded-[3rem] shadow-2xl space-y-8">
               <h4 className="text-[10px] font-black text-slate-500 uppercase tracking-[0.8em] italic opacity-40">Knowledge Base</h4>
               <div className="space-y-6">
                  {faqs.map(item => (
                    <div key={item.title} className="group">
                       <p className="text-sm font-black italic uppercase group-hover:text-indigo-500 transition-all"><button onClick={()=>setFaq(faq===item.title?null:item.title)} className="text-left">{item.title}</button></p>
                       <p className="text-[8px] text-slate-600 font-bold uppercase tracking-widest mt-1">{faq===item.title?item.answer:"Read answer"}</p>
                    </div>
                  ))}
               </div>
            </div>
            <div className="glass-panel p-10 bg-white/5 border-white/5 rounded-[3rem] shadow-2xl text-center space-y-6">
                <div className="text-3xl">🤖</div>
                <h4 className="text-xl font-black italic uppercase">Account & Contract Help</h4>
                <p className="text-[10px] text-slate-500 font-bold italic leading-relaxed">Create a support ticket for a request that needs a human administrator.</p>
                <button onClick={()=>user?.role==="ADMIN"?setFaq(faqs[0].title):setForm({subject:"",message:""})} className="w-full py-4 border border-white/10 text-slate-400 hover:text-white hover:bg-white/5 rounded-2xl text-[9px] font-black uppercase tracking-[0.4em] italic transition-all">Get help</button>
            </div>
        </div>
      </div>
    </div>
  );
}
