import React, { useState, useEffect } from 'react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import DashboardLayout from '../components/DashboardLayout';
import { motion } from 'framer-motion';
import {
    TrendingUp, Brain, FileText, Download, ClipboardList,
    BookOpen, BarChart2, Loader2, Users, Activity, Calendar
} from 'lucide-react';

interface ProgressSummary {
    total_activities: number; notes_viewed: number; notes_downloaded: number;
    ai_queries: number; subjects_accessed: number; assignments_submitted: number;
}
interface TopSubject { subject: string; count: number; }
interface WeeklyPoint { date: string; count: number; }

const StatCard = ({ label, value, icon, color }: { label: string; value: number; icon: React.ReactNode; color: string }) => (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
        className="card-v2 !p-6 flex items-center gap-5">
        <div className="w-12 h-12 rounded-2xl flex items-center justify-center shrink-0"
            style={{ background: `${color}18`, color, border: `1px solid ${color}30` }}>
            {icon}
        </div>
        <div>
            <p className="text-[9px] font-black uppercase tracking-widest mb-1" style={{ color: 'var(--text-muted)' }}>{label}</p>
            <p className="text-2xl font-black text-white">{value}</p>
        </div>
    </motion.div>
);

const ProgressTracker = () => {
    const { role } = useAuth();
    const navigate = useNavigate();
    const isTeacher = role === 'Teacher' || role === 'HOD' || role === 'Admin';
    
    useEffect(() => {
        if (role && role !== 'Student') {
            navigate(role === 'Admin' ? '/admin' : '/teacher-dashboard');
        }
    }, [role, navigate]);

    const [view, setView] = useState<'my' | 'class'>('my');

    // My Progress
    const [myData, setMyData] = useState<{ summary: ProgressSummary; top_subjects: TopSubject[]; weekly_activity: WeeklyPoint[]; user: any } | null>(null);
    const [myLoading, setMyLoading] = useState(true);

    // Class Progress (Teacher/HOD)
    const [classData, setClassData] = useState<any>(null);
    const [classLoading, setClassLoading] = useState(false);
    const [classCourse, setClassCourse] = useState('');
    const [classSem, setClassSem] = useState('');
    const [courses, setCourses] = useState<any[]>([]);
    const [dynamicSemesters, setDynamicSemesters] = useState<any[]>([]);

    useEffect(() => {
        api.get('/api/progress/me').then(r => setMyData(r.data)).catch(() => {}).finally(() => setMyLoading(false));
        if (isTeacher) api.get('/api/management/courses').then(r => setCourses(r.data)).catch(() => {});
    }, []);

    useEffect(() => {
        const fetchDynamicSems = async () => {
            if (!classCourse) {
                setDynamicSemesters([]);
                return;
            }
            try {
                const res = await api.get(`/api/management/courses/name/${classCourse}/semesters`);
                setDynamicSemesters(res.data);
            } catch (err) {
                console.error("Failed to fetch dynamic sems", err);
            }
        };
        fetchDynamicSems();
    }, [classCourse]);

    const fetchClassProgress = async () => {
        if (!classCourse || !classSem) return;
        setClassLoading(true);
        try {
            const res = await api.get(`/api/progress/class?course=${encodeURIComponent(classCourse)}&semester=${encodeURIComponent(classSem)}`);
            setClassData(res.data);
        } catch (err) { } finally { setClassLoading(false); }
    };

    const maxWeekly = myData ? Math.max(...myData.weekly_activity.map(w => w.count), 1) : 1;
    const maxSubject = myData?.top_subjects?.[0]?.count || 1;

    return (
        <DashboardLayout>
            <div className="space-y-8 pb-20">
                {/* Header */}
                <div className="flex items-center justify-between">
                    <div>
                        <h1 className="text-3xl font-black text-white tracking-tight flex items-center gap-3">
                            <span className="w-10 h-10 rounded-xl flex items-center justify-center"
                                style={{ background: 'linear-gradient(135deg,#f59e0b,#d97706)', boxShadow: '0 0 20px rgba(245,158,11,0.4)' }}>
                                <TrendingUp size={20} color="white" />
                            </span>
                            My <span className="text-gradient">Progress</span>
                        </h1>
                        <p className="text-xs font-bold mt-1" style={{ color: 'var(--text-muted)' }}>Track your learning activity and engagement</p>
                    </div>
                    {isTeacher && (
                        <div className="flex p-1 rounded-xl gap-1" style={{ background: 'rgba(124,58,237,0.06)', border: '1px solid rgba(124,58,237,0.15)' }}>
                            {[{ key: 'my', label: 'My Stats' }, { key: 'class', label: 'Class View' }].map(v => (
                                <button key={v.key} onClick={() => setView(v.key as any)}
                                    className="px-5 py-2 rounded-lg text-xs font-black uppercase tracking-widest transition-all"
                                    style={view === v.key
                                        ? { background: 'rgba(124,58,237,0.2)', color: '#a78bfa', border: '1px solid rgba(124,58,237,0.3)' }
                                        : { color: 'var(--text-muted)' }}>
                                    {v.label}
                                </button>
                            ))}
                        </div>
                    )}
                </div>

                {/* My Progress View */}
                {view === 'my' && (
                    <>
                        {myLoading ? (
                            <div className="flex justify-center py-32"><Loader2 size={32} className="animate-spin" style={{ color: '#f59e0b' }} /></div>
                        ) : myData ? (
                            <>
                                {/* Stat Cards */}
                                <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4">
                                    <StatCard label="Total Activity" value={myData.summary.total_activities} icon={<Activity size={22} />} color="#a78bfa" />
                                    <StatCard label="Notes Viewed" value={myData.summary.notes_viewed} icon={<FileText size={22} />} color="#34d399" />
                                    <StatCard label="Downloaded" value={myData.summary.notes_downloaded} icon={<Download size={22} />} color="#60a5fa" />
                                    <StatCard label="AI Queries" value={myData.summary.ai_queries} icon={<Brain size={22} />} color="#f472b6" />
                                    <StatCard label="Subjects" value={myData.summary.subjects_accessed} icon={<BookOpen size={22} />} color="#fbbf24" />
                                    <StatCard label="Submitted" value={myData.summary.assignments_submitted} icon={<ClipboardList size={22} />} color="#0d9488" />
                                </div>

                                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                                    {/* Weekly Activity Chart */}
                                    <div className="card-v2 !p-6">
                                        <div className="flex items-center gap-2 mb-6">
                                            <Calendar size={16} style={{ color: '#a78bfa' }} />
                                            <h3 className="text-sm font-black text-white">Activity — Last 7 Days</h3>
                                        </div>
                                        <div className="flex items-end gap-2 h-32">
                                            {myData.weekly_activity.map((w, i) => (
                                                <div key={w.date} className="flex-1 flex flex-col items-center gap-1">
                                                    <motion.div
                                                        initial={{ height: 0 }}
                                                        animate={{ height: `${Math.max((w.count / maxWeekly) * 100, w.count > 0 ? 8 : 2)}%` }}
                                                        transition={{ delay: i * 0.08, type: 'spring' }}
                                                        className="w-full rounded-t-lg"
                                                        style={{ background: w.count > 0 ? 'linear-gradient(to top,#7c3aed,#a855f7)' : 'rgba(124,58,237,0.1)', minHeight: '4px' }} />
                                                    <span className="text-[8px] font-bold" style={{ color: 'var(--text-muted)' }}>
                                                        {new Date(w.date).toLocaleDateString('en-IN', { weekday: 'short' })}
                                                    </span>
                                                    {w.count > 0 && <span className="text-[9px] font-black" style={{ color: '#a78bfa' }}>{w.count}</span>}
                                                </div>
                                            ))}
                                        </div>
                                    </div>

                                    {/* Top Subjects */}
                                    <div className="card-v2 !p-6">
                                        <div className="flex items-center gap-2 mb-6">
                                            <BarChart2 size={16} style={{ color: '#fbbf24' }} />
                                            <h3 className="text-sm font-black text-white">Top Subjects</h3>
                                        </div>
                                        {myData.top_subjects.length === 0 ? (
                                            <div className="flex flex-col items-center justify-center py-10 opacity-50">
                                                <BookOpen size={32} style={{ color: 'var(--text-muted)', marginBottom: '0.5rem' }} />
                                                <p className="text-xs" style={{ color: 'var(--text-muted)' }}>No subject activity yet</p>
                                            </div>
                                        ) : (
                                            <div className="space-y-4">
                                                {myData.top_subjects.map((s, i) => (
                                                    <div key={s.subject} className="space-y-1.5">
                                                        <div className="flex justify-between items-center">
                                                            <span className="text-xs font-black text-white">{s.subject}</span>
                                                            <span className="text-xs font-bold" style={{ color: 'var(--text-muted)' }}>{s.count}</span>
                                                        </div>
                                                        <div className="h-2 w-full rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.05)' }}>
                                                            <motion.div
                                                                initial={{ width: 0 }}
                                                                animate={{ width: `${(s.count / maxSubject) * 100}%` }}
                                                                transition={{ delay: i * 0.1, type: 'spring' }}
                                                                className="h-full rounded-full"
                                                                style={{ background: 'linear-gradient(90deg,#f59e0b,#fbbf24)' }} />
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </>
                        ) : (
                            <div className="text-center py-32 opacity-50">
                                <TrendingUp size={48} style={{ color: 'var(--text-muted)', margin: '0 auto 1rem' }} />
                                <p className="text-sm font-black text-white">No activity data yet</p>
                                <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>Start exploring notes and using AI to see your progress</p>
                            </div>
                        )}
                    </>
                )}

                {/* Class View (Teacher) */}
                {view === 'class' && isTeacher && (
                    <div className="space-y-6">
                        <div className="card-v2 !p-6">
                            <div className="flex items-center gap-2 mb-4">
                                <Users size={16} style={{ color: '#a78bfa' }} />
                                <h3 className="text-sm font-black text-white">Filter Class</h3>
                            </div>
                            <div className="flex gap-4 flex-wrap">
                                <select value={classCourse} onChange={e => setClassCourse(e.target.value)}
                                    className="rounded-xl px-4 py-3 text-sm outline-none appearance-none"
                                    style={{ background: 'var(--bg-card-2)', border: '1px solid rgba(124,58,237,0.2)', color: 'var(--text-primary)' }}>
                                    <option value="">Select Course</option>
                                    {courses.map(c => <option key={c._id} value={c.course_name}>{c.course_name}</option>)}
                                </select>
                                <select value={classSem} onChange={e => setClassSem(e.target.value)}
                                    className="rounded-xl px-4 py-3 text-sm outline-none appearance-none"
                                    style={{ background: 'var(--bg-card-2)', border: '1px solid rgba(124,58,237,0.2)', color: 'var(--text-primary)' }}>
                                    <option value="">Select Semester</option>
                                    {dynamicSemesters.map(s => <option key={s._id} value={s.semester_name}>{s.semester_name}</option>)}
                                </select>
                                <button onClick={fetchClassProgress} disabled={!classCourse || !classSem}
                                    className="px-6 py-3 rounded-xl text-sm font-black transition-all flex items-center gap-2"
                                    style={{ background: 'linear-gradient(135deg,#7c3aed,#a855f7)', color: 'white', opacity: classCourse && classSem ? 1 : 0.4 }}>
                                    {classLoading ? <Loader2 size={16} className="animate-spin" /> : <><BarChart2 size={16} /> View</>}
                                </button>
                            </div>
                        </div>

                        {classData && (
                            <div className="card-v2 overflow-hidden">
                                <div className="p-5 border-b" style={{ borderColor: 'rgba(124,58,237,0.12)' }}>
                                    <p className="text-xs font-black text-white">{classData.course} · {classData.semester} — {classData.students.length} Students</p>
                                </div>
                                <div className="overflow-x-auto">
                                    <table className="w-full text-left">
                                        <thead>
                                            <tr className="text-[10px] font-black uppercase tracking-widest border-b"
                                                style={{ background: 'rgba(13,17,23,0.5)', borderColor: 'rgba(124,58,237,0.1)', color: 'var(--text-muted)' }}>
                                                <th className="px-6 py-4">Student</th>
                                                <th className="px-6 py-4 text-center">AI Queries</th>
                                                <th className="px-6 py-4 text-center">Notes Viewed</th>
                                                <th className="px-6 py-4 text-center">Downloads</th>
                                                <th className="px-6 py-4 text-center">Assignments</th>
                                                <th className="px-6 py-4 text-center">Total</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {classData.students.map((s: any, i: number) => (
                                                <motion.tr key={s.student_id}
                                                    initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.04 }}
                                                    className="border-b last:border-0 hover:bg-white/[0.02] transition-all"
                                                    style={{ borderColor: 'rgba(124,58,237,0.06)' }}>
                                                    <td className="px-6 py-4">
                                                        <div>
                                                            <p className="text-sm font-black text-white">{s.name}</p>
                                                            <p className="text-[10px] font-bold" style={{ color: 'var(--text-muted)' }}>{s.email}</p>
                                                        </div>
                                                    </td>
                                                    {[s.ai_queries, s.notes_viewed, s.notes_downloaded, s.assignments_submitted, s.total].map((v: number, ci: number) => (
                                                        <td key={ci} className="px-6 py-4 text-center">
                                                            <span className="text-sm font-black" style={{ color: v > 0 ? '#a78bfa' : 'var(--text-muted)' }}>{v}</span>
                                                        </td>
                                                    ))}
                                                </motion.tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        )}
                    </div>
                )}
            </div>
        </DashboardLayout>
    );
};

export default ProgressTracker;
