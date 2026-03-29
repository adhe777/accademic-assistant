import React, { useState, useEffect } from 'react';
import api from '../api/axios';
import DashboardLayout from '../components/DashboardLayout';
import { useAuth } from '../context/AuthContext';
import {
    Bell, Send, Inbox, Trash2, CheckCircle2, XCircle, Clock
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface Notification {
    _id: string;
    title: string;
    message: string;
    sender_email: string;
    sender_role: string;
    target_role: string;
    course: string;
    semester?: string;
    createdAt: string;
}

const Notifications = () => {
    const { role } = useAuth();
    const [activeTab, setActiveTab] = useState<'send' | 'inbox' | 'sent'>('inbox');
    const [inbox, setInbox] = useState<Notification[]>([]);
    const [sent, setSent] = useState<Notification[]>([]);
    const [loading, setLoading] = useState(false);

    // Send form
    const [title, setTitle] = useState('');
    const [message, setMessage] = useState('');
    const [targetRole, setTargetRole] = useState('');
    const [course, setCourse] = useState('');
    const [semester, setSemester] = useState('');
    const [courses, setCourses] = useState<any[]>([]);
    const [semesters, setSemesters] = useState<any[]>([]);
    const [profile, setProfile] = useState<any>(null);
    const [sending, setSending] = useState(false);

    const [toast, setToast] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

    const showToast = (text: string, type: 'success' | 'error') => {
        setToast({ text, type });
        setTimeout(() => setToast(null), 4000);
    };

    useEffect(() => {
        fetchProfile();
        fetchInbox();
        fetchSent();
        if (role === 'Admin') fetchAllCourses();
    }, []);

    useEffect(() => {
        if (course) fetchSemesters(course);
        else setSemesters([]);
    }, [course]);

    // Teacher/HOD: pre-fill course from profile
    useEffect(() => {
        if (profile && (role === 'Teacher' || role === 'HOD')) {
            const userCourse = profile.department || (profile.courses && profile.courses[0]);
            if (userCourse) setCourse(userCourse);
        }
    }, [profile]);

    const fetchProfile = async () => {
        try {
            const res = await api.get('/auth/me');
            setProfile(res.data);
        } catch { /* silent */ }
    };

    const fetchInbox = async () => {
        setLoading(true);
        try {
            const res = await api.get('/api/notifications/inbox');
            setInbox(res.data);
        } catch { /* silent */ }
        finally { setLoading(false); }
    };

    const fetchSent = async () => {
        try {
            const res = await api.get('/api/notifications/sent');
            setSent(res.data);
        } catch { /* silent */ }
    };

    const fetchAllCourses = async () => {
        try {
            const res = await api.get('/api/management/courses');
            setCourses(res.data);
        } catch { /* silent */ }
    };

    const fetchSemesters = async (courseName: string) => {
        try {
            const allCourses = courses.length > 0 ? courses : (await api.get('/api/management/courses')).data;
            const found = allCourses.find((c: any) => c.course_name === courseName);
            if (found) {
                const res = await api.get(`/api/management/courses/${found._id}/semesters`);
                setSemesters(res.data);
            }
        } catch { setSemesters([]); }
    };

    const handleSend = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!title || !message || !targetRole || !course) return;
        setSending(true);
        try {
            await api.post('/api/notifications/send', {
                title, message, target_role: targetRole, course, semester: semester || null
            });
            showToast('Notification sent successfully!', 'success');
            setTitle(''); setMessage(''); setSemester('');
            if (role === 'Admin') { setCourse(''); setTargetRole(''); }
            fetchSent();
        } catch (err: any) {
            showToast(err.response?.data?.detail || 'Failed to send notification', 'error');
        } finally { setSending(false); }
    };

    const handleDelete = async (id: string) => {
        try {
            await api.delete(`/api/notifications/${id}`);
            setSent(prev => prev.filter(n => n._id !== id));
            setInbox(prev => prev.filter(n => n._id !== id));
            showToast('Deleted', 'success');
        } catch {
            showToast('Delete failed', 'error');
        }
    };

    // ─── Allowed targets by role ───────────────────────────────────────────
    const targetRoles: Record<string, string[]> = {
        Admin: ['Student', 'Teacher', 'HOD', 'All'],
        HOD: ['Student', 'Teacher'],
        Teacher: ['Student'],
    };
    const allowedTargets = targetRoles[role || ''] || [];
    const canSend = ['Admin', 'HOD', 'Teacher'].includes(role || '');

    const dept = profile?.department || (profile?.courses && profile.courses[0]);

    // ─── Notification Card ─────────────────────────────────────────────────
    const NotifCard = ({ notif, showDelete }: { notif: Notification; showDelete?: boolean }) => (
        <motion.div layout initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
            className="p-5 rounded-2xl border space-y-2"
            style={{ background: 'var(--bg-main)', borderColor: 'rgba(124,58,237,0.12)' }}>
            <div className="flex items-start justify-between gap-4">
                <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                        <span className="text-xs font-black text-white">{notif.title}</span>
                        <span className="text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full bg-violet-500/10 text-violet-400 border border-violet-500/20">
                            → {notif.target_role}
                        </span>
                        <span className="text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full bg-teal-500/10 text-teal-400">
                            {notif.course}{notif.semester ? ` · ${notif.semester}` : ''}
                        </span>
                    </div>
                    <p className="text-sm text-slate-300 leading-relaxed">{notif.message}</p>
                    <div className="flex items-center gap-2 mt-2">
                        <span className="text-[9px] text-slate-500">From: {notif.sender_email} ({notif.sender_role})</span>
                        <span className="text-[9px] text-slate-600">·</span>
                        <span className="text-[9px] text-slate-500 flex items-center gap-1">
                            <Clock size={9} /> {new Date(notif.createdAt).toLocaleString()}
                        </span>
                    </div>
                </div>
                {showDelete && (
                    <button onClick={() => handleDelete(notif._id)} className="p-2 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 transition-colors shrink-0">
                        <Trash2 size={14} />
                    </button>
                )}
            </div>
        </motion.div>
    );

    return (
        <DashboardLayout>
            <div className="space-y-8 pb-20">
                {/* Header */}
                <div className="flex items-center gap-6">
                    <div className="w-16 h-16 rounded-[2rem] flex items-center justify-center shrink-0"
                        style={{ background: 'linear-gradient(135deg, #7c3aed, #ec4899)', boxShadow: '0 0 30px rgba(124,58,237,0.4)' }}>
                        <Bell size={28} style={{ color: 'white' }} />
                    </div>
                    <div>
                        <h1 className="text-4xl font-black text-white tracking-tighter uppercase">Notifications</h1>
                        <p className="text-[10px] font-black uppercase tracking-[0.3em] mt-1" style={{ color: '#a78bfa' }}>
                            {role === 'Student' ? 'Your notification inbox' : 'Broadcast messages to your department'}
                        </p>
                    </div>
                    <div className="ml-auto flex items-center gap-3">
                        <span className="text-[9px] font-black uppercase tracking-widest px-3 py-1.5 rounded-full border" style={{ color: '#a78bfa', borderColor: 'rgba(124,58,237,0.3)', background: 'rgba(124,58,237,0.08)' }}>
                            {inbox.length} unread
                        </span>
                    </div>
                </div>

                <div className="rounded-2xl overflow-hidden" style={{ background: 'var(--bg-card)', border: '1px solid rgba(124,58,237,0.15)', boxShadow: '0 24px 60px rgba(0,0,0,0.5)' }}>
                    {/* Tab bar */}
                    <div className="border-b p-6 flex gap-3" style={{ background: 'var(--bg-main)', borderColor: 'rgba(124,58,237,0.12)' }}>
                        <button onClick={() => setActiveTab('inbox')}
                            className="px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest transition-all flex items-center gap-2"
                            style={activeTab === 'inbox'
                                ? { background: 'linear-gradient(135deg,rgba(124,58,237,0.2),rgba(168,85,247,0.1))', color: '#a78bfa', border: '1px solid rgba(124,58,237,0.3)' }
                                : { color: 'var(--text-muted)' }}>
                            <Inbox size={14} /> Inbox {inbox.length > 0 && <span className="px-1.5 py-0.5 rounded-full bg-violet-500 text-white text-[9px]">{inbox.length}</span>}
                        </button>
                        {canSend && (
                            <button onClick={() => setActiveTab('send')}
                                className="px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest transition-all flex items-center gap-2"
                                style={activeTab === 'send'
                                    ? { background: 'linear-gradient(135deg,rgba(124,58,237,0.2),rgba(168,85,247,0.1))', color: '#a78bfa', border: '1px solid rgba(124,58,237,0.3)' }
                                    : { color: 'var(--text-muted)' }}>
                                <Send size={14} /> Send
                            </button>
                        )}
                        {canSend && (
                            <button onClick={() => setActiveTab('sent')}
                                className="px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest transition-all flex items-center gap-2"
                                style={activeTab === 'sent'
                                    ? { background: 'linear-gradient(135deg,rgba(124,58,237,0.2),rgba(168,85,247,0.1))', color: '#a78bfa', border: '1px solid rgba(124,58,237,0.3)' }
                                    : { color: 'var(--text-muted)' }}>
                                <Bell size={14} /> Sent ({sent.length})
                            </button>
                        )}
                    </div>

                    <div className="p-8">
                        {/* ── INBOX ──────────────────────────────────────────── */}
                        {activeTab === 'inbox' && (
                            <div className="space-y-4">
                                {loading && <div className="text-center py-20 text-slate-500 text-xs uppercase tracking-widest">Loading...</div>}
                                {!loading && inbox.length === 0 && (
                                    <div className="text-center py-20 opacity-40">
                                        <Bell size={48} className="mx-auto mb-4 text-slate-600" />
                                        <p className="text-sm font-black text-white uppercase tracking-widest">No notifications yet</p>
                                    </div>
                                )}
                                {inbox.map(n => <NotifCard key={n._id} notif={n} />)}
                            </div>
                        )}

                        {/* ── SEND FORM ──────────────────────────────────────── */}
                        {activeTab === 'send' && canSend && (
                            <div className="max-w-2xl mx-auto space-y-8">
                                <div className="border-b pb-4" style={{ borderColor: '#1e3448' }}>
                                    <h3 className="font-black text-white text-xl">Send Notification</h3>
                                    <p className="text-[10px] text-slate-500 uppercase tracking-widest mt-1">
                                        {role === 'Teacher' && `Sending to students of ${dept || 'your course'}`}
                                        {role === 'HOD' && `Sending to teachers or students of ${dept || 'your department'}`}
                                        {role === 'Admin' && 'Send to any role, any course'}
                                    </p>
                                </div>

                                <form onSubmit={handleSend} className="space-y-6">
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                        {/* Target Role */}
                                        <div className="space-y-2">
                                            <label className="text-[10px] font-black uppercase tracking-[0.2em] text-violet-400">Target Role</label>
                                            <div className="flex flex-wrap gap-2">
                                                {allowedTargets.map(t => (
                                                    <button key={t} type="button" onClick={() => setTargetRole(t)}
                                                        className={`px-4 py-2 rounded-xl text-xs font-black transition-all border ${targetRole === t ? 'bg-violet-500 text-white border-violet-400' : 'border-white/10 text-slate-400 hover:border-violet-500/30'}`}>
                                                        {t}
                                                    </button>
                                                ))}
                                            </div>
                                        </div>

                                        {/* Course — Admin sees dropdown, others see locked value */}
                                        <div className="space-y-2">
                                            <label className="text-[10px] font-black uppercase tracking-[0.2em] text-violet-400">Course</label>
                                            {role === 'Admin' ? (
                                                <select value={course} onChange={e => { setCourse(e.target.value); setSemester(''); }}
                                                    className="w-full rounded-xl px-4 py-2.5 text-xs font-bold outline-none border"
                                                    style={{ background: 'var(--bg-main)', borderColor: 'rgba(124,58,237,0.2)', color: 'var(--text-primary)' }} required>
                                                    <option value="">All Courses</option>
                                                    {courses.map(c => <option key={c._id} value={c.course_name}>{c.course_name}</option>)}
                                                </select>
                                            ) : (
                                                <div className="px-4 py-2.5 rounded-xl text-xs font-black text-teal-400 border border-teal-500/20 bg-teal-500/5">
                                                    {dept || 'No course assigned'}
                                                </div>
                                            )}
                                        </div>
                                    </div>

                                    {/* Semester (optional) */}
                                    {semesters.length > 0 && (
                                        <div className="space-y-2">
                                            <label className="text-[10px] font-black uppercase tracking-[0.2em] text-violet-400">Semester <span className="text-slate-500 normal-case">(optional)</span></label>
                                            <SemesterPicker course={course} semester={semester} setSemester={setSemester} />
                                        </div>
                                    )}

                                    {/* Title */}
                                    <div className="space-y-2">
                                        <label className="text-[10px] font-black uppercase tracking-[0.2em] text-violet-400">Notification Title</label>
                                        <input value={title} onChange={e => setTitle(e.target.value)} required
                                            className="w-full rounded-xl px-4 py-3 text-sm font-bold outline-none border"
                                            style={{ background: 'var(--bg-main)', borderColor: 'rgba(124,58,237,0.2)', color: 'var(--text-primary)' }}
                                            placeholder="e.g. Exam Schedule Update" />
                                    </div>

                                    {/* Message */}
                                    <div className="space-y-2">
                                        <label className="text-[10px] font-black uppercase tracking-[0.2em] text-violet-400">Message</label>
                                        <textarea value={message} onChange={e => setMessage(e.target.value)} required rows={4}
                                            className="w-full rounded-xl px-4 py-3 text-sm font-bold outline-none border resize-none"
                                            style={{ background: 'var(--bg-main)', borderColor: 'rgba(124,58,237,0.2)', color: 'var(--text-primary)' }}
                                            placeholder="Write your message here..." />
                                    </div>

                                    {/* Preview bar */}
                                    {title && targetRole && (
                                        <div className="p-4 rounded-xl border" style={{ background: 'rgba(124,58,237,0.05)', borderColor: 'rgba(124,58,237,0.15)' }}>
                                            <p className="text-[9px] uppercase tracking-widest text-slate-500 mb-2">Preview</p>
                                            <div className="flex items-center gap-2 flex-wrap">
                                                <span className="text-xs font-black text-white">{title}</span>
                                                <span className="text-[9px] font-black uppercase px-2 py-0.5 rounded-full bg-violet-500/10 text-violet-400">→ {targetRole}</span>
                                                <span className="text-[9px] font-black uppercase px-2 py-0.5 rounded-full bg-teal-500/10 text-teal-400">{course}{semester ? ` · ${semester}` : ''}</span>
                                            </div>
                                        </div>
                                    )}

                                    <button type="submit" disabled={sending || !title || !message || !targetRole || !course}
                                        className="w-full py-4 rounded-2xl font-black text-xs uppercase tracking-widest text-white transition-all flex items-center justify-center gap-2 disabled:opacity-40"
                                        style={{ background: 'linear-gradient(135deg, #7c3aed, #ec4899)', boxShadow: '0 10px 30px rgba(124,58,237,0.3)' }}>
                                        {sending ? 'Sending...' : <><Send size={16} /> Send Notification</>}
                                    </button>
                                </form>
                            </div>
                        )}

                        {/* ── SENT TAB ────────────────────────────────────────── */}
                        {activeTab === 'sent' && (
                            <div className="space-y-4">
                                {sent.length === 0 && (
                                    <div className="text-center py-20 opacity-40">
                                        <Send size={48} className="mx-auto mb-4 text-slate-600" />
                                        <p className="text-sm font-black text-white uppercase tracking-widest">No sent notifications</p>
                                    </div>
                                )}
                                {sent.map(n => <NotifCard key={n._id} notif={n} showDelete />)}
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Toast */}
            <AnimatePresence>
                {toast && (
                    <motion.div initial={{ opacity: 0, y: 50 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 50 }}
                        className="fixed bottom-8 right-8 z-[999] flex items-center gap-3 px-6 py-4 rounded-2xl border shadow-2xl"
                        style={{ background: 'var(--bg-card)', borderColor: toast.type === 'success' ? 'rgba(16,185,129,0.3)' : 'rgba(239,68,68,0.3)' }}>
                        {toast.type === 'success' ? <CheckCircle2 className="text-emerald-400" size={18} /> : <XCircle className="text-rose-400" size={18} />}
                        <span className="text-sm font-bold text-white">{toast.text}</span>
                    </motion.div>
                )}
            </AnimatePresence>
        </DashboardLayout>
    );
};

