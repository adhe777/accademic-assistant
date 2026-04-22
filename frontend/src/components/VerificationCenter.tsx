import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { Check, X, FileImage, User, UserCheck, ShieldCheck, GraduationCap, ArrowRight, UserPlus } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const VerificationCenter = () => {
    const { token } = useAuth();
    const [requests, setRequests] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    const fetchRequests = async () => {
        try {
            const res = await axios.get('http://localhost:5050/auth/profile/pending-requests', {
                headers: { Authorization: `Bearer ${token}` }
            });
            setRequests(res.data);
        } catch (err) {
            console.error('Error fetching verification requests:', err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (token) fetchRequests();
    }, [token]);

    const handleAction = async (userId: string, action: 'approve' | 'reject') => {
        try {
            if (action === 'approve') {
                await axios.put(`http://localhost:5050/auth/profile/approve-request/${userId}`, {}, {
                    headers: { Authorization: `Bearer ${token}` }
                });
            } else {
                await axios.delete(`http://localhost:5050/auth/profile/reject-request/${userId}`, {
                    headers: { Authorization: `Bearer ${token}` }
                });
            }
            setRequests(prev => prev.filter(r => r._id !== userId));
        } catch (err) {
            console.error(`Error ${action}ing verification request:`, err);
            alert(`Failed to ${action} request`);
        }
    };

    if (loading) return <div className="text-center py-10 text-slate-500 animate-pulse font-black uppercase text-[10px] tracking-widest">Accessing Verification Vault...</div>;

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between mb-6">
                <h3 className="text-xl font-black italic uppercase tracking-tight flex items-center gap-3">
                    <UserCheck className="text-violet-400" /> Identity <span className="gradient-text">Verification Center</span>
                </h3>
                <div className="px-4 py-1.5 rounded-full bg-violet-500/10 border border-violet-500/20 text-[10px] font-black text-violet-400 uppercase tracking-widest">
                    {requests.length} Pending Verifications
                </div>
            </div>

            <div className="grid grid-cols-1 gap-6">
                <AnimatePresence mode='popLayout'>
                    {requests.map((req) => (
                        <motion.div 
                            key={req._id}
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, x: -20 }}
                            className="group relative overflow-hidden bg-white/5 border border-white/10 rounded-[2rem] p-8 hover:border-violet-500/30 transition-all shadow-2xl"
                        >
                            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                                {/* User Info (Left) */}
                                <div className="lg:col-span-3 flex items-center gap-4">
                                    <div className="w-14 h-14 rounded-2xl bg-violet-500/10 flex items-center justify-center text-violet-400 font-bold border border-violet-500/20">
                                        {req.role === 'Student' ? <GraduationCap size={28} /> : <ShieldCheck size={28} />}
                                    </div>
                                    <div className="min-w-0">
                                        <p className="text-sm font-black text-white uppercase italic truncate">{req.full_name}</p>
                                        <p className="text-[10px] text-slate-500 mb-2 truncate">{req.email}</p>
                                        <span className="px-3 py-1 rounded-lg bg-white/5 text-[8px] font-black uppercase text-slate-400 border border-white/5">
                                            {req.role} • {req.department}
                                        </span>
                                    </div>
                                </div>

                                {/* Comparison Logic (Middle) */}
                                <div className="lg:col-span-6 flex flex-col gap-6">
                                    {/* Name Change Request */}
                                    {req.pending_full_name && (
                                        <div className="p-4 rounded-2xl bg-violet-600/5 border border-violet-500/20 flex items-center justify-center gap-6">
                                            <div className="text-center">
                                                <p className="text-[7px] font-black uppercase text-slate-500 mb-1">Old Name</p>
                                                <p className="text-xs font-bold text-slate-400 line-through">{req.full_name}</p>
                                            </div>
                                            <ArrowRight className="text-violet-500" size={16} />
                                            <div className="text-center">
                                                <p className="text-[7px] font-black uppercase text-violet-400 mb-1">Requested Name</p>
                                                <p className="text-sm font-black text-white italic uppercase tracking-tight">{req.pending_full_name}</p>
                                            </div>
                                        </div>
                                    )}

                                    {/* ID Card Request */}
                                    {req.pending_id_card && (
                                        <div className="flex items-center justify-center gap-6">
                                            <div className="text-center group/img">
                                                <p className="text-[7px] font-black uppercase text-slate-500 mb-2">Current Card</p>
                                                <div className="w-32 h-20 rounded-xl border border-white/5 overflow-hidden filter grayscale opacity-40 bg-black/40 flex items-center justify-center transition-all duration-500 hover:grayscale-0 hover:opacity-100">
                                                    {req.id_card ? (
                                                        <img src={`http://localhost:5050/${req.id_card.replace(/\\/g, '/')}`} className="w-full h-full object-cover" alt="Old ID" />
                                                    ) : (
                                                        <User size={20} className="text-slate-600" />
                                                    )}
                                                </div>
                                            </div>
                                            
                                            <div className="pt-6">
                                                <div className="w-8 h-[1px] bg-white/10" />
                                            </div>

                                            <div className="text-center">
                                                <p className="text-[7px] font-black uppercase text-violet-400 mb-2">New Card Scan</p>
                                                <div 
                                                    className="w-32 h-20 rounded-xl border-2 border-violet-500/30 overflow-hidden shadow-2xl shadow-violet-500/10 cursor-zoom-in active:scale-150 transition-transform z-10"
                                                    onClick={() => window.open(`http://localhost:5050/${req.pending_id_card.replace(/\\/g, '/')}`, '_blank')}
                                                >
                                                    <img src={`http://localhost:5050/${req.pending_id_card.replace(/\\/g, '/')}`} className="w-full h-full object-cover" alt="New ID" />
                                                </div>
                                            </div>
                                        </div>
                                    )}
                                </div>

                                {/* Actions (Right) */}
                                <div className="lg:col-span-3 flex items-center justify-end gap-3">
                                    <button 
                                        onClick={() => handleAction(req._id, 'reject')}
                                        className="p-4 rounded-2xl bg-rose-500/10 text-rose-500 hover:bg-rose-500 hover:text-white transition-all shadow-xl shadow-rose-500/5 group/btn"
                                        title="Reject All Changes"
                                    >
                                        <X size={20} />
                                    </button>
                                    <button 
                                        onClick={() => handleAction(req._id, 'approve')}
                                        className="flex-1 flex items-center justify-center gap-3 px-6 py-4 rounded-2xl bg-emerald-500 text-emerald-950 font-black uppercase text-[10px] tracking-widest hover:bg-emerald-400 hover:scale-105 active:scale-95 transition-all shadow-xl shadow-emerald-500/20"
                                    >
                                        <Check size={18} /> Verify & Update
                                    </button>
                                </div>
                            </div>
                        </motion.div>
                    ))}

                    {requests.length === 0 && (
                        <div className="py-24 text-center border-4 border-dashed border-white/5 rounded-[3rem] bg-white/[0.02]">
                            <UserPlus size={56} className="mx-auto text-slate-800 mb-4" />
                            <h4 className="text-xl font-bold text-slate-600 italic">Clear Records Found</h4>
                            <p className="text-[10px] text-slate-700 font-black uppercase tracking-[0.2em] mt-2">No pending identity verification requests in the vault.</p>
                        </div>
                    )}
                </AnimatePresence>
            </div>
        </div>
    );
};

export default VerificationCenter;
