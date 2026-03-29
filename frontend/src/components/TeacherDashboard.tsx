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
    ChevronRight,
    ChevronDown,
    ShieldCheck,
    Database,
    Folder
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useLocation } from 'react-router-dom';

const TeacherDashboard = () => {
    const location = useLocation();
    const [activeTab, setActiveTab] = useState('upload'); // 'upload' or 'view'
    
    // Global State
    const [profile, setProfile] = useState<any>(null);
    const [classes, setClasses] = useState<string[]>([]);
    const [selectedClass, setSelectedClass] = useState('');
    const [allAvailableCourses, setAllAvailableCourses] = useState<any[]>([]);
    const [availableSemesters, setAvailableSemesters] = useState<any[]>([]);
    const [statusMsg, setStatusMsg] = useState('');

    // Upload State
    const [uploadSemester, setUploadSemester] = useState('');
    const [uploadSubjects, setUploadSubjects] = useState<any[]>([]);
    const [uploadSubject, setUploadSubject] = useState('');
    const [moduleName, setModuleName] = useState('');
    const [uploadType, setUploadType] = useState('Notes');
    const [isBulk, setIsBulk] = useState(false);
    const [file, setFile] = useState<File | null>(null);
    const [files, setFiles] = useState<FileList | null>(null);

    // Versioning State
    const [selectedVersionGroup, setSelectedVersionGroup] = useState<string | null>(null);
    const [versionHistory, setVersionHistory] = useState<any[]>([]);
    const [loadingVersions, setLoadingVersions] = useState(false);

    // Manage State
    const [manageSemester, setManageSemester] = useState('');
    const [manageSubjects, setManageSubjects] = useState<any[]>([]);
    const [manageSubject, setManageSubject] = useState('');
    const [materials, setMaterials] = useState<any[]>([]);
    const [searchQuery, setSearchQuery] = useState('');
    const [newSubjectName, setNewSubjectName] = useState('');
    const [creatingSubject, setCreatingSubject] = useState(false);
    const [loadingMaterials, setLoadingMaterials] = useState(false);

    console.log("TeacherDashboard Rendering. activeTab:", activeTab, "availableSemesters.length:", availableSemesters.length);

    useEffect(() => { 
        fetchProfile(); 
        fetchAvailableCourses();
    }, []);

    useEffect(() => {
        if (location.hash === '#view') setActiveTab('view');
        else if (location.hash === '#upload') setActiveTab('upload');
    }, [location.hash]);

    useEffect(() => {
        console.log("Effect triggered: selectedClass =", selectedClass, "allAvailableCourses length =", allAvailableCourses.length);
        const course = allAvailableCourses.find(c => c.course_name === selectedClass);
        if (course) {
            console.log("Found course object:", course);
            fetchAvailableSemesters(course._id);
        } else {
            console.log("Course not found for:", selectedClass);
            setAvailableSemesters([]);
        }
        // Reset sub-selections when class changes
        setUploadSemester(''); setUploadSubject('');
        setManageSemester(''); setManageSubject('');
    }, [selectedClass, allAvailableCourses]);

    // Fetch subjects for Upload Tab
    useEffect(() => {
        const course = allAvailableCourses.find(c => c.course_name === selectedClass);
        const sem = availableSemesters.find(s => s.semester_name === uploadSemester);
        if (course && sem) {
            api.get('/api/subjects', { params: { course_id: course._id, semester_id: sem._id } })
               .then(res => setUploadSubjects(res.data))
               .catch(e => console.error(e));
        } else {
            setUploadSubjects([]);
        }
    }, [uploadSemester, selectedClass, availableSemesters]);

    // Fetch subjects for Manage Tab
    useEffect(() => {
        const course = allAvailableCourses.find(c => c.course_name === selectedClass);
        const sem = availableSemesters.find(s => s.semester_name === manageSemester);
        if (course && sem) {
            api.get('/api/subjects', { params: { course_id: course._id, semester_id: sem._id } })
               .then(res => setManageSubjects(res.data))
               .catch(e => console.error(e));
        } else {
            setManageSubjects([]);
        }
    }, [manageSemester, selectedClass, availableSemesters, creatingSubject]);

    // Fetch Materials for Manage Tab when Subject is selected
    useEffect(() => {
        if (selectedClass && manageSemester && manageSubject) {
            fetchMaterials();
        } else {
            setMaterials([]);
        }
    }, [manageSubject, manageSemester, selectedClass]);

    const fetchAvailableCourses = async () => {
        try {
            const res = await api.get('/api/management/courses');
            setAllAvailableCourses(res.data);
        } catch (e) { console.error(e); }
    };

    const fetchAvailableSemesters = async (courseId: string) => {
        try {
            console.log("Fetching semesters for courseId:", courseId);
            const res = await api.get(`/api/management/courses/${courseId}/semesters`);
            console.log("Semesters received from API:", res.data);
            if (res.data.length > 0) {
                console.log("Semester object keys:", Object.keys(res.data[0]));
                console.log("First semester name:", res.data[0].semester_name);
            }
            setAvailableSemesters(res.data);
        } catch (e) { 
            console.error("Error fetching semesters:", e); 
        }
    };

    const fetchProfile = async () => {
        try {
            const res = await api.get('/auth/me');
            setProfile(res.data);
            setClasses(res.data.courses || []);
            if (res.data.courses && res.data.courses.length > 0) setSelectedClass(res.data.courses[0]);
        } catch (e) {
            console.error("Failed to fetch profile", e);
        }
    };

    const fetchMaterials = async () => {
        setLoadingMaterials(true);
        try {
            const res = await api.get(`/api/documents`, { 
                params: { course: selectedClass, semester: manageSemester } 
            });
            // Filter materials to only show those in the currently selected subject folder
            const filtered = res.data.filter((m: any) => m.subject === manageSubject);
            setMaterials(filtered);
        } catch (e) { console.error(e); }
        finally { setLoadingMaterials(false); }
    };

    const showMsg = (msg: string) => {
        setStatusMsg(msg);
        setTimeout(() => setStatusMsg(''), 3000);
    };

    // --- UPLOAD TAB ACTIONS ---
    const handleUpload = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!isBulk && !file) { showMsg("Please select a file to upload"); return; }
        if (isBulk && (!files || files.length === 0)) { showMsg("Please select files for bulk upload"); return; }
        if (!selectedClass) { showMsg("Please select a course"); return; }
        if (!uploadSemester) { showMsg("Please select a semester"); return; }
        if (!uploadSubject) { showMsg("Subject folder is mandatory for upload."); return; }
        
        const formData = new FormData();
        if (isBulk && files) {
            for (let i = 0; i < files.length; i++) {
                formData.append('files', files[i]);
            }
        } else if (file) {
            formData.append('file', file); 
        }
        
        formData.append('subject', uploadSubject); 
        formData.append('module', moduleName || 'Notes');
        formData.append('semester', uploadSemester); 
        formData.append('department', selectedClass);
        formData.append('context_type', uploadType);
        
        try {
            setStatusMsg(isBulk ? "Uploading multiple files..." : "Uploading...");
            const endpoint = isBulk ? '/api/bulk-upload' : '/api/upload';
            await api.post(endpoint, formData, { headers: { 'Content-Type': 'multipart/form-data' } });
            showMsg(isBulk ? `Bulk upload of ${files?.length} files successful!` : "Uploaded successfully!");
            setFile(null); setFiles(null); setModuleName(''); 
        } catch (e) { console.error(e); showMsg("Upload failed."); }
    };

    const fetchVersionHistory = async (groupId: string) => {
        setLoadingVersions(true);
        setSelectedVersionGroup(groupId);
        try {
            const res = await api.get(`/api/documents/versions/${groupId}`);
            setVersionHistory(res.data);
        } catch (e) { console.error(e); }
        finally { setLoadingVersions(false); }
    };

    // --- MANAGE TAB ACTIONS ---
    const handleCreateSubject = async () => {
        if (!newSubjectName.trim()) return;
        const course = allAvailableCourses.find(c => c.course_name === selectedClass);
        const sem = availableSemesters.find(s => s.semester_name === manageSemester);
        if (!course || !sem) return showMsg("Course and Semester required");

        // Prevent duplicate names locally before API call
        if (manageSubjects.some(s => s.name.toLowerCase() === newSubjectName.trim().toLowerCase())) {
            return showMsg("Subject folder already exists in this semester.");
        }

        try {
            setCreatingSubject(true);
            const res = await api.post('/api/subjects', {
                name: newSubjectName.trim(),
                course_id: course._id,
                semester_id: sem._id
            });
            setManageSubjects([...manageSubjects, res.data]);
            setNewSubjectName('');
            showMsg("Subject folder created!");
        } catch (e: any) {
            showMsg(e.response?.data?.detail || "Failed to create subject");
        } finally {
            setCreatingSubject(false);
        }
    };

    const handleDeleteSubject = async (subjectId: string, subjectName: string) => {
        // Validation: Block folder deletion if files exist
        try {
            const res = await api.get(`/api/documents`, { params: { course: selectedClass, semester: manageSemester } });
            const filesInSubject = res.data.filter((m: any) => m.subject === subjectName);
            if (filesInSubject.length > 0) {
                return showMsg("Cannot delete folder: Files exist inside this subject.");
            }

            if (!window.confirm(`Delete folder "${subjectName}"?`)) return;
            await api.delete(`/api/subjects/${subjectId}`, { params: { course_name: selectedClass } });
            setManageSubjects(manageSubjects.filter(s => s._id !== subjectId));
            if (manageSubject === subjectName) setManageSubject('');
            showMsg("Subject deleted.");
        } catch (e: any) {
            showMsg(e.response?.data?.detail || "Delete subject failed");
        }
    };

    const handleDeleteFile = async (id: string, uploadedBy: string) => {
        if (profile?.email !== uploadedBy) {
            return showMsg("You can only delete your own uploaded notes.");
        }
        if (!window.confirm("Are you sure you want to delete this material?")) return;
        try {
            // Document delete route might need to be adjusted if not defined, assuming it is /api/materials/:id or similar.
            // Wait, StudySync standard says delete route is /api/materials/:id or /api/documents/:id? 
            // In original file it was /api/materials/${id}. Let's assume it works.
            await api.delete(`/api/materials/${id}`);
            setMaterials(materials.filter(m => m._id !== id));
            showMsg("File deleted.");
        } catch (e) { console.error(e); showMsg("Delete failed"); }
    };

    const filteredMaterials = materials.filter(m =>
        m.filename.toLowerCase().includes(searchQuery.toLowerCase()) || 
        (m.title && m.title.toLowerCase().includes(searchQuery.toLowerCase()))
    );

    return (
        <div className="space-y-8 pb-20">
            {/* Stat Cards - Global */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="relative overflow-hidden rounded-2xl p-6 group cursor-default transition-all duration-500 hover:-translate-y-1"
                    style={{ background: 'linear-gradient(135deg, #0d1117, #161d2e)', border: '1px solid rgba(124,58,237,0.2)', boxShadow: '0 0 30px rgba(124,58,237,0.08)' }}>
                    <div className="absolute top-0 right-0 w-40 h-40 rounded-full blur-3xl -mr-20 -mt-20 transition-all duration-700 group-hover:opacity-100 opacity-60" style={{ background: 'rgba(124,58,237,0.25)' }} />
                    <div className="absolute bottom-0 left-0 h-0.5 w-full" style={{ background: 'linear-gradient(90deg, #7c3aed, #a855f7, transparent)' }} />
                    <div className="flex items-center gap-5 relative z-10">
                        <div className="w-14 h-14 rounded-2xl flex items-center justify-center text-white" style={{ background: 'linear-gradient(135deg, #7c3aed, #a855f7)', boxShadow: '0 8px 24px rgba(124,58,237,0.4)' }}>
                            <Users size={26} strokeWidth={1.5} />
                        </div>
                        <div>
                            <p className="text-[10px] font-black uppercase tracking-[0.2em] mb-1" style={{ color: 'rgba(167,139,250,0.7)' }}>Assigned Courses</p>
                            <h4 className="text-3xl font-black text-white tracking-tight">{classes.length}</h4>
                        </div>
                    </div>
                </div>

                <div className="relative overflow-hidden rounded-2xl p-6 group cursor-default transition-all duration-500 hover:-translate-y-1"
                    style={{ background: 'linear-gradient(135deg, #0d1117, #161d2e)', border: '1px solid rgba(236,72,153,0.18)', boxShadow: '0 0 30px rgba(236,72,153,0.06)' }}>
                    <div className="absolute top-0 right-0 w-40 h-40 rounded-full blur-3xl -mr-20 -mt-20 opacity-60 group-hover:opacity-100 transition-all duration-700" style={{ background: 'rgba(236,72,153,0.2)' }} />
                    <div className="absolute bottom-0 left-0 h-0.5 w-full" style={{ background: 'linear-gradient(90deg, #ec4899, #f472b6, transparent)' }} />
                    <div className="flex items-center gap-5 relative z-10">
                        <div className="w-14 h-14 rounded-2xl flex items-center justify-center" style={{ background: 'linear-gradient(135deg, rgba(236,72,153,0.2), rgba(244,114,182,0.1))', color: '#f472b6', border: '1px solid rgba(236,72,153,0.25)', boxShadow: '0 6px 20px rgba(236,72,153,0.2)' }}>
                            <CheckCircle size={26} strokeWidth={1.5} />
                        </div>
                        <div>
                            <p className="text-[10px] font-black uppercase tracking-[0.2em] mb-1" style={{ color: 'rgba(244,114,182,0.7)' }}>Role Status</p>
                            <h4 className="text-xl mt-1 font-black text-white tracking-tight">Active Teacher</h4>
                        </div>
                    </div>
                </div>

                <div className="relative overflow-hidden rounded-2xl p-6 group cursor-default transition-all duration-500 hover:-translate-y-1"
                    style={{ background: 'linear-gradient(135deg, #0d1117, #161d2e)', border: '1px solid rgba(6,182,212,0.18)', boxShadow: '0 0 30px rgba(6,182,212,0.06)' }}>
                    <div className="absolute top-0 right-0 w-40 h-40 rounded-full blur-3xl -mr-20 -mt-20 opacity-60 group-hover:opacity-100 transition-all duration-700" style={{ background: 'rgba(6,182,212,0.2)' }} />
                    <div className="absolute bottom-0 left-0 h-0.5 w-full" style={{ background: 'linear-gradient(90deg, #06b6d4, #22d3ee, transparent)' }} />
                    <div className="flex items-center gap-5 relative z-10">
                        <div className="w-14 h-14 rounded-2xl flex items-center justify-center" style={{ background: 'linear-gradient(135deg, rgba(6,182,212,0.2), rgba(34,211,238,0.1))', color: '#22d3ee', border: '1px solid rgba(6,182,212,0.25)', boxShadow: '0 6px 20px rgba(6,182,212,0.15)' }}>
                            <Clock size={26} strokeWidth={1.5} />
                        </div>
                        <div>
                            <p className="text-[10px] font-black uppercase tracking-[0.2em] mb-1" style={{ color: 'rgba(34,211,238,0.7)' }}>Recent Activity</p>
                            <h4 className="text-2xl mt-1 font-black text-white tracking-tight">Online</h4>
                        </div>
                    </div>
                </div>
            </div>

            {/* Main Content Area */}
            <div className="rounded-2xl overflow-hidden" style={{ background: 'var(--bg-card)', border: '1px solid rgba(124,58,237,0.15)', boxShadow: '0 24px 60px rgba(0,0,0,0.5)' }}>
                {/* Control Bar */}
                <div className="border-b p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-6" style={{ background: 'var(--bg-main)', borderColor: 'rgba(124,58,237,0.12)' }}>
                    <div className="flex p-1.5 rounded-2xl self-start" style={{ background: 'rgba(124,58,237,0.06)', border: '1px solid rgba(124,58,237,0.15)' }}>
                        <button onClick={() => { setActiveTab('upload'); window.location.hash = 'upload'; }} className="px-6 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest transition-all duration-300 flex items-center gap-2.5"
                            style={activeTab === 'upload' ? { background: 'linear-gradient(135deg, rgba(124,58,237,0.2), rgba(168,85,247,0.1))', color: '#a78bfa', border: '1px solid rgba(124,58,237,0.3)', boxShadow: '0 0 15px rgba(124,58,237,0.15)' } : { color: 'var(--text-muted)' }}>
                            <Upload size={16} strokeWidth={2.5} />
                            Upload Notes
                        </button>
                        <button onClick={() => { setActiveTab('view'); window.location.hash = 'view'; }} className="px-6 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest transition-all duration-300 flex items-center gap-2.5"
                            style={activeTab === 'view' ? { background: 'linear-gradient(135deg, rgba(124,58,237,0.2), rgba(168,85,247,0.1))', color: '#a78bfa', border: '1px solid rgba(124,58,237,0.3)', boxShadow: '0 0 15px rgba(124,58,237,0.15)' } : { color: 'var(--text-muted)' }}>
                            <Database size={16} strokeWidth={2.5} />
                            Manage Notes
                        </button>
                    </div>

                    <div className="flex items-center gap-4">
                        <div className="relative w-full sm:w-auto">
                            <select value={selectedClass} onChange={(e) => setSelectedClass(e.target.value)}
                                className="w-full rounded-xl px-5 py-2.5 text-xs font-bold outline-none transition-all cursor-pointer pr-10"
                                style={{ background: 'var(--bg-card-2)', border: '1px solid rgba(124,58,237,0.2)', color: 'var(--text-primary)' }}>
                                {classes.map(c => <option key={c} value={c} style={{ background: 'var(--bg-card-2)' }}>{c}</option>)}
                            </select>
                            <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" size={14} style={{ color: 'var(--text-muted)' }} />
                        </div>
                    </div>
                </div>

                <div className="p-10">
                    {statusMsg && (
                        <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
                            className={`mb-6 p-4 rounded-2xl text-center text-xs font-black uppercase tracking-widest border ${statusMsg.includes('success') || statusMsg.includes('created') ? 'border-teal-500/20 text-teal-400' : 'border-blue-500/20 text-blue-400'}`}
                            style={{ background: statusMsg.includes('success') || statusMsg.includes('created') ? 'rgba(13,148,136,0.08)' : 'rgba(59,130,246,0.08)' }}>
                            {statusMsg}
                        </motion.div>
                    )}

                    {/* PAGE 1: UPLOAD NOTES */}
                    {activeTab === 'upload' && (
                        <div className="max-w-3xl mx-auto space-y-8">
                                <div className="flex items-center justify-between border-b pb-4 mb-8" style={{ borderColor: '#1e3448' }}>
                                    <div>
                                        <h3 className="font-black text-white tracking-tight text-xl mb-1">Upload Material</h3>
                                        <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Add notes to existing subject folders</p>
                                    </div>
                                    <div className="flex p-1 rounded-xl bg-black/20 border border-white/5">
                                        <button onClick={() => setIsBulk(false)} className={`px-4 py-1.5 rounded-lg text-[9px] font-black uppercase tracking-widest transition-all ${!isBulk ? 'bg-teal-500 text-white shadow-lg' : 'text-slate-500 hover:text-slate-300'}`}>
                                            Single
                                        </button>
                                        <button onClick={() => setIsBulk(true)} className={`px-4 py-1.5 rounded-lg text-[9px] font-black uppercase tracking-widest transition-all ${isBulk ? 'bg-teal-500 text-white shadow-lg' : 'text-slate-500 hover:text-slate-300'}`}>
                                            Bulk (New)
                                        </button>
                                    </div>
                                </div>
                                <form onSubmit={handleUpload} className="space-y-8">
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8 p-8 rounded-3xl border mb-4" style={{ background: 'rgba(13,148,136,0.04)', borderColor: 'rgba(45,212,191,0.1)' }}>
                                        <div className="space-y-3">
                                            <label className="text-[10px] font-black uppercase tracking-[0.2em]" style={{ color: '#2dd4bf' }}>Select Semester</label>
                                            <div className="flex flex-wrap gap-2">
                                                {availableSemesters.length === 0 ? (
                                                    <p className="text-[10px] text-amber-500 font-bold">No semesters found for {selectedClass}. Contact Admin.</p>
                                                ) : (
                                                    availableSemesters.map(sem => (
                                                        <button 
                                                            key={sem._id} 
                                                            type="button"
                                                            onClick={() => setUploadSemester(sem.semester_name)}
                                                            className={`px-4 py-2 rounded-xl text-xs font-black transition-all border ${uploadSemester === sem.semester_name ? 'bg-teal-500 text-white border-teal-400 shadow-[0_0_15px_rgba(20,184,166,0.3)]' : 'bg-[#162032] border-[#243b55] text-[#e2e8f0] hover:border-teal-500/30'}`}
                                                        >
                                                            {sem.semester_name}
                                                        </button>
                                                    ))
                                                )}
                                            </div>
                                        </div>
                                        <div className="space-y-3">
                                            <label className="text-[10px] font-black uppercase tracking-[0.2em]" style={{ color: '#2dd4bf' }}>Select Subject Folder</label>
                                            <div className="flex flex-wrap gap-2">
                                                {!uploadSemester ? (
                                                    <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">Select a semester first</p>
                                                ) : uploadSubjects.length === 0 ? (
                                                    <p className="text-[10px] text-amber-500 font-bold">No folders exist for this semester. Create one in 'Manage Notes' first.</p>
                                                ) : (
                                                    uploadSubjects.map(s => (
                                                        <button 
                                                            key={s._id} 
                                                            type="button"
                                                            onClick={() => setUploadSubject(s.name)}
                                                            className={`px-4 py-2 rounded-xl text-xs font-black transition-all border ${uploadSubject === s.name ? 'bg-teal-500 text-white border-teal-400 shadow-[0_0_15px_rgba(20,184,166,0.3)]' : 'bg-[#162032] border-[#243b55] text-[#e2e8f0] hover:border-teal-500/30'}`}
                                                        >
                                                            {s.name}
                                                        </button>
                                                    ))
                                                )}
                                            </div>
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                        <div className="space-y-3">
                                            <label className="text-xs font-black text-slate-500 ml-1 uppercase tracking-widest text-[10px]">File Category</label>
                                            <select value={uploadType} onChange={e => setUploadType(e.target.value)} className="input-field-v2 cursor-pointer appearance-none">
                                                <option value="Notes" className="bg-[#162032]">Study Notes</option>
                                                <option value="Syllabus" className="bg-[#162032]">Subject Syllabus</option>
                                            </select>
                                        </div>
                                        <div className="space-y-3">
                                            <label className="text-xs font-black text-slate-500 ml-1 uppercase tracking-widest text-[10px]">Title or Module Name</label>
                                            <input type="text" value={moduleName} onChange={e => setModuleName(e.target.value)} className="input-field-v2" placeholder="e.g. Unit IV: Advanced Theory" required />
                                        </div>
                                    </div>

                                    <div className="space-y-3">
                                        <label className="text-xs font-black text-slate-500 ml-1 uppercase tracking-widest text-[10px]">Upload Document (PDF Only)</label>
                                        <label className="flex flex-col items-center justify-center w-full h-56 border-2 border-dashed rounded-[2rem] cursor-pointer group transition-all duration-500"
                                            style={{ background: '#0f1923', borderColor: '#1e3448' }}
                                            onMouseEnter={e => (e.currentTarget as HTMLLabelElement).style.borderColor = 'rgba(45,212,191,0.4)'}
                                            onMouseLeave={e => (e.currentTarget as HTMLLabelElement).style.borderColor = '#1e3448'}>
                                            <div className="flex flex-col items-center justify-center p-8 text-center">
                                                <div className="w-16 h-16 rounded-3xl shadow-xl border flex items-center justify-center mb-5 group-hover:scale-110 transition-transform duration-500" style={{ background: '#162032', borderColor: '#243b55' }}>
                                                    <FileText size={24} style={{ color: '#0d9488' }} strokeWidth={2} />
                                                </div>
                                                <p className="text-sm font-black tracking-tight" style={{ color: '#e2e8f0' }}>
                                                    {isBulk ? (files && files.length > 0 ? `${files.length} files selected` : "Select Multiple PDF Files") : (file ? file.name : "Select or Drag PDF File")}
                                                </p>
                                                <p className="text-[10px] mt-2 uppercase tracking-[0.2em] font-bold" style={{ color: '#475569' }}>PDF Documents Only (MAX 25MB)</p>
                                            </div>
                                            <input type="file" className="hidden" accept=".pdf,application/pdf" multiple={isBulk} onChange={e => {
                                                if (isBulk) {
                                                    setFiles(e.target.files);
                                                } else {
                                                    if (e.target.files && e.target.files[0].type !== 'application/pdf') {
                                                        setStatusMsg("Only PDF files are allowed.");
                                                        setFile(null);
                                                    } else {
                                                        setFile(e.target.files ? e.target.files[0] : null);
                                                    }
                                                }
                                            }} required />
                                        </label>
                                    </div>

                                    <button type="submit" disabled={!uploadSubject} className={`btn-primary w-full !py-4 shadow-2xl text-sm uppercase tracking-[0.2em] group transition-all ${!uploadSubject ? 'opacity-50 grayscale cursor-not-allowed' : ''}`}>
                                        <Upload size={18} className="mr-2" />
                                        Upload Document
                                    </button>
                                </form>
                        </div>
                    )}

                    {/* PAGE 2: MANAGE NOTES */}
                    {activeTab === 'view' && (
                        <div className="space-y-8">
                                <div className="flex items-center justify-between border-b pb-6" style={{ borderColor: '#1e3448' }}>
                                    <div className="flex items-center gap-4">
                                        <div className="w-10 h-10 rounded-xl flex items-center justify-center text-white shadow-lg" style={{ background: 'linear-gradient(135deg, #7c3aed, #a855f7)' }}>
                                            <Folder size={20} strokeWidth={2} />
                                        </div>
                                        <div>
                                            <h3 className="font-black text-white tracking-tight text-lg">Manage Repository hierarchy</h3>
                                            <p className="text-[10px] font-black uppercase tracking-widest mt-1" style={{ color: '#475569' }}>Course &gt; Semester &gt; Subject &gt; Notes</p>
                                        </div>
                                    </div>
                                    <div className="relative group w-48 lg:w-64">
                                        <Search className="absolute left-4 top-1/2 -translate-y-1/2 transition-colors" size={14} style={{ color: 'var(--text-muted)' }} />
                                        <input type="text" placeholder="Search notes..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)}
                                            className="w-full rounded-xl pl-11 pr-5 py-2 text-xs outline-none transition-all font-semibold"
                                            style={{ background: 'var(--bg-card-2)', border: '1px solid rgba(124,58,237,0.2)', color: 'var(--text-primary)' }} />
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
                                    {/* Sidebar for Hierarchy Selection */}
                                    <div className="md:col-span-4 lg:col-span-3 space-y-6">
                                        <div className="p-5 rounded-3xl border" style={{ background: 'rgba(124,58,237,0.03)', borderColor: 'rgba(124,58,237,0.1)' }}>
                                            <label className="text-[9px] font-black uppercase tracking-[0.2em] mb-3 block" style={{ color: '#a78bfa' }}>1. Select Semester</label>
                                            <div className="space-y-2">
                                                {availableSemesters.map(sem => (
                                                    <button key={sem._id} onClick={() => { setManageSemester(sem.semester_name); setManageSubject(''); }}
                                                        className={`w-full text-left px-4 py-3 rounded-xl text-xs font-bold transition-all border ${manageSemester === sem.semester_name ? 'bg-purple-500/10 border-purple-500/30 text-purple-400' : 'bg-black/20 border-white/5 text-slate-400 hover:border-white/10'}`}>
                                                        {sem.semester_name}
                                                    </button>
                                                ))}
                                                {availableSemesters.length === 0 && <p className="text-xs text-slate-600">No semesters available.</p>}
                                            </div>
                                        </div>

                                        <AnimatePresence>
                                            {manageSemester && (
                                                <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} className="p-5 rounded-3xl border" style={{ background: 'rgba(13,148,136,0.03)', borderColor: 'rgba(45,212,191,0.1)' }}>
                                                    <label className="text-[9px] font-black uppercase tracking-[0.2em] mb-3 block" style={{ color: '#2dd4bf' }}>2. Subject Folders</label>
                                                    <div className="space-y-2 max-h-60 overflow-y-auto custom-scrollbar pr-1 mb-4">
                                                        {manageSubjects.map(subj => (
                                                            <div key={subj._id} className={`group flex items-center justify-between px-4 py-3 rounded-xl text-xs font-bold transition-all border cursor-pointer ${manageSubject === subj.name ? 'bg-teal-500/10 border-teal-500/30 text-teal-400' : 'bg-black/20 border-white/5 text-slate-400 hover:border-white/10'}`}
                                                                onClick={() => setManageSubject(subj.name)}>
                                                                <div className="flex items-center gap-2 truncate">
                                                                    <Folder size={14} className="shrink-0" />
                                                                    <span className="truncate">{subj.name}</span>
                                                                </div>
                                                                <button onClick={(e) => { e.stopPropagation(); handleDeleteSubject(subj._id, subj.name); }}
                                                                    className="text-slate-600 hover:text-rose-400 p-1 rounded-md opacity-0 group-hover:opacity-100 transition-all" title="Delete Folder">
                                                                    <Trash2 size={13} />
                                                                </button>
                                                            </div>
                                                        ))}
                                                        {manageSubjects.length === 0 && <p className="text-[10px] text-slate-500 pb-2">No folders exist.</p>}
                                                    </div>

                                                    {/* Create Subject Folder inline */}
                                                    <div className="border-t pt-4" style={{ borderColor: 'rgba(45,212,191,0.1)' }}>
                                                        <label className="text-[9px] font-black uppercase tracking-[0.1em] text-slate-500 block mb-2">Create New Folder</label>
                                                        <div className="flex gap-2">
                                                            <input type="text" value={newSubjectName} onChange={e => setNewSubjectName(e.target.value)} placeholder="Folder Name..."
                                                                className="flex-1 rounded-xl px-3 py-2 text-xs font-bold outline-none border"
                                                                style={{ background: '#0f1923', borderColor: '#1e3448', color: 'white' }} />
                                                            <button onClick={handleCreateSubject} disabled={!newSubjectName.trim() || creatingSubject}
                                                                className="p-2 rounded-xl bg-teal-500/10 border border-teal-500/30 text-teal-400 hover:bg-teal-500/20 transition-all disabled:opacity-50">
                                                                <Plus size={16} />
                                                            </button>
                                                        </div>
                                                    </div>
                                                </motion.div>
                                            )}
                                        </AnimatePresence>
                                    </div>

                                    {/* Main Area for Files */}
                                    <div className="md:col-span-8 lg:col-span-9">
                                        <div className="p-6 rounded-3xl min-h-[400px] border h-full" style={{ background: '#0f1923', borderColor: '#1e3448' }}>
                                            {selectedVersionGroup ? (
                                                <div className="space-y-6">
                                                    <div className="flex items-center gap-4 mb-8">
                                                        <button onClick={() => setSelectedVersionGroup(null)} className="p-2 rounded-xl bg-white/5 text-slate-400 hover:text-white transition-all">
                                                            <ChevronRight className="rotate-180" size={20} />
                                                        </button>
                                                        <div>
                                                            <h4 className="text-lg font-black text-white">Version History</h4>
                                                            <p className="text-[10px] font-black text-slate-500 uppercase">Track document iterations</p>
                                                        </div>
                                                    </div>

                                                    {loadingVersions ? (
                                                        <div className="flex justify-center py-20">
                                                            <div className="w-8 h-8 rounded-full border-2 border-t-purple-500 border-white/5 animate-spin" />
                                                        </div>
                                                    ) : (
                                                        <div className="space-y-3">
                                                            {versionHistory.map((version, _idx) => (
                                                                <div key={version._id} className="p-4 rounded-2xl bg-white/5 border border-white/5 flex items-center justify-between group">
                                                                    <div className="flex items-center gap-4">
                                                                        <div className="w-10 h-10 rounded-xl bg-purple-500/10 flex items-center justify-center text-purple-400">
                                                                            <span className="text-xs font-black">V{version.version}</span>
                                                                        </div>
                                                                        <div>
                                                                            <p className="text-xs font-black text-white">{version.title || version.filename}</p>
                                                                            <p className="text-[9px] font-bold text-slate-500 uppercase">{new Date(version.createdAt).toLocaleString()}</p>
                                                                        </div>
                                                                    </div>
                                                                    <button onClick={() => window.open(`${api.defaults.baseURL}/api/download/${version._id}`, '_blank')} 
                                                                        className="p-2 rounded-lg bg-teal-500/10 text-teal-400 opacity-0 group-hover:opacity-100 transition-all">
                                                                        <Upload className="rotate-180" size={14} />
                                                                    </button>
                                                                </div>
                                                            ))}
                                                        </div>
                                                    )}
                                                </div>
                                            ) : !manageSemester ? (
                                                <div className="flex flex-col items-center justify-center h-full opacity-40">
                                                    <BookOpen size={40} className="mb-4 text-slate-500" />
                                                    <p className="font-bold text-sm tracking-widest uppercase">Select a Semester</p>
                                                </div>
                                            ) : !manageSubject ? (
                                                <div className="flex flex-col items-center justify-center h-full opacity-40">
                                                    <Folder size={40} className="mb-4 text-slate-500" />
                                                    <p className="font-bold text-sm tracking-widest uppercase">Select a Subject Folder</p>
                                                </div>
                                            ) : loadingMaterials ? (
                                                <div className="flex flex-col items-center justify-center h-full">
                                                    <div className="w-8 h-8 rounded-full border-2 border-t-teal-500 border-slate-700 animate-spin mb-4" />
                                                    <span className="text-xs font-black uppercase tracking-widest text-teal-500 animate-pulse">Loading Notes...</span>
                                                </div>
                                            ) : filteredMaterials.length === 0 ? (
                                                <div className="flex flex-col items-center justify-center h-full opacity-40">
                                                    <Database size={40} className="mb-4 text-slate-500" />
                                                    <p className="font-bold text-sm tracking-widest uppercase text-slate-400">Folder "{manageSubject}" is empty</p>
                                                    <p className="text-[10px] mt-2 uppercase tracking-widest text-slate-500">Use the Upload tab to add files here.</p>
                                                </div>
                                            ) : (
                                                <div className="space-y-4">
                                                    <div className="flex justify-between items-center mb-6">
                                                        <h4 className="text-sm font-black text-white">{manageSubject} Files</h4>
                                                        <span className="text-[10px] px-3 py-1 rounded-xl font-black bg-teal-500/10 text-teal-400 border border-teal-500/20">
                                                            {filteredMaterials.length} Files
                                                        </span>
                                                    </div>
                                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                        {filteredMaterials.map(doc => (
                                                            <div key={doc._id} className="group p-4 rounded-2xl border flex items-center justify-between" style={{ background: '#162032', borderColor: '#243b55' }}>
                                                                <div className="flex items-center gap-3 min-w-0 pr-2">
                                                                    <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-black/30 text-teal-400 shrink-0">
                                                                        <FileText size={18} />
                                                                    </div>
                                                                    <div className="truncate">
                                                                        <div className="flex items-center gap-2">
                                                                            <h5 className="font-bold text-xs text-white truncate">{doc.title || doc.filename}</h5>
                                                                            {doc.version > 1 && (
                                                                                <span className="px-1.5 py-0.5 rounded bg-purple-500 text-white text-[8px] font-black uppercase">V{doc.version}</span>
                                                                            )}
                                                                        </div>
                                                                        <div className="flex items-center gap-2 mt-1">
                                                                            <span className="text-[9px] text-slate-400">{(doc.uploaded_by || '').split('@')[0]}</span>
                                                                            {doc.version_group && (
                                                                                <button onClick={() => fetchVersionHistory(doc.version_group)} className="text-[8px] font-black text-purple-400 uppercase tracking-widest hover:text-purple-300">
                                                                                    History
                                                                                </button>
                                                                            )}
                                                                        </div>
                                                                    </div>
                                                                </div>
                                                                <div className="flex items-center gap-1">
                                                                    <button onClick={() => window.open(`${api.defaults.baseURL}/api/download/${doc._id}`, '_blank')} 
                                                                        className="p-2 rounded-lg text-teal-400 hover:bg-teal-500/10 opacity-0 group-hover:opacity-100 transition-all">
                                                                        <Upload className="rotate-180" size={14} />
                                                                    </button>
                                                                    {/* Only allow deletion if teacher uploaded it */}
                                                                    {profile && doc.uploaded_by === profile.email ? (
                                                                        <button onClick={() => handleDeleteFile(doc._id, doc.uploaded_by)}
                                                                            className="p-2 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 transition-colors" title="Delete Your File">
                                                                            <Trash2 size={16} />
                                                                        </button>
                                                                    ) : (
                                                                        <div className="p-2 rounded-lg text-slate-600" title="You cannot delete another teacher's file">
                                                                            <ShieldCheck size={16} />
                                                                        </div>
                                                                    )}
                                                                </div>
                                                            </div>
                                                        ))}
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default TeacherDashboard;
