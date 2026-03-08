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
            {/* Left Panel: Stats & Context Hub */}
            <div className="lg:col-span-4 space-y-8">
                {/* Learning Stats */}
                <div className="card-v2 !p-6">
                    <div className="flex items-center justify-between mb-8">
                        <h3 className="font-black text-slate-800 flex items-center gap-2 text-sm uppercase tracking-widest">
                            <TrendingUp size={18} className="text-indigo-600" />
                            Study Activity
                        </h3>
                        <div className="px-2 py-1 bg-indigo-50 rounded-lg text-[10px] font-black text-indigo-600 uppercase tracking-tighter">Now</div>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                        <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
                            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Questions</p>
                            <div className="flex items-baseline gap-1">
                                <span className="text-2xl font-black text-indigo-600 tracking-tight">{chatHistory.filter(m => m.role === 'user').length}</span>
                                <span className="text-[10px] font-bold text-slate-400">Total</span>
                            </div>
                        </div>
                        <div className="p-4 bg-emerald-50 rounded-2xl border border-emerald-100">
                            <p className="text-[10px] font-black text-emerald-600/60 uppercase tracking-widest mb-1">Accuracy</p>
                            <div className="flex items-baseline gap-1">
                                <span className="text-2xl font-black text-emerald-600 tracking-tight">98%</span>
                                <Zap size={10} className="text-emerald-500" />
                            </div>
                        </div>
                    </div>
                </div>

                {/* Knowledge Base Status */}
                <div className="space-y-4">
                    <div className="px-4 text-[10px] font-black text-slate-500 uppercase tracking-widest">Learning Materials</div>
                    <div className={`group p-6 rounded-3xl border transition-all duration-500 ${contextStatus.syllabus_length > 0 ? 'bg-white border-indigo-100 shadow-xl shadow-indigo-500/5' : 'bg-slate-50 border-slate-100 opacity-60'}`}>
                        <div className="flex items-start justify-between mb-4">
                            <div className="w-12 h-12 bg-indigo-600 text-white rounded-2xl flex items-center justify-center shadow-lg shadow-indigo-200 group-hover:scale-110 transition-transform">
                                <Book size={24} strokeWidth={1.5} />
                            </div>
                            <div className={`px-2 py-1 rounded-full text-[9px] font-black uppercase tracking-widest ${contextStatus.syllabus_length > 0 ? 'bg-indigo-100 text-indigo-600' : 'bg-slate-200 text-slate-400'}`}>
                                {contextStatus.syllabus_length > 0 ? 'Ready' : 'Not Loaded'}
                            </div>
                        </div>
                        <div>
                            <h4 className="font-black text-slate-800 tracking-tight text-lg">Class Syllabus</h4>
                            <p className="text-xs text-slate-500 font-bold mt-1">
                                {contextStatus.syllabus_length > 0 ? `${(contextStatus.syllabus_length / 1024).toFixed(1)} KB Course Data` : 'Waiting for teacher to upload'}
                            </p>
                        </div>
                    </div>

                    <div className={`group p-6 rounded-3xl border transition-all duration-500 ${contextStatus.personal_length > 0 ? 'bg-white border-emerald-100 shadow-xl shadow-emerald-500/5' : 'bg-slate-50 border-slate-100 opacity-60'}`}>
                        <div className="flex items-start justify-between mb-4">
                            <div className="w-12 h-12 bg-emerald-600 text-white rounded-2xl flex items-center justify-center shadow-lg shadow-emerald-200 group-hover:scale-110 transition-transform">
                                <FileText size={24} strokeWidth={1.5} />
                            </div>
                            <div className={`px-2 py-1 rounded-full text-[9px] font-black uppercase tracking-widest ${contextStatus.personal_length > 0 ? 'bg-emerald-100 text-emerald-600' : 'bg-slate-200 text-slate-400'}`}>
                                {contextStatus.personal_length > 0 ? 'Enabled' : 'No Files'}
                            </div>
                        </div>
                        <div>
                            <h4 className="font-black text-slate-800 tracking-tight text-lg">My Workspace</h4>
                            <p className="text-xs text-slate-500 font-bold mt-1">
                                {contextStatus.personal_length > 0 ? `${(contextStatus.personal_length / 1024).toFixed(1)} KB Saved Info` : 'Upload your own notes below'}
                            </p>
                        </div>
                    </div>
                </div>

                {/* Upload Section */}
                <div className="card-v2 border-dashed border-2 hover:border-indigo-400 transition-all bg-slate-50/50 group !p-6">
                    <div className="flex items-center gap-3 mb-6">
                        <div className="w-8 h-8 bg-white rounded-lg flex items-center justify-center text-indigo-600 border border-indigo-100 group-hover:rotate-12 transition-transform">
                            <Upload size={16} />
                        </div>
                        <h3 className="font-black text-slate-800 text-sm uppercase tracking-widest">Upload Files</h3>
                    </div>
                    <div className="space-y-4">
                        <label className="flex flex-col items-center justify-center w-full p-8 border border-dashed border-slate-200 rounded-2xl bg-white hover:bg-slate-50 hover:border-indigo-300 cursor-pointer transition-all">
                            <Cpu size={32} className="text-slate-300 mb-3" />
                            <p className="text-[10px] text-slate-400 font-black uppercase tracking-widest text-center leading-relaxed">
                                {file ? file.name : 'Drop your files here\n(PDF or Image)'}
                            </p>
                            <input type="file" className="hidden" onChange={handleFileChange} />
                        </label>
                        <button
                            onClick={handleUpload}
                            disabled={!file}
                            className={`btn-primary w-full shadow-xl shadow-indigo-500/10 ${!file ? 'opacity-50 grayscale' : ''}`}
                        >
                            <Sparkles size={16} />
                            Upload
                        </button>
                    </div>
                </div>
            </div>

            {/* Right Panel: Smart AI Chat */}
            <div className="lg:col-span-8 flex flex-col h-[800px] card-v2 !p-0 overflow-hidden relative border-indigo-100/50">
                {/* Chat Top Bar */}
                <div className="p-6 border-b bg-white/80 backdrop-blur-md flex items-center justify-between shrink-0 sticky top-0 z-10">
                    <div className="flex items-center gap-4">
                        <div className="w-12 h-12 bg-gradient-to-br from-indigo-600 to-violet-600 rounded-2xl flex items-center justify-center text-white shadow-2xl shadow-indigo-500/40">
                            <MessageSquare size={24} strokeWidth={1.5} />
                        </div>
                        <div>
                            <div className="flex items-center gap-2">
                                <h3 className="font-black text-slate-800 tracking-tight text-lg">AI Assistant</h3>
                                {userProfile && (
                                    <div className="flex items-center gap-1.5 px-3 py-1 bg-indigo-600 text-white rounded-full text-[9px] font-black uppercase tracking-widest shadow-lg shadow-indigo-500/20">
                                        <ShieldCheck size={10} />
                                        {userProfile.department} • {userProfile.semester}
                                    </div>
                                )}
                            </div>
                            <div className="flex items-center gap-2 mt-1">
                                <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse shadow-[0_0_10px_rgba(16,185,129,0.8)]" />
                                <span className="text-[10px] text-slate-400 font-bold uppercase tracking-[0.1em]">
                                    {userProfile ? `Online` : "Ready to chat"}
                                </span>
                            </div>
                        </div>
                    </div>

                    <div className="flex p-1.5 bg-slate-100 rounded-2xl border border-slate-200">
                        {['Class', 'Personal'].map((m) => (
                            <button
                                key={m}
                                onClick={() => setMode(m)}
                                className={`px-4 py-2 rounded-xl text-[10px] font-black tracking-widest transition-all duration-300 ${mode === m
                                    ? 'bg-white text-indigo-600 shadow-md border border-slate-200'
                                    : 'text-slate-400 hover:text-slate-600'
                                    }`}
                            >
                                {m}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Mode Config Overlays */}
                <AnimatePresence>
                    {mode === 'Class' && (
                        <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            className="px-8 py-4 bg-indigo-50/30 border-b border-indigo-100/50 shrink-0 overflow-hidden"
                        >
                            <div className="flex items-center gap-6">
                                <div className="flex-1">
                                    <div className="flex items-center gap-2 mb-2">
                                        <label className="text-[10px] font-black text-indigo-400 uppercase tracking-[0.2em]">Select Subject</label>
                                        <Info size={12} className="text-indigo-300" />
                                    </div>
                                    <input
                                        type="text"
                                        value={subject}
                                        onChange={(e) => setSubject(e.target.value)}
                                        placeholder="e.g. Computer Science"
                                        className="w-full bg-white border-2 border-indigo-100 rounded-2xl px-5 py-2.5 text-sm font-bold outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/5 transition-all"
                                    />
                                </div>
                                <div className="hidden md:block w-48 text-[10px] font-bold text-indigo-400/80 leading-relaxed uppercase tracking-widest text-right">
                                    Ask about specific topics in this course
                                </div>
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>

                {/* Messages Area */}
                <div className="flex-1 overflow-y-auto p-8 space-y-8 bg-slate-50/40 custom-scrollbar scroll-smooth">
                    {chatHistory.length === 0 && (
                        <div className="flex flex-col items-center justify-center h-full text-center opacity-40">
                            <div className="w-20 h-20 bg-indigo-100 rounded-[2.5rem] flex items-center justify-center mb-6">
                                <Sparkles size={40} className="text-indigo-500" />
                            </div>
                            <h4 className="font-black text-2xl text-slate-800 tracking-tight">How can I help you?</h4>
                            <p className="text-sm max-w-xs mt-3 font-bold text-slate-500 leading-relaxed uppercase tracking-wider">I can answer questions based on {contextStatus.syllabus_length > 0 ? "your course files" : "general knowledge"}</p>
                        </div>
                    )}
                    {chatHistory.map((msg, idx) => (
                        <motion.div
                            key={idx}
                            initial={{ opacity: 0, y: 10, scale: 0.98 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                        >
                            <div className={`max-w-[85%] group`}>
                                <div className={`flex items-center gap-2 mb-2 uppercase text-[9px] font-black tracking-widest ${msg.role === 'user' ? 'justify-end text-slate-400' : 'text-indigo-500'}`}>
                                    {msg.role === 'user' ? <History size={10} /> : <Sparkles size={10} />}
                                    {msg.role === 'user' ? 'You' : 'AI Assistant'}
                                </div>
                                <div className={`p-5 rounded-3xl ${msg.role === 'user'
                                    ? 'bg-gradient-to-br from-indigo-600 to-indigo-800 text-white rounded-tr-none shadow-2xl shadow-indigo-500/20'
                                    : 'bg-white border-2 border-indigo-50 text-slate-800 rounded-tl-none shadow-xl shadow-slate-200/50'
                                    }`}>
                                    <p className="text-sm leading-relaxed whitespace-pre-wrap font-bold">{msg.content}</p>
                                </div>
                            </div>
                        </motion.div>
                    ))}
                    {loading && (
                        <div className="flex justify-start">
                            <div className="flex flex-col gap-2">
                                <div className="text-[9px] font-black text-indigo-500 uppercase tracking-widest flex items-center gap-2">
                                    <RefreshCw size={10} className="animate-spin" />
                                    Thinking...
                                </div>
                                <div className="bg-white border-2 border-indigo-50 p-6 rounded-3xl rounded-tl-none shadow-xl shadow-slate-200/50 flex items-center gap-4">
                                    <div className="flex space-x-1.5">
                                        <div className="w-2 h-2 bg-indigo-500 rounded-full animate-bounce" />
                                        <div className="w-2 h-2 bg-indigo-500 rounded-full animate-bounce [animation-delay:0.2s]" />
                                        <div className="w-2 h-2 bg-indigo-500 rounded-full animate-bounce [animation-delay:0.4s]" />
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}
                    <div ref={chatEndRef} />
                </div>

                {/* Input Area */}
                <div className="p-6 bg-white border-t shrink-0">
                    <div className="relative group">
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
                            className="w-full bg-slate-50 border-2 border-slate-100 rounded-2xl px-6 py-4 pr-16 text-sm font-black outline-none focus:border-indigo-500 focus:bg-white focus:ring-8 focus:ring-indigo-500/5 transition-all resize-none shadow-inner tracking-tight"
                        />
                        <button
                            onClick={handleQuery}
                            disabled={loading || !query.trim()}
                            className="absolute right-3 bottom-3 w-12 h-12 bg-indigo-600 text-white rounded-xl flex items-center justify-center hover:bg-indigo-700 disabled:opacity-30 disabled:hover:bg-indigo-600 transition-all shadow-xl shadow-indigo-500/30 active:scale-95 group-hover:scale-105"
                        >
                            <Send size={20} strokeWidth={2.5} />
                        </button>
                    </div>
                    <div className="flex justify-between items-center px-2 mt-4">
                        <div className="flex items-center gap-4 text-[9px] font-black text-slate-400 uppercase tracking-widest">
                            <span className="flex items-center gap-1"><span className="px-1.5 py-0.5 bg-slate-100 rounded border">Enter</span> Send</span>
                            <span className="flex items-center gap-1"><span className="px-1.5 py-0.5 bg-slate-100 rounded border">Shift + Enter</span> Break</span>
                        </div>
                        <div className="flex gap-6">
                            <button className="text-[10px] font-black text-indigo-500 uppercase tracking-widest flex items-center gap-2 hover:text-indigo-700 transition-colors">
                                <History size={14} />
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

