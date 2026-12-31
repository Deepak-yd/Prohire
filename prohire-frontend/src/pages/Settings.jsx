import { useTheme } from "../context/ThemeContext";
import {useAuth} from "../context/useAuth";
import {useNavigate} from "react-router-dom";
import PageHeader from "../components/PageHeader";

export default function Settings() {
  const { theme, toggleTheme } = useTheme();
  const {user,logout}=useAuth(); const navigate=useNavigate();

  return (
    <div className="space-y-16 animate-reveal pb-20 max-w-4xl mx-auto">
      <PageHeader 
        title="Account Settings"
        subtitle="Manage your account and workspace appearance."
        badge="Preferences"
      />

      <div className="space-y-8">
        <div className="glass-panel p-10 bg-white/5 border-white/5 rounded-[2.5rem] shadow-2xl space-y-10 group hover:border-indigo-500/30 transition-all">
           <div className="flex items-center justify-between">
              <div className="space-y-2">
                 <h3 className="text-xl font-black italic uppercase leading-none">Interface Mode</h3>
                 <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest italic">Choose light or dark theme.</p>
              </div>
              <button 
                onClick={toggleTheme}
                className="w-16 h-8 bg-white/5 border border-white/10 rounded-full relative group/toggle transition-all overflow-hidden"
              >
                <div className={`absolute top-1 bottom-1 w-6 bg-indigo-600 rounded-full transition-all flex items-center justify-center text-[10px] ${theme === 'dark' ? 'left-9' : 'left-1'}`}>
                   {theme === 'dark' ? '🌙' : '☀️'}
                </div>
              </button>
           </div>
           
           <div className="h-[1px] bg-white/5 mx-[-2.5rem]"></div>

           <div className="flex items-center justify-between">
              <div className="space-y-2">
                 <h3 className="text-xl font-black italic uppercase leading-none">Profile & Services</h3>
                 <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest italic">Edit your profile and, for freelancers, service packages.</p>
              </div>
              <button onClick={()=>navigate("/profile")} className="px-5 py-3 bg-indigo-600 rounded-xl text-white text-xs font-bold">Open profile</button>
           </div>

           <div className="h-[1px] bg-white/5 mx-[-2.5rem]"></div>

           <div className="flex items-center justify-between">
              <div className="space-y-2">
                 <h3 className="text-xl font-black italic uppercase leading-none">Marketplace visibility</h3>
                 <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest italic">{user?.role==="PROFESSIONAL"?"Your active freelancer profile and listed services are visible in discovery.":"Client contact details are not listed in public discovery."}</p>
              </div>
              <span className="text-xs font-bold">{user?.role==="PROFESSIONAL"?"Listed":"Private account"}</span>
           </div>
        </div>

        <div className="glass-panel p-10 bg-white/5 border-white/5 rounded-[2.5rem] shadow-2xl space-y-8">
           <h3 className="text-[10px] font-black text-pink-500 uppercase tracking-[0.8em] italic opacity-40">Session</h3>
           <div className="flex items-center justify-between">
               <div className="space-y-1">
                  <p className="text-sm font-black italic uppercase">Sign out</p>
                  <p className="text-[9px] text-slate-600 font-black italic tracking-widest leading-none">End this session on your current device.</p>
               </div>
               <button onClick={()=>{logout();navigate("/");}} className="px-6 py-3 border border-pink-500/20 text-pink-600 rounded-xl text-[8px] font-black uppercase tracking-widest italic hover:bg-pink-600/10 transition-all">Sign out</button>
           </div>
        </div>
      </div>
    </div>
  );
}
