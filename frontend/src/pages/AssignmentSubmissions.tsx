import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api/axios';
import DashboardLayout from '../components/DashboardLayout';
import { motion, AnimatePresence } from 'framer-motion';
import { useNotification } from '../context/NotificationContext';
import { 
    ClipboardList, 
    ArrowLeft, 
    Loader2, 
    FileText, 
    Download, 
    CheckCircle2, 
    XCircle, 
    Clock, 
    Award, 
    Search,
    MessageSquare
} from 'lucide-react';

interface Submission {
    _id: string;
    student_name: string;
    student_email: string;
    response_text: string;
    file_name?: string;
    status: 'Submitted' | 'In Review' | 'Approved' | 'Disapproved';
    marks?: number;
    teacher_comments?: string;
    createdAt: string;
}

interface Assignment {
    _id: string;
    title: string;
    course: string;
    semester: string;
}

const AssignmentSubmissions = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const { showNotification } = useNotification();
    
    const [assignment, setAssignment] = useState<Assignment | null>(null);
    const [submissions, setSubmissions] = useState<Submission[]>([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [evaluating, setEvaluating] = useState<string | null>(null);
    const [evalForm, setEvalForm] = useState({ status: '', marks: '', comments: '' });
    const [evalLoading, setEvalLoading] = useState(false);

    useEffect(() => {
        if (id) fetchDetails();
    }, [id]);

    const fetchDetails = async () => {
        setLoading(true);
        try {
            const [aRes, sRes] = await Promise.all([
                api.get(`/api/assignments/${id}`),
                api.get(`/api/assignments/${id}/submissions`)
            ]);
            setAssignment(aRes.data);
            setSubmissions(sRes.data);
        } catch (err: any) {
            showNotification(err.response?.data?.detail || 'Failed to load details', 'error');
            navigate('/assignments');
        } finally {
            setLoading(false);
        }
    };

    const handleDownload = (subId: string) => {
        window.open(`http://localhost:5050/api/assignments/submissions/${subId}/download?token=${sessionStorage.getItem('token')}`, '_blank');
    };

    const handleEvaluate = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!evaluating) return;
        setEvalLoading(true);
        try {
            await api.put(`/api/assignments/submissions/${evaluating}/evaluate`, {
                status: evalForm.status,
                marks: Number(evalForm.marks),
                teacher_comments: evalForm.comments
            });
            showNotification('Evaluation saved!', 'success');
            setEvaluating(null);
            fetchDetails();
        } catch (err: any) {
            showNotification(err.response?.data?.detail || 'Evaluation failed', 'error');
        } finally {
            setEvalLoading(false);
        }
    };

    const filteredSubmissions = submissions.filter(s => 
        s.student_name.toLowerCase().includes(search.toLowerCase()) || 
        s.student_email.toLowerCase().includes(search.toLowerCase())
    );

    const getStatusStyle = (status: string) => {
        switch(status) {
            case 'Approved': return { bg: 'rgba(16,185,129,0.1)', color: '#10b981', icon: CheckCircle2 };
            case 'Disapproved': return { bg: 'rgba(239,68,68,0.1)', color: '#ef4444', icon: XCircle };
            case 'In Review': return { bg: 'rgba(124,58,237,0.1)', color: '#a855f7', icon: Search };
            default: return { bg: 'rgba(56,189,248,0.1)', color: '#38bdf8', icon: Clock };
        }
    };

    const markAsReviewing = async (subId: string) => {
        try {
            await api.put(`/api/assignments/submissions/${subId}/review`);
            // Update local state to reflect In Review if it was Submitted
            setSubmissions(prev => prev.map(s => 
                s._id === subId && s.status === 'Submitted' ? { ...s, status: 'In Review' } : s
            ));
        } catch (err) { console.error("Failed to mark as reviewing", err); }
    };

    if (loading) {
        return (
            <DashboardLayout>
                <div className="flex items-center justify-center h-[60vh]">
                    <Loader2 size={32} className="animate-spin text-teal-500" />
                </div>
            </DashboardLayout>
        );
    }

    return (
        <DashboardLayout>
            <div className="space-y-8 pb-20">
                {/* Top Nav */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="flex items-center gap-4">
                        <button onClick={() => navigate('/assignments')} 
                            className="p-3 rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 transition-all text-slate-400 hover:text-white">
                            <ArrowLeft size={18} />
                        </button>
                        <div>
                            <h1 className="text-2xl font-black text-white italic uppercase tracking-tight">
                                Submission <span className="gradient-text">Management</span>
                            </h1>
                            <p className="text-[10px] font-black uppercase tracking-[0.2em] mt-1 text-slate-500">
                                {assignment?.title} · {assignment?.course} {assignment?.semester}
                            </p>
                        </div>
                    </div>

                    <div className="relative">
                        <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" size={16} />
                        <input 
                            type="text" 
                            placeholder="Search Student..." 
                            value={search}
                            onChange={e => setSearch(e.target.value)}
                            className="pl-11 pr-6 py-3 rounded-2xl bg-white/5 border border-white/10 outline-none focus:border-teal-500/50 text-sm w-full md:w-64 transition-all"
                        />
                    </div>
                </div>

                {/* Submissions List */}
                <div className="grid grid-cols-1 gap-4">
                    {filteredSubmissions.length === 0 ? (
                        <div className="text-center py-20 bg-white/5 rounded-3xl border border-dashed border-white/10">
                            <ClipboardList size={40} className="mx-auto mb-4 text-slate-700" />
                            <p className="font-bold text-slate-500">No submissions found</p>
                        </div>
                    ) : (
                        filteredSubmissions.map(s => {
                            const status = getStatusStyle(s.status);
                            return (
                                <motion.div key={s._id} layout
                                    className="p-6 rounded-[2rem] bg-white/5 border border-white/10 hover:border-white/20 transition-all group relative overflow-hidden">
                                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                                        <div className="flex items-center gap-5">
                                            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-teal-500/10 to-emerald-500/10 flex items-center justify-center text-teal-400 font-black text-xl border border-teal-500/20 shadow-xl shadow-teal-500/5">
                                                {s.student_name.charAt(0).toUpperCase()}
                                            </div>
                                            <div>
                                                <h3 className="font-black text-lg text-white leading-none mb-1.5">{s.student_name}</h3>
                                                <div className="flex items-center gap-3">
                                                    <span className="text-[10px] font-bold text-slate-500">{s.student_email}</span>
                                                    <div className="w-1 h-1 rounded-full bg-slate-700" />
                                                    <span className="text-[10px] font-bold text-slate-500">{new Date(s.createdAt).toLocaleString()}</span>
                                                </div>
                                            </div>
                                        </div>

                                        <div className="flex flex-wrap items-center gap-4">
                                            <div className="px-4 py-2 rounded-xl flex items-center gap-2" style={{ background: status.bg, color: status.color, border: `1px solid ${status.color}30` }}>
                                                <status.icon size={14} />
                                                <span className="text-[10px] font-black uppercase tracking-widest">{s.status}</span>
                                            </div>

                                            {s.marks !== null && (
                                                <div className="px-4 py-2 rounded-xl bg-violet-500/10 border border-violet-500/20 text-violet-400 flex items-center gap-2">
                                                    <Award size={14} />
                                                    <span className="text-sm font-black">{s.marks} / 100</span>
                                                </div>
                                            )}

                                            <button onClick={() => { setEvaluating(s._id); markAsReviewing(s._id); }} 
                                                className="px-6 py-2.5 rounded-xl bg-teal-500 hover:bg-teal-600 text-white text-[10px] font-black uppercase tracking-widest shadow-lg shadow-teal-500/20 transition-all">
                                                Evaluate
                                            </button>
                                        </div>
                                    </div>

                                    {/* Content & File Section */}
                                    <div className="mt-6 pt-6 border-t border-white/5 grid grid-cols-1 md:grid-cols-2 gap-6">
                                        <div className="space-y-3">
                                            <p className="text-[10px] font-black uppercase tracking-widest text-slate-500">Student Response</p>
                                            <p className="text-xs text-slate-300 leading-relaxed italic line-clamp-3">
                                                "{s.response_text || 'No text response.'}"
                                            </p>
                                        </div>
                                        <div className="space-y-3">
                                            <p className="text-[10px] font-black uppercase tracking-widest text-slate-500">Attachment</p>
                                            {s.file_name ? (
                                                <div className="flex items-center gap-3 p-3 rounded-2xl bg-white/5 border border-white/10 hover:border-teal-500/50 hover:bg-teal-500/5 transition-all text-left w-full group/btn">
                                                    <div className="p-2 rounded-lg bg-teal-500/20 text-teal-400">
                                                        <FileText size={16} />
                                                    </div>
                                                    <div className="flex-1 overflow-hidden">
                                                        <p className="text-[11px] font-bold text-white truncate">{s.file_name}</p>
                                                        <div className="flex items-center gap-4 mt-0.5">
                                                            <button 
                                                                onClick={(e) => { e.stopPropagation(); handleDownload(s._id); }}
                                                                className="text-[9px] text-teal-500/70 font-black uppercase flex items-center gap-1 hover:text-teal-400 transition-colors"
                                                            >
                                                                <Download size={8} /> Download
                                                            </button>
                                                            <div className="w-1 h-1 rounded-full bg-white/10" />
                                                            <button 
                                                                onClick={(e) => { 
                                                                    e.stopPropagation(); 
                                                                    const url = `http://localhost:5050/api/assignments/submissions/${s._id}/download?token=${sessionStorage.getItem('token')}&mode=preview`;
                                                                    window.open(url, '_blank');
                                                                }}
                                                                className="text-[9px] text-violet-400/70 font-black uppercase flex items-center gap-1 hover:text-violet-300 transition-colors"
                                                            >
                                                                <FileText size={8} /> Preview
                                                            </button>
                                                        </div>
                                                    </div>
                                                </div>
                                            ) : (
                                                <div className="p-3 rounded-2xl bg-white/5 border border-dashed border-white/10 text-center text-[10px] font-bold text-slate-600">
                                                    No file attached
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </motion.div>
                            );
                        })
                    )}
                </div>
            </div>

            {/* Evaluation Modal */}
            <AnimatePresence>
                {evaluating && (
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                        className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-black/80 backdrop-blur-md"
                        onClick={() => setEvaluating(null)}>
                        <motion.form 
                            initial={{ scale: 0.9, y: 30 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.9 }}
                            onClick={e => e.stopPropagation()}
                            onSubmit={handleEvaluate}
                            className="w-full max-w-lg p-8 rounded-[2.5rem] bg-[#0f172a] border border-white/10 shadow-2xl space-y-6 relative overflow-hidden"
                        >
                            <div className="absolute top-0 right-0 w-32 h-32 bg-teal-500/10 blur-[60px] rounded-full pointer-events-none" />
                            
                            <div className="flex items-center justify-between">
                                <h3 className="text-xl font-black italic uppercase tracking-tight flex items-center gap-3">
                                    <Award className="text-teal-400" /> Eva<span className="gradient-text">luation</span>
                                </h3>
                                <button type="button" onClick={() => setEvaluating(null)} className="text-slate-500 hover:text-white transition-colors">
                                    <ArrowLeft size={20} />
                                </button>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 mb-2 block">Action</label>
                                    <select required 
                                        value={evalForm.status} 
                                        onChange={e => setEvalForm({...evalForm, status: e.target.value})}
                                        className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-sm outline-none focus:border-teal-500/50 appearance-none">
                                        <option value="">Select Status</option>
                                        <option value="Approved">Approve</option>
                                        <option value="Disapproved">Disapprove</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 mb-2 block">Marks</label>
                                    <input type="number" 
                                        placeholder="0 - 100" 
                                        value={evalForm.marks}
                                        onChange={e => setEvalForm({...evalForm, marks: e.target.value})}
                                        className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-sm outline-none focus:border-teal-500/50" 
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 mb-2 block flex items-center gap-2">
                                    <MessageSquare size={10} /> Internal Comments
                                </label>
                                <textarea rows={4} 
                                    placeholder="Add internal notes for evaluation..."
                                    value={evalForm.comments}
                                    onChange={e => setEvalForm({...evalForm, comments: e.target.value})}
                                    className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-sm outline-none focus:border-teal-500/50 resize-none"
                                />
                            </div>

                            <button type="submit" disabled={evalLoading}
                                className="w-full py-4 rounded-2xl bg-teal-500 hover:bg-teal-600 text-white font-black uppercase tracking-widest shadow-xl shadow-teal-500/20 transition-all flex items-center justify-center gap-3">
                                {evalLoading ? <Loader2 className="animate-spin" size={18} /> : <><CheckCircle2 size={18} /> Submit Evaluation</>}
                            </button>
                        </motion.form>
                    </motion.div>
                )}
            </AnimatePresence>
        </DashboardLayout>
    );
};

export default AssignmentSubmissions;
