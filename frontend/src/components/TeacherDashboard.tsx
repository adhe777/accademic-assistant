import React, { useState, useEffect } from 'react';
import api from '../api/axios';
import {
    Upload,
    Search,
    Trash2,
    Plus,
    FileText,
    BookOpen,
    Users,
    CheckCircle,
    Clock,
    Filter,
    ChevronRight,
    ShieldCheck,
    Cpu,
    ArrowUpRight,
    Database
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const TeacherDashboard = () => {
    const [activeTab, setActiveTab] = useState('upload');
    const [file, setFile] = useState<File | null>(null);
    const [classes, setClasses] = useState<string[]>([]);
    const [selectedClass, setSelectedClass] = useState('');
    const [subject, setSubject] = useState('');
    const [moduleName, setModuleName] = useState('');
    const [semester, setSemester] = useState('');
    const [department, setDepartment] = useState('');
    const [uploadType, setUploadType] = useState('Syllabus');
    const [materials, setMaterials] = useState<any[]>([]);
    const [loading, setLoading] = useState(false);
    const [statusMsg, setStatusMsg] = useState('');
    const [searchQuery, setSearchQuery] = useState('');

    useEffect(() => {
        fetchProfile();
    }, []);

    useEffect(() => {
        if (selectedClass && activeTab === 'view') {
            fetchMaterials();
        }
    }, [selectedClass, activeTab]);

    const fetchProfile = async () => {
        try {
            const res = await api.get('/auth/me');
            setClasses(res.data.classes || []);
            setDepartment(res.data.department || 'Not Assigned');
            if (res.data.classes && res.data.classes.length > 0) {
                setSelectedClass(res.data.classes[0]);
            }
        } catch (e) {
            console.error("Failed to fetch profile", e);
            setClasses(['Class A (Demo)', 'Class B (Demo)']);
            setSelectedClass('Class A (Demo)');
        }
    };

    const fetchMaterials = async () => {
        if (!selectedClass) return;
        setLoading(true);
        try {
            const res = await api.get(`/api/materials`, {
                params: { class_id: selectedClass }
            });
            setMaterials(res.data);
        } catch (e) {
            console.error(e);
        } finally {
            setLoading(false);
        }
    };

    const handleUpload = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!file || !selectedClass || !subject || !moduleName || !semester) {
            setStatusMsg("Please fill all fields, including Semester");
            return;
        }

        const formData = new FormData();
        formData.append('file', file);
        formData.append('class_id', selectedClass);
        formData.append('subject', subject);
        formData.append('module', moduleName);
        formData.append('semester', semester);
        formData.append('department', department);
        formData.append('type', uploadType);

        try {
            setStatusMsg("Uploading...");
            await api.post('/api/upload', formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });
            setStatusMsg("Uploaded successfully!");
            setFile(null);
            setSubject('');
            setModuleName('');
            setSemester('');
            if (activeTab === 'view') fetchMaterials();
            setTimeout(() => setStatusMsg(''), 3000);
        } catch (e) {
            console.error(e);
            setStatusMsg("Upload failed.");
        }
    };

    const handleDelete = async (id: string) => {
        if (!window.confirm("Are you sure you want to delete this material?")) return;
        try {
            await api.delete(`/api/materials/${id}`);
            setMaterials(materials.filter(m => m._id !== id));
        } catch (e) {
            console.error(e);
            alert("Delete failed");
        }
    };

    const filteredMaterials = materials.filter(m =>
        m.subject.toLowerCase().includes(searchQuery.toLowerCase()) ||
        m.filename.toLowerCase().includes(searchQuery.toLowerCase())
    );

    return (
        <div className="space-y-10 pb-20">
            {/* Header Stats Row */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                <div className="card-v2 !p-6 bg-slate-900 border-indigo-500/20 relative overflow-hidden group">
                    <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/10 rounded-full blur-3xl -mr-16 -mt-16 group-hover:bg-indigo-500/20 transition-all duration-700" />
                    <div className="flex items-center gap-5 relative z-10">
                        <div className="w-14 h-14 bg-indigo-600 text-white rounded-2xl flex items-center justify-center shadow-xl shadow-indigo-900/40">
                            <Users size={28} strokeWidth={1.5} />
                        </div>
                        <div>
                            <p className="text-indigo-400 text-[10px] font-black uppercase tracking-[0.2em]">Total Classes</p>
                            <h4 className="text-3xl font-black text-white tracking-tight">{classes.length}</h4>
                        </div>
                    </div>
                </div>

                <div className="card-v2 !p-6 bg-white relative overflow-hidden group">
                    <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/5 rounded-full blur-3xl -mr-16 -mt-16 group-hover:bg-emerald-500/10 transition-all duration-700" />
                    <div className="flex items-center gap-5 relative z-10">
                        <div className="w-14 h-14 bg-emerald-50 text-emerald-600 rounded-2xl flex items-center justify-center border border-emerald-100 shadow-lg shadow-emerald-500/5">
                            <CheckCircle size={28} strokeWidth={1.5} />
                        </div>
                        <div>
                            <p className="text-emerald-600/60 text-[10px] font-black uppercase tracking-[0.2em]">Total Documents</p>
                            <h4 className="text-3xl font-black text-slate-800 tracking-tight">{materials.length}</h4>
                        </div>
                    </div>
                </div>

                <div className="card-v2 !p-6 bg-white relative overflow-hidden group">
                    <div className="absolute top-0 right-0 w-32 h-32 bg-amber-500/5 rounded-full blur-3xl -mr-16 -mt-16 group-hover:bg-amber-500/10 transition-all duration-700" />
                    <div className="flex items-center gap-5 relative z-10">
                        <div className="w-14 h-14 bg-amber-50 text-amber-600 rounded-2xl flex items-center justify-center border border-amber-100 shadow-lg shadow-amber-500/5">
                            <Clock size={28} strokeWidth={1.5} />
                        </div>
                        <div>
                            <p className="text-amber-600/60 text-[10px] font-black uppercase tracking-[0.2em]">Recent Activity</p>
                            <h4 className="text-3xl font-black text-slate-800 tracking-tight">Active Today</h4>
                        </div>
                    </div>
                </div>
            </div>

            {/* Main Content Area */}
            <div className="card-v2 !p-0 overflow-hidden border-slate-200/60 shadow-2xl shadow-slate-200/40">
                {/* Control Bar */}
                <div className="bg-slate-50/80 backdrop-blur-md border-b border-slate-200/60 p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                    <div className="flex p-1.5 bg-slate-200/50 rounded-2xl self-start border border-slate-200/60">
                        <button
                            onClick={() => setActiveTab('upload')}
                            className={`px-6 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest transition-all duration-300 flex items-center gap-2.5 ${activeTab === 'upload'
                                ? 'bg-white text-indigo-600 shadow-lg border border-slate-200/60'
                                : 'text-slate-500 hover:text-slate-700'
                                }`}
                        >
                            <Plus size={18} strokeWidth={2.5} />
                            Upload File
                        </button>
                        <button
                            onClick={() => setActiveTab('view')}
                            className={`px-6 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest transition-all duration-300 flex items-center gap-2.5 ${activeTab === 'view'
                                ? 'bg-white text-indigo-600 shadow-lg border border-slate-200/60'
                                : 'text-slate-500 hover:text-slate-700'
                                }`}
                        >
                            <Database size={18} strokeWidth={2.5} />
                            File Repository
                        </button>
                    </div>

                    <div className="flex flex-col sm:flex-row items-center gap-4">
                        <div className="relative w-full sm:w-auto">
                            <select
                                value={selectedClass}
                                onChange={(e) => setSelectedClass(e.target.value)}
                                className="w-full bg-white border-2 border-slate-200 rounded-2xl px-5 py-2.5 text-xs font-black uppercase tracking-widest outline-none focus:border-indigo-500 focus:ring-8 focus:ring-indigo-500/5 transition-all cursor-pointer appearance-none pr-10"
                            >
                                {classes.map(c => <option key={c} value={c}>{c}</option>)}
                            </select>
                            <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={16} />
                        </div>

                        <div className="relative group w-full sm:w-80">
                            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 transition-colors group-focus-within:text-indigo-500" size={18} />
                            <input
                                type="text"
                                placeholder="Search files..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="w-full bg-white border-2 border-slate-200 rounded-2xl pl-12 pr-5 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-8 focus:ring-indigo-500/5 transition-all font-bold tracking-tight"
                            />
                        </div>
                    </div>
                </div>

                <div className="p-10 bg-white/50">
                    <AnimatePresence mode="wait">
                        {activeTab === 'upload' ? (
                            <motion.div
                                key="upload-panel"
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, scale: 0.98 }}
                                className="max-w-3xl mx-auto"
                            >
                                <form onSubmit={handleUpload} className="space-y-8">
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8 p-8 bg-indigo-50/30 rounded-3xl border border-indigo-100/50 mb-4">
                                        <div className="space-y-2">
                                            <p className="text-[10px] font-black text-indigo-400 uppercase tracking-[0.2em]">Department</p>
                                            <div className="flex items-center gap-2">
                                                <ShieldCheck size={16} className="text-indigo-600" />
                                                <p className="font-black text-slate-800 tracking-tight">{department}</p>
                                            </div>
                                        </div>
                                        <div className="space-y-3">
                                            <label className="text-[10px] font-black text-indigo-400 uppercase tracking-[0.2em]">Select Semester</label>
                                            <select
                                                value={semester}
                                                onChange={e => setSemester(e.target.value)}
                                                className="w-full bg-white border-2 border-indigo-100 rounded-2xl px-5 py-2 text-xs font-black outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/5 transition-all"
                                                required
                                            >
                                                <option value="" disabled>Select Level...</option>
                                                {[1, 2, 3, 4, 5, 6, 7, 8].map(num => (
                                                    <option key={num} value={`Sem ${num}`}>Semester {num}</option>
                                                ))}
                                            </select>
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                        <div className="space-y-3">
                                            <label className="text-xs font-black text-slate-700 ml-1 uppercase tracking-widest text-[10px]">Subject Name</label>
                                            <input
                                                type="text"
                                                value={subject}
                                                onChange={e => setSubject(e.target.value)}
                                                className="input-field-v2 focus:!ring-8"
                                                placeholder="e.g. Quantum Mechanics"
                                                required
                                            />
                                        </div>
                                        <div className="space-y-3">
                                            <label className="text-xs font-black text-slate-700 ml-1 uppercase tracking-widest text-[10px]">File Category</label>
                                            <select
                                                value={uploadType}
                                                onChange={e => setUploadType(e.target.value)}
                                                className="input-field-v2 cursor-pointer focus:!ring-8 appearance-none"
                                            >
                                                <option value="Syllabus">Subject Syllabus</option>
                                                <option value="Notes">Study Notes</option>
                                                <option value="Reference">Reference Files</option>
                                            </select>
                                        </div>
                                    </div>

                                    <div className="space-y-3">
                                        <label className="text-xs font-black text-slate-700 ml-1 uppercase tracking-widest text-[10px]">Topic or Module Name</label>
                                        <input
                                            type="text"
                                            value={moduleName}
                                            onChange={e => setModuleName(e.target.value)}
                                            className="input-field-v2 focus:!ring-8"
                                            placeholder="e.g. Unit IV: Advanced Electromagnetic Theory"
                                            required
                                        />
                                    </div>

                                    <div className="space-y-3">
                                        <label className="text-xs font-black text-slate-700 ml-1 uppercase tracking-widest text-[10px]">Upload Document</label>
                                        <label className="flex flex-col items-center justify-center w-full h-64 border-2 border-dashed border-slate-200 rounded-[2rem] bg-slate-50 hover:bg-indigo-50/20 hover:border-indigo-400 transition-all duration-500 cursor-pointer group">
                                            <div className="flex flex-col items-center justify-center p-8 text-center">
                                                <div className="w-16 h-16 bg-white rounded-3xl shadow-xl border border-slate-100 flex items-center justify-center mb-6 group-hover:scale-110 group-hover:rotate-6 transition-transform duration-500">
                                                    <Upload size={24} className="text-indigo-600" strokeWidth={2} />
                                                </div>
                                                <p className="text-sm font-black text-slate-800 tracking-tight">
                                                    {file ? file.name : "Select or Drag File"}
                                                </p>
                                                <p className="text-[10px] text-slate-400 mt-2 uppercase tracking-[0.2em] font-black">PDF • DOCX • IMG (MAX 25MB)</p>
                                            </div>
                                            <input type="file" className="hidden" onChange={e => setFile(e.target.files ? e.target.files[0] : null)} required />
                                        </label>
                                    </div>

                                    <button type="submit" className="btn-primary w-full !py-4 shadow-2xl shadow-indigo-500/30 text-sm uppercase tracking-[0.2em] group">
                                        <ArrowUpRight size={20} className="group-hover:translate-x-1 group-hover:-translate-y-1 transition-transform" />
                                        Upload to System
                                    </button>

                                    {statusMsg && (
                                        <motion.div
                                            initial={{ opacity: 0, scale: 0.9 }}
                                            animate={{ opacity: 1, scale: 1 }}
                                            className={`p-4 rounded-2xl text-center text-xs font-black uppercase tracking-widest border ${statusMsg.includes('succes')
                                                ? 'bg-emerald-50 text-emerald-600 border-emerald-100'
                                                : 'bg-indigo-50 text-indigo-600 border-indigo-100'
                                                }`}
                                        >
                                            {statusMsg}
                                        </motion.div>
                                    )}
                                </form>
                            </motion.div>
                        ) : (
                            <motion.div
                                key="view-panel"
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: 10 }}
                                className="space-y-8"
                            >
                                <div className="flex items-center justify-between border-b border-slate-100 pb-6">
                                    <div className="flex items-center gap-4">
                                        <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center text-white shadow-lg">
                                            <BookOpen size={20} strokeWidth={2} />
                                        </div>
                                        <div>
                                            <h3 className="font-black text-slate-800 tracking-tight text-xl">{selectedClass} Core Repository</h3>
                                            <p className="text-[10px] text-slate-400 font-black uppercase tracking-widest mt-1">Class Document Registry</p>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-3">
                                        <span className="bg-indigo-50 text-indigo-600 text-[10px] px-3 py-1.5 rounded-xl uppercase tracking-[0.15em] font-black border border-indigo-100/50">
                                            {filteredMaterials.length} Documents
                                        </span>
                                        <button className="p-2.5 bg-slate-100 text-slate-400 hover:text-indigo-600 hover:bg-white hover:shadow-md rounded-xl transition-all border border-transparent hover:border-slate-200">
                                            <Filter size={18} />
                                        </button>
                                    </div>
                                </div>

                                {loading ? (
                                    <div className="flex flex-col items-center justify-center py-32 space-y-6 text-slate-300">
                                        <div className="w-12 h-12 border-4 border-indigo-100 border-t-indigo-600 rounded-full animate-spin" />
                                        <span className="text-[10px] font-black uppercase tracking-[0.3em] text-indigo-400 animate-pulse">Searching files...</span>
                                    </div>
                                ) : filteredMaterials.length === 0 ? (
                                    <div className="flex flex-col items-center justify-center py-32 text-center opacity-40">
                                        <div className="w-20 h-20 bg-slate-100 rounded-[2.5rem] flex items-center justify-center mb-6">
                                            <Database size={40} className="text-slate-400" />
                                        </div>
                                        <p className="text-xs font-black text-slate-500 uppercase tracking-[0.2em]">No files found for this class</p>
                                    </div>
                                ) : (
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                        {filteredMaterials.map(doc => (
                                            <motion.div
                                                key={doc._id}
                                                initial={{ opacity: 0, scale: 0.95 }}
                                                animate={{ opacity: 1, scale: 1 }}
                                                className="group p-5 bg-white rounded-3xl border border-slate-200/60 hover:border-indigo-400/40 transition-all duration-500 hover:shadow-2xl hover:shadow-indigo-500/5 flex items-center justify-between"
                                            >
                                                <div className="flex items-center gap-5 flex-1 min-w-0">
                                                    <div className="w-14 h-14 bg-slate-50 text-slate-400 group-hover:bg-indigo-600 group-hover:text-white rounded-2xl flex items-center justify-center border border-slate-100 shadow-inner group-hover:shadow-indigo-500/40 transition-all duration-500 shrink-0">
                                                        <FileText size={24} strokeWidth={1.5} />
                                                    </div>
                                                    <div className="truncate">
                                                        <h5 className="font-black text-slate-800 tracking-tight truncate leading-tight group-hover:text-indigo-600 transition-colors uppercase text-sm">{doc.subject}</h5>
                                                        <div className="flex flex-wrap items-center gap-2 mt-2">
                                                            <span className="text-[9px] text-indigo-500 font-black uppercase tracking-widest bg-indigo-50 px-2 py-0.5 rounded-lg border border-indigo-100/50">
                                                                {doc.type}
                                                            </span>
                                                            <span className="text-[9px] text-slate-400 font-black uppercase tracking-widest">{doc.semester}</span>
                                                            <div className="w-1 h-1 bg-slate-300 rounded-full" />
                                                            <span className="text-[9px] text-slate-400 font-black tracking-tighter truncate max-w-[100px]">{doc.filename}</span>
                                                        </div>
                                                    </div>
                                                </div>
                                                <div className="flex items-center gap-2 ml-4 self-center">
                                                    <button className="p-2.5 text-slate-300 hover:text-indigo-600 hover:bg-indigo-50 rounded-xl transition-all opacity-0 group-hover:opacity-100 scale-90 group-hover:scale-100 backdrop-blur-sm">
                                                        <ChevronRight size={20} strokeWidth={3} />
                                                    </button>
                                                    <button
                                                        onClick={() => handleDelete(doc._id)}
                                                        className="p-2.5 text-slate-200 hover:text-rose-500 hover:bg-rose-50 rounded-xl transition-all group-hover:opacity-100"
                                                        title="Delete"
                                                    >
                                                        <Trash2 size={20} strokeWidth={1.5} />
                                                    </button>
                                                </div>
                                            </motion.div>
                                        ))}
                                    </div>
                                )}
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>
            </div>

            {/* Bottom Insight Card */}
            <div className="bg-slate-900 border border-slate-800 rounded-[2.5rem] p-12 flex flex-col lg:flex-row items-center gap-12 text-white relative overflow-hidden group shadow-2xl shadow-indigo-900/40">
                <div className="absolute top-0 right-0 w-[400px] h-[400px] bg-indigo-600 rounded-full -mr-48 -mt-48 opacity-10 blur-[100px] group-hover:opacity-20 transition-all duration-1000 pointer-events-none" />
                <div className="absolute bottom-0 left-0 w-[400px] h-[400px] bg-violet-600 rounded-full -ml-48 -mb-48 opacity-5 blur-[100px] group-hover:opacity-10 transition-all duration-1000 pointer-events-none" />

                <div className="z-10 flex flex-col items-center lg:items-start text-center lg:text-left flex-1">
                    <div className="flex items-center gap-3 mb-4">
                        <div className="w-10 h-10 bg-indigo-500/20 rounded-xl flex items-center justify-center border border-indigo-500/30">
                            <Cpu size={20} className="text-indigo-400" />
                        </div>
                        <h3 className="text-2xl font-black tracking-tight uppercase tracking-[0.1em]">AI Assistant Integration</h3>
                    </div>
                    Every document uploaded to the class repository is processed to help students.
                    The AI Assistant automatically reads this content to provide students with accurate answers.
                    Please use clear file names for best results.
                </div>

                <div className="z-10 shrink-0">
                    <button className="bg-white text-slate-900 px-8 py-4 rounded-2xl font-black text-xs uppercase tracking-[0.2em] hover:bg-indigo-50 hover:shadow-2xl hover:shadow-white/20 transition-all active:scale-95 flex items-center gap-3">
                        View Details
                        <ArrowUpRight size={18} />
                    </button>
                </div>
            </div>
        </div>
    );
};

const ChevronDown = ({ size, className }: { size: number, className?: string }) => (
    <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={className}
    >
        <path d="m6 9 6 6 6-6" />
    </svg>
);

export default TeacherDashboard;
