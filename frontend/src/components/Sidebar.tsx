import {
    LayoutDashboard,
    BookOpen,
    UserCheck,
    GraduationCap,
    Settings,
    LogOut,
    ClipboardList,
    Sparkles
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useNavigate, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';

const Sidebar = () => {
    const { user, logout, role } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();

    const menuItems = {
        Student: [
            { name: 'Dashboard', icon: LayoutDashboard, path: '/student-dashboard' },
            { name: 'Syllabus Hub', icon: BookOpen, path: '/student-dashboard' },
            { name: 'Progress', icon: ClipboardList, path: '/student-dashboard' },
        ],
        Teacher: [
            { name: 'Dashboard', icon: LayoutDashboard, path: '/teacher-dashboard' },
            { name: 'Manage Material', icon: BookOpen, path: '/teacher-dashboard' },
            { name: 'Evaluations', icon: UserCheck, path: '/teacher-dashboard' },
        ],
        Admin: [
            { name: 'Dashboard', icon: LayoutDashboard, path: '/admin' },
            { name: 'User Approvals', icon: UserCheck, path: '/admin' },
            { name: 'System Logs', icon: Settings, path: '/admin' },
        ],
    };

    const currentMenuItems = role ? menuItems[role as keyof typeof menuItems] : [];

    const handleLogout = () => {
        logout();
        navigate('/login');
    };

    return (
        <div className="h-screen w-72 flex flex-col fixed left-0 top-0 z-50"
            style={{
                background: 'linear-gradient(180deg, #080c18 0%, #050810 100%)',
                borderRight: '1px solid rgba(124, 58, 237, 0.12)',
                boxShadow: '4px 0 40px rgba(0,0,0,0.6), inset -1px 0 0 rgba(124,58,237,0.08)'
            }}>

            {/* Ambient bg glow */}
            <div className="absolute inset-0 pointer-events-none overflow-hidden rounded-none">
                <div className="absolute top-0 left-0 w-full h-48 opacity-30"
                    style={{ background: 'radial-gradient(ellipse at 50% -20%, rgba(124,58,237,0.4) 0%, transparent 70%)' }} />
                <div className="absolute bottom-0 left-0 w-full h-32 opacity-20"
                    style={{ background: 'radial-gradient(ellipse at 50% 120%, rgba(236,72,153,0.3) 0%, transparent 70%)' }} />
            </div>

            {/* Logo */}
            <div className="relative p-6 pb-8 flex items-center gap-4">
                <motion.div
                    whileHover={{ scale: 1.05, rotate: 5 }}
                    className="relative w-12 h-12 rounded-2xl flex items-center justify-center shrink-0"
                    style={{
                        background: 'linear-gradient(135deg, #7c3aed, #a855f7, #ec4899)',
                        boxShadow: '0 0 25px rgba(124,58,237,0.5), 0 0 50px rgba(124,58,237,0.2)',
                    }}>
                    <GraduationCap size={24} className="text-white" strokeWidth={1.5} />
                    <div className="absolute inset-0 rounded-2xl animate-pulse-glow opacity-0 group-hover:opacity-100" />
                </motion.div>
                <div>
                    <h1 className="font-black text-xl tracking-tight leading-none text-white">ACADEMIC</h1>
                    <p className="text-[10px] font-black uppercase tracking-[0.25em] mt-1 flex items-center gap-1"
                        style={{ color: '#a78bfa' }}>
                        <Sparkles size={8} />
                        Assistant AI
                    </p>
                </div>
            </div>

            {/* Divider */}
            <div className="mx-6 h-px mb-6" style={{ background: 'linear-gradient(90deg, transparent, rgba(124,58,237,0.3), transparent)' }} />

            {/* Navigation */}
            <div className="flex-1 px-4 overflow-y-auto custom-scrollbar relative">
                <div className="mb-3 px-3 text-[9px] font-black uppercase tracking-[0.25em]"
                    style={{ color: 'rgba(124,58,237,0.5)' }}>Navigation</div>
                <nav className="space-y-1">
                    {currentMenuItems.map((item) => {
                        const isActive = location.pathname === item.path;
                        return (
                            <motion.button
                                key={item.name}
                                whileHover={{ x: 4 }}
                                whileTap={{ scale: 0.97 }}
                                onClick={() => navigate(item.path)}
                                className="relative w-full flex items-center justify-between p-3.5 rounded-xl transition-all duration-300 group"
                                style={isActive ? {
                                    background: 'linear-gradient(135deg, rgba(124,58,237,0.15), rgba(168,85,247,0.08))',
                                    border: '1px solid rgba(124,58,237,0.3)',
                                    boxShadow: '0 0 20px rgba(124,58,237,0.1), inset 0 1px 0 rgba(255,255,255,0.04)'
                                } : {
                                    border: '1px solid transparent',
                                }}
                            >
                                {isActive && (
                                    <div className="absolute left-0 top-1/2 -translate-y-1/2 w-0.5 h-6 rounded-full"
                                        style={{ background: 'linear-gradient(to bottom, #a78bfa, #f472b6)' }} />
                                )}
                                <div className="flex items-center gap-3">
                                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center transition-all duration-300`}
                                        style={isActive ? {
                                            background: 'rgba(124,58,237,0.2)',
                                            boxShadow: '0 0 12px rgba(124,58,237,0.3)'
                                        } : {
                                            background: 'rgba(255,255,255,0.03)'
                                        }}>
                                        <item.icon
                                            size={16}
                                            style={{ color: isActive ? '#a78bfa' : '#475569' }}
                                            strokeWidth={isActive ? 2.5 : 2}
                                            className="transition-all duration-300 group-hover:text-slate-300"
                                        />
                                    </div>
                                    <span className={`font-semibold text-sm transition-all duration-300 ${isActive ? '' : 'group-hover:text-slate-300'}`}
                                        style={{ color: isActive ? '#c4b5fd' : '#475569' }}>
                                        {item.name}
                                    </span>
                                </div>
                                <AnimatePresence>
                                    {isActive && (
                                        <motion.div
                                            initial={{ opacity: 0, scale: 0.5 }}
                                            animate={{ opacity: 1, scale: 1 }}
                                            exit={{ opacity: 0, scale: 0.5 }}
                                            className="w-1.5 h-1.5 rounded-full"
                                            style={{ background: '#a78bfa', boxShadow: '0 0 8px rgba(167,139,250,0.8)' }}
                                        />
                                    )}
                                </AnimatePresence>
                            </motion.button>
                        );
                    })}
                </nav>
            </div>

            {/* Divider */}
            <div className="mx-6 h-px mb-4" style={{ background: 'linear-gradient(90deg, transparent, rgba(124,58,237,0.2), transparent)' }} />

            {/* User + Logout */}
            <div className="p-4 relative">
                <div className="p-4 rounded-2xl" style={{
                    background: 'linear-gradient(135deg, rgba(124,58,237,0.08), rgba(236,72,153,0.05))',
                    border: '1px solid rgba(124,58,237,0.15)',
                    boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.03)'
                }}>
                    <div className="flex items-center gap-3 mb-4">
                        <div className="relative">
                            <div className="w-10 h-10 rounded-xl flex items-center justify-center font-black text-white text-sm shrink-0 animate-pulse-glow"
                                style={{
                                    background: 'linear-gradient(135deg, #7c3aed, #a855f7)',
                                    boxShadow: '0 0 16px rgba(124,58,237,0.4)'
                                }}>
                                {user?.sub?.charAt(0).toUpperCase() || 'U'}
                            </div>
                            <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2"
                                style={{ background: '#10b981', borderColor: '#080c18' }} />
                        </div>
                        <div className="overflow-hidden flex-1">
                            <p className="font-bold text-sm text-white truncate">{user?.sub || 'User'}</p>
                            <p className="text-[10px] font-black uppercase tracking-widest mt-0.5"
                                style={{ color: '#a78bfa' }}>{role}</p>
                        </div>
                    </div>

                    <motion.button
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={handleLogout}
                        className="w-full flex items-center justify-center gap-2 p-2.5 rounded-xl transition-all duration-300 font-semibold text-xs group"
                        style={{
                            background: 'rgba(239,68,68,0.06)',
                            border: '1px solid rgba(239,68,68,0.15)',
                            color: '#ef4444'
                        }}
                        onMouseEnter={e => {
                            (e.currentTarget as HTMLButtonElement).style.background = 'rgba(239,68,68,0.15)';
                            (e.currentTarget as HTMLButtonElement).style.borderColor = 'rgba(239,68,68,0.35)';
                            (e.currentTarget as HTMLButtonElement).style.boxShadow = '0 0 15px rgba(239,68,68,0.15)';
                        }}
                        onMouseLeave={e => {
                            (e.currentTarget as HTMLButtonElement).style.background = 'rgba(239,68,68,0.06)';
                            (e.currentTarget as HTMLButtonElement).style.borderColor = 'rgba(239,68,68,0.15)';
                            (e.currentTarget as HTMLButtonElement).style.boxShadow = 'none';
                        }}
                    >
                        <LogOut size={14} />
                        <span>Logout</span>
                    </motion.button>
                </div>
            </div>
        </div>
    );
};

export default Sidebar;