// ─── Semester Picker Helper ────────────────────────────────────────────────
const SemesterPicker = ({ course, semester, setSemester }: { course: string; semester: string; setSemester: (s: string) => void }) => {
    const [semesters, setSemesters] = useState<any[]>([]);

    useEffect(() => {
        if (!course) { setSemesters([]); return; }
        api.get('/api/management/courses').then(r => {
            const found = r.data.find((c: any) => c.course_name === course);
            if (found) {
                api.get(`/api/management/courses/${found._id}/semesters`).then(s => setSemesters(s.data)).catch(() => setSemesters([]));
            }
        }).catch(() => setSemesters([]));
    }, [course]);

    if (semesters.length === 0) return <p className="text-[10px] text-slate-500">No semesters available for this course</p>;
    return (
        <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => setSemester('')}
                className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all border ${!semester ? 'bg-violet-500/20 text-violet-300 border-violet-500/40' : 'border-white/10 text-slate-400 hover:border-violet-500/30'}`}>
                All Semesters
            </button>
            {semesters.map(s => (
                <button key={s._id} type="button" onClick={() => setSemester(s.semester_name)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all border ${semester === s.semester_name ? 'bg-violet-500/20 text-violet-300 border-violet-500/40' : 'border-white/10 text-slate-400 hover:border-violet-500/30'}`}>
                    {s.semester_name}
                </button>
            ))}
        </div>
    );
};

export default Notifications;
