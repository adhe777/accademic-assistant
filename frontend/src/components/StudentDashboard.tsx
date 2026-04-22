import { useState, useEffect, useRef } from 'react';
import { useNotification } from '../context/NotificationContext';

import api from '../api/axios';
import {
    Send,
    Upload,
    FileText,
    Book,
    MessageSquare,
    TrendingUp,
    History,
    Cpu,
    RefreshCw,
    ChevronDown,
    Search,
    Heart,
    Trash2
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useLocation } from 'react-router-dom';

const StudentDashboard = () => {
    const location = useLocation();
    const [activeTab, setActiveTab] = useState('search');
    const [mode, setMode] = useState('Class');
    const [query, setQuery] = useState('');
    const [subject, setSubject] = useState('');
    const [chatHistory, setChatHistory] = useState<{ role: string, content: string }[]>([]);
    const [file, setFile] = useState<File | null>(null);
    const [loading, setLoading] = useState(false);
    const [userProfile, setUserProfile] = useState<any>(null);
    const [availableDocs, setAvailableDocs] = useState<any[]>([]);
    const [availableSemesters, setAvailableSemesters] = useState<any[]>([]);
    const [availableSubjects, setAvailableSubjects] = useState<any[]>([]);
    const [selectedSem, setSelectedSem] = useState<string>('');
    const [expandedFolders, setExpandedFolders] = useState<string[]>([]);
    const { showNotification } = useNotification();
    
    // New Features State
    const [searchQuery, setSearchQuery] = useState('');
    const [searchResults, setSearchResults] = useState<any[]>([]);
    const [favorites, setFavorites] = useState<any[]>([]);
    const [aiHistory, setAiHistory] = useState<any[]>([]);


    const chatEndRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const storedProfile = sessionStorage.getItem('user_profile');
        if (storedProfile) {
            const profile = JSON.parse(storedProfile);
            setUserProfile(profile);
            setSelectedSem(profile.semester);
            fetchAvailableSemesters(profile.department);
        } else {
            fetchProfile();
        }
        fetchContextStatus();
        fetchFavorites();
    }, []);

    useEffect(() => {
        const hash = location.hash.replace('#', '');
        if (['search', 'favorites', 'history', 'progress'].includes(hash)) {
            setActiveTab(hash);
            if (hash === 'favorites') fetchFavorites();
            if (hash === 'history') fetchAIHistory();
        } else {
            setActiveTab('search');
        }
    }, [location.hash]);

    useEffect(() => {
        chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [chatHistory]);

    const fetchProfile = async () => {
        try {
            const response = await api.get('/auth/me');
            setUserProfile(response.data);
            setSelectedSem(response.data.semester);
            sessionStorage.setItem('user_profile', JSON.stringify(response.data));
            fetchAvailableSemesters(response.data.department);
        } catch (error) {
            console.error("Error fetching profile", error);
        }
    };

    const fetchAvailableSemesters = async (department: string) => {
        try {
            const coursesRes = await api.get('/api/management/courses');
            const course = coursesRes.data.find((c: any) => c.course_name === department);
            if (course) {
                const semsRes = await api.get(`/api/management/courses/${course._id}/semesters`);
                setAvailableSemesters(semsRes.data);
            }
        } catch (error) {
            console.error("Error fetching available semesters", error);
        }
    };

    const fetchSubjects = async (semName: string) => {
        if (!userProfile || !semName) return;
        try {
            const coursesRes = await api.get('/api/management/courses');
            const course = coursesRes.data.find((c: any) => c.course_name === userProfile.department);
            const sem = availableSemesters.find((s: any) => s.semester_name === semName);
            if (course && sem) {
                const res = await api.get('/api/subjects', { params: { course_id: course._id, semester_id: sem._id } });
                setAvailableSubjects(res.data);
            }
        } catch (e) { console.error(e); }
    };

    useEffect(() => {
        if (userProfile && selectedSem) {
            fetchDocuments();
            fetchSubjects(selectedSem);
        }
    }, [selectedSem, userProfile, availableSemesters]);

    const fetchDocuments = async () => {
        try {
            const response = await api.get('/api/documents', {
                params: { semester: selectedSem }
            });
            setAvailableDocs(response.data);
            const subjects = [...new Set(response.data.map((d: any) => d.subject))];
            if (subjects.length > 0 && expandedFolders.length === 0) setExpandedFolders([subjects[0] as string]);
        } catch (error) {
            console.error("Error fetching documents", error);
        }
    };

    // contextStatus fetch removed - feature integrated in ProgressTracker page
    const fetchContextStatus = async () => { /* no-op - data now tracked by ActivityLog */ };

    const handleSearch = async () => {
        if (!searchQuery.trim()) return;
        setSearchResults([]);
        try {
            const res = await api.get('/api/search', { params: { q: searchQuery, semester: selectedSem } });
            setSearchResults(res.data);
        } catch (e) {
            console.error("Search failed", e);
        }
    };

    const fetchFavorites = async () => {
        try {
            const res = await api.get('/api/bookmarks');
            setFavorites(res.data);
        } catch (e) { console.error(e); }
    };

    const toggleBookmark = async (fileId: string) => {
        const isFav = favorites.some(f => f._id === fileId);
        try {
            if (isFav) {
                await api.delete(`/api/bookmarks/${fileId}`);
                setFavorites(prev => prev.filter(f => f._id !== fileId));
            } else {
                await api.post(`/api/bookmarks/${fileId}`);
                fetchFavorites();
            }
        } catch (e) { console.error(e); }
    };

    const fetchAIHistory = async () => {
        try {
            const res = await api.get('/api/ai-history');
            setAiHistory(res.data);
        } catch (e) { console.error(e); }
    };

    const deleteHistoryEntry = async (id: string) => {
        try {
            await api.delete(`/api/ai-history/${id}`);
            setAiHistory(prev => prev.filter(h => h._id !== id));
        } catch (e) { console.error(e); }
    };

    const reopenHistory = (entry: any) => {
        setChatHistory(prev => [...prev, 
            { role: 'user', content: entry.question },
            { role: 'assistant', content: entry.ai_response }
        ]);
        setActiveTab('hub');
        window.location.hash = '#hub';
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
        if (mode === 'Class' && !subject) {
            showNotification("Please select a Subject Folder to ask questions.", "warning");
            return;
        }

        const userMsg = { role: 'user', content: query };
        setChatHistory(prev => [...prev, userMsg]);
        setQuery('');
        setLoading(true);

        try {
            const response = await api.post('/api/query', {
                mode: mode,
                query: query,
                subject: mode === 'Class' ? subject : undefined,
                semester: mode === 'Class' ? selectedSem : undefined
            });
            setChatHistory(prev => [...prev, { role: 'assistant', content: response.data.response }]);
        } catch (error) {
            console.error("Query failed", error);
            setChatHistory(prev => [...prev, { role: 'assistant', content: "I encountered an error while processing your request." }]);
        } finally {
            setLoading(false);
        }
    };

    const groupedDocs = availableDocs.reduce((acc: any, doc: any) => {
        if (!acc[doc.subject]) acc[doc.subject] = [];
        acc[doc.subject].push(doc);
        return acc;
    }, {});

    return (
        <div className="space-y-8 pb-20">
            {/* Navigation Tabs */}
            <div className="flex gap-4 border-b border-white/5 pb-4">
                {[
                    { id: 'search', label: 'Smart Search', icon: Search },
                    { id: 'favorites', label: 'My Favorites', icon: Heart },
                    { id: 'history', label: 'AI History', icon: History }
                ].map(tab => (
                    <button
                        key={tab.id}
                        onClick={() => {
                            setActiveTab(tab.id);
                            window.location.hash = `#${tab.id}`;
                        }}
                        className={`flex items-center gap-2 px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${activeTab === tab.id ? 'bg-teal-500/10 text-teal-400 border border-teal-500/20 shadow-[0_0_20px_rgba(20,184,166,0.1)]' : 'text-slate-500 hover:text-slate-300'}`}
                    >
                        <tab.icon size={14} />
                        {tab.label}
                    </button>
                ))}
            </div>

            <AnimatePresence mode="wait">

                {activeTab === 'search' && (
                    <motion.div key="search" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} className="max-w-4xl mx-auto space-y-8">
                        <div className="card-v2 !p-8 text-center bg-gradient-to-b from-[#162032] to-[#0f1923]">
                            <h2 className="text-2xl font-black text-white mb-2 uppercase tracking-tight">Smart Note Search</h2>
                            <p className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] mb-8">Access the entire syllabus library instantly</p>
                            <div className="relative max-w-2xl mx-auto">
                                <Search className="absolute left-6 top-1/2 -translate-y-1/2 text-teal-400/50" size={20} />
                                <input 
                                    type="text" 
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                                    placeholder="Keywords, module names, or file titles..."
                                    className="w-full bg-black/40 border-2 border-white/5 rounded-2xl py-5 pl-14 pr-32 text-white font-bold focus:border-teal-500 transition-all outline-none"
                                />
                                <button onClick={handleSearch} className="absolute right-2 top-2 bottom-2 px-8 bg-teal-500 text-white rounded-xl font-black text-[10px] uppercase tracking-widest hover:bg-teal-600 transition-all shadow-lg">
                                    Search
                                </button>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {searchResults.map(doc => (
                                <div key={doc._id} className="card-v2 !p-5 group hover:border-teal-500/30 transition-all">
                                    <div className="flex justify-between mb-4">
                                        <div className="w-10 h-10 rounded-xl bg-teal-500/10 flex items-center justify-center text-teal-400 border border-teal-500/20">
                                            <FileText size={20} />
                                        </div>
                                        <button onClick={() => toggleBookmark(doc._id)} className={`p-2 rounded-lg transition-colors ${favorites.some(f => f._id === doc._id) ? 'text-pink-500 bg-pink-500/10' : 'text-slate-600 hover:bg-white/5'}`}>
                                            <Heart size={16} fill={favorites.some(f => f._id === doc._id) ? 'currentColor' : 'none'} />
                                        </button>
                                    </div>
                                    <h4 className="font-black text-white text-xs truncate mb-1">{doc.title || doc.filename}</h4>
                                    <span className="text-[8px] font-black text-teal-500 uppercase">{doc.subject}</span>
                                </div>
                            ))}
                        </div>
                    </motion.div>
                )}

                {activeTab === 'favorites' && (
                    <motion.div key="favorites" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} className="space-y-8">
                        <div className="flex items-center justify-between border-b border-white/5 pb-6">
                            <h2 className="text-2xl font-black text-white flex items-center gap-3">
                                <Heart className="text-pink-500" fill="currentColor" />
                                My Syllabus Library
                            </h2>
                            <div className="badge-purple">{favorites.length} Saved</div>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                            {favorites.map(doc => (
                                <div key={doc._id} className="card-v2 !p-5 border-pink-500/10 hover:border-pink-500/30 transition-all bg-[#0f1923]">
                                    <div className="flex justify-between mb-4">
                                        <div className="w-10 h-10 rounded-xl bg-pink-500/10 flex items-center justify-center text-pink-500 shadow-inner">
                                            <FileText size={20} />
                                        </div>
                                        <button onClick={() => toggleBookmark(doc._id)} className="p-2 rounded-lg text-pink-500 bg-pink-500/10">
                                            <Heart size={16} fill="currentColor" />
                                        </button>
                                    </div>
                                    <h4 className="font-black text-white text-xs truncate mb-1">{doc.title || doc.filename}</h4>
                                    <p className="text-[8px] font-black text-slate-500 uppercase tracking-widest mb-4">{doc.subject}</p>
                                    <button onClick={() => window.open(`${api.defaults.baseURL}/api/download/${doc._id}`, '_blank')} className="w-full py-2 bg-white/5 rounded-lg text-[9px] font-black uppercase text-pink-400 hover:bg-pink-500 hover:text-white transition-all">
                                        Download
                                    </button>
                                </div>
                            ))}
                            {favorites.length === 0 && (
                                <div className="col-span-full py-40 text-center border-2 border-dashed border-white/5 rounded-3xl">
                                    <p className="text-xs font-black text-slate-600 uppercase tracking-[0.3em]">No saved materials yet</p>
                                </div>
                            )}
                        </div>
                    </motion.div>
                )}

                {activeTab === 'history' && (
                    <motion.div key="history" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} className="max-w-3xl mx-auto space-y-6">
                        <div className="flex items-center justify-between mb-4">
                            <h2 className="text-2xl font-black text-white uppercase tracking-tight">AI Memories</h2>
                            <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">{aiHistory.length} Interactions</span>
                        </div>
                        <div className="space-y-4">
                            {aiHistory.map(entry => (
                                <div key={entry._id} className="card-v2 !p-6 border-white/5 hover:border-amber-500/20 transition-all relative overflow-hidden group">
                                    <div className="absolute top-0 right-0 p-3 flex gap-2">
                                        <button onClick={() => reopenHistory(entry)} className="p-2 bg-amber-500 text-black rounded-lg opacity-0 group-hover:opacity-100 transition-all hover:scale-105">
                                            <RefreshCw size={14} />
                                        </button>
                                        <button onClick={() => deleteHistoryEntry(entry._id)} className="p-2 bg-red-500/10 text-red-500 rounded-lg opacity-0 group-hover:opacity-100 transition-all hover:bg-red-500 hover:text-white">
                                            <Trash2 size={14} />
                                        </button>
                                    </div>
                                    <div className="flex items-center gap-3 mb-4">
                                        <div className="px-2 py-1 rounded bg-amber-500/10 text-amber-500 text-[8px] font-black uppercase">{entry.course}</div>
                                        <div className="px-2 py-1 rounded bg-white/5 text-slate-500 text-[8px] font-black uppercase">{new Date(entry.createdAt).toLocaleDateString()}</div>
                                    </div>
                                    <div className="space-y-3">
                                        <p className="text-sm font-bold text-white pr-20">{entry.question}</p>
                                        <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed italic border-l-2 border-white/10 pl-4">{entry.ai_response}</p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
};

export default StudentDashboard;
