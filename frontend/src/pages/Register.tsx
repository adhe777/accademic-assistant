import React, { useState } from 'react';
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
    ChevronDown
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
    });
    const [file, setFile] = useState<File | null>(null);
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const [showSuccess, setShowSuccess] = useState(false);
    const navigate = useNavigate();

    const SuccessModal = () => (
        <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-indigo-900/20 backdrop-blur-sm"
        >
            <motion.div
                initial={{ scale: 0.9, opacity: 0, y: 20 }}
                animate={{ scale: 1, opacity: 1, y: 0 }}
                className="bg-white rounded-3xl shadow-2xl p-8 max-w-md w-full text-center relative overflow-hidden"
            >
                <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-indigo-500 via-purple-500 to-emerald-500" />
                <div className="w-20 h-20 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-6 text-emerald-600 shadow-inner">
                    <UserPlus size={40} />
                </div>
                <h3 className="text-2xl font-black text-gray-900 mb-3 tracking-tight">Request Sent!</h3>
                Your account request is being processed. An administrator will review your details soon.
                <button
                    onClick={() => navigate('/login')}
                    className="w-full btn-primary !py-4 shadow-xl shadow-indigo-100 group"
                >
                    <span>Proceed to Login</span>
                </button>
            </motion.div>
        </motion.div>
    );

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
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
        data.append('semester', formData.semester);
        data.append('file', file);

        if (role === 'Student') {
            data.append('roll_number', formData.roll_number);
            data.append('year_class', formData.year_class);
        } else {
            data.append('employee_id', formData.employee_id);
        }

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
            {/* Background Decorative Elements */}
            <div className="absolute top-0 left-0 w-full h-full overflow-hidden -z-10">
                <div className="absolute top-[-5%] right-[-5%] w-[35%] h-[35%] bg-indigo-500/5 rounded-full blur-[100px]" />
                <div className="absolute bottom-[-5%] left-[-5%] w-[35%] h-[35%] bg-emerald-500/5 rounded-full blur-[100px]" />
            </div>

            <motion.div
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.6 }}
                className="w-full max-w-2xl"
            >
                <div className="text-center mb-10">
                    <motion.div
                        initial={{ y: -20, opacity: 0 }}
                        animate={{ y: 0, opacity: 1 }}
                        className="inline-flex items-center justify-center w-16 h-16 bg-white rounded-2xl shadow-xl shadow-indigo-100 mb-6 text-indigo-600 border border-indigo-50"
                    >
                        <UserPlus size={32} strokeWidth={1.5} />
                    </motion.div>
                    <h2 className="text-4xl font-black text-slate-900 tracking-tight mb-3">Create <span className="text-gradient">Account</span></h2>
                    <p className="text-slate-500 font-medium">Join our academic community</p>
                </div>

                <div className="card-v2 glass-v2 !p-10 relative overflow-hidden">
                    <div className="absolute top-0 left-0 w-full h-1.5 bg-gradient-to-r from-indigo-500 via-violet-500 to-emerald-500 opacity-80" />

                    <div className="flex p-1.5 bg-slate-100/50 rounded-2xl mb-10 space-x-1 border border-slate-200/50">
                        <button
                            type="button"
                            className={`flex-1 flex items-center justify-center gap-2.5 py-3.5 rounded-xl font-bold transition-all duration-300 ${role === 'Student' ? 'bg-white text-indigo-600 shadow-md transform scale-[1.02]' : 'text-slate-500 hover:text-slate-700 hover:bg-slate-200/30'
                                }`}
                            onClick={() => setRole('Student')}
                        >
                            <GraduationCap size={20} strokeWidth={2.5} />
                            Student
                        </button>
                        <button
                            type="button"
                            className={`flex-1 flex items-center justify-center gap-2.5 py-3.5 rounded-xl font-bold transition-all duration-300 ${role === 'Teacher' ? 'bg-white text-indigo-600 shadow-md transform scale-[1.02]' : 'text-slate-500 hover:text-slate-700 hover:bg-slate-200/30'
                                }`}
                            onClick={() => setRole('Teacher')}
                        >
                            <Briefcase size={20} strokeWidth={2.5} />
                            Teacher
                        </button>
                    </div>

                    {error && (
                        <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            className="bg-rose-50 border border-rose-100 text-rose-600 p-4 rounded-xl mb-8 text-sm font-bold flex items-center gap-3 overflow-hidden"
                        >
                            <div className="w-2 h-2 bg-rose-500 rounded-full shrink-0" />
                            {error}
                        </motion.div>
                    )}

                    <form onSubmit={handleSubmit} className="space-y-8">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                            <div className="space-y-2.5">
                                <label className="text-sm font-bold text-slate-700 ml-1">Username</label>
                                <div className="relative group">
                                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-400 group-focus-within:text-indigo-500 transition-colors">
                                        <User size={18} strokeWidth={2.5} />
                                    </div>
                                    <input name="username" type="text" className="input-field-v2 pl-12" placeholder="e.g. alex_scholar" onChange={handleChange} required />
                                </div>
                            </div>
                            <div className="space-y-2.5">
                                <label className="text-sm font-bold text-slate-700 ml-1">Full Name</label>
                                <div className="relative group">
                                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-400">
                                        <IdCard size={18} strokeWidth={2.5} />
                                    </div>
                                    <input name="name" type="text" className="input-field-v2 pl-12" placeholder="Enter your full name" onChange={handleChange} required />
                                </div>
                            </div>
                            <div className="space-y-2.5">
                                <label className="text-sm font-bold text-slate-700 ml-1">Email Address</label>
                                <div className="relative group">
                                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-400">
                                        <Mail size={18} strokeWidth={2.5} />
                                    </div>
                                    <input name="email" type="email" className="input-field-v2 pl-12" placeholder="name@college.edu" onChange={handleChange} required />
                                </div>
                            </div>
                            <div className="space-y-2.5">
                                <label className="text-sm font-bold text-slate-700 ml-1">Password</label>
                                <div className="relative group">
                                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-400">
                                        <Lock size={18} strokeWidth={2.5} />
                                    </div>
                                    <input name="password" type="password" className="input-field-v2 pl-12" placeholder="••••••••••••" onChange={handleChange} required />
                                </div>
                            </div>
                        </div>

                        <div className="space-y-2.5">
                            <label className="text-sm font-bold text-slate-700 ml-1">Department</label>
                            <div className="relative group">
                                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-400">
                                    <Building size={18} strokeWidth={2.5} />
                                </div>
                                <select
                                    name="department"
                                    className="input-field-v2 pl-12 appearance-none bg-white cursor-pointer"
                                    onChange={handleChange}
                                    required
                                    value={formData.department}
                                >
                                    <option value="" disabled>Select Department</option>
                                    <option value="BCA">Bachelor of Computer Applications (BCA)</option>
                                    <option value="BCOM">Bachelor of Commerce (BCOM)</option>
                                    <option value="BBA">Bachelor of Business Administration (BBA)</option>
                                    <option value="BSC CYBER FORENSIC">B.Sc. in Cyber Forensic</option>
                                </select>
                                <div className="absolute inset-y-0 right-0 pr-4 flex items-center pointer-events-none text-slate-400">
                                    <ChevronDown size={18} />
                                </div>
                            </div>
                        </div>

                        <AnimatePresence mode="wait">
                            <motion.div
                                key={`${role}-fields`}
                                initial={{ opacity: 0, y: -20 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -20 }}
                                className="grid grid-cols-1 md:grid-cols-2 gap-8 overflow-hidden"
                            >
                                {role === 'Student' && (
                                    <>
                                        <div className="space-y-2.5">
                                            <label className="text-sm font-bold text-slate-700 ml-1">Roll Number</label>
                                            <input name="roll_number" type="text" className="input-field-v2" placeholder="e.g. 2024CS01" onChange={handleChange} required />
                                        </div>
                                        <div className="space-y-2.5">
                                            <label className="text-sm font-bold text-slate-700 ml-1">Academic Year</label>
                                            <input name="year_class" type="text" className="input-field-v2" placeholder="e.g. 1st Year" onChange={handleChange} required />
                                        </div>
                                    </>
                                )}
                                {role === 'Teacher' && (
                                    <div className="space-y-2.5">
                                        <label className="text-sm font-bold text-slate-700 ml-1">Employee ID</label>
                                        <input name="employee_id" type="text" className="input-field-v2" placeholder="e.g. FAC8890" onChange={handleChange} required />
                                    </div>
                                )}
                                <div className="space-y-2.5 md:col-span-2">
                                    <label className="text-sm font-bold text-slate-700 ml-1">Semester</label>
                                    <div className="relative">
                                        <select
                                            name="semester"
                                            className="input-field-v2 appearance-none bg-white font-semibold cursor-pointer"
                                            onChange={handleChange}
                                            required
                                            value={formData.semester}
                                        >
                                            <option value="" disabled>Select Semester</option>
                                            {[1, 2, 3, 4, 5, 6, 7, 8].map(num => (
                                                <option key={num} value={`Sem ${num}`}>Semester {num}</option>
                                            ))}
                                        </select>
                                        <div className="absolute inset-y-0 right-0 pr-4 flex items-center pointer-events-none text-slate-400">
                                            <ChevronDown size={18} />
                                        </div>
                                    </div>
                                </div>
                            </motion.div>
                        </AnimatePresence>

                        <div className="space-y-2.5">
                            <label className="text-sm font-bold text-slate-700 ml-1">ID Card</label>
                            <label className="flex flex-col items-center justify-center w-full h-40 border-2 border-dashed border-slate-200 rounded-2xl bg-slate-50/50 hover:bg-white hover:border-indigo-400 hover:shadow-xl transition-all duration-500 cursor-pointer group">
                                <div className="flex flex-col items-center justify-center pt-5 pb-6">
                                    <motion.div
                                        animate={{ y: file ? 0 : [0, -4, 0] }}
                                        transition={{ repeat: Infinity, duration: 2 }}
                                    >
                                        <Upload className={`w-10 h-10 mb-4 ${file ? 'text-emerald-500' : 'text-slate-400 group-hover:text-indigo-500'} transition-colors duration-500`} />
                                    </motion.div>
                                    <p className="mb-2 text-sm text-slate-600">
                                        <span className="font-black">{file ? file.name : 'Upload ID Card Photo'}</span>
                                    </p>
                                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">PNG or JPG • Max 5MB</p>
                                </div>
                                <input type="file" accept="image/*" className="hidden" onChange={handleFileChange} required />
                            </label>
                        </div>

                        <motion.button
                            whileHover={{ scale: 1.01 }}
                            whileTap={{ scale: 0.99 }}
                            type="submit"
                            disabled={loading}
                            className="btn-primary w-full !py-4 !mt-10 shadow-xl shadow-indigo-100/50 group"
                        >
                            {loading ? (
                                <div className="w-6 h-6 border-3 border-white/30 border-t-white rounded-full animate-spin" />
                            ) : (
                                <>
                                    <span>Create Account</span>
                                    <UserPlus size={22} className="group-hover:translate-x-1 transition-transform" />
                                </>
                            )}
                        </motion.button>
                    </form>

                    <div className="mt-12 pt-8 border-t border-slate-100 text-center">
                        <p className="text-sm text-slate-500 font-semibold">
                            Already have an account?
                            <Link to="/login" className="text-indigo-600 hover:text-indigo-500 ml-2 font-black transition-colors">Login Here</Link>
                        </p>
                    </div>
                </div>

                <p className="text-center mt-8 text-[10px] text-slate-400 font-bold uppercase tracking-widest">
                    &copy; 2026 Academic Assistant. All rights reserved.
                </p>
            </motion.div>
            {showSuccess && <SuccessModal />}
        </div>
    );
};

export default Register;
