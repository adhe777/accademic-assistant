import { useState, useEffect, useRef } from 'react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import DashboardLayout from '../components/DashboardLayout';
import { motion, AnimatePresence } from 'framer-motion';
import {
    Send, Bot, User, BookOpen, Brain, FileText, ChevronDown,
    Sparkles, Loader2, X, Upload, Trash2, 
    CheckCircle2, AlertCircle, FileX, Plus, MessageSquare
} from 'lucide-react';
import { useNotification } from '../context/NotificationContext';

const MODES = [
    { key: 'syllabus', label: 'Syllabus Mode', icon: <BookOpen size={16} />, color: '#7c3aed', desc: 'Answers strictly from selected subject notes' },
    { key: 'personal', label: 'Personal Mode', icon: <Brain size={16} />, color: '#0d9488', desc: 'Upload your own PDF — AI answers ONLY from your document' },
];

interface Message { 
    role: 'user' | 'ai'; 
    content: string; 
    sources?: string[]; 
    timestamp: Date; 
}

interface ChatSession {
    _id: string;
    title: string;
    mode: 'syllabus' | 'personal';
    metadata: any;
    messages: Message[];
    updatedAt: string;
}

const AIAssistant = () => {
    const { role } = useAuth();
    const navigate = useNavigate();
    const { showNotification } = useNotification();
    const [userInfo, setUserInfo] = useState<any>(null);
    const [activeMode, setActiveMode] = useState(MODES[0]);
    
    useEffect(() => {
        if (role && role !== 'Student') {
            navigate(role === 'Admin' ? '/admin' : '/teacher-dashboard');
        }
    }, [role, navigate]);
    const [sessions, setSessions] = useState<ChatSession[]>([]);
    const [activeSession, setActiveSession] = useState<ChatSession | null>(null);
    const [sessionsLoading, setSessionsLoading] = useState(true);

    // Syllabus Mode Filters
    const [semesters, setSemesters] = useState<any[]>([]);
    const [subjects, setSubjects] = useState<any[]>([]);
    const [selectedSem, setSelectedSem] = useState<any>(null);
    const [selectedSub, setSelectedSub] = useState<any>(null);

    // Personal Mode state
    const [personalFile, setPersonalFile] = useState<File | null>(null);
    const [uploadStatus, setUploadStatus] = useState<'idle' | 'uploading' | 'ready' | 'error'>('idle');
    const [uploadMessage, setUploadMessage] = useState('');

    // Chat state
    const [query, setQuery] = useState('');
    const [loading, setLoading] = useState(false);
    
    const bottomRef = useRef<HTMLDivElement>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    // ── Data Fetching ────────────────────────────────────────────────────────

    useEffect(() => {
        api.get('/auth/me').then(r => {
            setUserInfo(r.data);
            fetchSemesters(r.data.department);
        }).catch(() => {});
    }, []);

    useEffect(() => {
        fetchSessions();
        // Reset local query state when changing sessions/modes
        setQuery('');
    }, [activeMode]);

    useEffect(() => {
        bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [activeSession?.messages, loading]);

    const fetchSessions = async () => {
        setSessionsLoading(true);
        try {
            const res = await api.get(`/api/ai/sessions?mode=${activeMode.key}`);
            setSessions(res.data);
            if (res.data.length > 0) {
                setActiveSession(res.data[0]);
            } else {
                setActiveSession(null);
            }
        } catch (err) {
            console.error("Failed to fetch sessions");
        } finally {
            setSessionsLoading(false);
        }
    };

    const fetchSemesters = async (courseName: string) => {
        if (!courseName) {
            console.warn("AI Assistant: No department found for user.");
            return;
        }
        try {
            console.log(`AI Assistant: Fetching semesters for department: "${courseName}"`);
            const coursesRes = await api.get('/api/management/courses');
            
            // Case-insensitive find
            const course = coursesRes.data.find((c: any) => 
                c.course_name.toLowerCase().trim() === courseName.toLowerCase().trim()
            );

            if (course) {
                console.log(`AI Assistant: Found course ID: ${course._id}. Fetching semesters...`);
                const semsRes = await api.get(`/api/management/courses/${course._id}/semesters`);
                setSemesters(semsRes.data);
                console.log(`AI Assistant: Loaded ${semsRes.data.length} semesters.`);
            } else {
                console.warn(`AI Assistant: No matching course found for department "${courseName}" in DB.`);
                console.log("AI Assistant: Available courses:", coursesRes.data.map((c: any) => c.course_name));
            }
        } catch (err) {
            console.error("AI Assistant: Failed to fetch semesters", err);
        }
    };

    const fetchSubjects = async (semesterId: string) => {
        if (!semesterId || semesterId === 'undefined') return;
        try {
            const semObj = semesters.find(s => s._id === semesterId);
            const courseId = semObj?.course_id || userInfo?.course_id; // Try fallback to userInfo if available
            
            if (!courseId) {
                console.warn("AI Assistant: Missing courseId for semester", semesterId);
                // Last ditch attempt: if we only have one course in state, use it
                return;
            }

            console.log(`AI Assistant: Fetching subjects for Course:${courseId}, Sem:${semesterId}`);
            const res = await api.get(`/api/subjects?course_id=${courseId}&semester_id=${semesterId}`);
            setSubjects(res.data);
            console.log(`AI Assistant: Loaded ${res.data.length} subjects.`);
        } catch (err) {
            console.error("AI Assistant: Failed to fetch subjects", err);
            setSubjects([]); // Clear on error to prevent stale data
        }
    };

    // ── Session Management ───────────────────────────────────────────────────

    const handleCreateSession = async () => {
        if (activeMode.key === 'syllabus' && (!selectedSem || !selectedSub)) {
            showNotification("Please select a Semester and Subject first.", "warning");
            return;
        }

        const metadata: any = {};
        if (activeMode.key === 'syllabus') {
            metadata.department = userInfo?.department;
            metadata.semester = semesters.find(s => s._id === selectedSem)?.semester_name;
            metadata.subject = subjects.find(s => s._id === selectedSub)?.name;
        }

        try {
            const res = await api.post('/api/ai/sessions', {
                mode: activeMode.key,
                metadata
            });
            setSessions(prev => [res.data, ...prev].slice(0, 3));
            setActiveSession(res.data);
        } catch (err) {}
    };

    const handleDeleteSession = async (id: string, e: React.MouseEvent) => {
        e.stopPropagation();
        try {
            await api.delete(`/api/ai/sessions/${id}`);
            const newSessions = sessions.filter(s => s._id !== id);
            setSessions(newSessions);
            if (activeSession?._id === id) {
                setActiveSession(newSessions[0] || null);
            }
        } catch (err) {}
    };

    // ── File Upload (Personal) ───────────────────────────────────────────────

    const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        if (!file.name.toLowerCase().endsWith('.pdf')) {
            setUploadStatus('error');
            setUploadMessage('Only PDF files are supported.');
            showNotification("Only PDF files are supported.", "error");
            return;
        }

        setPersonalFile(file);
        setUploadStatus('uploading');
        setUploadMessage('Extracting knowledge...');

        const formData = new FormData();
        formData.append('file', file);

        try {
            const res = await api.post('/api/personal-upload', formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });
            setUploadStatus('ready');
            setUploadMessage(`Document indexed: ${res.data.chunk_count} chunks.`);
        } catch (err: any) {
            setUploadStatus('error');
            setUploadMessage(err.response?.data?.detail || 'Failed to process PDF.');
            setPersonalFile(null);
            showNotification(err.response?.data?.detail || 'Failed to process PDF.', "error");
        }
    };

    // ── Chat ─────────────────────────────────────────────────────────────────

    const handleSend = async () => {
        if (!query.trim() || loading || !activeSession) return;

        // Guard: personal mode requires a file indexed first
        if (activeMode.key === 'personal' && uploadStatus !== 'ready') {
            showNotification("Please upload a PDF first.", "warning");
            return;
        }

        const userMsg: Message = { role: 'user', content: query, timestamp: new Date() };
        
        // Optimistically update UI
        const updatedSession = { ...activeSession, messages: [...activeSession.messages, userMsg] };
        setActiveSession(updatedSession);
        
        setQuery('');
        setLoading(true);
        
        try {
            const res = await api.post(`/api/ai/sessions/${activeSession._id}/query`, {
                query: userMsg.content,
            });
            
            const aiMsg: Message = {
                role: 'ai',
                content: res.data.response,
                sources: res.data.sources,
                timestamp: new Date(),
            };
            
            setActiveSession(prev => prev ? { ...prev, messages: [...prev.messages, aiMsg], title: userMsg.content.substring(0, 30) + '...' } : null);
            // Refresh sessions list to show new title/updatedAt
            const semsRes = await api.get(`/api/ai/sessions?mode=${activeMode.key}`);
            setSessions(semsRes.data);
            
        } catch (err: any) {
            const errorMsg: Message = {
                role: 'ai',
                content: `⚠️ ${err.response?.data?.detail || 'Connection failed.'}`,
                timestamp: new Date()
            };
            setActiveSession(prev => prev ? { ...prev, messages: [...prev.messages, errorMsg] } : null);
        } finally {
            setLoading(false);
        }
    };

    const UploadStatusBadge = () => {
        if (uploadStatus === 'idle') return null;
        const configs = {
            uploading: { icon: <Loader2 size={12} className="animate-spin" />, color: '#fbbf24', bg: 'rgba(251,191,36,0.1)', text: 'Processing...' },
            ready:     { icon: <CheckCircle2 size={12} />, color: '#34d399', bg: 'rgba(52,211,153,0.1)', text: `Indexed` },
            error:     { icon: <AlertCircle size={12} />, color: '#f87171', bg: 'rgba(248,113,113,0.1)', text: 'Failed' },
        };
        const cfg = configs[uploadStatus];
        return (
            <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-lg text-[9px] font-black uppercase tracking-widest"
                style={{ background: cfg.bg, color: cfg.color, border: `1px solid ${cfg.color}30` }}>
                {cfg.icon} {cfg.text}
            </div>
        );
    };

    return (
        <DashboardLayout>
            <div className="flex flex-col h-[calc(100vh-5rem)]">
                {/* Header */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
                    <div>
                        <h1 className="text-3xl font-black text-white tracking-tight flex items-center gap-3">
                            <span className="w-10 h-10 rounded-xl flex items-center justify-center"
                                style={{ background: 'linear-gradient(135deg,#7c3aed,#a855f7)', boxShadow: '0 0 20px rgba(124,58,237,0.4)' }}>
                                <Bot size={20} color="white" />
                            </span>
                            AI <span className="text-gradient">Assistant</span>
                        </h1>
                        <p className="text-xs font-bold mt-1" style={{ color: 'var(--text-muted)' }}>
                            {activeMode.desc}
                        </p>
                    </div>

                    <div className="flex p-1 rounded-xl gap-1 bg-[#1a1b26]/50 border border-white/10">
                        {MODES.map(m => (
                            <button key={m.key} onClick={() => setActiveMode(m as any)}
                                className={`flex items-center gap-2 px-5 py-2.5 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all duration-300 ${activeMode.key === m.key ? 'text-white' : 'text-gray-500 hover:text-gray-300'}`}
                                style={activeMode.key === m.key 
                                    ? { background: `linear-gradient(135deg, ${m.color}, ${m.color}cc)`, boxShadow: `0 4px 15px ${m.color}40` }
                                    : {}}>
                                {m.icon} {m.label}
                            </button>
                        ))}
                    </div>
                </div>

                <div className="flex gap-6 flex-1 min-h-0">
                    {/* Sidebar: Chat Management */}
                    <div className="w-72 shrink-0 flex flex-col gap-4">
                        <button onClick={handleCreateSession}
                            className="w-full flex items-center justify-center gap-2 py-4 rounded-xl text-xs font-black uppercase tracking-widest transition-all"
                            style={{ background: 'linear-gradient(135deg,#7c3aed,#a855f7)', color: 'white', boxShadow: '0 4px 15px rgba(124,58,237,0.3)' }}>
                            <Plus size={16} /> New Study Chat
                        </button>

                        <div className="card-v2 !p-4 flex-1 flex flex-col min-h-0 bg-[#0c0d12]/50">
                            <h3 className="text-[10px] font-black uppercase tracking-widest mb-4" style={{ color: 'var(--text-muted)' }}>Recent Chats ({sessions.length}/3)</h3>
                            <div className="flex-1 overflow-y-auto space-y-2 pr-1 custom-scrollbar">
                                {sessionsLoading ? (
                                    <div className="flex items-center justify-center py-10"><Loader2 size={20} className="animate-spin text-purple-500" /></div>
                                ) : sessions.length === 0 ? (
                                    <p className="text-[10px] font-bold text-center py-10" style={{ color: 'var(--text-muted)' }}>No sessions yet</p>
                                ) : (
                                    sessions.map(s => (
                                        <button key={s._id} onClick={() => setActiveSession(s)}
                                            className={`w-full group text-left p-3 rounded-xl border transition-all flex items-center justify-between ${activeSession?._id === s._id ? 'bg-purple-500/10 border-purple-500/30' : 'border-white/5 bg-white/5 hover:bg-white/10'}`}>
                                            <div className="flex items-center gap-3 min-w-0">
                                                <MessageSquare size={14} className={activeSession?._id === s._id ? 'text-purple-400' : 'text-gray-500'} />
                                                <div className="min-w-0">
                                                    <p className={`text-xs font-bold truncate ${activeSession?._id === s._id ? 'text-white' : 'text-gray-400'}`}>{s.title}</p>
                                                    <p className="text-[9px] font-medium opacity-50 mt-0.5" style={{ color: 'var(--text-muted)' }}>{new Date(s.updatedAt).toLocaleDateString()}</p>
                                                </div>
                                            </div>
                                            <X size={14} className="opacity-0 group-hover:opacity-40 hover:!opacity-100 transition-opacity" onClick={(e) => handleDeleteSession(s._id, e)} />
                                        </button>
                                    ))
                                )}
                            </div>
                        </div>

                        {/* Mode Context Config */}
                        <div className="card-v2 !p-4 space-y-4 bg-[#0c0d12]/50">
                            {activeMode.key === 'syllabus' ? (
                                <div className="space-y-4">
                                     <div>
                                        <p className="text-[10px] font-black uppercase tracking-widest mb-2" style={{ color: 'var(--text-muted)' }}>Semester</p>
                                        <select value={selectedSem || ''} onChange={e => { 
                                            setSelectedSem(e.target.value); 
                                            if (e.target.value) fetchSubjects(e.target.value);
                                            else setSubjects([]);
                                        }}
                                            className="w-full rounded-lg px-3 py-2 text-xs font-bold bg-white/5 border border-white/10 outline-none text-white appearance-none cursor-pointer">
                                            <option value="">Select Sem</option>
                                            {semesters.map(s => <option key={s._id} value={s._id} className="bg-[#0a0b10]">{s.semester_name}</option>)}
                                        </select>
                                    </div>
                                    <div>
                                        <p className="text-[10px] font-black uppercase tracking-widest mb-2" style={{ color: 'var(--text-muted)' }}>Subject</p>
                                        <select value={selectedSub || ''} onChange={e => setSelectedSub(e.target.value)}
                                            className="w-full rounded-lg px-3 py-2 text-xs font-bold bg-white/5 border border-white/10 outline-none text-white appearance-none cursor-pointer"
                                            disabled={!selectedSem}>
                                            <option value="">Select Subject</option>
                                            {subjects.map(s => <option key={s._id} value={s._id} className="bg-[#0a0b10]">{s.name}</option>)}
                                        </select>
                                    </div>
                                </div>
                            ) : (
                                <div className="space-y-4">
                                    <div className="flex items-center justify-between">
                                        <p className="text-[10px] font-black uppercase tracking-widest" style={{ color: 'var(--text-muted)' }}>Study Document</p>
                                        <UploadStatusBadge />
                                    </div>
                                    <label className="flex flex-col items-center justify-center w-full h-24 border-2 border-dashed border-white/10 rounded-xl cursor-pointer hover:bg-white/5 transition-all">
                                        {uploadStatus === 'uploading' ? <Loader2 size={18} className="animate-spin text-purple-400" /> : <Upload size={18} className="text-gray-500 mb-1" />}
                                        <p className="text-[10px] font-bold text-gray-500">{uploadStatus === 'ready' ? personalFile?.name : 'Upload PDF'}</p>
                                        <input ref={fileInputRef} type="file" accept=".pdf" className="hidden" onChange={handleFileChange} />
                                    </label>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Chat Area */}
                    <div className="flex-1 flex flex-col min-h-0 bg-[#0c0d12]/30 rounded-2xl border border-white/5 overflow-hidden">
                        {activeSession ? (
                            <>
                                <div className="flex-1 overflow-y-auto p-6 space-y-6 custom-scrollbar">
                                    {activeSession.messages.length === 0 && (
                                        <div className="h-full flex flex-col items-center justify-center opacity-30 text-center px-10">
                                            <MessageSquare size={48} className="mb-4" />
                                            <h4 className="text-xl font-black">Ready to study?</h4>
                                            <p className="text-xs font-bold mt-2">Ask a question based on the {activeMode.key === 'syllabus' ? activeSession.metadata.subject : 'uploaded PDF'}.</p>
                                        </div>
                                    )}
                                    {activeSession.messages.map((m, i) => (
                                        <motion.div key={i} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                                            className={`flex gap-4 ${m.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}>
                                            <div className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0" 
                                                style={m.role === 'user' ? { background: '#7c3aed' } : { background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)' }}>
                                                {m.role === 'user' ? <User size={14} color="white" /> : <Bot size={14} className="text-purple-400" />}
                                            </div>
                                            <div className={`max-w-[80%] space-y-2 ${m.role === 'user' ? 'text-right' : 'text-left'}`}>
                                                <div className={`px-4 py-3 rounded-2xl text-sm font-medium leading-relaxed ${m.role === 'user' ? 'bg-purple-600/20 text-white border border-purple-600/30' : 'bg-white/5 text-gray-200 border border-white/5'}`}>
                                                    <pre className="whitespace-pre-wrap font-sans">{m.content}</pre>
                                                </div>
                                                {m.sources && m.sources.length > 0 && (
                                                    <div className="flex flex-wrap gap-2 pt-1">
                                                        {m.sources.map((s, si) => (
                                                            <span key={si} className="text-[9px] font-black px-2 py-0.5 rounded uppercase tracking-widest bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">📎 {s}</span>
                                                        ))}
                                                    </div>
                                                )}
                                            </div>
                                        </motion.div>
                                    ))}
                                    {loading && (
                                        <div className="flex gap-4">
                                            <div className="w-8 h-8 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center"><Bot size={14} className="text-purple-400" /></div>
                                            <div className="px-5 py-3 rounded-2xl bg-white/5 flex items-center gap-3">
                                                <Loader2 size={14} className="animate-spin text-purple-500" />
                                                <span className="text-[10px] font-black uppercase tracking-widest text-gray-500">Studying material...</span>
                                            </div>
                                        </div>
                                    )}
                                    <div ref={bottomRef} />
                                </div>

                                <div className="p-4 bg-white/5 border-t border-white/5">
                                    <div className="flex gap-3">
                                        <input value={query} onChange={e => setQuery(e.target.value)} onKeyDown={e => e.key === 'Enter' && handleSend()}
                                            placeholder={`Ask anything about ${activeMode.key === 'syllabus' ? activeSession.metadata.subject : 'this document'}...`}
                                            className="flex-1 bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm outline-none focus:border-purple-500/40 transition-all text-white" />
                                        <button onClick={handleSend} disabled={loading || !query.trim()}
                                            className="w-12 h-12 rounded-xl flex items-center justify-center bg-purple-600 text-white shadow-lg shadow-purple-900/40 disabled:opacity-50 transition-all active:scale-95">
                                            {loading ? <Loader2 size={18} className="animate-spin" /> : <Send size={18} />}
                                        </button>
                                    </div>
                                </div>
                            </>
                        ) : (
                            <div className="flex-1 flex flex-col items-center justify-center h-full opacity-30 text-center">
                                <Plus size={48} className="mb-4" />
                                <h4 className="text-xl font-black italic">Select or Create a Chat</h4>
                                <p className="text-xs font-bold mt-2 max-w-xs">StudySync isolates your sessions for focused learning. Start a new chat to begin.</p>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </DashboardLayout>
    );
};

export default AIAssistant;
