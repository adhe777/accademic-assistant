import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
    Folder, 
    ChevronRight, 
    Home, 
    FileText, 
    Download, 
    Eye, 
    Star, 
    Search, 
    ArrowLeft,
    MoreVertical,
    Grid,
    List as ListIcon,
    Filter,
    HardDrive,
    BookOpen
} from 'lucide-react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import DashboardLayout from '../components/DashboardLayout';

interface Breadcrumb {
    name: string;
    level: 'root' | 'semester' | 'subject';
    id?: string;
}

const SyllabusHub = () => {
    const { user, token } = useAuth();
    const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
    const [searchQuery, setSearchQuery] = useState('');
    const [currentPath, setCurrentPath] = useState<Breadcrumb[]>([]);
    const [loading, setLoading] = useState(true);
    
    const [courseInfo, setCourseInfo] = useState<any>(null);
    const [semesters, setSemesters] = useState<any[]>([]);
    const [subjects, setSubjects] = useState<any[]>([]);
    const [documents, setDocuments] = useState<any[]>([]);
    const [favorites, setFavorites] = useState<string[]>([]);
    
    const [previewFile, setPreviewFile] = useState<any>(null);

    // Initial Data Fetch
    useEffect(() => {
        const initExplorer = async () => {
            setLoading(true);
            try {
                // 1. Fetch full profile (JWT only has sub/role)
                const profileRes = await api.get('/auth/me');
                const profile = profileRes.data;

                // 2. Get student's course info
                const coursesRes = await api.get('/api/management/courses');
                const studentCourse = coursesRes.data.find((c: any) => 
                    c.course_name.toLowerCase() === profile.department?.toLowerCase()
                );
                
                if (studentCourse) {
                    setCourseInfo(studentCourse);
                    
                    // 3. Fetch semesters for this course
                    const semsRes = await api.get(`/api/management/courses/${studentCourse._id}/semesters`);
                    const sems = semsRes.data.sort((a: any, b: any) => a.order_number - b.order_number);
                    setSemesters(sems);

                    // 4. Set default view to student's current semester with robust matching
                    if (profile.semester) {
                        const normalizedProfileSem = profile.semester.toLowerCase().replace(/[^a-z0-9]/g, ''); // "sem1"
                        
                        const currentSem = sems.find((s: any) => {
                            const normalizedDbSem = s.semester_name.toLowerCase().replace(/[^a-z0-9]/g, ''); // "s1"
                            return normalizedDbSem === normalizedProfileSem || 
                                   normalizedDbSem === normalizedProfileSem.replace('sem', 's') ||
                                   normalizedProfileSem === normalizedDbSem.replace('s', 'sem');
                        });

                        if (currentSem) {
                            // Navigate to semester but stay root if user wants to see all
                            navigateToSemester(currentSem);
                        }
                    }
                }
                
                // 5. Fetch favorites
                const favsRes = await api.get('/api/bookmarks');
                setFavorites(favsRes.data.map((f: any) => f._id));

            } catch (error) {
                console.error("Failed to initialize explorer", error);
            } finally {
                setLoading(false);
            }
        };

        if (user) initExplorer();
    }, [user]);

    // Navigation Handlers
    const navigateToRoot = () => {
        setCurrentPath([]);
        setSubjects([]);
        setDocuments([]);
    };

    const navigateToSemester = async (sem: any) => {
        setCurrentPath([{ name: sem.semester_name, level: 'semester', id: sem._id }]);
        setLoading(true);
        try {
            const res = await api.get('/api/subjects', { 
                params: { course_id: courseInfo?._id, semester_id: sem._id } 
            });
            setSubjects(res.data);
            setDocuments([]);
        } catch (error) {
            console.error("Failed to fetch subjects", error);
        } finally {
            setLoading(false);
        }
    };

    const navigateToSubject = async (subj: any) => {
        const sem = currentPath[0];
        setCurrentPath([sem, { name: subj.name, level: 'subject', id: subj._id }]);
        setLoading(true);
        try {
            const res = await api.get('/api/documents', {
                params: { semester: sem.name, subject: subj.name }
            });
            setDocuments(res.data);
        } catch (error) {
            console.error("Failed to fetch documents", error);
        } finally {
            setLoading(false);
        }
    };

    const goBack = () => {
        if (currentPath.length === 0) return;
        if (currentPath.length === 1) {
            navigateToRoot();
        } else {
            navigateToSemester({ semester_name: currentPath[0].name, _id: currentPath[0].id });
        }
    };

    // Action Handlers
    const toggleFavorite = async (docId: string, e: React.MouseEvent) => {
        e.stopPropagation();
        const isFav = favorites.includes(docId);
        try {
            if (isFav) {
                await api.delete(`/api/bookmarks/${docId}`);
                setFavorites(prev => prev.filter(id => id !== docId));
            } else {
                await api.post(`/api/bookmarks/${docId}`);
                setFavorites(prev => [...prev, docId]);
            }
        } catch (err) { console.error(err); }
    };

    const downloadFile = (doc: any, e: React.MouseEvent) => {
        e.stopPropagation();
        window.open(`${api.defaults.baseURL}/api/download/${doc._id}?token=${token}`, '_blank');
    };

    // Filtering
    const filteredContent = useMemo(() => {
        const query = searchQuery.toLowerCase();
        if (!query) {
            if (currentPath.length === 0) return { type: 'semesters', items: semesters };
            if (currentPath.length === 1) return { type: 'subjects', items: subjects };
            return { type: 'documents', items: documents };
        }

        // Search logic
        if (currentPath.length === 0) {
            return { type: 'semesters', items: semesters.filter(s => s.semester_name.toLowerCase().includes(query)) };
        }
        if (currentPath.length === 1) {
            return { type: 'subjects', items: subjects.filter(s => s.name.toLowerCase().includes(query)) };
        }
        return { type: 'documents', items: documents.filter(d => (d.title || d.filename).toLowerCase().includes(query)) };
    }, [searchQuery, currentPath, semesters, subjects, documents]);

    const currentLevel = currentPath.length === 0 ? 'root' : currentPath[currentPath.length - 1].level;

    return (
        <DashboardLayout>
            <div className="min-h-[calc(100vh-120px)] flex flex-col gap-6">
                
                {/* Header & Breadcrumbs Area */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-6 rounded-3xl bg-[#0f1923] border border-white/5 shadow-2xl">
                    <div className="flex flex-col gap-3">
                        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
                            <button 
                                onClick={navigateToRoot}
                                className="p-2 rounded-lg hover:bg-white/5 text-slate-400 hover:text-white transition-all shrink-0"
                            >
                                <Home size={18} />
                            </button>
                            
                            <ChevronRight size={14} className="text-slate-600 shrink-0" />
                            
                            <div className="flex items-center gap-1.5 shrink-0">
                                <button 
                                    onClick={navigateToRoot}
                                    className="px-2 py-1 rounded-md hover:bg-white/5 text-xs font-black uppercase tracking-widest text-teal-400"
                                >
                                    {courseInfo?.course_name || 'My Course'}
                                </button>
                            </div>

                            {currentPath.map((crumb, idx) => (
                                <React.Fragment key={idx}>
                                    <ChevronRight size={14} className="text-slate-600 shrink-0" />
                                    <button 
                                        onClick={() => idx === 0 ? navigateToSemester({ semester_name: crumb.name, _id: crumb.id }) : null}
                                        className={`px-2 py-1 rounded-md text-xs font-black uppercase tracking-widest shrink-0 transition-all ${idx === currentPath.length - 1 ? 'text-white' : 'text-slate-500 hover:text-slate-300'}`}
                                    >
                                        {crumb.name}
                                    </button>
                                </React.Fragment>
                            ))}
                        </div>
                        
                        <div className="flex items-center gap-4">
                            {currentPath.length > 0 && (
                                <button 
                                    onClick={goBack}
                                    className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white/5 border border-white/10 text-[10px] font-black uppercase tracking-widest text-slate-400 hover:text-white hover:border-white/20 transition-all"
                                >
                                    <ArrowLeft size={14} />
                                    Back
                                </button>
                            )}
                            <h1 className="text-xl font-black text-white uppercase tracking-tight leading-none">
                                {currentPath.length === 0 ? 'Syllabus Library' : currentPath[currentPath.length - 1].name}
                            </h1>
                        </div>
                    </div>

                    <div className="flex items-center gap-3">
                        <div className="relative group flex-1 md:flex-none md:w-64">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-teal-400 transition-colors" size={16} />
                            <input 
                                type="text"
                                placeholder="Search here..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="w-full bg-black/40 border border-white/10 rounded-2xl py-2.5 pl-10 pr-4 text-xs text-white focus:border-teal-500 outline-none transition-all"
                            />
                        </div>
                        
                        <div className="flex p-1 rounded-xl bg-black/20 border border-white/5">
                            <button 
                                onClick={() => setViewMode('grid')}
                                className={`p-1.5 rounded-lg transition-all ${viewMode === 'grid' ? 'bg-teal-500 text-white shadow-lg' : 'text-slate-500 hover:text-slate-300'}`}
                            >
                                <Grid size={16} />
                            </button>
                            <button 
                                onClick={() => setViewMode('list')}
                                className={`p-1.5 rounded-lg transition-all ${viewMode === 'list' ? 'bg-teal-500 text-white shadow-lg' : 'text-slate-500 hover:text-slate-300'}`}
                            >
                                <ListIcon size={16} />
                            </button>
                        </div>
                    </div>
                </div>

                {/* Main Content Area */}
                <div className="flex-1">
                    {loading ? (
                        <div className="flex flex-col items-center justify-center py-40 gap-4 opacity-50">
                            <div className="w-12 h-12 rounded-full border-4 border-teal-500/20 border-t-teal-500 animate-spin" />
                            <p className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-500">Retrieving Files...</p>
                        </div>
                    ) : filteredContent.items.length === 0 ? (
                        <div className="flex flex-col items-center justify-center py-40 text-center px-6">
                            <div className="w-24 h-24 rounded-full bg-white/5 flex items-center justify-center mb-6 border border-white/5">
                                <HardDrive size={40} className="text-slate-700" />
                            </div>
                            <h3 className="text-lg font-black text-white mb-2 uppercase tracking-wide">Notes not available yet</h3>
                            <p className="text-xs text-slate-500 max-w-xs leading-relaxed font-semibold">
                                This folder is empty. Check back later or contact your department teacher.
                            </p>
                        </div>
                    ) : (
                        <div className={viewMode === 'grid' ? 
                            "grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-6" :
                            "flex flex-col gap-2"
                        }>
                            <AnimatePresence>
                                {filteredContent.items.map((item: any, idx: number) => (
                                    <motion.div
                                        key={item._id}
                                        initial={{ opacity: 0, y: 10 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        transition={{ delay: idx * 0.03 }}
                                        onClick={() => {
                                            if (filteredContent.type === 'semesters') navigateToSemester(item);
                                            else if (filteredContent.type === 'subjects') navigateToSubject(item);
                                            else setPreviewFile(item);
                                        }}
                                        className={`group relative cursor-pointer transition-all duration-300 rounded-3xl border ${
                                            viewMode === 'grid' 
                                                ? "flex flex-col p-5 bg-[#0f1923] border-white/5 hover:border-teal-500/30 hover:shadow-2xl hover:shadow-teal-500/10" 
                                                : "flex items-center justify-between p-4 bg-[#0f1923] border-white/5 hover:bg-white/5"
                                        }`}
                                    >
                                        <div className={viewMode === 'grid' ? "flex flex-col items-center text-center" : "flex items-center gap-4"}>
                                            <div className={`transition-all duration-300 ${
                                                viewMode === 'grid' ? "w-16 h-16 mb-4" : "w-10 h-10"
                                            } rounded-2xl flex items-center justify-center ${
                                                filteredContent.type === 'documents' 
                                                    ? 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20' 
                                                    : 'bg-teal-500/10 text-teal-400 border border-teal-500/20'
                                            } group-hover:scale-110 group-hover:shadow-lg`}>
                                                {filteredContent.type === 'documents' ? (
                                                    <FileText size={viewMode === 'grid' ? 32 : 20} strokeWidth={1.5} />
                                                ) : (
                                                    <Folder size={viewMode === 'grid' ? 32 : 20} fill="currentColor" fillOpacity={0.1} />
                                                )}
                                            </div>
                                            
                                            <div className={viewMode === 'grid' ? "w-full" : "flex-1 min-w-0"}>
                                                <h4 className={`font-black text-white uppercase tracking-wider truncate mb-0.5 ${
                                                    viewMode === 'grid' ? "text-[11px]" : "text-sm"
                                                }`}>
                                                    {filteredContent.type === 'semesters' ? item.semester_name : item.name || item.title || item.filename}
                                                </h4>
                                                <p className="text-[9px] font-black text-slate-500 uppercase tracking-widest">
                                                    {filteredContent.type === 'semesters' ? 'Semester Folder' : 
                                                     filteredContent.type === 'subjects' ? 'Subject Materials' : 
                                                     'PDF Document'}
                                                </p>
                                            </div>
                                        </div>

                                        {filteredContent.type === 'documents' && (
                                            <div className={`${viewMode === 'grid' ? "mt-5 pt-4 border-t border-white/5 w-full flex justify-between" : "flex gap-2"}`}>
                                                <button 
                                                    onClick={(e) => toggleFavorite(item._id, e)}
                                                    className={`p-2 rounded-xl transition-all ${favorites.includes(item._id) ? 'text-pink-500 bg-pink-500/10' : 'text-slate-600 hover:text-pink-400 hover:bg-white/5'}`}
                                                >
                                                    <Star size={16} fill={favorites.includes(item._id) ? 'currentColor' : 'none'} />
                                                </button>
                                                <div className="flex gap-1.5">
                                                    <button 
                                                        onClick={(e) => { e.stopPropagation(); setPreviewFile(item); }}
                                                        className="p-2 rounded-xl text-teal-400 hover:bg-teal-500/10 transition-all"
                                                        title="Preview"
                                                    >
                                                        <Eye size={16} />
                                                    </button>
                                                    <button 
                                                        onClick={(e) => downloadFile(item, e)}
                                                        className="p-2 rounded-xl text-indigo-400 hover:bg-indigo-500/10 transition-all"
                                                        title="Download"
                                                    >
                                                        <Download size={16} />
                                                    </button>
                                                </div>
                                            </div>
                                        )}

                                        {/* Background hover glow */}
                                        <div className="absolute inset-x-4 top-1/2 -translate-y-1/2 h-24 bg-teal-500/5 blur-3xl opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none" />
                                    </motion.div>
                                ))}
                            </AnimatePresence>
                        </div>
                    )}
                </div>
            </div>

            {/* Simple PDF Preview Modal */}
            <AnimatePresence>
                {previewFile && (
                    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 md:p-12">
                        <motion.div 
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            onClick={() => setPreviewFile(null)}
                            className="absolute inset-0 bg-black/90 backdrop-blur-md"
                        />
                        <motion.div 
                            initial={{ opacity: 0, scale: 0.9, y: 20 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.9, y: 20 }}
                            className="relative w-full max-w-5xl h-full bg-[#080c10] rounded-3xl border border-white/10 overflow-hidden shadow-2xl flex flex-col"
                        >
                            <div className="p-4 border-b border-white/5 flex items-center justify-between bg-[#0f1923]">
                                <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 rounded-xl bg-emerald-500/10 flex items-center justify-center text-emerald-500">
                                        <FileText size={20} />
                                    </div>
                                    <div>
                                        <h3 className="text-sm font-black text-white uppercase tracking-wider">{previewFile.title || previewFile.filename}</h3>
                                        <p className="text-[9px] font-black text-slate-500 uppercase tracking-widest">{previewFile.subject}</p>
                                    </div>
                                </div>
                                <div className="flex items-center gap-3">
                                    <button 
                                        onClick={(e) => downloadFile(previewFile, e)}
                                        className="flex items-center gap-2 px-4 py-2 rounded-xl bg-teal-500 text-white text-[10px] font-black uppercase tracking-widest hover:bg-teal-600 transition-all shadow-lg shadow-teal-500/20"
                                    >
                                        <Download size={14} />
                                        Download PDF
                                    </button>
                                    <button 
                                        onClick={() => setPreviewFile(null)}
                                        className="p-2 rounded-xl bg-white/5 text-slate-400 hover:text-white transition-all"
                                    >
                                        <ArrowLeft size={20} className="rotate-45" />
                                    </button>
                                </div>
                            </div>
                            <div className="flex-1 bg-black/40 relative">
                                <iframe 
                                    src={`${api.defaults.baseURL}/api/download/${previewFile._id}?token=${token}&preview=true#toolbar=0&navpanes=0`} 
                                    className="w-full h-full border-none"
                                    title="PDF Preview"
                                />
                                {/* Bottom loading/watermark strip */}
                                <div className="absolute bottom-0 left-0 right-0 p-3 bg-[#080c10]/80 backdrop-blur-sm flex justify-center items-center border-t border-white/5">
                                    <p className="text-[9px] font-black uppercase tracking-[0.3em] text-slate-600">Campus Hive Document Secure Viewer</p>
                                </div>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>

            <style>{`
                .no-scrollbar::-webkit-scrollbar { display: none; }
                .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
                
                @keyframes pulse-glow {
                    0%, 100% { opacity: 0.5; filter: blur(15px); }
                    50% { opacity: 0.8; filter: blur(25px); }
                }
            `}</style>
        </DashboardLayout>
    );
};

export default SyllabusHub;
