import React, { useState, useEffect, useRef } from 'react';
import { Bell, Search, Settings, User, LogOut, Inbox, Clock, ChevronRight, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../api/axios';

const Header = () => {
    const { user, logout, role } = useAuth();
    const navigate = useNavigate();
    const [notifications, setNotifications] = useState<any[]>([]);
    const [showTray, setShowTray] = useState(false);
    const [loading, setLoading] = useState(false);
    const trayRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        fetchNotifications();
        const handleClickOutside = (event: MouseEvent) => {
            if (trayRef.current && !trayRef.current.contains(event.target as Node)) {
                setShowTray(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const fetchNotifications = async () => {
        setLoading(true);
        try {
            const res = await api.get('/api/notifications/inbox');
            setNotifications(res.data.slice(0, 5)); // Just the latest 5
        } catch (err) {
            console.error('Failed to fetch notifications:', err);
        } finally {
            setLoading(false);
        }
    };

    const handleLogout = () => {
        logout();
        navigate('/login');
    };

    return (
        <header className="sticky top-0 z-40 w-full px-6 py-4 flex items-center justify-between backdrop-blur-xl border-b"
            style={{ 
                background: 'rgba(8, 12, 24, 0.7)',
                borderColor: 'rgba(124, 58, 237, 0.12)' 
            }}>
            
            {/* Search Bar - Visual Component */}
            <div className="hidden md:flex items-center flex-1 max-w-md relative group">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-violet-400 transition-colors" size={16} />
                <input 
                    type="text" 
                    placeholder="Search anything..." 
                    className="w-full bg-white/5 border border-white/10 rounded-2xl py-2.5 pl-12 pr-4 text-xs text-white outline-none focus:border-violet-500/50 transition-all"
                />
            </div>

            {/* Right Utilities */}
            <div className="flex items-center gap-2 md:gap-4 ml-auto">
                {/* Notification Bell */}
                <div className="relative" ref={trayRef}>
                    <motion.button
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={() => setShowTray(!showTray)}
                        className="p-2.5 rounded-xl bg-white/5 border border-white/10 text-slate-400 hover:text-white hover:bg-white/10 transition-all relative">
                        <Bell size={20} />
                        {notifications.length > 0 && (
                            <span className="absolute top-2 right-2 w-2 h-2 bg-rose-500 rounded-full border-2 border-[#080c18] animate-pulse" />
                        )}
                    </motion.button>

                    {/* Notification Tray Dropdown */}
                    <AnimatePresence>
                        {showTray && (
                            <motion.div
                                initial={{ opacity: 0, y: 10, scale: 0.95 }}
                                animate={{ opacity: 1, y: 0, scale: 1 }}
                                exit={{ opacity: 0, y: 10, scale: 0.95 }}
                                className="absolute right-0 mt-4 w-80 sm:w-96 rounded-3xl overflow-hidden shadow-2xl z-[60]"
                                style={{ 
                                    background: '#0f172a',
                                    border: '1px solid rgba(124, 58, 237, 0.2)',
                                    boxShadow: '0 20px 50px rgba(0,0,0,0.5)'
                                }}>
                                <div className="p-5 border-b flex items-center justify-between" style={{ borderColor: 'rgba(124, 58, 237, 0.1)' }}>
                                    <div>
                                        <h3 className="text-sm font-black text-white uppercase tracking-widest">Notifications</h3>
                                        <p className="text-[10px] text-slate-500 mt-0.5">You have {notifications.length} new updates</p>
                                    </div>
                                    <button onClick={() => setShowTray(false)} className="text-slate-500 hover:text-white"><X size={16} /></button>
                                </div>

                                <div className="max-h-[400px] overflow-y-auto custom-scrollbar p-2">
                                    {loading ? (
                                        <div className="py-10 text-center text-[10px] text-slate-500 uppercase tracking-widest">Loading...</div>
                                    ) : notifications.length === 0 ? (
                                        <div className="py-10 text-center">
                                            <Inbox className="mx-auto mb-2 text-slate-700" size={32} />
                                            <p className="text-[10px] text-slate-500 uppercase tracking-widest">No new notifications</p>
                                        </div>
                                    ) : (
                                        notifications.map(n => (
                                            <div key={n._id} className="p-3 rounded-2xl hover:bg-white/5 transition-colors group cursor-pointer border border-transparent hover:border-white/5 mb-1">
                                                <div className="flex gap-3">
                                                    <div className="w-8 h-8 rounded-lg bg-violet-500/10 flex items-center justify-center text-violet-400 shrink-0">
                                                        <Bell size={14} />
                                                    </div>
                                                    <div className="flex-1 min-w-0">
                                                        <div className="flex items-center justify-between gap-2">
                                                            <p className="text-xs font-bold text-white truncate">{n.title}</p>
                                                            <span className="text-[8px] text-slate-600 shrink-0 flex items-center gap-1">
                                                                <Clock size={8} /> {new Date(n.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                                            </span>
                                                        </div>
                                                        <p className="text-[10px] text-slate-400 line-clamp-2 mt-1 leading-relaxed">
                                                            {n.message}
                                                        </p>
                                                    </div>
                                                </div>
                                            </div>
                                        ))
                                    )}
                                </div>

                                <button 
                                    onClick={() => { navigate('/notifications'); setShowTray(false); }}
                                    className="w-full p-4 text-[10px] font-black text-violet-400 uppercase tracking-[0.2em] border-t hover:bg-violet-500/5 transition-all text-center"
                                    style={{ borderColor: 'rgba(124, 58, 237, 0.1)' }}>
                                    View All Notifications
                                </button>
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>

                {/* Profile Quick-Action */}
                <button 
                    onClick={() => navigate('/profile')}
                    className="flex items-center gap-3 p-1.5 pr-4 rounded-2xl bg-white/5 border border-white/10 hover:border-violet-500/30 transition-all group">
                    <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-violet-500 to-fuchsia-500 flex items-center justify-center text-white text-xs font-black shadow-lg shadow-violet-500/20 group-hover:scale-105 transition-transform">
                        {user?.sub?.charAt(0).toUpperCase() || 'U'}
                    </div>
                    <div className="hidden sm:block text-left">
                        <p className="text-[10px] font-black text-white truncate max-w-[80px]">{user?.sub || 'User'}</p>
                        <p className="text-[8px] font-bold text-violet-400/80 uppercase tracking-widest">{role}</p>
                    </div>
                </button>
            </div>
        </header>
    );
};

export default Header;
