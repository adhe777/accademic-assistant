import React, { useState, useEffect } from 'react';
import { useNotification } from '../context/NotificationContext';

import api from '../api/axios';
import {
    Upload, Database, Users, Trash2, Plus, FileText, BookOpen,
    UserCheck, UserX, Bell,
    GraduationCap, Loader2, CheckCircle2, XCircle
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useLocation, useNavigate } from 'react-router-dom';

const HODDashboard = () => {
    const location = useLocation();
    const navigate = useNavigate();
    const [activeTab, setActiveTab] = useState<'upload' | 'view' | 'teachers'>('upload');

    // Profile & course state
    const [profile, setProfile] = useState<any>(null);
    const [deptInfo, setDeptInfo] = useState<any>(null);
    const [allAvailableCourses, setAllAvailableCourses] = useState<any[]>([]);
    const [availableSemesters, setAvailableSemesters] = useState<any[]>([]);


    // Upload state
    const [uploadSemester, setUploadSemester] = useState('');
    const [uploadSubjects, setUploadSubjects] = useState<any[]>([]);
    const [uploadSubject, setUploadSubject] = useState('');
    const [moduleName, setModuleName] = useState('');
    const [uploadType, setUploadType] = useState('Notes');
    const [isBulk, setIsBulk] = useState(false);
    const [file, setFile] = useState<File | null>(null);
    const [files, setFiles] = useState<FileList | null>(null);
    const [isUploading, setIsUploading] = useState(false);

    // Manage state
    const [manageSemester, setManageSemester] = useState('');
    const [manageSubjects, setManageSubjects] = useState<any[]>([]);
    const [manageSubject, setManageSubject] = useState('');
    const [materials, setMaterials] = useState<any[]>([]);
    const [newSubjectName, setNewSubjectName] = useState('');
    const [creatingSubject, setCreatingSubject] = useState(false);
    const [loadingMaterials, setLoadingMaterials] = useState(false);

    // Teachers state
    const [teachers, setTeachers] = useState<any[]>([]);
    const [loadingTeachers, setLoadingTeachers] = useState(false);
    const { showNotification } = useNotification();


    useEffect(() => {
        fetchProfile();
        fetchCourses();
    }, []);

    useEffect(() => {
        if (location.hash === '#view') setActiveTab('view');
        else if (location.hash === '#teachers') setActiveTab('teachers');
        else if (location.hash === '#upload') setActiveTab('upload');
    }, [location.hash]);

    useEffect(() => {
        if (activeTab === 'teachers') fetchTeachers();
    }, [activeTab]);

    useEffect(() => {
        if (uploadSemester && allAvailableCourses.length > 0 && profile) {
            fetchSubjectsForUpload();
        }
    }, [uploadSemester]);

    useEffect(() => {
        if (manageSemester && allAvailableCourses.length > 0 && profile) {
            fetchSubjectsForManage();
        }
    }, [manageSemester]);

    useEffect(() => {
        if (manageSubject && manageSemester && profile) {
            fetchMaterials();
        }
    }, [manageSubject, manageSemester]);

    const fetchProfile = async () => {
        try {
            const res = await api.get('/auth/me');
            setProfile(res.data);
        } catch { /* silent */ }
    };

    const fetchCourses = async () => {
        try {
            const res = await api.get('/api/management/courses');
            setAllAvailableCourses(res.data);

            // Fetch dept info
            try {
                const deptRes = await api.get('/api/hod/department');
                setDeptInfo(deptRes.data);

                // Auto-load semesters for HOD's dept
                const course = res.data.find((c: any) => c.course_name === deptRes.data.department);
                if (course) {
                    const semRes = await api.get(`/api/management/courses/${course._id}/semesters`);
                    setAvailableSemesters(semRes.data);
                }
            } catch { /* no dept info */ }
        } catch { /* silent */ }
    };

    const fetchSubjectsForUpload = async () => {
        if (!profile || !uploadSemester) return;
        const dept = profile.department || (profile.courses && profile.courses[0]);
        const course = allAvailableCourses.find(c => c.course_name === dept);
        const semester = availableSemesters.find(s => s.semester_name === uploadSemester);
        if (!course || !semester) return;
        try {
            const res = await api.get('/api/subjects', { params: { course_id: course._id, semester_id: semester._id } });
            setUploadSubjects(res.data);
        } catch { setUploadSubjects([]); }
    };

    const fetchSubjectsForManage = async () => {
        if (!profile || !manageSemester) return;
        const dept = profile.department || (profile.courses && profile.courses[0]);
        const course = allAvailableCourses.find(c => c.course_name === dept);
        const semester = availableSemesters.find(s => s.semester_name === manageSemester);
        if (!course || !semester) return;
        try {
            const res = await api.get('/api/subjects', { params: { course_id: course._id, semester_id: semester._id } });
            setManageSubjects(res.data);
        } catch { setManageSubjects([]); }
    };

    const fetchMaterials = async () => {
        if (!profile || !manageSemester || !manageSubject) return;
        const dept = profile.department || (profile.courses && profile.courses[0]);
        setLoadingMaterials(true);
        try {
            const res = await api.get('/api/documents', {
                params: { course: dept, semester: manageSemester }
            });
            setMaterials(res.data.filter((d: any) => d.subject === manageSubject));
        } catch { setMaterials([]); }
        finally { setLoadingMaterials(false); }
    };

    const handleUpload = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!isBulk && !file) { showNotification("Please select a file to upload", "warning"); return; }
        if (isBulk && (!files || files.length === 0)) { showNotification("Please select files for bulk upload", "warning"); return; }
        if (!uploadSemester || !uploadSubject || !profile) return;
        
        setIsUploading(true);
        const dept = profile.department || (profile.courses && profile.courses[0]);
        const fd = new FormData();
        
        if (isBulk && files) {
            for (let i = 0; i < files.length; i++) {
                fd.append('files', files[i]);
            }
        } else if (file) {
            fd.append('file', file);
        }

        fd.append('department', dept);
        fd.append('semester', uploadSemester);
        fd.append('subject', uploadSubject);
        fd.append('context_type', uploadType);
        
        try {
            const endpoint = isBulk ? '/api/bulk-upload' : '/api/upload';
            if (!isBulk) fd.append('title', moduleName || file!.name);
            
            await api.post(endpoint, fd, { headers: { 'Content-Type': 'multipart/form-data' } });
            showNotification(isBulk ? `Bulk upload of ${files?.length} files successful!` : "Uploaded successfully!", "success");
            setFile(null); setFiles(null); setModuleName(''); setUploadSubject(''); setUploadSemester('');
        } catch (err: any) {
            showNotification(err.response?.data?.detail || 'Upload failed', 'error');
        } finally {
            setIsUploading(false);
        }
    };

    const handleDeleteSubject = async (subjectId: string, subjectName: string) => {
        if (!window.confirm(`Delete folder "${subjectName}" and all its contents? This action cannot be undone.`)) return;
        try {
            await api.delete(`/api/subjects/${subjectId}`);
            setManageSubjects(prev => prev.filter(s => s._id !== subjectId));
            if (manageSubject === subjectName) {
                setManageSubject('');
                setMaterials([]);
            }
            showNotification(`Folder "${subjectName}" deleted.`, 'success');
        } catch (err: any) {
            showNotification(err.response?.data?.detail || 'Delete failed', 'error');
        }
    };

    const handleCreateSubject = async () => {
        if (!newSubjectName.trim() || !profile || !manageSemester) return;
        const dept = profile.department || (profile.courses && profile.courses[0]);
        const course = allAvailableCourses.find(c => c.course_name === dept);
        const semester = availableSemesters.find(s => s.semester_name === manageSemester);
        if (!course || !semester) return;
        setCreatingSubject(true);
        try {
            await api.post('/api/subjects', { name: newSubjectName.trim(), course_id: course._id, semester_id: semester._id });
            setNewSubjectName('');
            fetchSubjectsForManage();
            showNotification('Folder created!', 'success');
        } catch (err: any) {
            showNotification(err.response?.data?.detail || 'Failed to create folder', 'error');
        } finally { setCreatingSubject(false); }
    };

    const handleDeleteFile = async (id: string) => {
        if (!window.confirm('Delete this file?')) return;
        try {
            await api.delete(`/api/materials/${id}`);
            setMaterials(prev => prev.filter(m => m._id !== id));
            showNotification('File deleted', 'success');
        } catch (err: any) {
            showNotification(err.response?.data?.detail || 'Delete failed', 'error');
        }
    };

    const fetchTeachers = async () => {
        setLoadingTeachers(true);
        try {
            const res = await api.get('/api/hod/teachers');
            setTeachers(res.data);
        } catch (err: any) {
            showNotification(err.response?.data?.detail || 'Failed to load teachers', 'error');
        } finally { setLoadingTeachers(false); }
    };

    const handleToggleTeacher = async (teacher: any) => {
        const endpoint = teacher.is_active
            ? `/api/hod/teachers/${teacher._id}/deactivate`
            : `/api/hod/teachers/${teacher._id}/activate`;
        try {
            await api.put(endpoint);
            showNotification(teacher.is_active ? 'Teacher deactivated' : 'Teacher activated', 'success');
            fetchTeachers();
        } catch (err: any) {
            showNotification(err.response?.data?.detail || 'Action failed', 'error');
        }
    };

    const dept = profile?.department || (profile?.courses && profile.courses[0]) || 'N/A';

    return (
        <div className="space-y-8 pb-20">
            {/* Header */}
            <div className="flex items-center gap-6">
                <div className="w-16 h-16 rounded-[2rem] flex items-center justify-center shrink-0"
                    style={{ background: 'linear-gradient(135deg, #7c3aed, #a855f7)', boxShadow: '0 0 30px rgba(124,58,237,0.4)' }}>
                    <GraduationCap size={28} style={{ color: 'white' }} />
                </div>
                <div>
                    <h1 className="text-4xl font-black text-white tracking-tighter uppercase">HOD Dashboard</h1>
                    <p className="text-[10px] font-black uppercase tracking-[0.3em] mt-1" style={{ color: '#a78bfa' }}>
                        Head of Department · {dept}
                    </p>
                </div>
                {/* Stats strip */}
                {deptInfo && (
                    <div className="ml-auto flex gap-6">
                        <div className="text-center">
                            <p className="text-2xl font-black text-white">{deptInfo.teacher_count}</p>
                            <p className="text-[9px] font-black uppercase tracking-widest text-slate-500">Teachers</p>
                        </div>
                        <div className="text-center">
                            <p className="text-2xl font-black text-white">{deptInfo.student_count}</p>
                            <p className="text-[9px] font-black uppercase tracking-widest text-slate-500">Students</p>
                        </div>
                    </div>
                )}
            </div>

            {/* Main card */}
            <div className="rounded-2xl overflow-hidden" style={{ background: 'var(--bg-card)', border: '1px solid rgba(124,58,237,0.15)', boxShadow: '0 24px 60px rgba(0,0,0,0.5)' }}>
                {/* Tab bar */}
                <div className="border-b p-6 flex items-center gap-3" style={{ background: 'var(--bg-main)', borderColor: 'rgba(124,58,237,0.12)' }}>
                    {[
                        { id: 'upload', label: 'Upload Material', icon: Upload, hash: 'upload' },
                        { id: 'view', label: 'File Repository', icon: Database, hash: 'view' },
                        { id: 'teachers', label: 'Dept. Teachers', icon: Users, hash: 'teachers' },
                    ].map(tab => (
                        <button key={tab.id}
                            onClick={() => { setActiveTab(tab.id as any); window.location.hash = tab.hash; }}
                            className="px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest transition-all flex items-center gap-2"
                            style={activeTab === tab.id
                                ? { background: 'linear-gradient(135deg,rgba(124,58,237,0.2),rgba(168,85,247,0.1))', color: '#a78bfa', border: '1px solid rgba(124,58,237,0.3)' }
                                : { color: 'var(--text-muted)' }}>
                            <tab.icon size={14} />
                            {tab.label}
                        </button>
                    ))}
                    <button onClick={() => navigate('/notifications')}
                        className="ml-auto px-4 py-2 rounded-xl text-xs font-black uppercase tracking-widest flex items-center gap-2 transition-all hover:text-violet-400"
                        style={{ color: 'var(--text-muted)', border: '1px solid rgba(124,58,237,0.12)' }}>
                        <Bell size={14} /> Notifications
                    </button>
                </div>

                <div className="p-8">
                    {/* ── UPLOAD TAB ─────────────────────────────────────────── */}
                    {activeTab === 'upload' && (
                        <div className="max-w-3xl mx-auto space-y-8">
                            <div className="flex items-center justify-between border-b pb-4 mb-8" style={{ borderColor: '#1e3448' }}>
                                <div>
                                    <h3 className="font-black text-white tracking-tight text-xl mb-1">Upload Material</h3>
                                    <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Upload notes to {dept} subject folders</p>
                                </div>
                                <div className="flex p-1 rounded-xl bg-black/20 border border-white/5">
                                    <button type="button" onClick={() => setIsBulk(false)} className={`px-4 py-1.5 rounded-lg text-[9px] font-black uppercase tracking-widest transition-all ${!isBulk ? 'bg-teal-500 text-white shadow-lg' : 'text-slate-500 hover:text-slate-300'}`}>
                                        Single
                                    </button>
                                    <button type="button" onClick={() => setIsBulk(true)} className={`px-4 py-1.5 rounded-lg text-[9px] font-black uppercase tracking-widest transition-all ${isBulk ? 'bg-teal-500 text-white shadow-lg' : 'text-slate-500 hover:text-slate-300'}`}>
                                        Bulk
                                    </button>
                                </div>
                            </div>
                            <form onSubmit={handleUpload} className="space-y-8">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-8 p-8 rounded-3xl border" style={{ background: 'rgba(13,148,136,0.04)', borderColor: 'rgba(45,212,191,0.1)' }}>
                                    <div className="space-y-3">
                                        <label className="text-[10px] font-black uppercase tracking-[0.2em]" style={{ color: '#2dd4bf' }}>Select Semester</label>
                                        <div className="flex flex-wrap gap-2">
                                            {availableSemesters.length === 0
                                                ? <p className="text-[10px] text-amber-500 font-bold">No semesters configured. Visit Course Management.</p>
                                                : availableSemesters.map(sem => (
                                                    <button key={sem._id} type="button" onClick={() => { setUploadSemester(sem.semester_name); setUploadSubject(''); }}
                                                        className={`px-4 py-2 rounded-xl text-xs font-black transition-all border ${uploadSemester === sem.semester_name ? 'bg-teal-500 text-white border-teal-400' : 'bg-[#162032] border-[#243b55] text-[#e2e8f0] hover:border-teal-500/30'}`}>
                                                        {sem.semester_name}
                                                    </button>
                                                ))}
                                        </div>
                                    </div>
                                    <div className="space-y-3">
                                        <label className="text-[10px] font-black uppercase tracking-[0.2em]" style={{ color: '#2dd4bf' }}>Select Subject Folder</label>
                                        <div className="flex flex-wrap gap-2">
                                            {!uploadSemester
                                                ? <p className="text-[10px] text-slate-500 font-bold">Select a semester first</p>
                                                : uploadSubjects.length === 0
                                                    ? <p className="text-[10px] text-amber-500 font-bold">No folders yet. Create one in File Repository.</p>
                                                    : uploadSubjects.map(s => (
                                                        <button key={s._id} type="button" onClick={() => setUploadSubject(s.name)}
                                                            className={`px-4 py-2 rounded-xl text-xs font-black transition-all border ${uploadSubject === s.name ? 'bg-teal-500 text-white border-teal-400' : 'bg-[#162032] border-[#243b55] text-[#e2e8f0] hover:border-teal-500/30'}`}>
                                                            {s.name}
                                                        </button>
                                                    ))}
                                        </div>
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                    <div className="space-y-3">
                                        <label className="text-xs font-black text-slate-500 uppercase tracking-widest text-[10px]">File Category</label>
                                        <select value={uploadType} onChange={e => setUploadType(e.target.value)} className="input-field-v2">
                                            <option value="Notes">Study Notes</option>
                                            <option value="Syllabus">Subject Syllabus</option>
                                        </select>
                                    </div>
                                    <div className="space-y-3">
                                        <label className="text-xs font-black text-slate-500 uppercase tracking-widest text-[10px]">Title or Module Name</label>
                                        <input type="text" value={moduleName} onChange={e => setModuleName(e.target.value)} className="input-field-v2" placeholder="e.g. Unit IV: Networks" required />
                                    </div>
                                </div>

                                <div className="p-8 rounded-3xl border-2 border-dashed text-center" style={{ borderColor: '#1e3448' }}>
                                    <input 
                                        type="file" 
                                        id="file-upload-hod" 
                                        accept=".pdf" 
                                        multiple={isBulk}
                                        className="hidden" 
                                        onChange={e => {
                                            if (isBulk) setFiles(e.target.files);
                                            else setFile(e.target.files?.[0] || null);
                                        }} 
                                    />
                                    <label htmlFor="file-upload-hod" className="cursor-pointer block">
                                        <Upload size={32} className="mx-auto mb-4 text-violet-500 opacity-60" />
                                        <p className="font-black text-white text-sm mb-1">
                                            {isBulk ? (files && files.length > 0 ? `${files.length} files selected` : "Select Multiple PDF Files") : (file ? file.name : "Select or Drag PDF File")}
                                        </p>
                                        <p className="text-[9px] uppercase tracking-widest text-slate-500">PDF only · Click to browse</p>
                                    </label>
                                </div>

                                <button 
                                    type="submit" 
                                    disabled={isUploading || (!isBulk && !file) || (isBulk && (!files || files.length === 0)) || !uploadSemester || !uploadSubject}
                                    className="w-full py-4 rounded-2xl font-black text-xs uppercase tracking-widest text-white transition-all disabled:opacity-40"
                                    style={{ background: 'linear-gradient(135deg, #7c3aed, #a855f7)', boxShadow: '0 10px 30px rgba(124,58,237,0.3)' }}
                                >
                                    {isUploading ? (
                                        <div className="flex items-center justify-center gap-3">
                                            <Loader2 className="animate-spin" size={16} />
                                            <span>Processing {isBulk ? files?.length : 1} Files...</span>
                                        </div>
                                    ) : (
                                        <span>{isBulk ? `Bulk Upload ${files?.length || 0} Files` : 'Upload Document'}</span>
                                    )}
                                </button>
                            </form>
                        </div>
                    )}

                    {/* ── FILE REPOSITORY TAB ─────────────────────────────────── */}
                    {activeTab === 'view' && (
                        <div className="space-y-6">
                            <div className="border-b pb-4 mb-6" style={{ borderColor: '#1e3448' }}>
                                <h3 className="font-black text-white text-xl">{dept} — File Repository</h3>
                                <p className="text-[10px] text-slate-500 uppercase tracking-widest mt-1">Manage uploaded notes and subject folders</p>
                            </div>
                            <div className="grid md:grid-cols-3 lg:grid-cols-4 gap-8">
                                {/* Sidebar: semester & subject selector + create folder */}
                                <div className="space-y-4">
                                    <p className="text-[9px] font-black uppercase tracking-widest text-slate-500">Semester</p>
                                    {availableSemesters.map(sem => (
                                        <button key={sem._id} onClick={() => { setManageSemester(sem.semester_name); setManageSubject(''); setMaterials([]); }}
                                            className={`w-full text-left px-4 py-2.5 rounded-xl text-xs font-black transition-all border ${manageSemester === sem.semester_name ? 'bg-violet-500/10 border-violet-500/30 text-violet-300' : 'border-transparent text-slate-400 hover:border-white/10'}`}>
                                            {sem.semester_name}
                                        </button>
                                    ))}
                                    {manageSemester && (
                                        <div className="mt-4 space-y-2">
                                            <p className="text-[9px] font-black uppercase tracking-widest text-slate-500">Folders</p>
                                            {manageSubjects.map(s => (
                                                <div key={s._id} className={`group flex items-center justify-between px-4 py-2.5 rounded-xl text-xs font-black transition-all border cursor-pointer ${manageSubject === s.name ? 'bg-teal-500/10 border-teal-500/30 text-teal-300' : 'border-transparent text-slate-400 hover:border-white/10'}`}
                                                    onClick={() => setManageSubject(s.name)}>
                                                    <span className="truncate">{s.name}</span>
                                                    <button onClick={(e) => { e.stopPropagation(); handleDeleteSubject(s._id, s.name); }}
                                                        className="text-slate-600 hover:text-rose-400 p-1 rounded-md opacity-0 group-hover:opacity-100 transition-all" title="Delete Folder">
                                                        <Trash2 size={13} />
                                                    </button>
                                                </div>
                                            ))}
                                            <div className="flex gap-2 pt-2">
                                                <input value={newSubjectName} onChange={e => setNewSubjectName(e.target.value)}
                                                    className="flex-1 rounded-xl px-3 py-2 text-xs font-bold outline-none border"
                                                    style={{ background: '#0f1923', borderColor: '#1e3448', color: 'white' }} placeholder="New folder..." />
                                                <button onClick={handleCreateSubject} disabled={!newSubjectName.trim() || creatingSubject}
                                                    className="p-2 rounded-xl bg-teal-500/10 border border-teal-500/30 text-teal-400 hover:bg-teal-500/20 transition-all disabled:opacity-50">
                                                    <Plus size={16} />
                                                </button>
                                            </div>
                                        </div>
                                    )}
                                </div>
                                {/* Files area */}
                                <div className="md:col-span-2 lg:col-span-3 rounded-2xl p-6 min-h-[300px] border" style={{ background: '#0f1923', borderColor: '#1e3448' }}>
                                    {!manageSemester ? (
                                        <div className="flex flex-col items-center justify-center h-full opacity-40 py-20">
                                            <BookOpen size={40} className="mb-4 text-slate-500" />
                                            <p className="text-sm font-black text-white uppercase tracking-widest">Select a Semester</p>
                                        </div>
                                    ) : !manageSubject ? (
                                        <div className="flex flex-col items-center justify-center h-full opacity-40 py-20">
                                            <Database size={40} className="mb-4 text-slate-500" />
                                            <p className="text-sm font-black text-white uppercase tracking-widest">Select a Folder</p>
                                        </div>
                                    ) : loadingMaterials ? (
                                        <div className="flex items-center justify-center h-full py-20">
                                            <Loader2 size={28} className="animate-spin text-violet-400" />
                                        </div>
                                    ) : materials.length === 0 ? (
                                        <div className="flex flex-col items-center justify-center opacity-40 py-20">
                                            <FileText size={40} className="mb-4 text-slate-500" />
                                            <p className="text-sm font-black text-white uppercase tracking-widest">Folder is Empty</p>
                                        </div>
                                    ) : (
                                        <div className="space-y-3">
                                            {materials.map(doc => (
                                                <div key={doc._id} className="flex items-center justify-between p-4 rounded-xl border" style={{ background: '#162032', borderColor: '#243b55' }}>
                                                    <div className="flex items-center gap-3">
                                                        <FileText size={18} className="text-teal-400" />
                                                        <div>
                                                            <p className="text-xs font-bold text-white">{doc.title || doc.filename}</p>
                                                            <p className="text-[10px] text-slate-500">{doc.uploaded_by?.split('@')[0]}</p>
                                                        </div>
                                                    </div>
                                                    <button onClick={() => handleDeleteFile(doc._id)} className="p-2 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 transition-colors">
                                                        <Trash2 size={16} />
                                                    </button>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    )}

                    {/* ── DEPARTMENT TEACHERS TAB ─────────────────────────────── */}
                    {activeTab === 'teachers' && (
                        <div className="space-y-6">
                            <div className="border-b pb-4 mb-6" style={{ borderColor: '#1e3448' }}>
                                <h3 className="font-black text-white text-xl">{dept} — Department Teachers</h3>
                                <p className="text-[10px] text-slate-500 uppercase tracking-widest mt-1">Manage teacher accounts in your department</p>
                            </div>
                            {loadingTeachers ? (
                                <div className="flex items-center justify-center py-20">
                                    <Loader2 size={32} className="animate-spin text-violet-400" />
                                </div>
                            ) : teachers.length === 0 ? (
                                <div className="text-center py-20 opacity-40">
                                    <Users size={48} className="mx-auto mb-4 text-slate-600" />
                                    <p className="text-sm font-black text-white uppercase tracking-widest">No teachers in department</p>
                                </div>
                            ) : (
                                <div className="space-y-3">
                                    {teachers.map(teacher => (
                                        <motion.div key={teacher._id} layout
                                            className="flex items-center justify-between p-5 rounded-2xl border"
                                            style={{ background: 'var(--bg-main)', borderColor: teacher.is_active ? 'rgba(45,212,191,0.15)' : 'rgba(239,68,68,0.12)' }}>
                                            <div className="flex items-center gap-4">
                                                <div className="w-10 h-10 rounded-xl flex items-center justify-center font-black text-sm"
                                                    style={{ background: teacher.is_active ? 'rgba(45,212,191,0.1)' : 'rgba(239,68,68,0.1)', color: teacher.is_active ? '#2dd4bf' : '#f87171' }}>
                                                    {(teacher.full_name || teacher.email).charAt(0).toUpperCase()}
                                                </div>
                                                <div>
                                                    <p className="font-black text-white text-sm">{teacher.full_name || teacher.username}</p>
                                                    <p className="text-[10px] text-slate-400">{teacher.email}</p>
                                                    <div className="flex items-center gap-2 mt-1">
                                                        <span className="text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full"
                                                            style={{ background: teacher.role === 'HOD' ? 'rgba(124,58,237,0.15)' : 'rgba(45,212,191,0.1)', color: teacher.role === 'HOD' ? '#a78bfa' : '#2dd4bf' }}>
                                                            {teacher.role}
                                                        </span>
                                                        <span className={`text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full ${teacher.is_active ? 'bg-emerald-500/10 text-emerald-400' : 'bg-rose-500/10 text-rose-400'}`}>
                                                            {teacher.is_active ? 'Active' : 'Inactive'}
                                                        </span>
                                                    </div>
                                                </div>
                                            </div>
                                            {/* Don't show toggle for self */}
                                            {teacher.email !== profile?.email && teacher.role !== 'HOD' && (
                                                <button onClick={() => handleToggleTeacher(teacher)}
                                                    className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-widest transition-all flex items-center gap-2 ${teacher.is_active ? 'bg-rose-500/10 border border-rose-500/30 text-rose-400 hover:bg-rose-500/20' : 'bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/20'}`}>
                                                    {teacher.is_active ? <><UserX size={14} /> Deactivate</> : <><UserCheck size={14} /> Activate</>}
                                                </button>
                                            )}
                                        </motion.div>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </div>

            {/* Global Notification System Integrated */}
        </div>
    );
};

export default HODDashboard;
