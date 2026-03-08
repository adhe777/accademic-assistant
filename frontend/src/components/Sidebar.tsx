import {
    LayoutDashboard,
    BookOpen,
    UserCheck,
    GraduationCap,
    Settings,
    LogOut,
    ClipboardList
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useNavigate, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';

const Sidebar = () => {
    const { user, logout, role } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();

    const menuItems = {
        Student: [
            { name: 'Dashboard', icon: LayoutDashboard, path: '/student-dashboard' },
            { name: 'Syllabus Hub', icon: BookOpen, path: '/student-dashboard' }, // Links to same for now, can split later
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
        <div className="h-screen w-72 bg-slate-900 text-slate-100 flex flex-col fixed left-0 top-0 z-50 shadow-2xl border-r border-slate-800/50">
            <div className="p-8 pb-10 flex items-center gap-4">
                <div className="w-12 h-12 bg-white rounded-2xl flex items-center justify-center shadow-2xl shadow-indigo-500/20 border border-indigo-50">
                    <GraduationCap size={28} className="text-indigo-600" strokeWidth={1.5} />
                </div>
                <div>
                    <h1 className="font-black text-xl tracking-tighter leading-none">ACADEMIC</h1>
                    <p className="text-[10px] text-indigo-400 font-black uppercase tracking-[0.2em] mt-1">Assistant AI</p>
                </div>
            </div>

            <div className="flex-1 px-4 overflow-y-auto custom-scrollbar">
                <div className="mb-4 px-4 text-[10px] font-black text-slate-500 uppercase tracking-widest">Navigation</div>
                <nav className="space-y-1.5">
                    {currentMenuItems.map((item) => {
                        const isActive = location.pathname === item.path;
                        return (
                            <motion.button
                                key={item.name}
                                whileHover={{ x: 4, backgroundColor: 'rgba(255,255,255,0.03)' }}
                                whileTap={{ scale: 0.98 }}
                                onClick={() => navigate(item.path)}
                                className={`w-full flex items-center justify-between p-3.5 rounded-2xl transition-all duration-300 group ${isActive
                                    ? 'bg-indigo-600/10 text-indigo-400 border border-indigo-500/20 shadow-lg shadow-indigo-500/5'
                                    : 'text-slate-400 hover:text-slate-100'
                                    }`}
                            >
                                <div className="flex items-center gap-3.5">
                                    <item.icon size={20} className={isActive ? 'text-indigo-400' : 'text-slate-500 group-hover:text-slate-300'} strokeWidth={isActive ? 2.5 : 2} />
                                    <span className={`font-bold text-sm ${isActive ? 'text-indigo-100' : ''}`}>{item.name}</span>
                                </div>
                                {isActive && (
                                    <motion.div
                                        layoutId="activeIndicator"
                                        className="w-1.5 h-6 bg-indigo-500 rounded-full shadow-[0_0_15px_rgba(99,102,241,0.6)]"
                                    />
                                )}
                            </motion.button>
                        );
                    })}
                </nav>
            </div>

            <div className="p-6 bg-slate-900/80 backdrop-blur-md border-t border-slate-800/80 m-4 rounded-3xl">
                <div className="flex items-center gap-4 mb-6 px-1">
                    <div className="w-12 h-12 bg-gradient-to-br from-indigo-500 to-violet-600 rounded-2xl flex items-center justify-center font-black text-white shadow-xl border border-white/10 ring-4 ring-slate-800/50">
                        {user?.sub?.charAt(0).toUpperCase() || 'U'}
                    </div>
                    <div className="overflow-hidden">
                        <p className="font-black text-sm text-white truncate tracking-tight">{user?.sub || 'User'}</p>
                        <p className="text-[10px] text-indigo-400 font-black uppercase tracking-widest">{role}</p>
                    </div>
                </div>

                <button
                    onClick={handleLogout}
                    className="w-full flex items-center justify-center gap-3 p-3.5 bg-slate-800 hover:bg-rose-500/10 text-slate-400 hover:text-rose-400 border border-slate-700 hover:border-rose-500/30 rounded-2xl transition-all duration-300 font-bold text-sm group"
                >
                    <LogOut size={18} className="group-hover:-translate-x-1 transition-transform" />
                    <span>Logout</span>
                </button>
            </div>
        </div>
    );
};

export default Sidebar;
