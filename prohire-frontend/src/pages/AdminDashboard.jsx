import {useNavigate} from "react-router-dom";
import { useState, useEffect } from "react";
import { fetchDashboardMetrics } from "../api";
import PageHeader from "../components/PageHeader";

export default function AdminDashboard({ user }) {
  const navigate=useNavigate();
  const [error,setError]=useState("");
  const [metrics, setMetrics] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const m = await fetchDashboardMetrics();
        setMetrics(m);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  if (loading) return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center space-y-8 animate-reveal">
      <div className="w-12 h-12 border-[3px] border-white/5 border-t-pink-600 rounded-full animate-spin"></div>
      <p className="text-[10px] font-black text-pink-500 uppercase tracking-[0.5em] animate-pulse italic">Scanning Enterprise Grid...</p>
    </div>
  );

  return (
    <div className="space-y-24 animate-reveal pb-20">
      <PageHeader 
        title="Marketplace Administration"
        subtitle="Monitor actual marketplace activity and administer accounts, categories and contracts."
        badge="Admin Dashboard"
      />

      {error&&<p role="alert" className="text-pink-500">{error}</p>}
      <div className="grid lg:grid-cols-4 gap-8">
        {[
          { label: "Completed Contract Value", value: `$${metrics?.totalRevenue || 0}`, icon: "💰", color: "text-emerald-500", bg: "bg-emerald-500/10" },
          { label: "Freelancers", value: metrics?.totalProfessionals || 0, icon: "🎖️", color: "text-teal-500", bg: "bg-teal-500/10" },
          { label: "Service Packages", value: metrics?.totalServices || 0, icon: "🚀", color: "text-indigo-500", bg: "bg-indigo-500/10" },
          { label: "Active Contracts", value: metrics?.activeContracts||0, icon: "💎", color: "text-pink-500", bg: "bg-pink-500/10" }
        ].map((stat, i) => (
          <div key={i} className="tactile-node p-10 bg-white/5 border-white/5 shadow-2xl rounded-[3rem] group hover:border-pink-500/40 transition-all">
            <div className={`w-12 h-12 ${stat.bg} ${stat.color} rounded-xl flex items-center justify-center text-xl mb-8 italic`}>
              {stat.icon}
            </div>
            <div>
              <p className="text-[9px] font-black text-slate-500 uppercase tracking-[0.5em] mb-2 italic opacity-40">{stat.label}</p>
              <h3 className={`text-4xl font-black ${stat.color} tracking-tight leading-none italic uppercase`}>{stat.value}</h3>
            </div>
          </div>
        ))}
      </div>

      <div className="grid lg:grid-cols-2 gap-10">
         <div className="glass-panel p-12 bg-white/5 border-white/5 rounded-[3.5rem] shadow-2xl space-y-10">
            <h3 className="text-[10px] font-black text-slate-500 uppercase tracking-[0.8em] italic opacity-40 border-l-2 border-pink-500 pl-6">Contract Activity</h3>
            <div className="h-64 flex items-end gap-4">
               {[{label:"Projects",count:metrics?.totalJobs||0},{label:"Pending",count:metrics?.pendingProposals||0},{label:"Active",count:metrics?.activeContracts||0},{label:"Complete",count:metrics?.completedContracts||0}].map(row=>(
                 <div key={row.label} className="flex-1 bg-gradient-to-t from-pink-600 to-indigo-600 rounded-t-xl group relative" style={{height:`${100*row.count/Math.max(1,metrics?.totalJobs||0,metrics?.pendingProposals||0,metrics?.activeContracts||0,metrics?.completedContracts||0)}%`}}>
                   <span className="absolute -top-7 left-1/2 -translate-x-1/2 text-xs font-bold">{row.count}</span>
                 </div>
               ))}
            </div>
            <div className="flex justify-between text-[8px] font-black uppercase text-slate-600 tracking-widest italic pt-6 border-t border-white/5">
                <span>Projects</span><span>Pending</span><span>{metrics?.activeContracts||0}</span><span>Completed</span>
            </div>
         </div>

         <div className="glass-panel p-12 bg-white/5 border-white/5 rounded-[3.5rem] shadow-2xl flex flex-col justify-center space-y-10">
            <div className="space-y-4">
                <h4 className="text-3xl font-black italic uppercase italic leading-none">Marketplace Overview</h4>
                <p className="text-sm text-slate-500 font-black italic leading-relaxed opacity-60">The figures below reflect saved marketplace records, not payments or system uptime.</p>
            </div>
            <div className="space-y-6">
                <div className="space-y-2">
                    <div className="flex justify-between text-[9px] font-black uppercase italic tracking-widest leading-none">
                        <span>Active contracts</span>
                        <span className="text-emerald-500">Active</span>
                    </div>
                    <div className="h-1.5 w-full bg-white/5 rounded-full overflow-hidden">
                        <div style={{width:`${100*(metrics?.activeContracts||0)/Math.max(1,(metrics?.activeContracts||0)+(metrics?.completedContracts||0))}%`}} className="h-full bg-emerald-500 shadow-[0_0_15px_rgba(16,185,129,0.5)]"></div>
                    </div>
                </div>
                <div className="space-y-2">
                    <div className="flex justify-between text-[9px] font-black uppercase italic tracking-widest leading-none">
                        <span>Completed contracts</span>
                        <span className="text-emerald-500">{metrics?.completedContracts||0}</span>
                    </div>
                    <div className="h-1.5 w-full bg-white/5 rounded-full overflow-hidden">
                        <div style={{width:`${100*(metrics?.completedContracts||0)/Math.max(1,(metrics?.activeContracts||0)+(metrics?.completedContracts||0))}%`}} className="h-full bg-emerald-500 shadow-[0_0_15px_rgba(16,185,129,0.5)]"></div>
                    </div>
                </div>
            </div>
            <button onClick={()=>navigate("/admin")} className="py-6 bg-pink-600 text-white rounded-[1.5rem] font-black italic text-[9px] uppercase tracking-[0.4em] shadow-2xl hover:scale-105 active:scale-95 transition-all">
                Open Admin Panel
            </button>
         </div>
      </div>
    </div>
  );
}
