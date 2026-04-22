import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import DashboardLayout from '../components/DashboardLayout';
import { motion, AnimatePresence } from 'framer-motion';
import { useNotification } from '../context/NotificationContext';

import {
    ClipboardList, Plus, X, Calendar, CheckCircle2,
    Upload, Loader2, FileText, Users, Send
} from 'lucide-react';

interface Assignment {
    _id: string; title: string; description: string;
    course: string; semester: string; subject?: string;
    due_date: string; created_by: string; created_by_name?: string;
    createdAt: string;
    submission_status?: string;
}

interface Submission { _id: string; student_name: string; student_email: string; response_text: string; file_name?: string; createdAt: string; }

const Assignments = () => {
    const { role } = useAuth();
    const navigate = useNavigate();
    const isTeacher = ['Teacher', 'HOD', 'Admin'].includes(role || '');
    const [assignments, setAssignments] = useState<Assignment[]>([]);
    const [loading, setLoading] = useState(true);
    const [showCreate, setShowCreate] = useState(false);
    const [selectedAssignment, setSelectedAssignment] = useState<Assignment | null>(null);
    const [submissions, setSubmissions] = useState<Submission[]>([]);
    const [submissionsLoading, setSubmissionsLoading] = useState(false);
    const [courses, setCourses] = useState<any[]>([]);
    const [showSubmitForm, setShowSubmitForm] = useState<string | null>(null);
    const { showNotification, confirm } = useNotification();
    const [submitText, setSubmitText] = useState('');
    const [submitFile, setSubmitFile] = useState<File | null>(null);
    const [submitLoading, setSubmitLoading] = useState(false);

    // Create form
    const [form, setForm] = useState({ title: '', description: '', course: '', semester: '', subject: '', due_date: '' });
    const [createLoading, setCreateLoading] = useState(false);
    const [dynamicSemesters, setDynamicSemesters] = useState<any[]>([]);

    useEffect(() => {
        api.get('/api/management/courses').then(r => setCourses(r.data)).catch(() => {});
        fetchAssignments();
    }, []);

    useEffect(() => {
        const fetchDynamicSems = async () => {
            if (!form.course) {
                setDynamicSemesters([]);
                return;
            }
            try {
                const res = await api.get(`/api/management/courses/name/${form.course}/semesters`);
                setDynamicSemesters(res.data);
            } catch (err) {
                console.error("Failed to fetch dynamic sems", err);
            }
        };
        fetchDynamicSems();
    }, [form.course]);


    const fetchAssignments = async () => {
        setLoading(true);
        try {
            const res = await api.get('/api/assignments');
            setAssignments(res.data);
        } catch (err: any) {
            showNotification(err.response?.data?.detail || 'Failed to load assignments', 'error');
        } finally { setLoading(false); }
    };

    const fetchSubmissions = async (id: string) => {
        setSubmissionsLoading(true);
        try {
            const res = await api.get(`/api/assignments/${id}/submissions`);
            setSubmissions(res.data);
        } catch (err: any) {
            showNotification(err.response?.data?.detail || 'Failed to load submissions', 'error');
        } finally { setSubmissionsLoading(false); }
    };

    const handleCreate = async (e: React.FormEvent) => {
        e.preventDefault();
        setCreateLoading(true);
        try {
            await api.post('/api/assignments', form);
            showNotification('Assignment created successfully!', 'success');
            setShowCreate(false);
            setForm({ title: '', description: '', course: '', semester: '', subject: '', due_date: '' });
            fetchAssignments();
        } catch (err: any) {
            showNotification(err.response?.data?.detail || 'Failed to create assignment', 'error');
        } finally { setCreateLoading(false); }
    };

    const handleDelete = async (id: string) => {
        const ok = await confirm({
            title: 'Delete Assignment',
            message: 'Are you sure you want to delete this assignment? All student submissions will be permanently removed.',
            confirmLabel: 'Delete All',
            cancelLabel: 'Cancel'
        });
        if (!ok) return;
        try {
            await api.delete(`/api/assignments/${id}`);
            setAssignments(prev => prev.filter(a => a._id !== id));
            if (selectedAssignment?._id === id) setSelectedAssignment(null);
            showNotification('Assignment deleted.', 'success');
        } catch (err: any) {
            showNotification(err.response?.data?.detail || 'Failed to delete', 'error');
        }
    };

    const handleSubmit = async (assignmentId: string) => {
        setSubmitLoading(true);
        try {
            const fd = new FormData();
            fd.append('response_text', submitText);
            if (submitFile) fd.append('file', submitFile);
            await api.post(`/api/assignments/${assignmentId}/submit`, fd);
            showNotification('Submitted successfully!', 'success');
            setShowSubmitForm(null); setSubmitText(''); setSubmitFile(null);
        } catch (err: any) {
            showNotification(err.response?.data?.detail || 'Submission failed. You may have already submitted.', 'error');
        } finally { setSubmitLoading(false); }
    };

    const isPastDue = (date: string) => new Date(date) < new Date();
    const daysLeft = (date: string) => {
        const diff = Math.ceil((new Date(date).getTime() - Date.now()) / 86400000);
        if (diff < 0) return 'Overdue';
        if (diff === 0) return 'Due Today';
        return `${diff} day${diff !== 1 ? 's' : ''} left`;
    };

    return (
        <DashboardLayout>
            <div className="space-y-8 pb-20">
                {/* Header */}
                <div className="flex items-center justify-between">
                    <div>
                        <h1 className="text-3xl font-black text-white tracking-tight flex items-center gap-3">
                            <span className="w-10 h-10 rounded-xl flex items-center justify-center"
                                style={{ background: 'linear-gradient(135deg,#0d9488,#14b8a6)', boxShadow: '0 0 20px rgba(13,148,136,0.4)' }}>
                                <ClipboardList size={20} color="white" />
                            </span>
                            <span>Assign<span className="text-gradient">ments</span></span>
                        </h1>
                        <p className="text-xs font-bold mt-1" style={{ color: 'var(--text-muted)' }}>
                            {isTeacher ? 'Create and manage class assignments' : 'View and submit your assignments'}
                        </p>
                    </div>
                    {isTeacher && (
                        <motion.button whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
                            onClick={() => setShowCreate(true)}
                            className="flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-black"
                            style={{ background: 'linear-gradient(135deg,#0d9488,#14b8a6)', boxShadow: '0 0 20px rgba(13,148,136,0.3)', color: 'white' }}>
                            <Plus size={18} /> New Assignment
                        </motion.button>
                    )}
                </div>

                {/* Loading */}
                {loading ? (
                    <div className="flex items-center justify-center py-32">
                        <Loader2 size={32} className="animate-spin" style={{ color: '#0d9488' }} />
                    </div>
                ) : assignments.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-32 text-center">
                        <ClipboardList size={48} style={{ color: 'rgba(13,148,136,0.3)', marginBottom: '1rem' }} />
                        <p className="text-sm font-black text-white">No assignments yet</p>
                        <p className="text-xs font-bold mt-1" style={{ color: 'var(--text-muted)' }}>
                            {isTeacher ? 'Click "New Assignment" to create the first one.' : 'Your teacher has not posted any assignments.'}
                        </p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                        {assignments.map(a => (
                            <motion.div key={a._id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
                                className="card-v2 !p-0 overflow-hidden group cursor-pointer"
                                onClick={() => { setSelectedAssignment(a); if (isTeacher) fetchSubmissions(a._id); }}>
                                <div className="h-1 w-full" style={{ background: isPastDue(a.due_date) ? 'linear-gradient(90deg,#ef4444,#f87171)' : 'linear-gradient(90deg,#0d9488,#14b8a6)' }} />
                                <div className="p-6 space-y-4">
                                    <div className="flex items-start justify-between gap-3">
                                        <div>
                                            <h3 className="font-black text-white text-sm leading-tight">{a.title}</h3>
                                            <p className="text-[10px] font-black uppercase tracking-widest mt-1" style={{ color: 'var(--text-muted)' }}>
                                                {a.course} · {a.semester}{a.subject ? ` · ${a.subject}` : ''}
                                            </p>
                                        </div>
                                        <span className="text-[9px] font-black px-2 py-0.5 rounded-full shrink-0"
                                            style={isPastDue(a.due_date)
                                                ? { background: 'rgba(239,68,68,0.1)', color: '#f87171', border: '1px solid rgba(239,68,68,0.2)' }
                                                : { background: 'rgba(13,148,136,0.1)', color: '#34d399', border: '1px solid rgba(13,148,136,0.2)' }}>
                                            {daysLeft(a.due_date)}
                                        </span>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <p className="text-xs leading-relaxed line-clamp-2 pr-4 flex-1" style={{ color: 'var(--text-secondary)' }}>{a.description}</p>
                                        {!isTeacher && a.submission_status && (
                                            <div className="flex flex-col items-end gap-1 shrink-0">
                                                <span className="text-[8px] font-black uppercase tracking-widest leading-none" style={{ color: 'var(--text-muted)' }}>Status</span>
                                                <span className="text-[10px] font-black px-3 py-1 rounded-lg shrink-0 shadow-lg"
                                                    style={a.submission_status === 'Approved' 
                                                        ? { background: 'rgba(16,185,129,0.15)', color: '#10b981', border: '1px solid rgba(16,185,129,0.3)', boxShadow: '0 0 15px rgba(16,185,129,0.1)' }
                                                        : a.submission_status === 'Disapproved'
                                                        ? { background: 'rgba(239,68,68,0.15)', color: '#ef4444', border: '1px solid rgba(239,68,68,0.3)', boxShadow: '0 0 15px rgba(239,68,68,0.1)' }
                                                        : a.submission_status === 'Submitted'
                                                        ? { background: 'rgba(56,189,248,0.15)', color: '#38bdf8', border: '1px solid rgba(56,189,248,0.3)' }
                                                        : { background: 'rgba(245,158,11,0.15)', color: '#f59e0b', border: '1px solid rgba(245,158,11,0.3)' }}>
                                                    {a.submission_status === 'Pending' ? 'Submitted' : a.submission_status}
                                                </span>
                                            </div>
                                        )}
                                    </div>
                                    <div className="flex items-center justify-between pt-2 border-t" style={{ borderColor: 'rgba(255,255,255,0.04)' }}>
                                        <div className="flex items-center gap-1.5" style={{ color: 'var(--text-muted)' }}>
                                            <Calendar size={12} />
                                            <span className="text-[10px] font-bold">{new Date(a.due_date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            {isTeacher && (
                                                <button onClick={e => { e.stopPropagation(); navigate(`/assignments/${a._id}/management`); }}
                                                    className="flex items-center gap-1.5 text-[10px] font-black px-3 py-1.5 rounded-lg transition-all"
                                                    style={{ background: 'rgba(124,58,237,0.1)', color: '#a78bfa', border: '1px solid rgba(124,58,237,0.2)' }}>
                                                    Manage
                                                </button>
                                            )}
                                            {!isTeacher && !isPastDue(a.due_date) && (a.submission_status === 'Not Submitted' || a.submission_status === 'Disapproved') && (
                                                <button onClick={e => { e.stopPropagation(); setShowSubmitForm(a._id); }}
                                                    className="flex items-center gap-1.5 text-[10px] font-black px-4 py-2 rounded-lg transition-all shadow-lg"
                                                    style={a.submission_status === 'Disapproved'
                                                        ? { background: 'linear-gradient(135deg,#ef4444,#f87171)', color: 'white', boxShadow: '0 0 20px rgba(239,68,68,0.3)' }
                                                        : { background: 'linear-gradient(135deg,#0d9488,#14b8a6)', color: 'white', boxShadow: '0 0 20px rgba(13,148,136,0.3)' }}>
                                                    <Send size={11} />
                                                    {a.submission_status === 'Disapproved' ? 'Re-upload Assignment' : 'Submit Assignment'}
                                                </button>
                                            )}
                                            {isTeacher && (
                                                <button onClick={e => { e.stopPropagation(); handleDelete(a._id); }}
                                                    className="text-[10px] font-black px-3 py-1.5 rounded-lg opacity-0 group-hover:opacity-100 transition-all"
                                                    style={{ background: 'rgba(239,68,68,0.1)', color: '#f87171', border: '1px solid rgba(239,68,68,0.2)' }}>
                                                    Delete
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </motion.div>
                        ))}
                    </div>
                )}
            </div>

            {/* Detail Panel - Teacher Submissions View */}
            <AnimatePresence>
                {selectedAssignment && isTeacher && (
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                        className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-black/70 backdrop-blur-sm"
                        onClick={() => setSelectedAssignment(null)}>
                        <motion.div initial={{ scale: 0.95, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.95 }}
                            className="w-full max-w-2xl max-h-[85vh] overflow-y-auto rounded-2xl"
                            style={{ background: 'var(--bg-card)', border: '1px solid rgba(13,148,136,0.25)' }}
                            onClick={e => e.stopPropagation()}>
                            <div className="p-6 border-b flex items-center justify-between" style={{ borderColor: 'rgba(13,148,136,0.15)' }}>
                                <div>
                                    <h3 className="font-black text-white">{selectedAssignment.title}</h3>
                                    <p className="text-[10px] font-black uppercase tracking-widest mt-0.5" style={{ color: 'var(--text-muted)' }}>
                                        {selectedAssignment.course} · {selectedAssignment.semester}
                                    </p>
                                </div>
                                <button onClick={() => setSelectedAssignment(null)} style={{ color: 'var(--text-muted)' }}><X size={18} /></button>
                            </div>
                            <div className="p-6 space-y-4">
                                <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>{selectedAssignment.description}</p>
                                <div className="h-px" style={{ background: 'rgba(255,255,255,0.05)' }} />
                                <div className="flex items-center gap-2">
                                    <Users size={14} style={{ color: '#34d399' }} />
                                    <p className="text-xs font-black text-white">{submissions.length} Submission{submissions.length !== 1 ? 's' : ''}</p>
                                </div>
                                {submissionsLoading ? (
                                    <div className="flex justify-center py-8"><Loader2 size={24} className="animate-spin" style={{ color: '#0d9488' }} /></div>
                                ) : submissions.length === 0 ? (
                                    <p className="text-sm text-center py-8" style={{ color: 'var(--text-muted)' }}>No submissions yet.</p>
                                ) : (
                                    <div className="space-y-3">
                                        {submissions.map(s => (
                                            <div key={s._id} className="p-4 rounded-xl space-y-2" style={{ background: 'rgba(13,148,136,0.04)', border: '1px solid rgba(13,148,136,0.12)' }}>
                                                <div className="flex items-center justify-between">
                                                    <p className="text-sm font-black text-white">{s.student_name || s.student_email}</p>
                                                    <span className="text-[10px] font-bold" style={{ color: 'var(--text-muted)' }}>
                                                        {new Date(s.createdAt).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                                                    </span>
                                                </div>
                                                {s.response_text && <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>{s.response_text}</p>}
                                                {s.file_name && (
                                                    <span className="inline-flex items-center gap-1.5 text-[10px] font-black px-2.5 py-1 rounded-lg"
                                                        style={{ background: 'rgba(124,58,237,0.1)', color: '#a78bfa', border: '1px solid rgba(124,58,237,0.2)' }}>
                                                        <FileText size={11} /> {s.file_name}
                                                    </span>
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Student Submit Modal */}
            <AnimatePresence>
                {showSubmitForm && (
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                        className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-black/70 backdrop-blur-sm">
                        <motion.div initial={{ scale: 0.95, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.95 }}
                            className="w-full max-w-lg rounded-2xl"
                            style={{ background: 'var(--bg-card)', border: '1px solid rgba(13,148,136,0.25)' }}>
                            <div className="p-6 border-b flex items-center justify-between" style={{ borderColor: 'rgba(13,148,136,0.15)' }}>
                                <h3 className="font-black text-white flex items-center gap-2"><CheckCircle2 size={18} style={{ color: '#34d399' }} /> Submit Assignment</h3>
                                <button onClick={() => { setShowSubmitForm(null); setSubmitText(''); setSubmitFile(null); }} style={{ color: 'var(--text-muted)' }}><X size={18} /></button>
                            </div>
                            <div className="p-6 space-y-5">
                                <div>
                                    <label className="text-xs font-black uppercase tracking-widest mb-2 block" style={{ color: 'var(--text-muted)' }}>Your Answer</label>
                                    <textarea rows={5} value={submitText} onChange={e => setSubmitText(e.target.value)}
                                        placeholder="Write your answer here..."
                                        className="w-full rounded-xl px-4 py-3 text-sm outline-none resize-none"
                                        style={{ background: 'var(--bg-card-2)', border: '1px solid rgba(13,148,136,0.2)', color: 'var(--text-primary)' }} />
                                </div>
                                <div>
                                    <label className="text-xs font-black uppercase tracking-widest mb-2 block" style={{ color: 'var(--text-muted)' }}>Attach File (Optional)</label>
                                    <label className="flex items-center gap-3 p-3 rounded-xl cursor-pointer transition-all"
                                        style={{ background: 'rgba(13,148,136,0.04)', border: '2px dashed rgba(13,148,136,0.2)' }}>
                                        <Upload size={16} style={{ color: submitFile ? '#34d399' : 'rgba(13,148,136,0.4)' }} />
                                        <span className="text-xs font-bold" style={{ color: 'var(--text-muted)' }}>
                                            {submitFile ? submitFile.name : 'Click to upload PDF / DOCX'}
                                        </span>
                                        <input type="file" className="hidden" accept=".pdf,.doc,.docx,.txt" onChange={e => setSubmitFile(e.target.files?.[0] || null)} />
                                    </label>
                                </div>
                                <motion.button whileTap={{ scale: 0.97 }}
                                    onClick={() => handleSubmit(showSubmitForm!)}
                                    disabled={submitLoading || (!submitText.trim() && !submitFile)}
                                    className="w-full py-3.5 rounded-xl text-sm font-black flex items-center justify-center gap-2"
                                    style={{ background: 'linear-gradient(135deg,#0d9488,#14b8a6)', color: 'white', opacity: submitLoading || (!submitText.trim() && !submitFile) ? 0.5 : 1 }}>
                                    {submitLoading ? <Loader2 size={18} className="animate-spin" /> : <><Send size={16} /> Submit Assignment</>}
                                </motion.button>
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Create Modal */}
            <AnimatePresence>
                {showCreate && (
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                        className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-black/70 backdrop-blur-sm">
                        <motion.div initial={{ scale: 0.95, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.95 }}
                            className="w-full max-w-lg rounded-2xl"
                            style={{ background: 'var(--bg-card)', border: '1px solid rgba(13,148,136,0.25)' }}>
                            <div className="p-6 border-b flex items-center justify-between" style={{ borderColor: 'rgba(13,148,136,0.15)' }}>
                                <h3 className="font-black text-white flex items-center gap-2"><Plus size={18} style={{ color: '#34d399' }} /> New Assignment</h3>
                                <button onClick={() => setShowCreate(false)} style={{ color: 'var(--text-muted)' }}><X size={18} /></button>
                            </div>
                            <form onSubmit={handleCreate} className="p-6 space-y-4">
                                {[{ name: 'title', label: 'Title', type: 'text', placeholder: 'Assignment title' },
                                  { name: 'description', label: 'Description', type: 'text', placeholder: 'Describe the assignment' },
                                  { name: 'subject', label: 'Subject (Optional)', type: 'text', placeholder: 'e.g. Data Structures' }].map(f => (
                                    <div key={f.name}>
                                        <label className="text-[10px] font-black uppercase tracking-widest mb-1.5 block" style={{ color: 'var(--text-muted)' }}>{f.label}</label>
                                        <input value={(form as any)[f.name]} onChange={e => setForm(prev => ({ ...prev, [f.name]: e.target.value }))}
                                            placeholder={f.placeholder} required={f.name !== 'subject'}
                                            className="w-full rounded-xl px-4 py-3 text-sm outline-none"
                                            style={{ background: 'var(--bg-card-2)', border: '1px solid rgba(13,148,136,0.15)', color: 'var(--text-primary)' }} />
                                    </div>
                                ))}
                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="text-[10px] font-black uppercase tracking-widest mb-1.5 block" style={{ color: 'var(--text-muted)' }}>Course</label>
                                        <select value={form.course} onChange={e => setForm(prev => ({ ...prev, course: e.target.value }))} required
                                            className="w-full rounded-xl px-4 py-3 text-sm outline-none appearance-none"
                                            style={{ background: 'var(--bg-card-2)', border: '1px solid rgba(13,148,136,0.15)', color: 'var(--text-primary)' }}>
                                            <option value="">Select Course</option>
                                            {courses.map(c => <option key={c._id} value={c.course_name}>{c.course_name}</option>)}
                                        </select>
                                    </div>
                                    <div>
                                        <label className="text-[10px] font-black uppercase tracking-widest mb-1.5 block" style={{ color: 'var(--text-muted)' }}>Semester</label>
                                        <select value={form.semester} onChange={e => setForm({ ...form, semester: e.target.value })}
                                            className="w-full bg-black/40 border border-white/10 rounded-2xl p-4 text-xs text-white focus:border-teal-500 outline-none transition-all" required>
                                            <option value="">Select Semester</option>
                                            {dynamicSemesters.map(s => <option key={s._id} value={s.semester_name}>{s.semester_name}</option>)}
                                        </select>
                                    </div>
                                </div>
                                <div>
                                    <label className="text-[10px] font-black uppercase tracking-widest mb-1.5 block" style={{ color: 'var(--text-muted)' }}>Due Date</label>
                                    <input type="datetime-local" value={form.due_date} onChange={e => setForm(prev => ({ ...prev, due_date: e.target.value }))} required
                                        className="w-full rounded-xl px-4 py-3 text-sm outline-none"
                                        style={{ background: 'var(--bg-card-2)', border: '1px solid rgba(13,148,136,0.15)', color: 'var(--text-primary)' }} />
                                </div>
                                <button type="submit" disabled={createLoading}
                                    className="w-full py-3.5 rounded-xl text-sm font-black flex items-center justify-center gap-2"
                                    style={{ background: 'linear-gradient(135deg,#0d9488,#14b8a6)', color: 'white', marginTop: '0.5rem' }}>
                                    {createLoading ? <Loader2 size={18} className="animate-spin" /> : <><Plus size={16} /> Create Assignment</>}
                                </button>
                            </form>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Global Notification System Integrated */}
        </DashboardLayout>
    );
};

export default Assignments;
