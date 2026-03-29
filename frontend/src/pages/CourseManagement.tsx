import { useState, useEffect } from 'react';
import api from '../api/axios';
import DashboardLayout from '../components/DashboardLayout';
import { 
    Plus, 
    Trash2, 
    BookOpen, 
    Layers, 
    ChevronRight, 
    AlertCircle, 
    CheckCircle2, 
    X,
    FolderPlus,
    GraduationCap
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface Course {
    _id: string;
    course_name: string;
}

interface Semester {
    _id: string;
    course_id: string;
    semester_name: string;
    order_number: number;
}

const CourseManagement = () => {
    const [courses, setCourses] = useState<Course[]>([]);
    const [selectedCourse, setSelectedCourse] = useState<Course | null>(null);
    const [semesters, setSemesters] = useState<Semester[]>([]);
    const [loading, setLoading] = useState(true);
    const [courseName, setCourseName] = useState('');
    const [semesterName, setSemesterName] = useState('');
    const [toast, setToast] = useState<{ message: string, type: 'success' | 'error' } | null>(null);

    useEffect(() => {
        fetchCourses();
    }, []);

    useEffect(() => {
        if (selectedCourse) {
            fetchSemesters(selectedCourse._id);
        } else {
            setSemesters([]);
        }
    }, [selectedCourse]);

    useEffect(() => {
        if (toast) {
            const timer = setTimeout(() => setToast(null), 4000);
            return () => clearTimeout(timer);
        }
    }, [toast]);

    const fetchCourses = async () => {
        setLoading(true);
        try {
            const res = await api.get('/api/management/courses');
            setCourses(res.data);
            if (res.data.length > 0 && !selectedCourse) {
                setSelectedCourse(res.data[0]);
            }
        } catch (err) {
            showToast("Failed to fetch courses", "error");
        } finally {
            setLoading(false);
        }
    };

    const fetchSemesters = async (courseId: string) => {
        try {
            const res = await api.get(`/api/management/courses/${courseId}/semesters`);
            setSemesters(res.data);
        } catch (err) {
            showToast("Failed to fetch semesters", "error");
        }
    };

    const handleAddCourse = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!courseName.trim()) return;
        try {
            const res = await api.post('/api/management/courses', { course_name: courseName });
            setCourses([...courses, res.data]);
            setCourseName('');
            showToast("Course added successfully", "success");
            if (!selectedCourse) setSelectedCourse(res.data);
        } catch (err: any) {
            const msg = err.response?.data?.detail || err.response?.data || err.message || "Failed to add course";
            showToast(msg, "error");
        }
    };

    const handleAddSemester = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!semesterName.trim() || !selectedCourse) return;
        try {
            const order_number = semesters.length + 1;
            const res = await api.post(`/api/management/courses/${selectedCourse._id}/semesters`, { 
                semester_name: semesterName,
                order_number
            });
            setSemesters([...semesters, res.data]);
            setSemesterName('');
            showToast("Semester added successfully", "success");
        } catch (err: any) {
            const msg = err.response?.data?.detail || err.response?.data || err.message || "Failed to add semester";
            showToast(msg, "error");
        }
    };

    const handleDeleteCourse = async (id: string) => {
        if (!window.confirm("Delete this course and all associated semesters?")) return;
        try {
            await api.delete(`/api/management/courses/${id}`);
            setCourses(courses.filter(c => c._id !== id));
            if (selectedCourse?._id === id) {
                setSelectedCourse(courses.find(c => c._id !== id) || null);
            }
            showToast("Course deleted", "success");
        } catch (err: any) {
            showToast(err.response?.data?.detail || "Deletion blocked", "error");
        }
    };

    const handleDeleteSemester = async (id: string) => {
        if (!window.confirm("Delete this semester?")) return;
        try {
            await api.delete(`/api/management/semesters/${id}`);
            setSemesters(semesters.filter(s => s._id !== id));
            showToast("Semester deleted", "success");
        } catch (err: any) {
            showToast(err.response?.data?.detail || "Deletion blocked", "error");
        }
    };

    const showToast = (message: string, type: 'success' | 'error') => {
        setToast({ message, type });
    };

    return (
        <DashboardLayout>
            <div className="space-y-8 pb-20">
                {/* Header */}
                <div className="flex items-center gap-6">
                    <div className="w-16 h-16 rounded-[2rem] flex items-center justify-center"
                        style={{ background: 'linear-gradient(135deg, #7c3aed, #a855f7)', boxShadow: '0 0 30px rgba(124,58,237,0.4)' }}>
                        <GraduationCap size={28} style={{ color: 'white' }} />
                    </div>
                    <div>
                        <h1 className="text-4xl font-black text-white tracking-tighter uppercase">Course Management</h1>
                        <p className="text-[10px] font-black uppercase tracking-[0.3em] mt-1" style={{ color: 'var(--text-muted)' }}>
                            System Configuration & Academic Hierarchy
                        </p>
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
                    {/* Left Side: Courses */}
                    <div className="md:col-span-4 space-y-6">
                        <div className="rounded-2xl overflow-hidden" style={{ background: 'var(--bg-card)', border: '1px solid rgba(124,58,237,0.15)' }}>
                            <div className="p-6 border-b flex items-center justify-between" style={{ background: 'var(--bg-main)', borderColor: 'rgba(124,58,237,0.12)' }}>
                                <div className="flex items-center gap-3">
                                    <BookOpen size={18} className="text-violet-400" />
                                    <h3 className="text-sm font-black text-white uppercase tracking-wider">Courses</h3>
                                </div>
                            </div>
                            
                            <div className="p-6 space-y-4">
                                <form onSubmit={handleAddCourse} className="flex gap-2">
                                    <input 
                                        type="text" 
                                        value={courseName}
                                        onChange={(e) => setCourseName(e.target.value)}
                                        placeholder="Add Course (e.g. BCA)"
                                        className="flex-1 bg-black/20 border border-white/5 rounded-xl px-4 py-2.5 text-xs text-white outline-none focus:border-violet-500/30 transition-all font-bold"
                                    />
                                    <button type="submit" className="p-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white shadow-lg transition-all">
                                        <Plus size={20} />
                                    </button>
                                </form>

                                <div className="space-y-2 max-h-[500px] overflow-y-auto custom-scrollbar pr-2">
                                    {loading ? (
                                        <p className="text-center py-10 text-xs font-bold text-slate-500 animate-pulse">Loading...</p>
                                    ) : courses.length === 0 ? (
                                        <p className="text-center py-10 text-xs font-bold text-slate-600">No courses defined</p>
                                    ) : (
                                        courses.map(course => (
                                            <div 
                                                key={course._id}
                                                onClick={() => setSelectedCourse(course)}
                                                className={`group flex items-center justify-between p-4 rounded-xl cursor-pointer transition-all border ${
                                                    selectedCourse?._id === course._id 
                                                        ? 'bg-violet-500/10 border-violet-500/30 shadow-[0_0_20px_rgba(124,58,237,0.1)]' 
                                                        : 'bg-white/5 border-transparent hover:border-white/10'
                                                }`}
                                            >
                                                <div className="flex items-center gap-3">
                                                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center font-black text-xs ${
                                                        selectedCourse?._id === course._id ? 'bg-violet-500 text-white' : 'bg-white/5 text-slate-500'
                                                    }`}>
                                                        {course.course_name.charAt(0)}
                                                    </div>
                                                    <span className={`text-sm font-black tracking-tight ${selectedCourse?._id === course._id ? 'text-white' : 'text-slate-400'}`}>
                                                        {course.course_name}
                                                    </span>
                                                </div>
                                                <div className="flex items-center gap-2">
                                                    <button 
                                                        onClick={(e) => { e.stopPropagation(); handleDeleteCourse(course._id); }}
                                                        className="p-2 opacity-0 group-hover:opacity-100 hover:text-rose-400 transition-all flex items-center justify-center"
                                                    >
                                                        <Trash2 size={14} />
                                                    </button>
                                                    <ChevronRight size={14} className={selectedCourse?._id === course._id ? 'text-violet-400' : 'text-slate-600'} />
                                                </div>
                                            </div>
                                        ))
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Right Side: Semesters */}
                    <div className="md:col-span-8 space-y-6">
                        {selectedCourse ? (
                            <div className="rounded-2xl overflow-hidden" style={{ background: 'var(--bg-card)', border: '1px solid rgba(124,58,237,0.15)' }}>
                                <div className="p-6 border-b flex items-center justify-between" style={{ background: 'var(--bg-main)', borderColor: 'rgba(124,58,237,0.12)' }}>
                                    <div className="flex items-center gap-3">
                                        <Layers size={18} className="text-teal-400" />
                                        <h3 className="text-sm font-black text-white uppercase tracking-wider">
                                            {selectedCourse.course_name} - Semesters
                                        </h3>
                                    </div>
                                    <p className="text-[10px] font-black uppercase tracking-widest text-[#a78bfa]">
                                        {semesters.length} Semesters Configured
                                    </p>
                                </div>

                                <div className="p-8 space-y-8">
                                    <form onSubmit={handleAddSemester} className="flex gap-4">
                                        <div className="relative flex-1 group">
                                            <FolderPlus className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-600 group-focus-within:text-teal-400 transition-colors" size={18} />
                                            <input 
                                                type="text" 
                                                value={semesterName}
                                                onChange={(e) => setSemesterName(e.target.value)}
                                                placeholder="Add Semester (e.g. Sem 1)"
                                                className="w-full bg-black/20 border border-white/5 rounded-2xl pl-12 pr-6 py-4 text-sm text-white outline-none focus:border-teal-500/30 transition-all font-bold"
                                            />
                                        </div>
                                        <button type="submit" className="px-8 rounded-2xl bg-teal-600 hover:bg-teal-500 text-white font-black text-xs uppercase tracking-widest shadow-[0_10px_20px_rgba(13,148,136,0.2)] transition-all flex items-center gap-2">
                                            <Plus size={18} />
                                            Add Semester
                                        </button>
                                    </form>

                                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                                        {semesters.map(sem => (
                                            <motion.div 
                                                key={sem._id}
                                                layout
                                                initial={{ opacity: 0, scale: 0.9 }}
                                                animate={{ opacity: 1, scale: 1 }}
                                                className="group p-5 rounded-2xl bg-white/5 border border-white/5 hover:border-teal-500/20 transition-all relative overflow-hidden"
                                            >
                                                <div className="absolute top-0 right-0 w-16 h-16 bg-teal-500/5 rounded-full blur-xl -mr-8 -mt-8" />
                                                <div className="flex flex-col gap-3">
                                                    <div className="flex items-baseline justify-between mb-2">
                                                        <span className="text-[9px] font-black uppercase tracking-widest text-slate-500">Hierarchy</span>
                                                        <span className="text-[10px] font-bold text-teal-400">#{sem.order_number}</span>
                                                    </div>
                                                    <h4 className="text-base font-black text-white tracking-tight uppercase">{sem.semester_name}</h4>
                                                    <div className="flex items-center justify-between pt-4 border-t border-white/5 mt-2">
                                                        <span className="text-[9px] font-black text-slate-600 uppercase tracking-widest">Linked Notes: AI Ready</span>
                                                        <button 
                                                            onClick={() => handleDeleteSemester(sem._id)}
                                                            className="p-2 rounded-lg hover:bg-rose-500/10 hover:text-rose-400 text-slate-600 transition-all"
                                                        >
                                                            <Trash2 size={14} />
                                                        </button>
                                                    </div>
                                                </div>
                                            </motion.div>
                                        ))}
                                        {semesters.length === 0 && (
                                            <div className="col-span-full py-20 text-center rounded-2xl border-2 border-dashed border-white/5">
                                                <Layers size={40} className="mx-auto mb-4 text-slate-700" strokeWidth={1} />
                                                <p className="text-xs font-bold text-slate-600 uppercase tracking-widest leading-loose">
                                                    No semesters defined for this course.<br />Add a semester to get started.
                                                </p>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                        ) : (
                            <div className="h-full flex flex-col items-center justify-center py-40 rounded-2xl border-2 border-dashed border-white/5 text-center opacity-40">
                                <BookOpen size={60} className="mb-6 text-slate-700" strokeWidth={1} />
                                <h3 className="text-xl font-black text-white uppercase tracking-widest mb-2">Select a Course</h3>
                                <p className="text-sm font-bold text-slate-600 uppercase tracking-widest max-w-xs leading-loose">
                                    Click on a course from the left menu to manage its academic semesters.
                                </p>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Toast Notification */}
            <AnimatePresence>
                {toast && (
                    <motion.div 
                        initial={{ opacity: 0, y: 50 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 50 }}
                        className="fixed bottom-10 right-10 z-[100] flex items-center gap-4 px-6 py-4 rounded-2xl backdrop-blur-xl border shadow-2xl"
                        style={{ 
                            background: 'var(--bg-card)', 
                            borderColor: toast.type === 'success' ? 'rgba(16,185,129,0.3)' : 'rgba(239,68,68,0.3)' 
                        }}
                    >
                        {toast.type === 'success' ? <CheckCircle2 className="text-emerald-400" /> : <AlertCircle className="text-rose-400" />}
                        <span className="text-sm font-bold text-white tracking-tight">{toast.message}</span>
                        <button onClick={() => setToast(null)} className="ml-4 text-slate-500 hover:text-white transition-colors">
                            <X size={16} />
                        </button>
                    </motion.div>
                )}
            </AnimatePresence>
        </DashboardLayout>
    );
};

export default CourseManagement;
