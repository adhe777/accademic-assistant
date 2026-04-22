import React, { useState, useEffect } from 'react';
import { 
    Users, 
    Search, 
    UserMinus, 
    ShieldAlert, 
    ShieldCheck, 
    Mail, 
    GraduationCap, 
    BookOpen, 
    Calendar,
    Loader2,
    Trash2,
    UserCircle,
    UserCog
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../api/axios';
import { useNotification } from '../context/NotificationContext';
import { useAuth } from '../context/AuthContext';
import VerificationCenter from '../components/VerificationCenter';

interface User {
    _id: string;
    full_name: string;
    username: string;
    email: string;
    role: 'Student' | 'Teacher' | 'HOD' | 'Admin';
    department: string;
    semester?: string;
    roll_number?: string;
    employee_id?: string;
    is_active: boolean;
    is_restricted: boolean;
    createdAt: string;
}

const UserManagement = () => {
    const { role } = useAuth();
    const { showNotification, confirm } = useNotification();
    const [users, setUsers] = useState<User[]>([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [filter, setFilter] = useState<'All' | 'Student' | 'Teacher'>('All');
    const [statusFilter, setStatusFilter] = useState<'Active' | 'Pending' | 'ID_Update'>('Active');
    const [actionLoading, setActionLoading] = useState<string | null>(null);

    useEffect(() => {
        fetchUsers();
    }, []);

    const fetchUsers = async () => {
        setLoading(true);
        try {
            const res = await api.get('/api/management/users');
            setUsers(res.data);
        } catch (err: any) {
            console.error("Failed to fetch users:", err);
            const errorMessage = err.response?.data?.detail || err.message || "Failed to load users";
            showNotification(errorMessage, "error");
        } finally {
            setLoading(false);
        }
    };

    const handleApprove = async (userId: string) => {
        const ok = await confirm({
            title: "Approve Student Registration?",
            message: "Verify the ID card details before approving. Once approved, the student will gain full access to their dashboard and courses.",
            confirmLabel: 'Approve Registration',
            cancelLabel: 'Keep Pending'
        });
        if (!ok) return;

        setActionLoading(userId);
        try {
            await api.put(`/api/management/users/${userId}/approve`);
            setUsers(prev => prev.map(u => u._id === userId ? { ...u, is_active: true } : u));
            showNotification("User approved successfully", "success");
        } catch (err: any) {
            showNotification(err.response?.data?.detail || "Approval failed", "error");
        } finally {
            setActionLoading(null);
        }
    };

    const handleRestrict = async (userId: string, currentStatus: boolean) => {
        const ok = await confirm({
            title: currentStatus ? "Unrestrict User Access?" : "Restrict User Access?",
            message: currentStatus 
                ? "Are you sure you want to restore full access for this user? They will be able to perform all role-specific operations again." 
                : "Are you sure you want to restrict this user? This will suspension their ability to contribute content or interact with AI features temporarily.",
            confirmLabel: currentStatus ? 'Unrestrict Access' : 'Restrict Access',
            cancelLabel: 'Cancel'
        });
        if (!ok) return;

        setActionLoading(userId);
        try {
            const res = await api.put(`/api/management/users/${userId}/restrict`);
            setUsers(prev => prev.map(u => u._id === userId ? { ...u, is_restricted: res.data.is_restricted } : u));
            showNotification(res.data.message, "success");
        } catch (err: any) {
            showNotification(err.response?.data?.detail || "Operation failed", "error");
        } finally {
            setActionLoading(null);
        }
    };

    const handleRemove = async (userId: string) => {
        const ok = await confirm({
            title: "Permanently Remove User?",
            message: "WARNING: This action is irreversible. All associated data, records, and history for this user will be purged from the system.",
            confirmLabel: 'Remove Permanently',
            cancelLabel: 'Keep User'
        });
        if (!ok) return;

        setActionLoading(userId);
        try {
            await api.delete(`/api/management/users/${userId}`);
            setUsers(prev => prev.filter(u => u._id !== userId));
            showNotification("User removed successfully from the department records.", "success");
        } catch (err: any) {
            showNotification(err.response?.data?.detail || "Removal failed", "error");
        } finally {
            setActionLoading(null);
        }
    };

    const handleViewFullImage = (path?: string) => {
        if (!path) return;
        const fullPath = `http://localhost:5050/${path.replace(/\\/g, '/')}`;
        window.open(fullPath, '_blank');
    };

    const filteredUsers = users.filter(u => {
        const matchesSearch = (u.full_name?.toLowerCase() || '').includes(search.toLowerCase()) || 
                             (u.email?.toLowerCase() || '').includes(search.toLowerCase()) ||
                             (u.username?.toLowerCase() || '').includes(search.toLowerCase());
        const matchesFilter = filter === 'All' || u.role === filter;
        const matchesStatus = statusFilter === 'Active' ? u.is_active : !u.is_active;
        return matchesSearch && matchesFilter && matchesStatus;
    });

    return (
        <DashboardLayout>
            <div className="space-y-8 pb-20">
                {/* Header Container */}
                <div className="bg-white/5 p-8 rounded-[2.5rem] border border-white/10 backdrop-blur-xl relative overflow-hidden">
                    <div className="absolute top-0 right-0 w-64 h-64 bg-violet-500/10 blur-[100px] rounded-full" />
                    
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-8 relative z-10">
                        <div className="flex items-center gap-6">
                            <div className="w-16 h-16 rounded-[2rem] bg-gradient-to-br from-violet-500 to-fuchsia-500 flex items-center justify-center text-white shadow-xl shadow-violet-500/20">
                                <UserCog size={32} />
                            </div>
                            <div>
                                <h1 className="text-3xl font-black text-white tracking-tight uppercase italic">
                                    Staff <span className="gradient-text">Control Center</span>
                                </h1>
                                <p className="text-[10px] font-black uppercase tracking-[0.3em] mt-1 text-slate-500">
                                    {role === 'HOD' ? 'Departmental' : 'Group'} Directory Management
                                </p>
                            </div>
                        </div>

                        {/* Controls Section */}
                        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4">
                            {/* Status Toggle */}
                            <div className="flex bg-black/20 p-1 rounded-2xl border border-white/5">
                                {['Active', 'Pending', 'ID_Update'].map((s) => (
                                    <button 
                                        key={s}
                                        onClick={() => setStatusFilter(s as any)}
                                        className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${statusFilter === s ? 'bg-white/10 text-white shadow-xl' : 'text-slate-500 hover:text-slate-300'}`}
                                    >
                                        {s.replace('_', ' ')}
                                    </button>
                                ))}
                            </div>

                            <div className="relative">
                                <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" size={16} />
                                <input 
                                    type="text"
                                    placeholder="Search directory..."
                                    value={search}
                                    onChange={e => setSearch(e.target.value)}
                                    className="w-full sm:w-64 pl-11 pr-6 py-3 rounded-2xl bg-white/5 border border-white/10 outline-none focus:border-violet-500/50 text-sm transition-all"
                                />
                            </div>
                            
                            {role === 'HOD' && (
                                <div className="flex bg-white/5 p-1 rounded-2xl border border-white/10">
                                    {['All', 'Teacher', 'Student'].map((f) => (
                                        <button 
                                            key={f}
                                            onClick={() => setFilter(f as any)}
                                            className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${filter === f ? 'bg-violet-500 text-white' : 'text-slate-500 hover:text-white'}`}
                                        >
                                            {f}
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                {/* Content */}
                {statusFilter === 'ID_Update' ? (
                    <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
                        <VerificationCenter />
                    </div>
                ) : loading ? (
                    <div className="flex flex-col items-center justify-center h-[50vh] space-y-4">
                        <Loader2 className="animate-spin text-violet-500" size={40} />
                        <p className="text-xs font-black uppercase tracking-widest text-slate-600 italic">Accessing Departmental Records...</p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        <AnimatePresence mode="popLayout">
                            {filteredUsers.length === 0 ? (
                                <motion.div 
                                    initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                                    className="col-span-full text-center py-32 bg-white/5 rounded-[2.5rem] border border-dashed border-white/10"
                                >
                                    <div className="w-20 h-20 rounded-[2.5rem] bg-white/5 border border-white/10 flex items-center justify-center mx-auto mb-6">
                                        <Users size={40} className="text-slate-700" />
                                    </div>
                                    <p className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-500">No {statusFilter.toLowerCase()} users found</p>
                                </motion.div>
                            ) : (
                                filteredUsers.map((user) => (
                                    <motion.div
                                        key={user._id}
                                        layout
                                        initial={{ opacity: 0, scale: 0.95, y: 10 }}
                                        animate={{ opacity: 1, scale: 1, y: 0 }}
                                        exit={{ opacity: 0, scale: 0.95, y: -10 }}
                                        className={`group p-6 rounded-[2.5rem] border transition-all duration-500 relative overflow-hidden ${user.is_restricted ? 'bg-rose-500/5 border-rose-500/20 shadow-lg shadow-rose-500/5' : 'bg-white/5 border-white/10 hover:border-violet-500/30'}`}
                                    >
                                        {!user.is_active && (
                                            <div className="absolute top-0 right-0 bg-amber-500 text-black text-[8px] font-black px-4 py-1.5 rounded-bl-2xl uppercase tracking-widest italic shadow-lg">
                                                Verification Pending
                                            </div>
                                        )}
                                        {user.is_restricted && (
                                            <div className="absolute top-0 right-0 bg-rose-500 text-white text-[8px] font-black px-4 py-1.5 rounded-bl-2xl uppercase tracking-widest italic shadow-lg">
                                                Restricted
                                            </div>
                                        )}

                                        <div className="flex items-start gap-4 mb-6">
                                            <div className="w-14 h-14 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center text-slate-400 font-black text-xl group-hover:scale-110 transition-transform duration-500 ring-1 ring-white/10 ring-offset-4 ring-offset-transparent">
                                                {user.full_name?.charAt(0).toUpperCase() || <UserCircle />}
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <h3 className="font-black text-white truncate leading-tight uppercase tracking-tight">{user.full_name || user.username}</h3>
                                                <p className="text-[10px] font-bold text-slate-500 flex items-center gap-1 mt-1 truncate">
                                                    <Mail size={10} className="text-violet-500/50" /> {user.email}
                                                </p>
                                                <div className="mt-3 flex items-center gap-2">
                                                    <span className={`text-[8px] font-black uppercase tracking-[0.2em] px-2 py-0.5 rounded-lg border ${user.role === 'Teacher' ? 'bg-cyan-500/10 text-cyan-500 border-cyan-500/20 shadow-[0_0_10px_rgba(6,182,212,0.1)]' : 'bg-violet-500/10 text-violet-500 border-violet-500/20 shadow-[0_0_10px_rgba(124,58,237,0.1)]'}`}>
                                                        {user.role}
                                                    </span>
                                                </div>
                                            </div>
                                        </div>

                                        <div className="grid grid-cols-2 gap-3 mb-6">
                                            <div className="p-3 rounded-2xl bg-white/5 border border-white/5">
                                                <p className="text-[8px] font-black uppercase text-slate-600 mb-1 tracking-widest">Department</p>
                                                <p className="text-[10px] font-bold text-slate-300 truncate">{user.department || 'GENERAL'}</p>
                                            </div>
                                            <div className="p-3 rounded-2xl bg-white/5 border border-white/5 relative">
                                                <p className="text-[8px] font-black uppercase text-slate-600 mb-1 tracking-widest">Identification</p>
                                                <p className="text-[10px] font-bold text-slate-300 truncate">{user.roll_number || user.employee_id || '---'}</p>
                                                {user.role === 'Student' && user.semester && (
                                                    <span className="absolute top-2 right-2 px-1.5 py-0.5 rounded-md bg-violet-500/10 text-violet-400 text-[7px] font-black uppercase border border-violet-500/20">
                                                        {user.semester}
                                                    </span>
                                                )}
                                            </div>
                                        </div>

                                        {/* Pending Request Image Preview */}
                                        {!user.is_active && (user as any).id_card && (
                                            <div 
                                                onClick={() => handleViewFullImage((user as any).id_card)}
                                                className="mb-6 rounded-2xl overflow-hidden border border-white/5 aspect-video bg-black/20 group-hover:border-violet-500/30 transition-all duration-500 cursor-pointer"
                                            >
                                                <img src={`http://localhost:5050/${(user as any).id_card.replace(/\\/g, '/')}`} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110" alt="ID Card" />
                                            </div>
                                        )}

                                        <div className="flex gap-2">
                                            {!user.is_active ? (
                                                <>
                                                    <button 
                                                        onClick={() => handleApprove(user._id)}
                                                        disabled={actionLoading === user._id}
                                                        className="flex-1 flex items-center justify-center gap-2 py-3 rounded-2xl bg-emerald-500 text-[10px] font-black uppercase tracking-widest text-emerald-950 hover:bg-emerald-400 transition-all shadow-lg shadow-emerald-500/20"
                                                    >
                                                        {actionLoading === user._id ? <Loader2 size={14} className="animate-spin" /> : 'Approve Request'}
                                                    </button>
                                                    <button 
                                                        onClick={() => handleRemove(user._id)}
                                                        disabled={actionLoading === user._id}
                                                        className="w-12 flex items-center justify-center py-3 rounded-2xl bg-rose-500/10 hover:bg-rose-500 text-rose-500 hover:text-white border border-rose-500/20 transition-all shadow-lg shadow-rose-500/5"
                                                    >
                                                        <Trash2 size={14} />
                                                    </button>
                                                </>
                                            ) : (
                                                <>
                                                    <button 
                                                        onClick={() => handleRestrict(user._id, user.is_restricted)}
                                                        disabled={actionLoading === user._id}
                                                        className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all ${user.is_restricted ? 'bg-emerald-500/10 hover:bg-emerald-500 text-emerald-500 hover:text-white' : 'bg-rose-500/10 hover:bg-rose-500 text-rose-500 hover:text-white'}`}
                                                    >
                                                        {actionLoading === user._id ? (
                                                            <Loader2 size={14} className="animate-spin" />
                                                        ) : (
                                                            <>
                                                                {user.is_restricted ? <ShieldCheck size={14} /> : <ShieldAlert size={14} />}
                                                                {user.is_restricted ? 'Unrestrict' : 'Restrict'}
                                                            </>
                                                        )}
                                                    </button>
                                                    <button 
                                                        onClick={() => handleRemove(user._id)}
                                                        disabled={actionLoading === user._id}
                                                        className="w-12 flex items-center justify-center py-3 rounded-2xl bg-rose-500/5 hover:bg-rose-600 text-rose-500 hover:text-white border border-rose-500/10 transition-all shadow-lg shadow-rose-500/5"
                                                    >
                                                        <Trash2 size={14} />
                                                    </button>
                                                </>
                                            )}
                                        </div>
                                    </motion.div>
                                ))
                            )}
                        </AnimatePresence>
                    </div>
                )}
            </div>
        </DashboardLayout>
    );
};

export default UserManagement;
