import React, { useState, useEffect } from 'react';
import api from '../api/axios';
import { useNavigate, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
    User,
    Mail,
    Lock,
    UserPlus,
    GraduationCap,
    Briefcase,
    IdCard,
    Upload,
    Building,
    ChevronDown,
    Eye,
    EyeOff
} from 'lucide-react';

const Register = () => {
    const [role, setRole] = useState<'Student' | 'Teacher'>('Student');
    const [formData, setFormData] = useState({
        username: '',
        name: '',
        email: '',
        password: '',
        department: '',
        roll_number: '',
        year_class: '',
        semester: '',
        employee_id: '',
        courses: [] as string[],
    });
    const [file, setFile] = useState<File | null>(null);
    const [error, setError] = useState('');
    const [courses, setCourses] = useState<any[]>([]);
    const [loading, setLoading] = useState(false);
    const [showSuccess, setShowSuccess] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const navigate = useNavigate();

    const [availableSemesters, setAvailableSemesters] = useState<any[]>([]);

    useEffect(() => {
        const fetchCourses = async () => {
            try {
                const res = await api.get('/api/management/courses');
                setCourses(res.data);
            } catch (err) {
                console.error("Failed to fetch courses", err);
            }
        };
        fetchCourses();
    }, []);

    // Robust Sync Effect: Watches both department selection and courses data availability
    useEffect(() => {
        if (!formData.department) {
            setAvailableSemesters([]);
            return;
        }
        
        const deptTrimmed = (formData.department || "").trim().toLowerCase();
        const selectedCourse = courses.find((c: any) => 
            (c.course_name || "").trim().toLowerCase() === deptTrimmed
        );
        
        if (selectedCourse && selectedCourse.semesters) {
            setAvailableSemesters(selectedCourse.semesters);
        } else {
            console.log("No semesters found for:", deptTrimmed, "in:", courses.map(c => c.course_name));
            setAvailableSemesters([]);
        }
    }, [formData.department, courses]);

    const SuccessModal = () => (
        <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-black/60 backdrop-blur-sm"
        >
            <motion.div
                initial={{ scale: 0.9, opacity: 0, y: 20 }}
                animate={{ scale: 1, opacity: 1, y: 0 }}
                className="bg-[var(--bg-card)] rounded-3xl shadow-2xl p-8 max-w-md w-full text-center relative overflow-hidden border border-[var(--border-soft)]"
                style={{ boxShadow: '0 0 60px rgba(13,148,136,0.2), 0 30px 60px rgba(0,0,0,0.5)' }}
            >
                <div className="absolute top-0 left-0 w-full h-[3px] bg-gradient-to-r from-teal-600 via-teal-400 to-emerald-500" />
                <div className="w-20 h-20 bg-teal-500/10 border border-teal-500/20 rounded-full flex items-center justify-center mx-auto mb-6 text-teal-400">
                    <UserPlus size={40} />
                </div>
                <h3 className="text-2xl font-black text-white mb-3 tracking-tight">Request Sent!</h3>
                <p className="text-[var(--text-secondary)] mb-6 text-sm leading-relaxed">
                    Your account request is being processed. An administrator will review your details soon.
                </p>
                <button
                    onClick={() => navigate('/login')}
                    className="w-full btn-primary !py-4"
                >
                    <span>Proceed to Login</span>
                </button>
            </motion.div>
        </motion.div>
    );

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));

        if (name === 'department') {
            // Reset semester when department truly changes
            setFormData(prev => ({ ...prev, semester: '' }));
        }
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files) {
            setFile(e.target.files[0]);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        if (!file) {
            setError('Please upload your ID card for verification.');
            return;
        }

        setLoading(true);
        const data = new FormData();
        data.append('role', role);
        data.append('username', formData.username);
        data.append('full_name', formData.name);
        data.append('email', formData.email);
        data.append('password', formData.password);
        data.append('department', formData.department);
        
        if (role === 'Student') {
            data.append('semester', formData.semester);
            data.append('roll_number', formData.roll_number);
            data.append('year_class', formData.year_class);
        } else {
            // Send courses as array
            formData.courses.forEach(c => data.append('courses', c));
            data.append('employee_id', formData.employee_id);
        }
        
        data.append('file', file);

        try {
            await api.post('/auth/register', data);
            setShowSuccess(true);
        } catch (err: any) {
            console.error('Registration Error:', err);
            const serverMsg = err.response?.data?.detail || err.response?.data?.message || err.message;
            setError(serverMsg || 'Registration failed. Please check your details.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-[var(--bg-main)] flex items-center justify-center p-6 py-16 relative overflow-hidden">
            {/* Background Glows */}
            <div className="absolute inset-0 overflow-hidden -z-10">
                <div className="absolute top-[-5%] right-[-5%] w-[40%] h-[40%] rounded-full blur-[120px] animate-aurora"
                    style={{ background: 'radial-gradient(ellipse, rgba(124,58,237,0.3) 0%, transparent 70%)' }} />
                <div className="absolute bottom-[-5%] left-[-5%] w-[40%] h-[40%] rounded-full blur-[120px] animate-aurora"
                    style={{ background: 'radial-gradient(ellipse, rgba(236,72,153,0.2) 0%, transparent 70%)', animationDelay: '-4s' }} />
                {/* Grid */}
                <div className="absolute inset-0" style={{
                    backgroundImage: 'linear-gradient(rgba(124,58,237,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(124,58,237,0.03) 1px, transparent 1px)',
                    backgroundSize: '50px 50px'
                }} />
            </div>

            <motion.div
                initial={{ opacity: 0, scale: 0.97 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.5 }}
                className="w-full max-w-2xl"
            >
                {/* Header */}
                <div className="text-center mb-10">
                    <motion.div
                        initial={{ y: -20, opacity: 0 }}
                        animate={{ y: 0, opacity: 1 }}
                        className="inline-flex items-center justify-center w-16 h-16 rounded-2xl mb-6 relative animate-pulse-glow"
                        style={{ background: 'linear-gradient(135deg, #7c3aed, #a855f7, #ec4899)', boxShadow: '0 0 40px rgba(124,58,237,0.5)', color: 'white' }}
                    >
                        <UserPlus size={30} strokeWidth={1.5} />
                    </motion.div>
                    <h2 className="text-4xl font-black text-white tracking-tight mb-3">
                        Create <span className="text-gradient">Account</span>
                    </h2>
                    <p className="text-[var(--text-secondary)] font-medium">Join the Campus Hive community</p>
                </div>

                {/* Card */}
                <div className="relative rounded-2xl overflow-hidden"
                    style={{ background: 'linear-gradient(135deg, rgba(13,17,23,0.97), rgba(17,24,39,0.97))', border: '1px solid rgba(124,58,237,0.18)', boxShadow: '0 24px 60px rgba(0,0,0,0.6), inset 0 1px 0 rgba(255,255,255,0.03)' }}>
                    <div className="h-[3px] w-full" style={{ background: 'linear-gradient(90deg, #7c3aed, #a855f7, #ec4899, #7c3aed)', backgroundSize: '200% 100%' }} />

                    <div className="p-10">
                        {/* Role Tabs */}
                        <div className="flex p-1 rounded-xl mb-10 space-x-1" style={{ background: 'rgba(124,58,237,0.06)', border: '1px solid rgba(124,58,237,0.15)' }}>
                            <button
                                type="button"
                                className={`flex-1 flex items-center justify-center gap-2.5 py-3 rounded-lg font-bold transition-all duration-300 text-sm`}
                                style={role === 'Student' ? {
                                    background: 'linear-gradient(135deg, rgba(124,58,237,0.2), rgba(168,85,247,0.1))',
                                    color: '#a78bfa',
                                    border: '1px solid rgba(124,58,237,0.3)',
                                    boxShadow: '0 0 15px rgba(124,58,237,0.15)'
                                } : { color: 'var(--text-muted)' }}
                                onClick={() => setRole('Student')}
                            >
                                <GraduationCap size={18} strokeWidth={2} />
                                Student
                            </button>
                            <button
                                type="button"
                                className={`flex-1 flex items-center justify-center gap-2.5 py-3 rounded-lg font-bold transition-all duration-300 text-sm`}
                                style={role === 'Teacher' ? {
                                    background: 'linear-gradient(135deg, rgba(236,72,153,0.15), rgba(244,114,182,0.08))',
                                    color: '#f472b6',
                                    border: '1px solid rgba(236,72,153,0.3)',
                                    boxShadow: '0 0 15px rgba(236,72,153,0.1)'
                                } : { color: 'var(--text-muted)' }}
                                onClick={() => setRole('Teacher')}
                            >
                                <Briefcase size={18} strokeWidth={2} />
                                Teacher
                            </button>
                        </div>

                        {error && (
                            <motion.div
                                initial={{ opacity: 0, height: 0 }}
                                animate={{ opacity: 1, height: 'auto' }}
                                className="bg-rose-500/10 border border-rose-500/20 text-rose-400 p-4 rounded-xl mb-8 text-sm font-bold flex items-center gap-3 overflow-hidden"
                            >
                                <div className="w-2 h-2 bg-rose-500 rounded-full shrink-0" />
                                {error}
                            </motion.div>
                        )}

                        <form onSubmit={handleSubmit} className="space-y-8">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                <div className="space-y-2.5">
                                    <label className="text-sm font-bold text-[var(--text-secondary)] ml-1">Username</label>
                                    <div className="relative group">
                                        <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-600">
                                            <User size={18} strokeWidth={2.5} />
                                        </div>
                                        <input name="username" type="text" className="input-field-v2 pl-12" placeholder="e.g. alex_scholar" onChange={handleChange} required />
                                    </div>
                                </div>
                                <div className="space-y-2.5">
                                    <label className="text-sm font-bold text-[var(--text-secondary)] ml-1">Full Name</label>
                                    <div className="relative group">
                                        <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-600">
                                            <IdCard size={18} strokeWidth={2.5} />
                                        </div>
                                        <input name="name" type="text" className="input-field-v2 pl-12" placeholder="Enter your full name" onChange={handleChange} required />
                                    </div>
                                </div>
                                <div className="space-y-2.5">
                                    <label className="text-sm font-bold text-[var(--text-secondary)] ml-1">Email Address</label>
                                    <div className="relative group">
                                        <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-600">
                                            <Mail size={18} strokeWidth={2.5} />
                                        </div>
                                        <input name="email" type="email" className="input-field-v2 pl-12" placeholder="name@college.edu" onChange={handleChange} required />
                                    </div>
                                </div>
                                <div className="space-y-2.5">
                                    <label className="text-sm font-bold text-[var(--text-secondary)] ml-1">Password</label>
                                    <div className="relative group">
                                        <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-600">
                                            <Lock size={18} strokeWidth={2.5} />
                                        </div>
                                        <input
                                            name="password"
                                            type={showPassword ? 'text' : 'password'}
                                            className="input-field-v2 pl-12 pr-12"
                                            placeholder="••••••••••••"
                                            onChange={handleChange}
                                            required
                                        />
                                        <button
                                            type="button"
                                            className="absolute inset-y-0 right-0 pr-4 flex items-center transition-colors"
                                            style={{ color: 'rgba(124,58,237,0.4)' }}
                                            onClick={() => setShowPassword(!showPassword)}
                                            onMouseEnter={e => (e.currentTarget.style.color = 'rgba(124,58,237,0.7)')}
                                            onMouseLeave={e => (e.currentTarget.style.color = 'rgba(124,58,237,0.4)')}
                                        >
                                            {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                                        </button>
                                    </div>
                                </div>
                            </div>

                            <div className="space-y-2.5">
                                <label className="text-sm font-bold text-[var(--text-secondary)] ml-1">Department</label>
                                <div className="relative group">
                                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-600">
                                        <Building size={18} strokeWidth={2.5} />
                                    </div>
                                    <select
                                        name="department"
                                        className="input-field-v2 pl-12 appearance-none cursor-pointer"
                                        onChange={handleChange}
                                        required
                                        value={formData.department}
                                    >
                                        <option value="" disabled className="bg-[#162032]">Select Department</option>
                                        {courses.map(c => (
                                            <option key={c._id} value={c.course_name} className="bg-[#162032]">{c.course_name}</option>
                                        ))}
                                    </select>
                                    <div className="absolute inset-y-0 right-0 pr-4 flex items-center pointer-events-none text-slate-600">
                                        <ChevronDown size={18} />
                                    </div>
                                </div>
                            </div>
                            
                            
                            {role === 'Teacher' && (
                                <div className="space-y-4">
                                    <label className="text-sm font-bold text-[var(--text-secondary)] ml-1">Select Courses (Multiple Allowed)</label>
                                    <div className="flex flex-wrap gap-3">
                                        {courses.map(course => (
                                            <button
                                                key={course._id}
                                                type="button"
                                                onClick={() => {
                                                    const current = formData.courses;
                                                    if (current.includes(course.course_name)) {
                                                        setFormData({ ...formData, courses: current.filter(c => c !== course.course_name) });
                                                    } else {
                                                        setFormData({ ...formData, courses: [...current, course.course_name] });
                                                    }
                                                }}
                                                className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all border ${
                                                    formData.courses.includes(course.course_name)
                                                        ? 'bg-teal-500/10 text-teal-400 border-teal-500/30 shadow-[0_0_15px_rgba(13,148,136,0.1)]'
                                                        : 'bg-white/5 text-slate-500 border-white/5 hover:border-white/10'
                                                }`}
                                            >
                                                {course.course_name}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            )}

                            <AnimatePresence mode="wait">
                                <motion.div
                                    key={`${role}-fields`}
                                    initial={{ opacity: 0, y: -15 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, y: -15 }}
                                    className="grid grid-cols-1 md:grid-cols-2 gap-8 overflow-hidden"
                                >
                                    {role === 'Student' && (
                                        <>
                                            <div className="space-y-2.5">
                                                <label className="text-sm font-bold text-[var(--text-secondary)] ml-1">Roll Number</label>
                                                <input name="roll_number" type="text" className="input-field-v2" placeholder="e.g. 2024CS01" onChange={handleChange} required />
                                            </div>
                                            <div className="space-y-2.5">
                                                <label className="text-sm font-bold text-[var(--text-secondary)] ml-1">Academic Year</label>
                                                <input name="year_class" type="text" className="input-field-v2" placeholder="e.g. 1st Year" onChange={handleChange} required />
                                            </div>
                                            <div className="space-y-2.5 md:col-span-2">
                                                <label className="text-sm font-bold text-[var(--text-secondary)] ml-1">Semester</label>
                                                <div className="relative">
                                                    <select
                                                        name="semester"
                                                        className="input-field-v2 appearance-none cursor-pointer"
                                                        onChange={handleChange}
                                                        required
                                                        value={formData.semester}
                                                    >
                                                        <option value="" disabled className="bg-[#162032]">Select Semester</option>
                                                        {availableSemesters.map(sem => (
                                                            <option key={sem._id} value={sem.semester_name} className="bg-[#162032]">{sem.semester_name}</option>
                                                        ))}
                                                    </select>
                                                    <div className="absolute inset-y-0 right-0 pr-4 flex items-center pointer-events-none text-slate-600">
                                                        <ChevronDown size={18} />
                                                    </div>
                                                </div>
                                            </div>
                                        </>
                                    )}
                                    {role === 'Teacher' && (
                                        <div className="space-y-2.5 md:col-span-2">
                                            <label className="text-sm font-bold text-[var(--text-secondary)] ml-1">Employee ID</label>
                                            <input name="employee_id" type="text" className="input-field-v2" placeholder="e.g. FAC8890" onChange={handleChange} required />
                                        </div>
                                    )}
                                </motion.div>
                            </AnimatePresence>

                            {/* ID Card Upload */}
                            <div className="space-y-2.5">
                                <label className="text-sm font-bold text-[var(--text-secondary)] ml-1">ID Card</label>
                                <label className="flex flex-col items-center justify-center w-full h-36 border-2 border-dashed rounded-2xl cursor-pointer group transition-all duration-300"
                                    style={{ borderColor: 'rgba(124,58,237,0.25)', background: 'rgba(124,58,237,0.04)' }}
                                    onMouseEnter={e => (e.currentTarget.style.borderColor = 'rgba(124,58,237,0.5)')}
                                    onMouseLeave={e => (e.currentTarget.style.borderColor = 'rgba(124,58,237,0.25)')}
                                >
                                    <div className="flex flex-col items-center justify-center pt-5 pb-6">
                                        <motion.div
                                            animate={{ y: file ? 0 : [0, -5, 0] }}
                                            transition={{ repeat: Infinity, duration: 2 }}
                                        >
                                            <Upload className={`w-10 h-10 mb-4 transition-colors duration-500`}
                                                style={{ color: file ? '#a78bfa' : 'rgba(124,58,237,0.4)' }} />
                                        </motion.div>
                                        <p className="mb-2 text-sm text-[var(--text-secondary)]">
                                            <span className="font-black text-[var(--text-primary)]">{file ? file.name : 'Upload ID Card Photo'}</span>
                                        </p>
                                        <p className="text-[10px] font-bold text-slate-600 uppercase tracking-widest">PNG or JPG • Max 5MB</p>
                                    </div>
                                    <input type="file" accept="image/*" className="hidden" onChange={handleFileChange} required />
                                </label>
                            </div>

                            <motion.button
                                whileHover={{ scale: 1.01 }}
                                whileTap={{ scale: 0.99 }}
                                type="submit"
                                disabled={loading}
                                className="btn-primary w-full !py-4 !mt-10"
                            >
                                {loading ? (
                                    <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                ) : (
                                    <>
                                        <span>Create Account</span>
                                        <UserPlus size={20} />
                                    </>
                                )}
                            </motion.button>
                        </form>

                        <div className="mt-8 pt-5 border-t text-center" style={{ borderColor: 'rgba(124,58,237,0.12)' }}>
                            <p className="text-sm text-[var(--text-secondary)] font-medium">
                                Already have an account?
                                <Link to="/login" className="ml-2 font-bold transition-colors" style={{ color: '#a78bfa' }}
                                    onMouseEnter={e => (e.currentTarget.style.color = '#c4b5fd')}
                                    onMouseLeave={e => (e.currentTarget.style.color = '#a78bfa')}>Login Here</Link>
                            </p>
                        </div>
                    </div>
                </div>

                <p className="text-center mt-8 text-[10px] text-slate-600 font-bold uppercase tracking-widest">
                    &copy; 2026 Campus Hive. All rights reserved.
                </p>
            </motion.div>
            {showSuccess && <SuccessModal />}
        </div>
    );
};

export default Register;
