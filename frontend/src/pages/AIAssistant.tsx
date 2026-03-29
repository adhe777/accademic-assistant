import { useState, useEffect, useRef } from 'react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import DashboardLayout from '../components/DashboardLayout';
import { motion, AnimatePresence } from 'framer-motion';
import {
    Send, Bot, User, BookOpen, Brain, FileText, ChevronDown,
    Sparkles, Loader2, X, Upload, Trash2,
    BarChart2
} from 'lucide-react';

const MODES = [
    { key: 'SYLLABUS MODE', label: 'Syllabus Mode', icon: <BookOpen size={16} />, color: '#7c3aed', desc: 'Answers strictly from uploaded course materials' },
    { key: 'PERSONAL STUDY MODE', label: 'Personal Mode', icon: <Brain size={16} />, color: '#0d9488', desc: 'Free-form chat — upload your own notes' },
];

const SEMESTERS = [1, 2, 3, 4, 5, 6, 7, 8].map(n => `Sem ${n}`);

interface Message { role: 'user' | 'ai'; content: string; sources?: string[]; timestamp: Date; }

const AIAssistant = () => {
    const { } = useAuth();
    const [activeMode, setActiveMode] = useState(MODES[0]);
    const [messages, setMessages] = useState<Message[]>([]);
    const [query, setQuery] = useState('');
    const [loading, setLoading] = useState(false);
    const [selectedSem, setSelectedSem] = useState('');
    const [userInfo, setUserInfo] = useState<any>(null);
    const [personalFile, setPersonalFile] = useState<File | null>(null);

    // Notes Generator state
    const [notesLoading, setNotesLoading] = useState(false);
    const [notesData, setNotesData] = useState<any>(null);
    const [notesError, setNotesError] = useState('');

    // Topic Breakdown state
    const [topicLoading, setTopicLoading] = useState(false);
    const [topicData, setTopicData] = useState<any>(null);
    const [topicSubject, setTopicSubject] = useState('');
    const [showTopicModal, setShowTopicModal] = useState(false);
    const [showNotesModal, setShowNotesModal] = useState(false);

    const bottomRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        api.get('/auth/me').then(r => {
            setUserInfo(r.data);
            setSelectedSem(r.data.semester || 'Sem 1');
        }).catch(() => {});
    }, []);

    useEffect(() => {
        bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    const handleSend = async () => {
        if (!query.trim() || loading) return;
        const userMsg: Message = { role: 'user', content: query, timestamp: new Date() };
        setMessages(prev => [...prev, userMsg]);
        setQuery('');
        setLoading(true);
        try {
            const payload: any = {
                mode: activeMode.key,
                query: userMsg.content,
            };
            if (activeMode.key === 'SYLLABUS MODE') {
                payload.semester = selectedSem;
                payload.department = userInfo?.department;
            }
            const res = await api.post('/api/query', payload);
            const aiMsg: Message = {
                role: 'ai',
                content: res.data.response,
                sources: res.data.sources,
                timestamp: new Date(),
            };
            setMessages(prev => [...prev, aiMsg]);
        } catch (err: any) {
            setMessages(prev => [...prev, {
                role: 'ai',
                content: `⚠️ ${err.response?.data?.detail || 'Failed to get AI response. Please try again.'}`,
                timestamp: new Date()
            }]);
        } finally {
            setLoading(false);
        }
    };

    const handleGenerateNotes = async () => {
        setNotesLoading(true);
        setNotesError('');
        setNotesData(null);
        setShowNotesModal(true);
        try {
            const res = await api.post('/api/generate-notes', {
                course: userInfo?.department,
                semester: selectedSem,
            });
            if (res.data.error) throw new Error(res.data.error);
            setNotesData(res.data);
        } catch (err: any) {
            setNotesError(err.response?.data?.detail || err.message || 'Failed to generate notes.');
        } finally {
            setNotesLoading(false);
        }
    };

    const handleAnalyzeSubject = async () => {
        if (!topicSubject.trim()) return;
        setTopicLoading(true);
        setTopicData(null);
        setShowTopicModal(true);
        try {
            const res = await api.post('/api/analyze-subject', {
                course: userInfo?.department,
                semester: selectedSem,
                subject: topicSubject,
            });
            setTopicData(res.data);
        } catch (err: any) {
            setTopicData({ error: err.response?.data?.detail || 'Failed to analyze subject.' });
        } finally {
            setTopicLoading(false);
        }
    };

    const relevanceColor = (r: string) => r === 'High' ? '#f87171' : r === 'Medium' ? '#fbbf24' : '#34d399';

    return (
        <DashboardLayout>
            <div className="flex flex-col h-[calc(100vh-5rem)] gap-0">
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

                    {/* Mode Toggle */}
                    <div className="flex p-1 rounded-xl gap-1" style={{ background: 'rgba(124,58,237,0.06)', border: '1px solid rgba(124,58,237,0.15)' }}>
                        {MODES.map(m => (
                            <button key={m.key} onClick={() => setActiveMode(m)}
                                className="flex items-center gap-2 px-5 py-2.5 rounded-lg text-xs font-black uppercase tracking-widest transition-all duration-300"
                                style={activeMode.key === m.key
                                    ? { background: `linear-gradient(135deg, ${m.color}30, ${m.color}15)`, color: m.color, border: `1px solid ${m.color}40` }
                                    : { color: 'var(--text-muted)' }}>
                                {m.icon} {m.label}
                            </button>
                        ))}
                    </div>
                </div>

                <div className="flex gap-6 flex-1 min-h-0">
                    {/* Sidebar Controls */}
                    <div className="w-64 shrink-0 flex flex-col gap-4">
                        {activeMode.key === 'SYLLABUS MODE' && (
                            <div className="card-v2 !p-5 space-y-3">
                                <p className="text-[10px] font-black uppercase tracking-widest" style={{ color: 'var(--text-muted)' }}>Semester</p>
                                <div className="relative">
                                    <select value={selectedSem} onChange={e => setSelectedSem(e.target.value)}
                                        className="w-full rounded-xl px-4 py-3 text-sm font-bold outline-none appearance-none cursor-pointer"
                                        style={{ background: 'var(--bg-card-2)', border: '1px solid rgba(124,58,237,0.2)', color: 'var(--text-primary)' }}>
                                        {SEMESTERS.map(s => <option key={s} value={s} className="bg-[#0a0b10]">{s}</option>)}
                                    </select>
                                    <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" size={14} style={{ color: 'var(--text-muted)' }} />
                                </div>
                                <p className="text-[10px] font-black tracking-widest" style={{ color: 'var(--text-muted)' }}>
                                    Course: <span className="text-white">{userInfo?.department || 'N/A'}</span>
                                </p>
                            </div>
                        )}

                        {activeMode.key === 'PERSONAL STUDY MODE' && (
                            <div className="card-v2 !p-5 space-y-3">
                                <p className="text-[10px] font-black uppercase tracking-widest" style={{ color: 'var(--text-muted)' }}>Upload Notes</p>
                                <label className="flex flex-col items-center justify-center w-full h-24 border-2 border-dashed rounded-xl cursor-pointer transition-all"
                                    style={{ borderColor: 'rgba(13,148,136,0.3)', background: 'rgba(13,148,136,0.04)' }}>
                                    <Upload size={20} style={{ color: personalFile ? '#34d399' : 'rgba(13,148,136,0.4)' }} />
                                    <p className="text-[10px] font-bold mt-2" style={{ color: 'var(--text-muted)' }}>
                                        {personalFile ? personalFile.name : 'PDF / DOCX'}
                                    </p>
                                    <input type="file" accept=".pdf,.doc,.docx,.txt" className="hidden" onChange={e => setPersonalFile(e.target.files?.[0] || null)} />
                                </label>
                            </div>
                        )}

                        {/* AI Tools — Syllabus mode only */}
                        {activeMode.key === 'SYLLABUS MODE' && (
                            <div className="card-v2 !p-5 space-y-3">
                                <p className="text-[10px] font-black uppercase tracking-widest" style={{ color: 'var(--text-muted)' }}>AI Tools</p>
                                <button onClick={handleGenerateNotes}
                                    className="w-full flex items-center gap-3 p-3 rounded-xl text-xs font-black transition-all"
                                    style={{ background: 'rgba(124,58,237,0.1)', border: '1px solid rgba(124,58,237,0.2)', color: '#a78bfa' }}
                                    onMouseEnter={e => (e.currentTarget.style.background = 'rgba(124,58,237,0.2)')}
                                    onMouseLeave={e => (e.currentTarget.style.background = 'rgba(124,58,237,0.1)')}>
                                    <FileText size={16} /> Generate Notes
                                </button>

                                <div className="space-y-2">
                                    <input value={topicSubject} onChange={e => setTopicSubject(e.target.value)}
                                        placeholder="Enter subject name..."
                                        className="w-full rounded-xl px-3 py-2.5 text-xs font-bold outline-none"
                                        style={{ background: 'var(--bg-card-2)', border: '1px solid rgba(124,58,237,0.15)', color: 'var(--text-primary)' }} />
                                    <button onClick={handleAnalyzeSubject} disabled={!topicSubject.trim()}
                                        className="w-full flex items-center gap-3 p-3 rounded-xl text-xs font-black transition-all"
                                        style={{ background: 'rgba(236,72,153,0.1)', border: '1px solid rgba(236,72,153,0.2)', color: '#f472b6', opacity: topicSubject.trim() ? 1 : 0.4 }}
                                        onMouseEnter={e => topicSubject && (e.currentTarget.style.background = 'rgba(236,72,153,0.2)')}
                                        onMouseLeave={e => topicSubject && (e.currentTarget.style.background = 'rgba(236,72,153,0.1)')}>
                                        <BarChart2 size={16} /> Analyze Subject
                                    </button>
                                </div>
                            </div>
                        )}

                        {/* Clear Chat */}
                        {messages.length > 0 && (
                            <button onClick={() => setMessages([])}
                                className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-black transition-all self-start"
                                style={{ background: 'rgba(239,68,68,0.06)', border: '1px solid rgba(239,68,68,0.15)', color: '#f87171' }}>
                                <Trash2 size={13} /> Clear Chat
                            </button>
                        )}
                    </div>

                    {/* Chat Area */}
                    <div className="flex-1 flex flex-col min-h-0 rounded-2xl overflow-hidden"
                        style={{ background: 'var(--bg-card)', border: '1px solid rgba(124,58,237,0.15)' }}>
                        {/* Messages */}
                        <div className="flex-1 overflow-y-auto p-6 space-y-5">
                            {messages.length === 0 && (
                                <div className="flex flex-col items-center justify-center h-full text-center opacity-50">
                                    <Bot size={48} style={{ color: '#7c3aed', marginBottom: '1rem' }} />
                                    <p className="text-sm font-black text-white">Ask StudySync AI anything</p>
                                    <p className="text-xs font-bold mt-1" style={{ color: 'var(--text-muted)' }}>
                                        {activeMode.key === 'SYLLABUS MODE' ? 'Answers are based on your uploaded semester notes' : 'Free-form answers — no restrictions'}
                                    </p>
                                </div>
                            )}
                            {messages.map((m, i) => (
                                <motion.div key={i} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                                    className={`flex gap-3 ${m.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}>
                                    <div className="w-9 h-9 shrink-0 rounded-xl flex items-center justify-center"
                                        style={m.role === 'user'
                                            ? { background: 'linear-gradient(135deg,#7c3aed,#a855f7)' }
                                            : { background: 'rgba(124,58,237,0.1)', border: '1px solid rgba(124,58,237,0.2)' }}>
                                        {m.role === 'user' ? <User size={16} color="white" /> : <Bot size={16} style={{ color: '#a78bfa' }} />}
                                    </div>
                                    <div className="max-w-[75%] space-y-1">
                                        <div className="px-5 py-4 rounded-2xl text-sm leading-relaxed font-medium"
                                            style={m.role === 'user'
                                                ? { background: 'linear-gradient(135deg,rgba(124,58,237,0.2),rgba(168,85,247,0.1))', color: 'var(--text-primary)', border: '1px solid rgba(124,58,237,0.2)' }
                                                : { background: 'var(--bg-card-2)', color: 'var(--text-primary)', border: '1px solid rgba(255,255,255,0.05)' }}>
                                            <pre className="whitespace-pre-wrap font-sans">{m.content}</pre>
                                        </div>
                                        {m.sources && m.sources.length > 0 && (
                                            <div className="flex flex-wrap gap-1 px-2">
                                                {m.sources.map((s, si) => (
                                                    <span key={si} className="text-[9px] font-black px-2 py-0.5 rounded uppercase tracking-widest"
                                                        style={{ background: 'rgba(13,148,136,0.1)', color: '#34d399', border: '1px solid rgba(13,148,136,0.2)' }}>
                                                        📎 {s}
                                                    </span>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                </motion.div>
                            ))}
                            {loading && (
                                <div className="flex gap-3">
                                    <div className="w-9 h-9 rounded-xl flex items-center justify-center"
                                        style={{ background: 'rgba(124,58,237,0.1)', border: '1px solid rgba(124,58,237,0.2)' }}>
                                        <Bot size={16} style={{ color: '#a78bfa' }} />
                                    </div>
                                    <div className="px-5 py-4 rounded-2xl flex items-center gap-2"
                                        style={{ background: 'var(--bg-card-2)', border: '1px solid rgba(255,255,255,0.05)' }}>
                                        <Loader2 size={16} className="animate-spin" style={{ color: '#a78bfa' }} />
                                        <span className="text-xs font-bold" style={{ color: 'var(--text-muted)' }}>Thinking...</span>
                                    </div>
                                </div>
                            )}
                            <div ref={bottomRef} />
                        </div>

                        {/* Input */}
                        <div className="p-4 border-t" style={{ borderColor: 'rgba(124,58,237,0.12)' }}>
                            <div className="flex gap-3">
                                <input
                                    value={query}
                                    onChange={e => setQuery(e.target.value)}
                                    onKeyDown={e => e.key === 'Enter' && !e.shiftKey && handleSend()}
                                    placeholder={activeMode.key === 'SYLLABUS MODE' ? 'Ask a question about your syllabus...' : 'Ask anything...'}
                                    className="flex-1 rounded-xl px-5 py-3.5 text-sm font-medium outline-none"
                                    style={{ background: 'var(--bg-card-2)', border: '1px solid rgba(124,58,237,0.15)', color: 'var(--text-primary)' }}
                                    onFocus={e => (e.target.style.borderColor = 'rgba(124,58,237,0.45)')}
                                    onBlur={e => (e.target.style.borderColor = 'rgba(124,58,237,0.15)')} />
                                <motion.button whileTap={{ scale: 0.95 }} onClick={handleSend} disabled={loading || !query.trim()}
                                    className="w-12 h-12 rounded-xl flex items-center justify-center transition-all"
                                    style={{ background: 'linear-gradient(135deg,#7c3aed,#a855f7)', boxShadow: '0 0 20px rgba(124,58,237,0.4)', opacity: loading || !query.trim() ? 0.5 : 1 }}>
                                    {loading ? <Loader2 size={18} color="white" className="animate-spin" /> : <Send size={18} color="white" />}
                                </motion.button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* AI Notes Modal */}
            <AnimatePresence>
                {showNotesModal && (
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                        className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-black/70 backdrop-blur-sm">
                        <motion.div initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.9 }}
                            className="w-full max-w-3xl max-h-[85vh] overflow-y-auto rounded-2xl"
                            style={{ background: 'var(--bg-card)', border: '1px solid rgba(124,58,237,0.25)', boxShadow: '0 0 60px rgba(124,58,237,0.2)' }}>
                            <div className="p-6 border-b flex items-center justify-between" style={{ borderColor: 'rgba(124,58,237,0.15)' }}>
                                <div className="flex items-center gap-3">
                                    <Sparkles size={18} style={{ color: '#a78bfa' }} />
                                    <h3 className="text-base font-black text-white">AI Generated Notes</h3>
                                    <span className="text-[10px] font-black px-2 py-0.5 rounded-lg uppercase tracking-widest"
                                        style={{ background: 'rgba(124,58,237,0.1)', color: '#a78bfa', border: '1px solid rgba(124,58,237,0.2)' }}>
                                        {selectedSem} · {userInfo?.department}
                                    </span>
                                </div>
                                <button onClick={() => setShowNotesModal(false)} style={{ color: 'var(--text-muted)' }}><X size={18} /></button>
                            </div>
                            <div className="p-7 space-y-8">
                                {notesLoading && (
                                    <div className="flex flex-col items-center justify-center py-20">
                                        <Loader2 size={36} className="animate-spin mb-4" style={{ color: '#a78bfa' }} />
                                        <p className="text-sm font-black" style={{ color: 'var(--text-muted)' }}>Generating your study material...</p>
                                    </div>
                                )}
                                {notesError && <div className="p-4 rounded-xl text-sm font-bold" style={{ background: 'rgba(239,68,68,0.1)', color: '#f87171', border: '1px solid rgba(239,68,68,0.2)' }}>{notesError}</div>}
                                {notesData && !notesLoading && (
                                    <>
                                        {/* Summary */}
                                        <div>
                                            <h4 className="text-[10px] font-black uppercase tracking-widest mb-3" style={{ color: '#a78bfa' }}>📝 Summary</h4>
                                            <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>{notesData.summary}</p>
                                        </div>
                                        {/* Key Points */}
                                        {notesData.key_points?.length > 0 && (
                                            <div>
                                                <h4 className="text-[10px] font-black uppercase tracking-widest mb-3" style={{ color: '#34d399' }}>⭐ Key Points</h4>
                                                <ul className="space-y-2">
                                                    {notesData.key_points.map((p: string, i: number) => (
                                                        <li key={i} className="flex gap-2 text-sm" style={{ color: 'var(--text-secondary)' }}>
                                                            <span className="text-xs font-black text-green-400 mt-0.5">→</span>{p}
                                                        </li>
                                                    ))}
                                                </ul>
                                            </div>
                                        )}
                                        {/* Short Notes */}
                                        {notesData.short_notes?.length > 0 && (
                                            <div>
                                                <h4 className="text-[10px] font-black uppercase tracking-widest mb-3" style={{ color: '#fbbf24' }}>💡 Short Notes</h4>
                                                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                                    {notesData.short_notes.map((n: string, i: number) => (
                                                        <div key={i} className="p-3 rounded-xl text-xs font-medium" style={{ background: 'rgba(251,191,36,0.05)', border: '1px solid rgba(251,191,36,0.15)', color: 'var(--text-secondary)' }}>{n}</div>
                                                    ))}
                                                </div>
                                            </div>
                                        )}
                                        {/* Questions */}
                                        {notesData.questions && (
                                            <div>
                                                <h4 className="text-[10px] font-black uppercase tracking-widest mb-4" style={{ color: '#f472b6' }}>❓ Question Bank</h4>
                                                <div className="space-y-4">
                                                    {[['2 Mark', notesData.questions.two_mark], ['5 Mark', notesData.questions.five_mark], ['10 Mark', notesData.questions.ten_mark]].map(([label, qs]: any) => (
                                                        qs?.length > 0 && (
                                                            <div key={label as string}>
                                                                <p className="text-[10px] font-black uppercase tracking-widest mb-2" style={{ color: 'var(--text-muted)' }}>{label}</p>
                                                                <ul className="space-y-1.5">
                                                                    {qs.map((q: string, qi: number) => (
                                                                        <li key={qi} className="flex gap-2 text-sm" style={{ color: 'var(--text-secondary)' }}>
                                                                            <span className="text-xs font-black" style={{ color: '#f472b6' }}>{qi + 1}.</span>{q}
                                                                        </li>
                                                                    ))}
                                                                </ul>
                                                            </div>
                                                        )
                                                    ))}
                                                </div>
                                            </div>
                                        )}
                                    </>
                                )}
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Topic Breakdown Modal */}
            <AnimatePresence>
                {showTopicModal && (
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                        className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-black/70 backdrop-blur-sm">
                        <motion.div initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.9 }}
                            className="w-full max-w-2xl max-h-[85vh] overflow-y-auto rounded-2xl"
                            style={{ background: 'var(--bg-card)', border: '1px solid rgba(236,72,153,0.25)', boxShadow: '0 0 60px rgba(236,72,153,0.15)' }}>
                            <div className="p-6 border-b flex items-center justify-between" style={{ borderColor: 'rgba(236,72,153,0.15)' }}>
                                <div className="flex items-center gap-3">
                                    <BarChart2 size={18} style={{ color: '#f472b6' }} />
                                    <h3 className="text-base font-black text-white">Topic Breakdown</h3>
                                    <span className="text-[10px] font-black px-2 py-0.5 rounded-lg uppercase tracking-widest"
                                        style={{ background: 'rgba(236,72,153,0.1)', color: '#f472b6', border: '1px solid rgba(236,72,153,0.2)' }}>
                                        {topicSubject}
                                    </span>
                                </div>
                                <button onClick={() => setShowTopicModal(false)} style={{ color: 'var(--text-muted)' }}><X size={18} /></button>
                            </div>
                            <div className="p-7 space-y-6">
                                {topicLoading && (
                                    <div className="flex flex-col items-center justify-center py-16">
                                        <Loader2 size={36} className="animate-spin mb-4" style={{ color: '#f472b6' }} />
                                        <p className="text-sm font-black" style={{ color: 'var(--text-muted)' }}>Analysing subject content...</p>
                                    </div>
                                )}
                                {topicData?.error && <div className="p-4 rounded-xl text-sm font-bold" style={{ background: 'rgba(239,68,68,0.1)', color: '#f87171', border: '1px solid rgba(239,68,68,0.2)' }}>{topicData.error}</div>}
                                {topicData && !topicLoading && !topicData.error && (
                                    <>
                                        {topicData.important_topics?.map((t: any) => (
                                            <div key={t.topic} className="p-5 rounded-2xl space-y-3" style={{ background: 'rgba(236,72,153,0.04)', border: '1px solid rgba(236,72,153,0.12)' }}>
                                                <div className="flex items-center justify-between">
                                                    <p className="text-sm font-black text-white">{t.topic}</p>
                                                    <span className="text-[9px] font-black px-2 py-0.5 rounded-full uppercase tracking-widest"
                                                        style={{ background: `${relevanceColor(t.exam_relevance)}15`, color: relevanceColor(t.exam_relevance), border: `1px solid ${relevanceColor(t.exam_relevance)}30` }}>
                                                        {t.exam_relevance}
                                                    </span>
                                                </div>
                                                <div className="flex flex-wrap gap-2">
                                                    {t.subtopics?.map((s: string) => (
                                                        <span key={s} className="text-[10px] font-bold px-2.5 py-1 rounded-lg" style={{ background: 'rgba(255,255,255,0.04)', color: 'var(--text-muted)', border: '1px solid rgba(255,255,255,0.06)' }}>{s}</span>
                                                    ))}
                                                </div>
                                            </div>
                                        ))}
                                        {topicData.exam_tips?.length > 0 && (
                                            <div>
                                                <h4 className="text-[10px] font-black uppercase tracking-widest mb-3" style={{ color: '#fbbf24' }}>💡 Exam Tips</h4>
                                                <ul className="space-y-2">
                                                    {topicData.exam_tips.map((tip: string, i: number) => (
                                                        <li key={i} className="text-sm flex gap-2" style={{ color: 'var(--text-secondary)' }}><span style={{ color: '#fbbf24' }}>→</span>{tip}</li>
                                                    ))}
                                                </ul>
                                            </div>
                                        )}
                                    </>
                                )}
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>
        </DashboardLayout>
    );
};

export default AIAssistant;
