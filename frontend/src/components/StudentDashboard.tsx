import React, { useState, useEffect, useRef } from 'react';
import api from '../api/axios';
import {
    Send,
    Upload,
    FileText,
    Book,
    MessageSquare,
    Sparkles,
    Info,
    TrendingUp,
    History,
    ShieldCheck,
    Zap,
    Cpu,
    RefreshCw
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const StudentDashboard = () => {
    const [mode, setMode] = useState('Class');
    const [query, setQuery] = useState('');
    const [subject, setSubject] = useState('');
    const [chatHistory, setChatHistory] = useState<{ role: string, content: string }[]>([]);
    const [file, setFile] = useState<File | null>(null);
    const [contextStatus, setContextStatus] = useState({ syllabus_length: 0, personal_length: 0 });
    const [loading, setLoading] = useState(false);
    const [userProfile, setUserProfile] = useState<any>(null);
    const chatEndRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const storedProfile = sessionStorage.getItem('user_profile');
        if (storedProfile) {
            setUserProfile(JSON.parse(storedProfile));
        } else {
            fetchProfile();
        }
        fetchContextStatus();
    }, []);

    const fetchProfile = async () => {
        try {
            const response = await api.get('/auth/me');
            setUserProfile(response.data);
            sessionStorage.setItem('user_profile', JSON.stringify(response.data));
        } catch (error) {
            console.error("Error fetching profile", error);
        }
    };

    useEffect(() => {
        chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [chatHistory]);

    const fetchContextStatus = async () => {
        try {
            const response = await api.get('/api/context/status');
            setContextStatus(response.data);
        } catch (error) {
            console.error("Error fetching context status", error);
        }
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files) {
            setFile(e.target.files[0]);
        }
    };

    const handleUpload = async () => {
        if (!file) return;
        const formData = new FormData();
        formData.append('file', file);
        formData.append('context_type', 'Personal');

        try {
            await api.post('/api/upload', formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });
            setFile(null);
            fetchContextStatus();
        } catch (error) {
            console.error("Upload failed", error);
        }
    };

    const handleQuery = async () => {
        if (!query.trim()) return;

        const userMsg = { role: 'user', content: query };
        setChatHistory(prev => [...prev, userMsg]);
        setQuery('');
        setLoading(true);

        try {
            const response = await api.post('/api/query', {
                mode: mode,
                query: query,
                subject: mode === 'Class' ? subject : undefined
            });
            setChatHistory(prev => [...prev, { role: 'assistant', content: response.data.response }]);
        } catch (error) {
            console.error("Query failed", error);
            setChatHistory(prev => [...prev, { role: 'assistant', content: "I encountered an error while processing your request. Please try again." }]);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start mb-20">
            {/* Left Panel */}
            <div className="lg:col-span-4 space-y-6">
                {/* Study Activity */}
                <div className="card-v2 !p-6">
                    <div className="flex items-center justify-between mb-6">
                        <h3 className="font-black text-[var(--text-primary)] flex items-center gap-2 text-xs uppercase tracking-widest">
                            <TrendingUp size={16} style={{ color: '#a78bfa' }} />
                            Study Activity
                        </h3>
                        <div className="badge-purple text-[9px]">Now</div>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                        <div className="p-4 rounded-2xl" style={{ background: 'rgba(124,58,237,0.08)', border: '1px solid rgba(124,58,237,0.15)' }}>
                            <p className="text-[9px] font-black text-slate-500 uppercase tracking-widest mb-1">Questions</p>
                            <div className="flex items-baseline gap-1">
                                <span className="text-2xl font-black tracking-tight" style={{ color: '#a78bfa' }}>{chatHistory.filter(m => m.role === 'user').length}</span>
                                <span className="text-[10px] font-bold text-slate-600">Total</span>
                            </div>
                        </div>
                        <div className="p-4 rounded-2xl" style={{ background: 'rgba(16,185,129,0.06)', border: '1px solid rgba(16,185,129,0.15)' }}>
                            <p className="text-[10px] font-black uppercase tracking-widest mb-1" style={{ color: 'rgba(52,211,153,0.6)' }}>Accuracy</p>
                            <div className="flex items-baseline gap-1">
                                <span className="text-2xl font-black tracking-tight text-emerald-400">98%</span>
                                <Zap size={10} className="text-emerald-500" />
                            </div>
                        </div>
                    </div>
                </div>

                {/* Learning Materials */}
                <div className="space-y-4">
                    <div className="px-4 text-[10px] font-black text-slate-600 uppercase tracking-widest">Learning Materials</div>

                    <div className={`group p-5 rounded-3xl border transition-all duration-500 ${contextStatus.syllabus_length > 0 ? 'hover:border-teal-500/20' : 'opacity-50'}`}
                        style={{ background: '#162032', borderColor: contextStatus.syllabus_length > 0 ? '#243b55' : '#1e3448' }}>
                        <div className="flex items-start justify-between mb-4">
                            <div className="w-11 h-11 rounded-2xl flex items-center justify-center text-white shadow-lg"
                                style={{ background: 'linear-gradient(135deg, #0d9488, #0f766e)', boxShadow: '0 6px 20px rgba(13,148,136,0.25)' }}>
                                <Book size={22} strokeWidth={1.5} />
                            </div>
                            <div className="px-2 py-1 rounded-full text-[9px] font-black uppercase tracking-widest"
                                style={contextStatus.syllabus_length > 0
                                    ? { background: 'rgba(13,148,136,0.1)', color: '#2dd4bf', border: '1px solid rgba(45,212,191,0.2)' }
                                    : { background: '#1a2840', color: '#334155', border: '1px solid #1e3448' }}>
                                {contextStatus.syllabus_length > 0 ? 'Ready' : 'Not Loaded'}
                            </div>
                        </div>
                        <h4 className="font-black text-[var(--text-primary)] tracking-tight text-lg">Class Syllabus</h4>
                        <p className="text-xs text-slate-500 font-bold mt-1">
                            {contextStatus.syllabus_length > 0 ? `${(contextStatus.syllabus_length / 1024).toFixed(1)} KB Course Data` : 'Waiting for teacher to upload'}
                        </p>
                    </div>

                    <div className={`group p-5 rounded-3xl border transition-all duration-500 ${contextStatus.personal_length > 0 ? 'hover:border-emerald-500/20' : 'opacity-50'}`}
                        style={{ background: '#162032', borderColor: contextStatus.personal_length > 0 ? '#243b55' : '#1e3448' }}>
                        <div className="flex items-start justify-between mb-4">
                            <div className="w-11 h-11 rounded-2xl flex items-center justify-center text-white shadow-lg"
                                style={{ background: 'linear-gradient(135deg, #059669, #065f46)', boxShadow: '0 6px 20px rgba(5,150,105,0.25)' }}>
                                <FileText size={22} strokeWidth={1.5} />
                            </div>
                            <div className="px-2 py-1 rounded-full text-[9px] font-black uppercase tracking-widest"
                                style={contextStatus.personal_length > 0
                                    ? { background: 'rgba(5,150,105,0.1)', color: '#34d399', border: '1px solid rgba(52,211,153,0.2)' }
                                    : { background: '#1a2840', color: '#334155', border: '1px solid #1e3448' }}>
                                {contextStatus.personal_length > 0 ? 'Enabled' : 'No Files'}
                            </div>
                        </div>
                        <h4 className="font-black text-[var(--text-primary)] tracking-tight text-lg">My Workspace</h4>
                        <p className="text-xs text-slate-500 font-bold mt-1">
                            {contextStatus.personal_length > 0 ? `${(contextStatus.personal_length / 1024).toFixed(1)} KB Saved Info` : 'Upload your own notes below'}
                        </p>
                    </div>
                </div>

                {/* Upload Section */}
                <div className="p-6 rounded-2xl border-2 border-dashed transition-all group cursor-pointer"
                    style={{ background: '#0f1923', borderColor: '#1e3448' }}
                    onMouseEnter={e => (e.currentTarget as HTMLDivElement).style.borderColor = 'rgba(45,212,191,0.3)'}
                    onMouseLeave={e => (e.currentTarget as HTMLDivElement).style.borderColor = '#1e3448'}>
                    <div className="flex items-center gap-3 mb-5">
                        <div className="w-8 h-8 rounded-lg flex items-center justify-center border"
                            style={{ background: '#162032', borderColor: '#243b55', color: '#2dd4bf' }}>
                            <Upload size={15} />
                        </div>
                        <h3 className="font-black text-[var(--text-primary)] text-sm uppercase tracking-widest">Upload Files</h3>
                    </div>
                    <div className="space-y-4">
                        <label className="flex flex-col items-center justify-center w-full p-7 border border-dashed rounded-2xl cursor-pointer transition-all"
                            style={{ background: '#162032', borderColor: '#243b55' }}>
                            <Cpu size={30} className="mb-3" style={{ color: '#334155' }} />
                            <p className="text-[10px] font-black uppercase tracking-widest text-center leading-relaxed" style={{ color: '#475569' }}>
                                {file ? file.name : 'Drop your files here\n(PDF or Image)'}
                            </p>
                            <input type="file" className="hidden" onChange={handleFileChange} />
                        </label>
                        <button
                            onClick={handleUpload}
                            disabled={!file}
                            className={`btn-primary w-full ${!file ? 'opacity-40 grayscale' : ''}`}
                        >
                            <Sparkles size={15} />
                            Upload
                        </button>
                    </div>
                </div>
            </div>

            {/* Right Panel: Chat */}
            <div className="lg:col-span-8 flex flex-col h-[800px] rounded-2xl overflow-hidden relative"
                style={{ background: 'var(--bg-card)', border: '1px solid rgba(124,58,237,0.15)', boxShadow: '0 24px 60px rgba(0,0,0,0.5)' }}>

                {/* Chat Header */}
                <div className="p-5 border-b flex items-center justify-between shrink-0"
                    style={{ background: 'var(--bg-main)', borderColor: 'rgba(124,58,237,0.12)' }}>
                    <div className="flex items-center gap-4">
                        <div className="w-11 h-11 rounded-xl flex items-center justify-center text-white"
                            style={{
                                background: 'linear-gradient(135deg, #7c3aed, #a855f7)',
                                boxShadow: '0 0 20px rgba(124,58,237,0.4)'
                            }}>
                            <MessageSquare size={22} strokeWidth={1.5} />
                        </div>
                        <div>
                            <div className="flex items-center gap-2">
                                <h3 className="font-black text-white tracking-tight text-lg">AI Assistant</h3>
                                {userProfile && (
                                    <div className="flex items-center gap-1.5 px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest"
                                        style={{ background: 'rgba(13,148,136,0.15)', color: '#2dd4bf', border: '1px solid rgba(45,212,191,0.2)' }}>
                                        <ShieldCheck size={10} />
                                        {userProfile.department} • {userProfile.semester}
                                    </div>
                                )}
                            </div>
                            <div className="flex items-center gap-2 mt-1">
                                <div className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse" style={{ boxShadow: '0 0 8px rgba(52,211,153,0.8)' }} />
                                <span className="text-[10px] font-bold uppercase tracking-[0.1em]" style={{ color: '#475569' }}>
                                    {userProfile ? `Online` : "Ready to chat"}
                                </span>
                            </div>
                        </div>
                    </div>

                    {/* Mode Toggle */}
                    <div className="flex p-1.5 rounded-2xl border" style={{ background: '#0b141f', borderColor: '#1a2840' }}>
                        {['Class', 'Personal'].map((m) => (
                            <button
                                key={m}
                                onClick={() => setMode(m)}
                                className="px-4 py-2 rounded-xl text-[10px] font-black tracking-widest transition-all duration-300"
                                style={mode === m
                                    ? { background: '#162032', color: '#2dd4bf', border: '1px solid rgba(45,212,191,0.2)', boxShadow: '0 0 15px rgba(13,148,136,0.1)' }
                                    : { color: '#475569' }}
                            >
                                {m}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Subject Input (Class mode) */}
                <AnimatePresence>
                    {mode === 'Class' && (
                        <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            className="px-8 py-4 border-b shrink-0 overflow-hidden"
                            style={{ background: 'rgba(13,148,136,0.04)', borderColor: 'rgba(45,212,191,0.1)' }}
                        >
                            <div className="flex items-center gap-6">
                                <div className="flex-1">
                                    <div className="flex items-center gap-2 mb-2">
                                        <label className="text-[10px] font-black uppercase tracking-[0.2em]" style={{ color: '#2dd4bf' }}>Select Subject</label>
                                        <Info size={12} style={{ color: 'rgba(45,212,191,0.4)' }} />
                                    </div>
                                    <input
                                        type="text"
                                        value={subject}
                                        onChange={(e) => setSubject(e.target.value)}
                                        placeholder="e.g. Computer Science"
                                        className="w-full rounded-2xl px-5 py-2.5 text-sm font-bold outline-none transition-all"
                                        style={{
                                            background: '#162032',
                                            border: '2px solid #1e3448',
                                            color: '#e2e8f0',
                                        }}
                                        onFocus={e => (e.target as HTMLInputElement).style.borderColor = '#0d9488'}
                                        onBlur={e => (e.target as HTMLInputElement).style.borderColor = '#1e3448'}
                                    />
                                </div>
                                <div className="hidden md:block w-48 text-[10px] font-bold leading-relaxed uppercase tracking-widest text-right" style={{ color: 'rgba(71,85,105,0.8)' }}>
                                    Ask about specific topics in this course
                                </div>
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>

                {/* Messages */}
                <div className="flex-1 overflow-y-auto p-8 space-y-6 custom-scrollbar scroll-smooth"
                    style={{ background: '#0f1923' }}>
                    {chatHistory.length === 0 && (
                        <div className="flex flex-col items-center justify-center h-full text-center" style={{ opacity: 0.3 }}>
                            <div className="w-20 h-20 rounded-[2.5rem] flex items-center justify-center mb-6"
                                style={{ background: 'rgba(13,148,136,0.1)', border: '1px solid rgba(45,212,191,0.1)' }}>
                                <Sparkles size={38} style={{ color: '#2dd4bf' }} />
                            </div>
                            <h4 className="font-black text-2xl text-white tracking-tight">How can I help you?</h4>
                            <p className="text-sm max-w-xs mt-3 font-bold leading-relaxed uppercase tracking-wider" style={{ color: '#475569' }}>
                                I can answer questions based on {contextStatus.syllabus_length > 0 ? "your course files" : "general knowledge"}
                            </p>
                        </div>
                    )}
                    {chatHistory.map((msg, idx) => (
                        <motion.div
                            key={idx}
                            initial={{ opacity: 0, y: 10, scale: 0.98 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                        >
                            <div className="max-w-[85%]">
                                <div className={`flex items-center gap-2 mb-2 uppercase text-[9px] font-black tracking-widest ${msg.role === 'user' ? 'justify-end' : ''}`}
                                    style={{ color: msg.role === 'user' ? '#475569' : '#2dd4bf' }}>
                                    {msg.role === 'user' ? <History size={10} /> : <Sparkles size={10} />}
                                    {msg.role === 'user' ? 'You' : 'AI Assistant'}
                                </div>
                                <div className={`p-5 rounded-3xl ${msg.role === 'user' ? 'rounded-tr-none' : 'rounded-tl-none'}`}
                                    style={msg.role === 'user'
                                        ? { background: 'linear-gradient(135deg, #0d9488, #0f766e)', boxShadow: '0 8px 30px rgba(13,148,136,0.25)' }
                                        : { background: '#162032', border: '1px solid #1e3448', boxShadow: '0 8px 30px rgba(0,0,0,0.3)' }}>
                                    <p className="text-sm leading-relaxed whitespace-pre-wrap font-medium"
                                        style={{ color: msg.role === 'user' ? 'white' : '#e2e8f0' }}>
                                        {msg.content}
                                    </p>
                                </div>
                            </div>
                        </motion.div>
                    ))}
                    {loading && (
                        <div className="flex justify-start">
                            <div className="flex flex-col gap-2">
                                <div className="text-[9px] font-black uppercase tracking-widest flex items-center gap-2" style={{ color: '#2dd4bf' }}>
                                    <RefreshCw size={10} className="animate-spin" />
                                    Thinking...
                                </div>
                                <div className="p-5 rounded-3xl rounded-tl-none flex items-center gap-3"
                                    style={{ background: '#162032', border: '1px solid #1e3448' }}>
                                    <div className="flex space-x-1.5">
                                        {[0, 0.2, 0.4].map((d, i) => (
                                            <div key={i} className="w-2 h-2 rounded-full animate-bounce"
                                                style={{ background: '#0d9488', animationDelay: `${d}s` }} />
                                        ))}
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}
                    <div ref={chatEndRef} />
                </div>

                {/* Input Area */}
                <div className="p-6 border-t shrink-0" style={{ background: '#0f1923', borderColor: '#1e3448' }}>
                    <div className="relative">
                        <textarea
                            rows={1}
                            value={query}
                            onChange={(e) => setQuery(e.target.value)}
                            onKeyDown={(e) => {
                                if (e.key === 'Enter' && !e.shiftKey) {
                                    e.preventDefault();
                                    handleQuery();
                                }
                            }}
                            placeholder="Ask me a question..."
                            className="w-full rounded-2xl px-6 py-4 pr-16 text-sm font-medium outline-none transition-all resize-none"
                            style={{
                                background: '#162032',
                                border: '2px solid #1e3448',
                                color: '#e2e8f0',
                            }}
                            onFocus={e => (e.target as HTMLTextAreaElement).style.borderColor = '#0d9488'}
                            onBlur={e => (e.target as HTMLTextAreaElement).style.borderColor = '#1e3448'}
                        />
                        <button
                            onClick={handleQuery}
                            disabled={loading || !query.trim()}
                            className="absolute right-3 bottom-3 w-11 h-11 text-white rounded-xl flex items-center justify-center transition-all active:scale-95 disabled:opacity-30"
                            style={{ background: 'linear-gradient(135deg, #0d9488, #0f766e)', boxShadow: '0 4px 15px rgba(13,148,136,0.4)' }}
                        >
                            <Send size={18} strokeWidth={2.5} />
                        </button>
                    </div>
                    <div className="flex justify-between items-center px-2 mt-4">
                        <div className="flex items-center gap-4 text-[9px] font-black text-slate-600 uppercase tracking-widest">
                            <span className="flex items-center gap-1"><span className="px-1.5 py-0.5 rounded border" style={{ background: '#162032', borderColor: '#243b55' }}>Enter</span> Send</span>
                            <span className="flex items-center gap-1"><span className="px-1.5 py-0.5 rounded border" style={{ background: '#162032', borderColor: '#243b55' }}>Shift + Enter</span> Break</span>
                        </div>
                        <div className="flex gap-4">
                            <button className="text-[10px] font-black uppercase tracking-widest flex items-center gap-2 transition-colors" style={{ color: '#2dd4bf' }}>
                                <History size={13} />
                                Chat History
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default StudentDashboard;
