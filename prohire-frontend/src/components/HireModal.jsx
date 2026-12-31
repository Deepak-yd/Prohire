import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import { createHire, fetchServices, fetchProfessionalReviews } from "../api";
import { useAuth } from "../context/useAuth";

function HireModal({ professional, isOpen, onClose }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const modal = useRef(null);
  const [services, setServices] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [selectedServiceId, setSelectedServiceId] = useState("");
  const [notes, setNotes] = useState("");
  const [customTitle, setCustomTitle] = useState("");
  const [customPrice, setCustomPrice] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [reviewError, setReviewError] = useState(false);
  const client = user?.role === "USER";

  useEffect(() => {
    if (!isOpen || !professional?.id) return;
    let active = true;
    setLoading(true);
    setError("");
    setReviewError(false);
    setNotes("");
    setCustomTitle("");
    setCustomPrice("");
    setServices([]);
    setReviews([]);
    setSelectedServiceId("");
    Promise.allSettled([fetchServices(professional.id), fetchProfessionalReviews(professional.id)])
      .then(([servicesResult, reviewsResult]) => {
        if (!active) return;
        if (servicesResult.status === "fulfilled") {
          setServices(servicesResult.value || []);
          setSelectedServiceId(servicesResult.value?.[0]?.id || "custom");
        } else setError("Service packages could not be loaded. Try closing and reopening the profile.");
        if (reviewsResult.status === "fulfilled") setReviews(reviewsResult.value || []);
        else setReviewError(true);
        setLoading(false);
      });
    return () => { active = false; };
  }, [isOpen, professional?.id]);

  useEffect(() => {
    if (isOpen && modal.current && !modal.current.open) modal.current.showModal();
    else if (!isOpen && modal.current?.open) modal.current.close();
  }, [isOpen]);

  const selected = useMemo(() => services.find(s => String(s.id) === String(selectedServiceId)) || null, [services, selectedServiceId]);

  const custom = selectedServiceId === "custom";
  const validCustom = custom && customTitle.trim() && Number(customPrice) > 0 && Number.isFinite(Number(customPrice));
  const handleConfirm = async (e) => {
    e.preventDefault();
    if (!client || (!selected && !validCustom) || busy) return;
    setError("");
    setBusy(true);
    try {
      await createHire({ professionalId: Number(professional.id), ...(custom ? {serviceTitle: customTitle.trim(), amountValue: Number(customPrice)} : { serviceId: Number(selected.id) }), notes: notes.trim() });
      onClose();
      navigate("/hires");
    } catch (err) {
      setError(err.message || "Could not send contract request. Please try again.");
    } finally { setBusy(false); }
  };

  return createPortal(
    <dialog ref={modal} aria-labelledby="freelancer-details-title" onCancel={e => {e.preventDefault(); if (!busy) onClose();}} style={{background: "var(--bg-page)", color: "var(--text-primary)", borderColor: "var(--border-panel)"}} className="w-[min(92vw,42rem)] max-h-[90vh] overflow-y-auto premium-glass border-white/10 rounded-[3rem] shadow-2xl p-0 backdrop:bg-black/80">
      <form onSubmit={handleConfirm} className="p-8 space-y-8">
        <div className="flex justify-between items-start gap-6 border-b border-white/5 pb-6">
          <div className="space-y-2">
            <p className="text-[9px] font-black text-indigo-400 uppercase tracking-[0.4em] italic">Freelancer profile</p>
            <h2 id="freelancer-details-title" className="text-3xl font-black italic tracking-tighter uppercase">{professional.name}</h2>
            <p className="text-[var(--text-secondary)] font-bold text-sm italic">{professional.title} · {professional.category}</p>
          </div>
          <button type="button" onClick={onClose} disabled={busy} autoFocus aria-label="Close profile" className="px-4 py-2 glass-panel rounded-xl text-[var(--text-primary)]">×</button>
        </div>
        <p className="text-sm font-bold leading-relaxed text-[var(--text-primary)] whitespace-pre-wrap break-words">{professional.bio || "No bio added yet."}</p>
        {professional.portfolio && /^https?:\/\//i.test(professional.portfolio) && <a href={professional.portfolio} target="_blank" rel="noopener noreferrer" className="text-indigo-400 underline text-sm">View portfolio</a>}
        <div className="flex flex-wrap gap-2">{(professional.skills || []).map(skill => <span key={skill} className="px-3.5 py-1.5 bg-white/5 border border-white/10 rounded-xl text-[9px] font-bold text-[var(--text-primary)]">{skill}</span>)}</div>

        <section className="space-y-4">
          <h3 className="font-black uppercase italic text-indigo-400 tracking-widest">Service packages</h3>
          {loading ? <p className="text-sm text-[var(--text-secondary)]">Loading service packages…</p> : !services.length ? <p className="text-sm text-[var(--text-secondary)]">This freelancer has not listed service packages.</p> :
            services.map(service => (
              <label key={service.id} className={`block rounded-2xl p-5 border space-y-2 ${String(service.id) === String(selectedServiceId) ? "bg-indigo-600/15 border-indigo-500/50" : "bg-white/5 border-white/5"}`}>
                <div className="flex justify-between items-center gap-4">
                  <div className="flex gap-3 items-center">
                    {client && <input type="radio" name="service" value={service.id} checked={String(selectedServiceId) === String(service.id)} onChange={() => setSelectedServiceId(String(service.id))} />}
                    <span className="font-black italic">{service.title}</span>
                  </div>
                  <span className="text-emerald-400 font-black">{service.priceLabel}</span>
                </div>
                <p className="text-sm text-[var(--text-primary)] whitespace-pre-wrap break-words">{service.description}</p>
                {service.duration && <p className="text-xs text-indigo-500 font-bold">Delivery: {service.duration}</p>}
              </label>
            ))}
          {client && !loading && <label className={`block rounded-2xl p-5 border space-y-2 ${custom ? "bg-indigo-600/15 border-indigo-500/50" : "bg-white/5 border-white/5"}`}>
            <div className="flex gap-3 items-center"><input type="radio" name="service" value="custom" checked={custom} onChange={()=>setSelectedServiceId("custom")} /> <span className="font-black italic">Custom project offer</span></div>
            <p className="text-sm text-[var(--text-secondary)]">Request work beyond the listed packages with your own scope and budget.</p>
          </label>}
          {client && custom && <div className="grid sm:grid-cols-2 gap-3">
            <label className="text-xs font-bold text-[var(--text-primary)]">Project title<input required maxLength={160} value={customTitle} onChange={e=>setCustomTitle(e.target.value)} placeholder="e.g. Redesign website" className="form-input block w-full p-3 rounded-xl text-sm" /></label>
            <label className="text-xs font-bold text-[var(--text-primary)]">Proposed budget ($)<input required type="number" min="1" step="0.01" value={customPrice} onChange={e=>setCustomPrice(e.target.value)} placeholder="500" className="form-input block w-full p-3 rounded-xl text-sm" /></label>
          </div>}
          {client && (selected || custom) && <div className="space-y-3">
            <label htmlFor="project-note" className="block text-[10px] uppercase tracking-widest font-black text-[var(--text-primary)]">Project requirements</label>
            <textarea id="project-note" maxLength={2000} value={notes} onChange={e => setNotes(e.target.value)} placeholder="Describe the work you need, deliverables and timeline" className="form-input w-full min-h-28 p-4 rounded-xl bg-white/5 border-white/10 text-sm outline-none" />
            <p className="text-xs text-[var(--text-secondary)]">{custom ? "Proposed budget" : `Fixed package price: ${selected.priceLabel}.`} This sends a request for the freelancer to accept; it does not charge money.</p>
          </div>}
        </section>
        <section className="space-y-4">
          <h3 className="font-black uppercase italic text-indigo-400 tracking-widest">Completed-work reviews</h3>
          {loading ? <p className="text-sm text-[var(--text-secondary)]">Loading reviews…</p> : reviewError ? <p className="text-sm text-[var(--text-secondary)]">Reviews could not be loaded.</p> : reviews.length === 0 ? <p className="text-sm text-[var(--text-secondary)]">No completed-work reviews yet.</p> : reviews.map(review => (
            <article key={review.id || review.hireId} className="rounded-2xl bg-white/5 border border-white/5 p-4 space-y-2">
              <div className="flex justify-between gap-3"><span className="font-bold text-sm">{review.reviewerName || review.clientName || review.client?.fullName || "Client"}</span><span className="text-amber-400 font-black">{review.rating}/5 ★</span></div>
              <p className="text-sm whitespace-pre-wrap break-words text-[var(--text-primary)]">{review.comment || review.content || ""}</p>
            </article>
          ))}
        </section>
        {error && <div role="alert" className="rounded-xl border border-pink-500/40 bg-pink-500/10 p-4 text-pink-300 text-sm">{error}</div>}
        <div className="flex gap-4 border-t border-white/5 pt-5">
          <button type="button" onClick={onClose} disabled={busy} className="glass-panel flex-1 px-6 py-4 text-xs font-black uppercase italic rounded-xl">Close</button>
          {client && <button type="submit" disabled={(!selected && !validCustom) || busy || loading} className="btn-glow disabled:opacity-40 flex-1 px-6 py-4 text-xs font-black uppercase italic rounded-xl">{busy ? "Sending…" : "Request Service"}</button>}
          {!user && <button type="button" onClick={() => navigate("/login")} className="btn-glow flex-1 px-6 py-4 text-xs font-black uppercase italic rounded-xl">Sign in to hire</button>}
        </div>
      </form>
    </dialog>,
    document.body
  );
}

export default HireModal;
