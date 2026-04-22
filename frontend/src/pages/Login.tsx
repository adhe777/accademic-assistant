import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../api/axios';
import { useNavigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Mail, Lock, LogIn, GraduationCap, ShieldCheck, Eye, EyeOff } from 'lucide-react';

const Login = () => {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const { login } = useAuth();
    const navigate = useNavigate();

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        setLoading(true);
        try {
            const params = new URLSearchParams();
            params.append('username', email);
            params.append('password', password);

            const response = await api.post('/auth/token', params);
            login(response.data.access_token);

            // Store profile context for immediate dashboard alignment
            sessionStorage.setItem('user_profile', JSON.stringify({
                department: response.data.department,
                semester: response.data.semester,
                role: response.data.role,
                email: response.data.email
            }));

            setTimeout(() => {
                const role = response.data.role;
                if (role === 'Admin') navigate('/admin');
                else if (role === 'Student') navigate('/student-dashboard');
                else if (role === 'Teacher') navigate('/teacher-dashboard');
                else if (role === 'HOD') navigate('/hod-dashboard');
            }, 100);

        } catch (err: any) {
            setError(err.response?.data?.detail || 'Invalid credentials. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen flex items-center justify-center p-6 relative overflow-hidden"
            style={{ background: 'var(--bg-main)' }}>

            {/* Animated background */}
            <div className="absolute inset-0 pointer-events-none">
                <div className="absolute top-[-15%] left-[-10%] w-[50%] h-[50%] rounded-full opacity-25 animate-aurora"
                    style={{ background: 'radial-gradient(ellipse, rgba(124,58,237,0.5) 0%, transparent 70%)', filter: 'blur(80px)' }} />
                <div className="absolute bottom-[-10%] right-[-5%] w-[40%] h-[40%] rounded-full opacity-20 animate-aurora"
                    style={{ background: 'radial-gradient(ellipse, rgba(236,72,153,0.5) 0%, transparent 70%)', filter: 'blur(80px)', animationDelay: '-3s' }} />
                <div className="absolute top-1/2 right-[15%] w-[25%] h-[35%] rounded-full opacity-15"
                    style={{ background: 'radial-gradient(ellipse, rgba(6,182,212,0.4) 0%, transparent 70%)', filter: 'blur(60px)' }} />

                {/* Grid */}
                <div className="absolute inset-0" style={{
                    backgroundImage: 'linear-gradient(rgba(124,58,237,0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(124,58,237,0.04) 1px, transparent 1px)',
                    backgroundSize: '50px 50px'
                }} />
            </div>

            <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                transition={{ duration: 0.6, ease: "easeOut" }}
                className="w-full max-w-[440px] relative z-10"
            >
                {/* Logo */}
                <div className="text-center mb-10">
                    <motion.div
                        initial={{ y: -20, opacity: 0 }}
                        animate={{ y: 0, opacity: 1 }}
                        transition={{ delay: 0.2 }}
                        className="inline-flex items-center justify-center w-20 h-20 rounded-[2rem] mb-6 relative"
                        style={{
                            background: 'linear-gradient(135deg, #7c3aed, #a855f7, #ec4899)',
                            boxShadow: '0 0 40px rgba(124,58,237,0.5), 0 0 80px rgba(124,58,237,0.2)',
                        }}>
                        <GraduationCap size={38} className="text-white relative z-10" strokeWidth={1.5} />
                        <div className="absolute inset-0 rounded-[2rem] animate-pulse-glow opacity-60" />
                    </motion.div>
                    <motion.h2
                        initial={{ y: 10, opacity: 0 }}
                        animate={{ y: 0, opacity: 1 }}
                        transition={{ delay: 0.3 }}
                        className="text-4xl font-black tracking-tight mb-3 text-white"
                    >
                        Login <span className="text-gradient">Portal</span>
                    </motion.h2>
                    <motion.p
                        initial={{ y: 10, opacity: 0 }}
                        animate={{ y: 0, opacity: 1 }}
                        transition={{ delay: 0.4 }}
                        className="font-medium"
                        style={{ color: 'var(--text-secondary)' }}
                    >
                        Welcome back to Campus Hive
                    </motion.p>
                </div>

                {/* Card */}
                <motion.div
                    initial={{ y: 20, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{ delay: 0.5 }}
                    className="relative rounded-3xl overflow-hidden"
                    style={{
                        background: 'linear-gradient(135deg, rgba(13,17,23,0.95), rgba(17,24,39,0.95))',
                        backdropFilter: 'blur(24px)',
                        border: '1px solid rgba(124,58,237,0.2)',
                        boxShadow: '0 20px 60px rgba(0,0,0,0.6), 0 0 0 1px rgba(124,58,237,0.1), inset 0 1px 0 rgba(255,255,255,0.04)'
                    }}>

                    {/* Top gradient bar */}
                    <div className="h-1 w-full"
                        style={{ background: 'linear-gradient(90deg, #7c3aed, #a855f7, #ec4899, #7c3aed)', backgroundSize: '200% 100%' }} />

                    <div className="p-10">
                        {/* Error */}
                        {error && (
                            <motion.div
                                initial={{ opacity: 0, y: -10 }}
                                animate={{ opacity: 1, y: 0 }}
                                className="p-4 rounded-xl mb-8 text-sm font-semibold flex items-center gap-3"
                                style={{
                                    background: 'rgba(239,68,68,0.08)',
                                    border: '1px solid rgba(239,68,68,0.2)',
                                    color: '#f87171'
                                }}>
                                <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
                                {error}
                            </motion.div>
                        )}

                        <form onSubmit={handleSubmit} className="space-y-6">
                            <div className="space-y-2">
                                <label className="text-xs font-bold uppercase tracking-widest" style={{ color: 'rgba(167,139,250,0.8)' }}>Email or Username</label>
                                <div className="relative">
                                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                                        <Mail size={16} style={{ color: 'rgba(124,58,237,0.6)' }} />
                                    </div>
                                    <input
                                        type="text"
                                        className="input-field-v2 pl-11"
                                        placeholder="Enter your email"
                                        value={email}
                                        onChange={(e) => setEmail(e.target.value)}
                                        required
                                    />
                                </div>
                            </div>

                            <div className="space-y-2">
                                <label className="text-xs font-bold uppercase tracking-widest" style={{ color: 'rgba(167,139,250,0.8)' }}>Password</label>
                                <div className="relative">
                                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                                        <Lock size={16} style={{ color: 'rgba(124,58,237,0.6)' }} />
                                    </div>
                                    <input
                                        type={showPassword ? 'text' : 'password'}
                                        className="input-field-v2 pl-11 pr-11"
                                        placeholder="••••••••••••"
                                        value={password}
                                        onChange={(e) => setPassword(e.target.value)}
                                        required
                                    />
                                    <button
                                        type="button"
                                        className="absolute inset-y-0 right-0 pr-4 flex items-center transition-colors"
                                        style={{ color: 'rgba(124,58,237,0.4)' }}
                                        onClick={() => setShowPassword(!showPassword)}
                                        onMouseEnter={e => (e.currentTarget.style.color = 'rgba(124,58,237,0.8)')}
                                        onMouseLeave={e => (e.currentTarget.style.color = 'rgba(124,58,237,0.4)')}
                                    >
                                        {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                                    </button>
                                </div>
                            </div>

                            <motion.button
                                whileHover={{ scale: 1.01, y: -1 }}
                                whileTap={{ scale: 0.98 }}
                                type="submit"
                                disabled={loading}
                                className="btn-primary w-full !py-4 mt-4 relative z-10"
                            >
                                {loading ? (
                                    <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                ) : (
                                    <>
                                        <LogIn size={18} />
                                        <span>Sign In</span>
                                    </>
                                )}
                            </motion.button>
                        </form>

                        <div className="mt-8 pt-6 border-t text-center" style={{ borderColor: 'rgba(124,58,237,0.12)' }}>
                            <p className="text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>
                                New here?{' '}
                                <Link to="/register" className="font-bold transition-colors" style={{ color: '#a78bfa' }}
                                    onMouseEnter={e => (e.currentTarget.style.color = '#c4b5fd')}
                                    onMouseLeave={e => (e.currentTarget.style.color = '#a78bfa')}>
                                    Create Account
                                </Link>
                            </p>
                        </div>

                        {/* Security badge */}
                        <div className="mt-6 flex items-center justify-center gap-2">
                            <ShieldCheck size={12} style={{ color: 'rgba(124,58,237,0.4)' }} />
                            <span className="text-[10px] font-bold uppercase tracking-widest" style={{ color: 'rgba(124,58,237,0.4)' }}>
                                Secured with JWT Authentication
                            </span>
                        </div>
                    </div>
                </motion.div>

                <motion.p
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.9 }}
                    className="text-center mt-8 text-xs font-medium"
                    style={{ color: 'var(--text-muted)' }}
                >
                    &copy; 2026 Campus Hive Ecosystem. All rights preserved.
                </motion.p>
            </motion.div>
        </div>
    );
};

export default Login;
