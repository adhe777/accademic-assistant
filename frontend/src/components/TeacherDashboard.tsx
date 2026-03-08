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
    ChevronDown,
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

    useEffect(() => { fetchProfile(); }, []);
    useEffect(() => {
        if (selectedClass && activeTab === 'view') fetchMaterials();
    }, [selectedClass, activeTab]);

    const fetchProfile = async () => {
        try {
            const res = await api.get('/auth/me');
            setClasses(res.data.classes || []);
            setDepartment(res.data.department || 'Not Assigned');
            if (res.data.classes && res.data.classes.length > 0) setSelectedClass(res.data.classes[0]);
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
            const res = await api.get(`/api/materials`, { params: { class_id: selectedClass } });
            setMaterials(res.data);
        } catch (e) { console.error(e); }
        finally { setLoading(false); }
    };

    const handleUpload = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!file || !selectedClass || !subject || !moduleName || !semester) {
            setStatusMsg("Please fill all fields, including Semester"); return;
        }
        const formData = new FormData();
        formData.append('file', file); formData.append('class_id', selectedClass);
        formData.append('subject', subject); formData.append('module', moduleName);
        formData.append('semester', semester); formData.append('department', department);
        formData.append('type', uploadType);
        try {
            setStatusMsg("Uploading...");
            await api.post('/api/upload', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
            setStatusMsg("Uploaded successfully!");
            setFile(null); setSubject(''); setModuleName(''); setSemester('');
            if (activeTab === 'view') fetchMaterials();
            setTimeout(() => setStatusMsg(''), 3000);
        } catch (e) { console.error(e); setStatusMsg("Upload failed."); }
    };

    const handleDelete = async (id: string) => {
        if (!window.confirm("Are you sure you want to delete this material?")) return;
        try {
            await api.delete(`/api/materials/${id}`);
            setMaterials(materials.filter(m => m._id !== id));
        } catch (e) { console.error(e); alert("Delete failed"); }
    };

    const filteredMaterials = materials.filter(m =>
        m.subject.toLowerCase().includes(searchQuery.toLowerCase()) ||
        m.filename.toLowerCase().includes(searchQuery.toLowerCase())
    );

    return (
        <div className="space-y-8 pb-20">
            {/* Stat Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {/* Total Classes */}
                <div className="relative overflow-hidden rounded-2xl p-6 group cursor-default transition-all duration-500 hover:-translate-y-1"
                    style={{ background: 'linear-gradient(135deg, #0d1117, #161d2e)', border: '1px solid rgba(124,58,237,0.2)', boxShadow: '0 0 30px rgba(124,58,237,0.08)' }}>
                    <div className="absolute top-0 right-0 w-40 h-40 rounded-full blur-3xl -mr-20 -mt-20 transition-all duration-700 group-hover:opacity-100 opacity-60"
                        style={{ background: 'rgba(124,58,237,0.25)' }} />
                    <div className="absolute bottom-0 left-0 h-0.5 w-full" style={{ background: 'linear-gradient(90deg, #7c3aed, #a855f7, transparent)' }} />
                    <div className="flex items-center gap-5 relative z-10">
                        <div className="w-14 h-14 rounded-2xl flex items-center justify-center text-white"
                            style={{ background: 'linear-gradient(135deg, #7c3aed, #a855f7)', boxShadow: '0 8px 24px rgba(124,58,237,0.4)' }}>
                            <Users size={26} strokeWidth={1.5} />
                        </div>
                        <div>
                            <p className="text-[10px] font-black uppercase tracking-[0.2em] mb-1" style={{ color: 'rgba(167,139,250,0.7)' }}>Total Classes</p>
                            <h4 className="text-3xl font-black text-white tracking-tight">{classes.length}</h4>
                        </div>
                    </div>
                </div>

                {/* Total Documents */}
                <div className="relative overflow-hidden rounded-2xl p-6 group cursor-default transition-all duration-500 hover:-translate-y-1"
                    style={{ background: 'linear-gradient(135deg, #0d1117, #161d2e)', border: '1px solid rgba(236,72,153,0.18)', boxShadow: '0 0 30px rgba(236,72,153,0.06)' }}>
                    <div className="absolute top-0 right-0 w-40 h-40 rounded-full blur-3xl -mr-20 -mt-20 opacity-60 group-hover:opacity-100 transition-all duration-700"
                        style={{ background: 'rgba(236,72,153,0.2)' }} />
                    <div className="absolute bottom-0 left-0 h-0.5 w-full" style={{ background: 'linear-gradient(90deg, #ec4899, #f472b6, transparent)' }} />
                    <div className="flex items-center gap-5 relative z-10">
                        <div className="w-14 h-14 rounded-2xl flex items-center justify-center"
                            style={{ background: 'linear-gradient(135deg, rgba(236,72,153,0.2), rgba(244,114,182,0.1))', color: '#f472b6', border: '1px solid rgba(236,72,153,0.25)', boxShadow: '0 6px 20px rgba(236,72,153,0.2)' }}>
                            <CheckCircle size={26} strokeWidth={1.5} />
                        </div>
                        <div>
                            <p className="text-[10px] font-black uppercase tracking-[0.2em] mb-1" style={{ color: 'rgba(244,114,182,0.7)' }}>Total Documents</p>
                            <h4 className="text-3xl font-black text-white tracking-tight">{materials.length}</h4>
                        </div>
                    </div>
                </div>

                {/* Recent Activity */}
                <div className="relative overflow-hidden rounded-2xl p-6 group cursor-default transition-all duration-500 hover:-translate-y-1"
                    style={{ background: 'linear-gradient(135deg, #0d1117, #161d2e)', border: '1px solid rgba(6,182,212,0.18)', boxShadow: '0 0 30px rgba(6,182,212,0.06)' }}>
                    <div className="absolute top-0 right-0 w-40 h-40 rounded-full blur-3xl -mr-20 -mt-20 opacity-60 group-hover:opacity-100 transition-all duration-700"
                        style={{ background: 'rgba(6,182,212,0.2)' }} />
                    <div className="absolute bottom-0 left-0 h-0.5 w-full" style={{ background: 'linear-gradient(90deg, #06b6d4, #22d3ee, transparent)' }} />
                    <div className="flex items-center gap-5 relative z-10">
                        <div className="w-14 h-14 rounded-2xl flex items-center justify-center"
                            style={{ background: 'linear-gradient(135deg, rgba(6,182,212,0.2), rgba(34,211,238,0.1))', color: '#22d3ee', border: '1px solid rgba(6,182,212,0.25)', boxShadow: '0 6px 20px rgba(6,182,212,0.15)' }}>
                            <Clock size={26} strokeWidth={1.5} />
                        </div>
                        <div>
                            <p className="text-[10px] font-black uppercase tracking-[0.2em] mb-1" style={{ color: 'rgba(34,211,238,0.7)' }}>Recent Activity</p>
                            <h4 className="text-3xl font-black text-white tracking-tight">Active Today</h4>
                        </div>
                    </div>
                </div>
            </div>

            {/* Main Content */}
            <div className="rounded-2xl overflow-hidden" style={{ background: 'var(--bg-card)', border: '1px solid rgba(124,58,237,0.15)', boxShadow: '0 24px 60px rgba(0,0,0,0.5)' }}>
                {/* Control Bar */}
                <div className="border-b p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-6"
                    style={{ background: 'var(--bg-main)', borderColor: 'rgba(124,58,237,0.12)' }}>
                    <div className="flex p-1.5 rounded-2xl self-start" style={{ background: 'rgba(124,58,237,0.06)', border: '1px solid rgba(124,58,237,0.15)' }}>
                        <button
                            onClick={() => setActiveTab('upload')}
                            className="px-6 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest transition-all duration-300 flex items-center gap-2.5"
                            style={activeTab === 'upload'
                                ? { background: 'linear-gradient(135deg, rgba(124,58,237,0.2), rgba(168,85,247,0.1))', color: '#a78bfa', border: '1px solid rgba(124,58,237,0.3)', boxShadow: '0 0 15px rgba(124,58,237,0.15)' }
                                : { color: 'var(--text-muted)' }}
                        >
                            <Plus size={16} strokeWidth={2.5} />
                            Upload File
                        </button>
                        <button
                            onClick={() => setActiveTab('view')}
                            className="px-6 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest transition-all duration-300 flex items-center gap-2.5"
                            style={activeTab === 'view'
                                ? { background: 'linear-gradient(135deg, rgba(124,58,237,0.2), rgba(168,85,247,0.1))', color: '#a78bfa', border: '1px solid rgba(124,58,237,0.3)', boxShadow: '0 0 15px rgba(124,58,237,0.15)' }
                                : { color: 'var(--text-muted)' }}
                        >
                            <Database size={16} strokeWidth={2.5} />
                            File Repository
                        </button>
                    </div>

                    <div className="flex flex-col sm:flex-row items-center gap-4">
                        <div className="relative w-full sm:w-auto">
                            <select
                                value={selectedClass}
                                onChange={(e) => setSelectedClass(e.target.value)}
                                className="w-full rounded-xl px-5 py-2.5 text-xs font-bold outline-none transition-all cursor-pointer appearance-none pr-10"
                                style={{ background: 'var(--bg-card-2)', border: '1px solid rgba(124,58,237,0.2)', color: 'var(--text-primary)' }}
                            >
                                {classes.map(c => <option key={c} value={c} style={{ background: 'var(--bg-card-2)' }}>{c}</option>)}
                            </select>
                            <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" size={14} style={{ color: 'var(--text-muted)' }} />
                        </div>

                        <div className="relative group w-full sm:w-80">
                            <Search className="absolute left-4 top-1/2 -translate-y-1/2 transition-colors" size={14} style={{ color: 'var(--text-muted)' }} />
                            <input
                                type="text"
                                placeholder="Search files..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="w-full rounded-xl pl-11 pr-5 py-2.5 text-sm outline-none transition-all font-semibold"
                                style={{ background: 'var(--bg-card-2)', border: '1px solid rgba(124,58,237,0.2)', color: 'var(--text-primary)' }}
                                onFocus={e => (e.target as HTMLInputElement).style.borderColor = 'rgba(124,58,237,0.5)'}
                                onBlur={e => (e.target as HTMLInputElement).style.borderColor = 'rgba(124,58,237,0.2)'}
                            />
                        </div>
                    </div>
                </div>

                <div className="p-10">
                    <AnimatePresence mode="wait">
                        {activeTab === 'upload' ? (
                            <motion.div key="upload-panel" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.98 }} className="max-w-3xl mx-auto">
                                <form onSubmit={handleUpload} className="space-y-8">
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8 p-8 rounded-3xl border mb-4"
                                        style={{ background: 'rgba(13,148,136,0.04)', borderColor: 'rgba(45,212,191,0.1)' }}>
                                        <div className="space-y-2">
                                            <p className="text-[10px] font-black uppercase tracking-[0.2em]" style={{ color: '#2dd4bf' }}>Department</p>
                                            <div className="flex items-center gap-2">
                                                <ShieldCheck size={16} style={{ color: '#0d9488' }} />
                                                <p className="font-black text-[var(--text-primary)] tracking-tight">{department}</p>
                                            </div>
                                        </div>
                                        <div className="space-y-3">
                                            <label className="text-[10px] font-black uppercase tracking-[0.2em]" style={{ color: '#2dd4bf' }}>Select Semester</label>
                                            <select value={semester} onChange={e => setSemester(e.target.value)}
                                                className="w-full rounded-2xl px-5 py-2 text-xs font-black outline-none transition-all border"
                                                style={{ background: '#162032', borderColor: '#243b55', color: '#e2e8f0' }} required>
                                                <option value="" disabled className="bg-[#162032]">Select Level...</option>
                                                {[1, 2, 3, 4, 5, 6, 7, 8].map(num => (
                                                    <option key={num} value={`Sem ${num}`} className="bg-[#162032]">Semester {num}</option>
                                                ))}
                                            </select>
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                        <div className="space-y-3">
                                            <label className="text-xs font-black text-slate-500 ml-1 uppercase tracking-widest text-[10px]">Subject Name</label>
                                            <input type="text" value={subject} onChange={e => setSubject(e.target.value)}
                                                className="input-field-v2" placeholder="e.g. Quantum Mechanics" required />
                                        </div>
                                        <div className="space-y-3">
                                            <label className="text-xs font-black text-slate-500 ml-1 uppercase tracking-widest text-[10px]">File Category</label>
                                            <select value={uploadType} onChange={e => setUploadType(e.target.value)} className="input-field-v2 cursor-pointer appearance-none">
                                                <option value="Syllabus" className="bg-[#162032]">Subject Syllabus</option>
                                                <option value="Notes" className="bg-[#162032]">Study Notes</option>
                                                <option value="Reference" className="bg-[#162032]">Reference Files</option>
                                            </select>
                                        </div>
                                    </div>

                                    <div className="space-y-3">
                                        <label className="text-xs font-black text-slate-500 ml-1 uppercase tracking-widest text-[10px]">Topic or Module Name</label>
                                        <input type="text" value={moduleName} onChange={e => setModuleName(e.target.value)}
                                            className="input-field-v2" placeholder="e.g. Unit IV: Advanced Electromagnetic Theory" required />
                                    </div>

                                    <div className="space-y-3">
                                        <label className="text-xs font-black text-slate-500 ml-1 uppercase tracking-widest text-[10px]">Upload Document</label>
                                        <label className="flex flex-col items-center justify-center w-full h-56 border-2 border-dashed rounded-[2rem] cursor-pointer group transition-all duration-500"
                                            style={{ background: '#0f1923', borderColor: '#1e3448' }}
                                            onMouseEnter={e => (e.currentTarget as HTMLLabelElement).style.borderColor = 'rgba(45,212,191,0.4)'}
                                            onMouseLeave={e => (e.currentTarget as HTMLLabelElement).style.borderColor = '#1e3448'}>
                                            <div className="flex flex-col items-center justify-center p-8 text-center">
                                                <div className="w-16 h-16 rounded-3xl shadow-xl border flex items-center justify-center mb-5 group-hover:scale-110 group-hover:rotate-6 transition-transform duration-500"
                                                    style={{ background: '#162032', borderColor: '#243b55' }}>
                                                    <Upload size={24} style={{ color: '#0d9488' }} strokeWidth={2} />
                                                </div>
                                                <p className="text-sm font-black tracking-tight" style={{ color: '#e2e8f0' }}>
                                                    {file ? file.name : "Select or Drag File"}
                                                </p>
                                                <p className="text-[10px] mt-2 uppercase tracking-[0.2em] font-black" style={{ color: '#475569' }}>PDF • DOCX • IMG (MAX 25MB)</p>
                                            </div>
                                            <input type="file" className="hidden" onChange={e => setFile(e.target.files ? e.target.files[0] : null)} required />
                                        </label>
                                    </div>

                                    <button type="submit" className="btn-primary w-full !py-4 shadow-2xl text-sm uppercase tracking-[0.2em] group">
                                        <ArrowUpRight size={18} className="group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                                        Upload to System
                                    </button>

                                    {statusMsg && (
                                        <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
                                            className={`p-4 rounded-2xl text-center text-xs font-black uppercase tracking-widest border ${statusMsg.includes('success')
                                                ? 'border-teal-500/20 text-teal-400' : 'border-blue-500/20 text-blue-400'
                                                }`}
                                            style={{ background: statusMsg.includes('success') ? 'rgba(13,148,136,0.08)' : 'rgba(59,130,246,0.08)' }}>
                                            {statusMsg}
                                        </motion.div>
                                    )}
                                </form>
                            </motion.div>
                        ) : (
                            <motion.div key="view-panel" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 10 }} className="space-y-8">
                                <div className="flex items-center justify-between border-b pb-6" style={{ borderColor: '#1e3448' }}>
                                    <div className="flex items-center gap-4">
                                        <div className="w-10 h-10 rounded-xl flex items-center justify-center text-white shadow-lg"
                                            style={{ background: 'linear-gradient(135deg, #0d9488, #0f766e)' }}>
                                            <BookOpen size={20} strokeWidth={2} />
                                        </div>
                                        <div>
                                            <h3 className="font-black text-white tracking-tight text-lg">{selectedClass} Core Repository</h3>
                                            <p className="text-[10px] font-black uppercase tracking-widest mt-1" style={{ color: '#475569' }}>Class Document Registry</p>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-3">
                                        <span className="text-[10px] px-3 py-1.5 rounded-xl uppercase tracking-[0.15em] font-black border"
                                            style={{ background: 'rgba(13,148,136,0.08)', color: '#2dd4bf', borderColor: 'rgba(45,212,191,0.2)' }}>
                                            {filteredMaterials.length} Documents
                                        </span>
                                        <button className="p-2.5 rounded-xl transition-all border"
                                            style={{ background: '#0f1923', color: '#475569', borderColor: '#1e3448' }}>
                                            <Filter size={16} />
                                        </button>
                                    </div>
                                </div>

                                {loading ? (
                                    <div className="flex flex-col items-center justify-center py-32 space-y-6">
                                        <div className="w-12 h-12 rounded-full animate-spin border-4"
                                            style={{ borderColor: '#1e3448', borderTopColor: '#0d9488' }} />
                                        <span className="text-[10px] font-black uppercase tracking-[0.3em] animate-pulse" style={{ color: '#2dd4bf' }}>Searching files...</span>
                                    </div>
                                ) : filteredMaterials.length === 0 ? (
                                    <div className="flex flex-col items-center justify-center py-32 text-center" style={{ opacity: 0.35 }}>
                                        <div className="w-20 h-20 rounded-[2.5rem] flex items-center justify-center mb-6"
                                            style={{ background: '#0f1923', border: '1px solid #1e3448' }}>
                                            <Database size={38} style={{ color: '#334155' }} />
                                        </div>
                                        <p className="text-xs font-black text-slate-600 uppercase tracking-[0.2em]">No files found for this class</p>
                                    </div>
                                ) : (
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                                        {filteredMaterials.map(doc => (
                                            <motion.div key={doc._id} initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
                                                className="group p-5 rounded-3xl border flex items-center justify-between transition-all duration-500"
                                                style={{ background: '#0f1923', borderColor: '#1e3448' }}
                                                onMouseEnter={e => (e.currentTarget as HTMLDivElement).style.borderColor = 'rgba(45,212,191,0.25)'}
                                                onMouseLeave={e => (e.currentTarget as HTMLDivElement).style.borderColor = '#1e3448'}>
                                                <div className="flex items-center gap-4 flex-1 min-w-0">
                                                    <div className="w-13 h-13 w-12 h-12 rounded-2xl flex items-center justify-center border transition-all duration-500"
                                                        style={{ background: '#162032', color: '#334155', borderColor: '#243b55' }}
                                                        onMouseEnter={e => { (e.currentTarget as HTMLDivElement).style.background = 'linear-gradient(135deg, #0d9488, #0f766e)'; (e.currentTarget as HTMLDivElement).style.color = 'white'; }}
                                                        onMouseLeave={e => { (e.currentTarget as HTMLDivElement).style.background = '#162032'; (e.currentTarget as HTMLDivElement).style.color = '#334155'; }}>
                                                        <FileText size={22} strokeWidth={1.5} />
                                                    </div>
                                                    <div className="truncate">
                                                        <h5 className="font-black tracking-tight truncate leading-tight text-sm uppercase" style={{ color: '#e2e8f0' }}>{doc.subject}</h5>
                                                        <div className="flex flex-wrap items-center gap-2 mt-2">
                                                            <span className="text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded-lg border"
                                                                style={{ background: 'rgba(13,148,136,0.08)', color: '#2dd4bf', borderColor: 'rgba(45,212,191,0.15)' }}>{doc.type}</span>
                                                            <span className="text-[9px] font-black uppercase tracking-widest" style={{ color: '#475569' }}>{doc.semester}</span>
                                                            <div className="w-1 h-1 rounded-full" style={{ background: '#334155' }} />
                                                            <span className="text-[9px] font-black tracking-tighter truncate max-w-[100px]" style={{ color: '#475569' }}>{doc.filename}</span>
                                                        </div>
                                                    </div>
                                                </div>
                                                <div className="flex items-center gap-2 ml-4">
                                                    <button className="p-2.5 rounded-xl transition-all opacity-0 group-hover:opacity-100"
                                                        style={{ color: '#0d9488' }}>
                                                        <ChevronRight size={18} strokeWidth={2.5} />
                                                    </button>
                                                    <button onClick={() => handleDelete(doc._id)}
                                                        className="p-2.5 rounded-xl transition-all"
                                                        style={{ color: '#334155' }}
                                                        onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.color = '#f87171'; (e.currentTarget as HTMLButtonElement).style.background = 'rgba(239,68,68,0.08)'; }}
                                                        onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.color = '#334155'; (e.currentTarget as HTMLButtonElement).style.background = 'transparent'; }}
                                                        title="Delete">
                                                        <Trash2 size={18} strokeWidth={1.5} />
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

            {/* Bottom Banner */}
            <div className="rounded-[2rem] p-10 flex flex-col lg:flex-row items-center gap-10 text-white relative overflow-hidden group border"
                style={{ background: 'linear-gradient(135deg, #0b141f, #0f1923)', borderColor: '#1e3448', boxShadow: '0 0 60px rgba(13,148,136,0.08)' }}>
                <div className="absolute top-0 right-0 w-[350px] h-[350px] rounded-full -mr-40 -mt-40 opacity-10 blur-[80px] pointer-events-none transition-all duration-1000 group-hover:opacity-20"
                    style={{ background: '#0d9488' }} />
                <div className="absolute bottom-0 left-0 w-[350px] h-[350px] rounded-full -ml-40 -mb-40 opacity-5 blur-[80px] pointer-events-none"
                    style={{ background: '#2dd4bf' }} />

                <div className="z-10 flex flex-col items-center lg:items-start text-center lg:text-left flex-1">
                    <div className="flex items-center gap-3 mb-4">
                        <div className="w-10 h-10 rounded-xl flex items-center justify-center border"
                            style={{ background: 'rgba(13,148,136,0.15)', borderColor: 'rgba(45,212,191,0.2)' }}>
                            <Cpu size={20} style={{ color: '#2dd4bf' }} />
                        </div>
                        <h3 className="text-xl font-black tracking-tight uppercase tracking-[0.1em]">AI Assistant Integration</h3>
                    </div>
                    <p className="text-sm leading-relaxed" style={{ color: '#94a3b8' }}>
                        Every document uploaded to the class repository is processed to help students.
                        The AI Assistant automatically reads this content to provide students with accurate answers.
                        Please use clear file names for best results.
                    </p>
                </div>

                <div className="z-10 shrink-0">
                    <button className="px-8 py-4 rounded-2xl font-black text-xs uppercase tracking-[0.2em] transition-all active:scale-95 flex items-center gap-3"
                        style={{ background: 'rgba(124,58,237,0.1)', border: '1px solid rgba(124,58,237,0.25)', color: '#a78bfa' }}
                        onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.background = 'rgba(124,58,237,0.2)'; }}
                        onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.background = 'rgba(124,58,237,0.1)'; }}>
                        View Details
                        <ArrowUpRight size={16} />
                    </button>
                </div>
            </div>
        </div>
    );
};

export default TeacherDashboard;
